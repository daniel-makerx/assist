import { piContentBlocks } from "./piContentText";
import { piMessage } from "./piMessage";

type Entry = Record<string, unknown>;

const IGNORED_ENTRY_TYPES = new Set([
	"session",
	"model_change",
	"thinking_level_change",
	"usage",
	"compaction",
	"context_edit",
	"branch_summary",
	"custom",
	"custom_message",
	"label",
	"session_info",
]);

const BLOCK_TYPES = new Map([
	["user", new Set(["text", "image"])],
	["assistant", new Set(["text", "thinking", "toolCall"])],
	["toolResult", new Set(["text", "image"])],
]);

const IGNORED_ROLES = new Set(["system", "bashExecution", "custom"]);

function entryShapes(entry: Entry): string[] {
	const type = String(entry.type);
	if (type !== "message") return IGNORED_ENTRY_TYPES.has(type) ? [] : [type];
	const { role, content } = piMessage(entry);
	const known = BLOCK_TYPES.get(String(role));
	if (!known)
		return IGNORED_ROLES.has(String(role)) ? [] : [`message/${String(role)}`];
	return piContentBlocks(content)
		.map((block) => String(block.type))
		.filter((blockType) => !known.has(blockType))
		.map((blockType) => `message/${String(role)}/${blockType}`);
}

export function piUnrecognisedShapes(entries: Entry[]): string[] {
	return [...new Set(entries.flatMap(entryShapes))];
}
