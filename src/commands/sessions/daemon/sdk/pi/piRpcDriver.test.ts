import type * as childProcess from "node:child_process";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SdkSessionEvent } from "../../../../../shared/harnessAdapters/types";
import { daemonLog } from "../../daemonLog";
import { spawnPiRpc } from "./spawnPiRpc";

const spawned = vi.hoisted(() => ({ spawn: vi.fn() }));

vi.mock("node:child_process", async () => ({
	...(await vi.importActual<typeof childProcess>("node:child_process")),
	spawn: spawned.spawn,
}));
vi.mock("../../daemonLog", () => ({ daemonLog: vi.fn() }));
vi.mock("../../spawnPty", () => ({ refuseMissingCwd: vi.fn() }));
vi.mock("../../sessionBinDirs", () => ({ sessionBinDirs: () => [] }));
vi.mock("../../resolvePtyCommand", () => ({
	resolvePtyCommand: ([file, ...args]: string[]) => ({ file, args }),
}));

type Command = Record<string, unknown> & { id: string; type: string };

function fakePi() {
	const child = Object.assign(new EventEmitter(), {
		pid: undefined as number | undefined,
		exitCode: null as number | null,
		signalCode: null,
		stdin: new PassThrough(),
		stdout: new PassThrough(),
		stderr: new PassThrough(),
		kill: vi.fn(),
	});
	const received: Command[] = [];
	child.stdin.setEncoding("utf8");
	child.stdin.on("data", (chunk: string) => {
		for (const line of chunk.split("\n").filter(Boolean))
			received.push(JSON.parse(line));
	});
	const emit = (record: Record<string, unknown>) =>
		child.stdout.write(`${JSON.stringify(record)}\n`);
	return {
		child,
		emit,
		commands: (type: string) => received.filter((c) => c.type === type),
		reply: (command: Command, response: Record<string, unknown> = {}) =>
			emit({ type: "response", id: command.id, success: true, ...response }),
		exit: (code: number) => {
			child.exitCode = code;
			child.emit("exit", code, null);
			child.emit("close", code, null);
		},
	};
}

let pi: ReturnType<typeof fakePi>;

function start(opts: Parameters<typeof spawnPiRpc>[0] = {}) {
	const session = spawnPiRpc({ sessionId: "3", cwd: "/repo", ...opts });
	const events: SdkSessionEvent[] = [];
	const exits: number[] = [];
	session.sdk?.onEvent((event) => events.push(event));
	session.onExit(({ exitCode }) => exits.push(exitCode));
	const statuses = () =>
		events.flatMap((e) => (e.kind === "status" ? [e.status] : []));
	return { session, events, exits, statuses };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 5));

async function command(type: string, index = 0): Promise<Command> {
	await vi.waitFor(() =>
		expect(pi.commands(type).length).toBeGreaterThan(index),
	);
	return pi.commands(type)[index];
}

async function startTurn() {
	pi.reply(await command("prompt"), { data: { disposition: "started" } });
	pi.emit({ type: "agent_start" });
	await flush();
}

const logged = () => vi.mocked(daemonLog).mock.calls.map(([line]) => line);

describe("piRpcDriver", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		pi = fakePi();
		spawned.spawn.mockReturnValue(pi.child);
	});

	it("runs pi in RPC mode on the assigned conversation and model", () => {
		start({ conversationId: "conv-1", model: "qwen" });

		const [file, args, options] = spawned.spawn.mock.calls[0];
		expect([file, ...args]).toEqual([
			"pi",
			"--mode",
			"rpc",
			"--session-id",
			"conv-1",
			"--model",
			"qwen",
		]);
		expect(options.cwd).toBe("/repo");
		expect(options.env).toMatchObject({
			ASSIST_HARNESS: "pi",
			ASSIST_SESSION_ID: "3",
			ASSIST_SDK_AGENT: "1",
		});
	});

	it("assigns a conversation id when the launch has none", () => {
		start();

		expect(spawned.spawn.mock.calls[0][1][3]).toMatch(/^[0-9a-f-]{36}$/);
	});

	it("reports the conversation pi says it opened", async () => {
		const { events } = start();
		pi.reply(await command("get_state"), { data: { sessionId: "conv-9" } });
		await flush();

		expect(events).toContainEqual({ kind: "conversation", id: "conv-9" });
	});

	it("waits only once pi settles, not when a low-level run ends", async () => {
		const { statuses } = start({ prompt: "hi" });
		await startTurn();
		pi.emit({ type: "agent_end", willRetry: true });
		await flush();
		expect(statuses()).not.toContain("waiting");

		pi.emit({ type: "agent_settled", aborted: false });
		await flush();
		expect(statuses().at(-1)).toBe("waiting");
	});

	it("reports the running tool and the model that answered", async () => {
		const { events } = start({ prompt: "hi" });
		await startTurn();
		pi.emit({ type: "tool_execution_start", toolName: "bash" });
		const message = { role: "assistant", model: "qwen4", stopReason: "stop" };
		pi.emit({ type: "message_end", message });
		pi.emit({ type: "message_end", message });
		await flush();

		expect(events).toContainEqual({ kind: "activity", text: "Working · bash" });
		expect(events.filter((e) => e.kind === "model")).toEqual([
			{ kind: "model", model: "qwen4" },
		]);
	});

	it("sends a follow-up to the same pi process", async () => {
		const { session, statuses } = start({ prompt: "one" });
		await startTurn();
		pi.emit({ type: "agent_settled" });
		await flush();

		session.sdk?.send("two");

		expect((await command("prompt", 1)).message).toBe("two");
		expect(statuses().at(-1)).toBe("running");
		expect(spawned.spawn).toHaveBeenCalledTimes(1);
	});

	it("interrupts the turn without ending the session", async () => {
		const { session, exits, statuses } = start({ prompt: "one" });
		await startTurn();

		session.sdk?.interrupt();
		const abort = await command("abort");
		pi.emit({ type: "agent_settled", aborted: true });
		pi.reply(abort);
		await flush();

		expect(statuses().at(-1)).toBe("waiting");
		expect(exits).toEqual([]);
	});

	it("holds an interrupt until pi has accepted the prompt", async () => {
		const { session } = start({ prompt: "one" });
		const prompt = await command("prompt");
		session.sdk?.interrupt();
		await flush();
		expect(pi.commands("abort")).toEqual([]);

		pi.reply(prompt, { data: { disposition: "started" } });

		await command("abort");
	});

	it.each([
		["handled without a run", { data: { disposition: "handled" } }],
		["rejected", { success: false, error: "No model selected" }],
	])("returns to waiting when a prompt is %s", async (_, response) => {
		const { statuses } = start({ prompt: "/thing" });
		pi.reply(await command("prompt"), response);
		await flush();

		expect(statuses().at(-1)).toBe("waiting");
	});

	it("cancels a dialog so pi carries on, and leaves notifications alone", async () => {
		start({ prompt: "hi" });
		await startTurn();
		const request = { type: "extension_ui_request" };
		pi.emit({ ...request, id: "n1", method: "notify", message: "hey" });
		pi.emit({ ...request, id: "d1", method: "select", title: "Run it?" });

		await command("extension_ui_response");
		expect(pi.commands("extension_ui_response")).toEqual([
			{ type: "extension_ui_response", id: "d1", cancelled: true },
		]);
	});

	it("ends the session and logs the exit code and stderr when pi dies mid-turn", async () => {
		const { exits, statuses } = start({ prompt: "hi" });
		await startTurn();
		pi.child.stderr.write("TypeError: boom\n");
		await flush();
		pi.exit(3);
		await flush();

		expect(exits).toEqual([1]);
		expect(statuses().at(-1)).toBe("running");
		expect(logged()).toEqual(
			expect.arrayContaining([
				"session 3 pi stderr: TypeError: boom",
				"session 3 pi exited: code 3 signal null",
			]),
		);
	});

	it("ends the session when pi cannot be started", async () => {
		const { exits } = start({ prompt: "hi" });
		pi.child.emit("error", new Error("spawn pi ENOENT"));
		await flush();

		expect(exits).toEqual([1]);
		expect(logged()).toContain("session 3 pi process error: spawn pi ENOENT");
	});

	it("asks pi to shut down when the session is killed", async () => {
		const { session, exits } = start();
		session.kill();
		expect(pi.child.stdin.writableEnded).toBe(true);

		pi.exit(143);
		await flush();
		expect(exits).toEqual([0]);
	});

	it("refuses to resume a conversation", () => {
		expect(() => start({ resumeId: "conv-1" })).toThrow(
			"pi sessions cannot be resumed yet",
		);
		expect(spawned.spawn).not.toHaveBeenCalled();
	});
});
