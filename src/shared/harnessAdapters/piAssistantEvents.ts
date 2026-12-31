import { piToolTarget } from "../../commands/sessions/shared/pi/piToolTarget";
import { piContentBlocks, piContentText } from "./piContentText";
import { piToolOperations } from "./piToolOperations";
import type { ConversationEvent } from "./types";

type Entry = Record<string, unknown>;

function toolEvent(block: Entry, at?: string): ConversationEvent {
	const tool = typeof block.name === "string" ? block.name : "tool";
	const toolInput = (block.arguments ?? {}) as Entry;
	return {
		kind: "tool",
		tool,
		target: piToolTarget(toolInput),
		operations: piToolOperations({ toolName: tool, toolInput }),
		at,
	};
}

export function piAssistantEvents(
	message: Entry,
	at?: string,
): ConversationEvent[] {
	const text = piContentText(message.content);
	const events: ConversationEvent[] = text
		? [{ kind: "message", role: "assistant", text, at }]
		: [];
	for (const block of piContentBlocks(message.content))
		if (block.type === "toolCall") events.push(toolEvent(block, at));
	if (message.stopReason === "aborted") events.push({ kind: "interrupt", at });
	return events;
}
