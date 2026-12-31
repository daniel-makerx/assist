import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPiTurnEvents } from "./createPiTurnEvents";

const step = (text: string, seconds = 0) => [
	{ kind: "activity", text },
	{ kind: "elapsed", seconds },
];
const update = (type: string, fields = {}) => ({
	type: "message_update",
	assistantMessageEvent: { type, contentIndex: 0, ...fields },
});
const toolStart = (toolCallId: string, toolName: string, args = {}) => ({
	type: "tool_execution_start",
	toolCallId,
	toolName,
	args,
});
const toolEnd = (toolCallId: string) => ({
	type: "tool_execution_end",
	toolCallId,
});

describe("createPiTurnEvents", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		["Working · Thinking", update("thinking_start")],
		["Working · Writing reply", update("text_start")],
		[
			"Working · Preparing write",
			update("toolcall_start", { id: "a", toolName: "write" }),
		],
		["Working · bash", toolStart("a", "bash")],
		[
			"Working · bash\nnpm test \\\n  --run",
			toolStart("a", "bash", { command: "npm test \\\n  --run" }),
		],
		["Working · Compacting", { type: "compaction_start" }],
		["Working · Retrying", { type: "auto_retry_start" }],
		["Working", { type: "turn_start" }],
	])("starts the timer for %s", (text, record) => {
		expect(createPiTurnEvents()(record)).toEqual(step(text));
	});

	it.each([
		"thinking_delta",
		"thinking_end",
		"text_delta",
		"text_end",
		"toolcall_delta",
		"toolcall_end",
	])("reports nothing for %s", (type) => {
		expect(createPiTurnEvents()(update(type, { delta: "x" }))).toEqual([]);
	});

	it("falls back to a parallel tool that is still running, with its own time", () => {
		const events = createPiTurnEvents();
		events(toolStart("a", "bash", { command: "npm test" }));
		vi.advanceTimersByTime(4000);
		events(toolStart("b", "read"));
		vi.advanceTimersByTime(3000);

		expect(events(toolEnd("b"))).toEqual(step("Working · bash\nnpm test", 7));
		expect(events(toolEnd("a"))).toEqual(step("Working"));
	});

	it("keeps the latest tool when an earlier one finishes", () => {
		const events = createPiTurnEvents();
		events(toolStart("a", "bash"));
		events(toolStart("b", "read"));

		expect(events(toolEnd("a"))).toEqual(step("Working · read"));
	});

	it.each(["agent_settled", "agent_start"])(
		"forgets running tools on %s",
		(type) => {
			const events = createPiTurnEvents();
			events(toolStart("a", "bash"));
			events({ type });
			events(toolStart("b", "read"));

			expect(events(toolEnd("b"))).toEqual(step("Working"));
		},
	);
});
