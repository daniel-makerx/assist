import { piAssistantEvents } from "./piAssistantEvents";
import { piContentText } from "./piContentText";
import { piMessage } from "./piMessage";
import type { ConversationEvent } from "./types";

type Entry = Record<string, unknown>;
type MessageEvents = (message: Entry, at?: string) => ConversationEvent[];

const roleEvents: Record<string, MessageEvents> = {
	user: ({ content }, at) => {
		const text = piContentText(content);
		return text ? [{ kind: "message", role: "user", text, at }] : [];
	},
	assistant: piAssistantEvents,
	toolResult: ({ content }, at) => {
		const text = piContentText(content);
		return text ? [{ kind: "toolResult", text, at }] : [];
	},
	bashExecution: ({ command, output }, at) => [
		{
			kind: "shell",
			command: String(command ?? ""),
			stdout: String(output ?? ""),
			stderr: "",
			at,
		},
	],
};

export function piEntryEvents(entry: Entry): ConversationEvent[] {
	const at = typeof entry.timestamp === "string" ? entry.timestamp : undefined;
	if (entry.type === "compaction")
		return [{ kind: "compaction", text: String(entry.summary ?? ""), at }];
	const message = piMessage(entry);
	return roleEvents[String(message.role)]?.(message, at) ?? [];
}
