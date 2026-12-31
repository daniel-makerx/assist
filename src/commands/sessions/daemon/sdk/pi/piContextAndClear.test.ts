import type * as childProcess from "node:child_process";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SdkSessionEvent } from "../../../../../shared/harnessAdapters/types";
import { daemonLog } from "../../daemonLog";
import { setSdkUsageSink } from "../sdkUsageSink";
import { fakePi, type PiCommand } from "./fakePi";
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

let pi: ReturnType<typeof fakePi>;
const usage = vi.fn();

const flush = () => new Promise((resolve) => setTimeout(resolve, 5));

async function command(type: string, index = 0): Promise<PiCommand> {
	await vi.waitFor(() =>
		expect(pi.commands(type).length).toBeGreaterThan(index),
	);
	return pi.commands(type)[index];
}

async function replyStats(contextUsage: unknown, index = 0) {
	pi.reply(await command("get_session_stats", index), {
		data: { contextUsage },
	});
	await flush();
}

async function start(prompt?: string) {
	const session = spawnPiRpc({ sessionId: "3", cwd: "/repo", prompt });
	const events: SdkSessionEvent[] = [];
	session.sdk?.onEvent((event) => events.push(event));
	pi.reply(await command("get_state"), { data: { sessionId: "old" } });
	await flush();
	return {
		session,
		statuses: () =>
			events.flatMap((e) => (e.kind === "status" ? [e.status] : [])),
		conversations: () =>
			events.flatMap((e) => (e.kind === "conversation" ? [e.id] : [])),
		pending: () =>
			events.flatMap((e) => (e.kind === "pending" ? [e.texts] : [])),
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	pi = fakePi();
	spawned.spawn.mockReturnValue(pi.child);
	setSdkUsageSink({ limits: vi.fn(), usage: vi.fn(), session: usage });
});

describe("pi context usage", () => {
	it("reports the context pi has used after each turn", async () => {
		await start("hi");
		pi.emit({ type: "turn_end" });
		await replyStats({ tokens: 60000, contextWindow: 200000, percent: 30 });

		expect(usage).toHaveBeenCalledWith("3", "pi", {
			responses: [],
			usedPct: 30,
		});
	});

	it("uses pi's estimate while the usage is null after a compaction", async () => {
		await start("hi");
		const result = { estimatedTokensAfter: 20000 };
		pi.emit({ type: "compaction_end", result });
		await replyStats({ tokens: null, contextWindow: 200000, percent: null });

		expect(usage).toHaveBeenCalledWith("3", "pi", {
			responses: [],
			usedPct: 10,
		});
	});

	it.each([
		["null with no estimate", { tokens: null, contextWindow: 200000 }],
		["missing", undefined],
	])("reports nothing when the usage is %s", async (_, contextUsage) => {
		await start("hi");
		pi.emit({ type: "turn_end" });
		await replyStats(contextUsage);

		expect(usage).not.toHaveBeenCalled();
	});

	it("logs a read that fails", async () => {
		await start("hi");
		pi.emit({ type: "turn_end" });
		pi.reply(await command("get_session_stats"), {
			success: false,
			error: "boom",
		});
		await flush();

		expect(usage).not.toHaveBeenCalled();
		expect(daemonLog).toHaveBeenCalledWith(
			"session 3 pi context usage not read: boom",
		);
	});
});

describe("pi /clear", () => {
	it("starts a new conversation, binds it and resets the context usage", async () => {
		const { session, statuses, conversations, pending } = await start();
		session.sdk?.send("/clear");
		pi.reply(await command("new_session"), { data: { cancelled: false } });
		pi.reply(await command("get_state", 1), { data: { sessionId: "new" } });
		await replyStats({ tokens: 0, contextWindow: 200000, percent: 0 });

		expect(pi.commands("prompt")).toEqual([]);
		expect(conversations()).toEqual(["old", "new"]);
		expect(usage).toHaveBeenCalledWith("3", "pi", {
			responses: [],
			usedPct: 0,
		});
		expect(pending().at(-1)).toEqual([]);
		expect(statuses()).toEqual(["running", "waiting"]);
	});

	it("holds a message sent during the clear for the new conversation", async () => {
		const { session } = await start();
		session.sdk?.send("/clear");
		const cleared = await command("new_session");
		session.sdk?.send("next");
		await flush();
		expect(pi.commands("prompt")).toEqual([]);

		pi.reply(cleared, { data: { cancelled: false } });
		pi.reply(await command("get_state", 1), { data: { sessionId: "new" } });
		await replyStats({ tokens: 0, contextWindow: 200000, percent: 0 });

		expect((await command("prompt")).message).toBe("next");
	});

	it.each([
		["an extension cancels it", { data: { cancelled: true } }, "cancelled by"],
		["pi rejects it", { success: false, error: "boom" }, "failed: boom"],
	])("keeps the conversation when %s", async (_, response, line) => {
		const { session, statuses, conversations, pending } = await start();
		session.sdk?.send("/clear");
		pi.reply(await command("new_session"), response);
		await flush();

		expect(conversations()).toEqual(["old"]);
		expect(pi.commands("get_state")).toHaveLength(1);
		expect(pending().at(-1)).toEqual([]);
		expect(statuses().at(-1)).toBe("waiting");
		expect(daemonLog).toHaveBeenCalledWith(expect.stringContaining(line));

		session.sdk?.send("still here");
		expect((await command("prompt")).message).toBe("still here");
	});
});
