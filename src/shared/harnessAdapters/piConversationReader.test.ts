import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type * as harnessesModule from "../harnesses";

const home = vi.hoisted(() => ({ dir: "" }));

vi.mock("../harnesses", async () => {
	const actual = await vi.importActual<typeof harnessesModule>("../harnesses");
	return {
		...actual,
		harnesses: {
			...actual.harnesses,
			pi: {
				...actual.harnesses.pi,
				get homeDir() {
					return home.dir;
				},
			},
		},
	};
});

import { piConversationReader as reader } from "./piConversationReader";

type Entry = Record<string, unknown>;

const lines = readFileSync(
	new URL("fixtures/piSession.jsonl", import.meta.url),
	"utf8",
)
	.split("\n")
	.filter(Boolean);
const session: Entry[] = lines.map((line) => JSON.parse(line));

function message(fields: Entry): Entry {
	return { type: "message", id: "m1", message: fields };
}

describe("piConversationReader", () => {
	it("turns a captured session's messages, tool calls and results into events", () => {
		const events = reader.events(session);

		expect(events.map(({ kind }) => kind)).toEqual([
			"message",
			"tool",
			"toolResult",
			"tool",
			"toolResult",
			"tool",
			"toolResult",
			"message",
			"message",
			"message",
			"interrupt",
		]);
		expect(events[0]).toMatchObject({
			role: "user",
			text: expect.stringMatching(/^Use the write tool to create hello\.txt/),
			at: "2026-12-31T12:21:31.635Z",
		});
		expect(events[1]).toMatchObject({
			tool: "write",
			target: "hello.txt",
			operations: [{ kind: "fileWrite", path: "hello.txt", contents: ["hi"] }],
		});
		expect(events[3]).toMatchObject({
			tool: "bash",
			target: "ls -la .",
			operations: [{ kind: "command", tool: "Bash", command: "ls -la ." }],
		});
		expect(events[6]).toMatchObject({ text: "Blocked by user" });
		expect(events[7]).toMatchObject({
			role: "assistant",
			text: expect.stringMatching(/^I created hello\.txt/),
		});
	});

	it("keeps a long command whole, with its line breaks", () => {
		const command = `npm test -- \\\n  ${"a".repeat(200)}`;
		const content = [
			{ type: "toolCall", name: "bash", arguments: { command } },
		];

		expect(
			reader.events([message({ role: "assistant", content })]),
		).toMatchObject([{ kind: "tool", tool: "bash", target: command }]);
	});

	it("leaves the model's thinking and the system prompt out of the transcript", () => {
		const text = JSON.stringify(reader.events(session));

		expect(text).not.toContain("The touch command was blocked, but following");
		expect(text).not.toContain("You are a coding assistant");
	});

	it("reads string content, shell commands and compactions", () => {
		expect(
			reader.events([
				message({ role: "user", content: "Hello" }),
				message({ role: "bashExecution", command: "ls", output: "a.ts" }),
				{ type: "compaction", id: "c1", summary: "Discussed X" },
			]),
		).toEqual([
			{ kind: "message", role: "user", text: "Hello" },
			{ kind: "shell", command: "ls", stdout: "a.ts", stderr: "" },
			{ kind: "compaction", text: "Discussed X" },
		]);
	});

	it("yields the same events from only the lines it says may hold them", () => {
		const kept = lines.filter((line) => reader.mayHoldEvents?.(line));

		expect(kept.length).toBeLessThan(lines.length);
		expect(reader.events(kept.map((line) => JSON.parse(line)))).toEqual(
			reader.events(session),
		);
	});

	it("is running until the assistant ends its turn, and undecided before the first message", () => {
		const status = (count: number) =>
			reader.lifecycle(session.slice(0, count)).status;

		expect(status(4)).toBeNull();
		expect(status(5)).toBe("running");
		expect(status(6)).toBe("running");
		expect(status(7)).toBe("running");
		expect(status(12)).toBe("waiting");
		expect(status(13)).toBe("running");
		expect(status(14)).toBe("waiting");
	});

	it("changes its fingerprint as the session grows", () => {
		expect(reader.fingerprint(session.slice(0, 1))).toBeNull();
		expect(reader.fingerprint(session.slice(0, 6))).not.toBe(
			reader.fingerprint(session.slice(0, 7)),
		);
	});

	it("reports only the shapes it does not know, once each", () => {
		expect(reader.unrecognised?.(session)).toEqual([]);
		expect(
			reader.unrecognised?.([
				{ type: "snapshot" },
				{ type: "snapshot" },
				message({ role: "narrator" }),
				message({ role: "assistant", content: [{ type: "audio" }] }),
			]),
		).toEqual(["snapshot", "message/narrator", "message/assistant/audio"]);
	});

	it("finds the session file by conversation id whichever directory pi stored it under", () => {
		home.dir = mkdtempSync(join(tmpdir(), "assist-pi-"));
		expect(reader.locate({ harnessSessionId: "conv-1" })).toBeNull();

		const dir = join(home.dir, "sessions", "--repo--");
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, "2026-12-31T00-00-00-000Z_conv-1.jsonl"), "");

		expect(reader.locate({ harnessSessionId: "conv-1" })).toBe(
			join(dir, "2026-12-31T00-00-00-000Z_conv-1.jsonl"),
		);
		expect(reader.watchTarget({ harnessSessionId: "conv-1" })).toEqual({
			dir,
			file: "2026-12-31T00-00-00-000Z_conv-1.jsonl",
		});
		expect(reader.locate({ harnessSessionId: "conv-2" })).toBeNull();
		expect(reader.watchTarget({ cwd: "/repo" })).toBeNull();
	});
});
