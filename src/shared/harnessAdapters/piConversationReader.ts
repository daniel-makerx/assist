import { basename, dirname } from "node:path";
import { findPiSessionPath } from "../../commands/sessions/shared/pi/findPiSessionPath";
import { piEntryEvents } from "./piEntryEvents";
import { piMessage } from "./piMessage";
import { piUnrecognisedShapes } from "./piUnrecognisedShapes";
import type { ConversationReader } from "./types";

type Entry = Record<string, unknown>;

const EVENT_RECORD = /"type":"(?:message|compaction)"/;
const TURN_ROLES = new Set(["user", "assistant", "toolResult"]);

function lastTurnEntry(entries: Entry[]): Entry | undefined {
	return entries
		.filter((entry) => TURN_ROLES.has(String(piMessage(entry).role)))
		.at(-1);
}

function status(entries: Entry[]): "running" | "waiting" | null {
	const last = lastTurnEntry(entries);
	if (!last) return null;
	const { role, stopReason } = piMessage(last);
	return role === "assistant" && stopReason !== "toolUse"
		? "waiting"
		: "running";
}

export const piConversationReader: ConversationReader = {
	/* why: the system prompt and tool declarations come before the first user message. */
	headBytes: 2 * 1024 * 1024,
	locate: ({ harnessSessionId }) =>
		harnessSessionId ? findPiSessionPath(harnessSessionId) : null,
	watchTarget: (ref) => {
		const path = piConversationReader.locate(ref);
		return path ? { dir: dirname(path), file: basename(path) } : null;
	},
	mayHoldEvents: (line) => EVENT_RECORD.test(line),
	events: (entries) => entries.flatMap(piEntryEvents),
	lifecycle: (entries) => ({ status: status(entries), asking: false }),
	fingerprint: (entries) => {
		const last = entries.filter((entry) => entry.type !== "session").at(-1);
		return typeof last?.id === "string" ? last.id : null;
	},
	unrecognised: piUnrecognisedShapes,
};
