import type * as childProcess from "node:child_process";
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeSession } from "../../../../../test/mothers/makeSession";
import { parseQuestions } from "../../../shared/parseQuestions";
import type { SessionClient } from "../../broadcast";
import { daemonLog } from "../../daemonLog";
import { PrPreviewCoordinator } from "../../PrPreviewCoordinator";
import { fakePi } from "./fakePi";
import { spawnPiRpc } from "./spawnPiRpc";

const spawned = vi.hoisted(() => ({ spawn: vi.fn() }));
const daemon = vi.hoisted(() => ({ connect: vi.fn() }));

vi.mock("node:child_process", async () => ({
	...(await vi.importActual<typeof childProcess>("node:child_process")),
	spawn: spawned.spawn,
}));
vi.mock("../../daemonLog", () => ({ daemonLog: vi.fn() }));
vi.mock("../../connectToDaemon", () => ({ connectToDaemon: daemon.connect }));
vi.mock("../../spawnPty", () => ({ refuseMissingCwd: vi.fn() }));
vi.mock("../../sessionBinDirs", () => ({ sessionBinDirs: () => [] }));
vi.mock("../../resolvePtyCommand", () => ({
	resolvePtyCommand: ([file, ...args]: string[]) => ({ file, args }),
}));

const COMMAND = "rm -rf build\n\necho 'done?'";
const gate = {
	type: "extension_ui_request",
	id: "d1",
	method: "select",
	title: `Command not in the assist allowlist:\n\n  ${COMMAND}\n\nRun it?`,
	options: ["Yes", "No"],
};
const confirm = {
	...gate,
	method: "confirm",
	title: "Clear?",
	message: "All messages will be lost.",
};

let pi: ReturnType<typeof fakePi>;
let session: ReturnType<typeof makeSession>;
let previews: PrPreviewCoordinator;

function daemonSocket() {
	const socket = new EventEmitter();
	const client: SessionClient = {
		send: (data) => socket.emit("data", Buffer.from(`${data}\n`)),
	};
	return Object.assign(socket, {
		write: (line: string) => previews.set(client, JSON.parse(line)),
		destroy: () => previews.clearWaiter(client),
	});
}

const open = () => (session.openPreviewEntries ?? []).map((e) => e.preview);
const questionOf = (index = 0) => parseQuestions(open()[index].body)?.[0];
const replies = () => pi.commands("extension_ui_response");
const logged = () => vi.mocked(daemonLog).mock.calls.map(([line]) => line);
const flush = () => new Promise((resolve) => setTimeout(resolve, 5));

async function startTurn() {
	const process = spawnPiRpc({ sessionId: "1", cwd: "/repo", prompt: "hi" });
	await vi.waitFor(() => expect(pi.commands("prompt")).toHaveLength(1));
	pi.reply(pi.commands("prompt")[0], { data: { disposition: "started" } });
	pi.emit({ type: "agent_start" });
	await flush();
	return process;
}

async function ask(...requests: Record<string, unknown>[]) {
	const process = await startTurn();
	for (const request of requests) pi.emit(request);
	await flush();
	return process;
}

async function decide(decision: Record<string, unknown>, requestId = "d1") {
	previews.decide({ sessionId: "1", requestId, ...decision });
	await flush();
}

const answer = (choice: string) => ({
	decision: "approve",
	answers: { [questionOf()?.question ?? ""]: choice },
});

describe("pi dialogs", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		pi = fakePi();
		spawned.spawn.mockReturnValue(pi.child);
		daemon.connect.mockImplementation(async () => daemonSocket());
		session = makeSession({ yolo: false });
		previews = new PrPreviewCoordinator(new Map([["1", session]]), vi.fn());
	});

	it("shows the permission question with the command exactly as written", async () => {
		await ask(gate);

		expect(open()).toMatchObject([{ kind: "question", requestId: "d1" }]);
		expect(questionOf()).toMatchObject({
			context: "Command not in the assist allowlist:",
			question: "Run it?",
			options: [{ label: "Yes", preview: COMMAND }, { label: "No" }],
		});
		expect(replies()).toEqual([]);
	});

	it.each(["Yes", "No"])("sends %s back to the select", async (choice) => {
		await ask(gate);
		await decide(answer(choice));

		expect(replies()).toEqual([
			{ type: "extension_ui_response", id: "d1", value: choice },
		]);
		expect(open()).toEqual([]);
		expect(logged()).toContain(
			`session 1 pi select dialog d1 answered: ${choice}`,
		);
	});

	it.each([
		["Yes", true],
		["No", false],
	])("answers a confirm with %s", async (choice, confirmed) => {
		await ask(confirm);
		expect(questionOf()?.options[0].preview).toBe(confirm.message);
		await decide(answer(choice));

		expect(replies()).toEqual([
			{ type: "extension_ui_response", id: "d1", confirmed },
		]);
	});

	it.each([
		["closed without an answer", { decision: "reject", dismissed: true }],
		["answered in the user's own words", { answers: { "Run it?": "Maybe" } }],
		["approved without an answer", {}],
	])("cancels a question %s", async (_, decision) => {
		await ask(gate);
		await decide({ decision: "approve", ...decision });

		expect(replies()).toEqual([
			{ type: "extension_ui_response", id: "d1", cancelled: true },
		]);
	});

	it("aborts the turn, then cancels the open question, when interrupted", async () => {
		const process = await ask(gate);
		const sent: string[] = [];
		pi.child.stdin.on("data", (chunk: string) => sent.push(chunk));

		process.sdk?.interrupt();
		await flush();

		expect(
			sent
				.join("")
				.trim()
				.split("\n")
				.map((line) => JSON.parse(line).type),
		).toEqual(["abort", "extension_ui_response"]);
		expect(replies()).toMatchObject([{ id: "d1", cancelled: true }]);
		expect(open()).toEqual([]);
	});

	it("cancels the open question before pi's stdin closes when the session ends", async () => {
		const process = await ask(gate);
		process.kill();
		await flush();

		expect(replies()).toMatchObject([{ id: "d1", cancelled: true }]);
		expect(pi.child.stdin.writableEnded).toBe(true);
		expect(open()).toEqual([]);
	});

	it("closes the question when pi exits", async () => {
		await ask(gate);
		pi.exit(3);
		await flush();

		expect(open()).toEqual([]);
	});

	it("closes the question when pi's own timeout passes", async () => {
		await ask({ ...gate, timeout: 1 });
		await flush();

		expect(open()).toEqual([]);
		expect(logged()).toContain(
			"session 1 pi select dialog d1 cancelled: pi stopped waiting",
		);
	});

	it("keeps two open questions apart", async () => {
		await ask(gate, { ...gate, id: "d2" });
		expect(open()).toHaveLength(2);
		await decide(answer("Yes"), "d2");

		expect(replies()).toMatchObject([{ id: "d2", value: "Yes" }]);
		expect(open()).toMatchObject([{ requestId: "d1" }]);
	});

	it("never lets autopilot run the command", async () => {
		session.yolo = undefined;
		session.autopilot = "run-1";
		await ask(gate);

		expect(replies()).toMatchObject([{ id: "d1", cancelled: true }]);
	});

	it.each([
		["free text", { method: "input" }],
		["an editor", { method: "editor" }],
		["more options than the form holds", { options: [..."abcde"] }],
	])("cancels %s, which the pane cannot show", async (_, change) => {
		await ask({ ...gate, ...change });

		expect(replies()).toMatchObject([{ id: "d1", cancelled: true }]);
		expect(open()).toEqual([]);
	});

	it("cancels when the daemon cannot be reached", async () => {
		daemon.connect.mockRejectedValue(new Error("ECONNREFUSED"));
		await ask(gate);

		expect(replies()).toMatchObject([{ id: "d1", cancelled: true }]);
	});

	it("leaves notifications alone", async () => {
		await ask({ ...gate, method: "notify", message: "hey" });

		expect(replies()).toEqual([]);
		expect(open()).toEqual([]);
	});
});
