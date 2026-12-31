import { type PiRecord, piRecord } from "./piRecord";

/** Names the step a streamed block starts. Deltas and block ends start none. */
export function piMessageStep(record: PiRecord): string | undefined {
	const { type, toolName } = piRecord(record.assistantMessageEvent);
	switch (type) {
		case "thinking_start":
			return "Thinking";
		case "text_start":
			return "Writing reply";
		case "toolcall_start":
			return `Preparing ${toolName || "tool"}`;
		default:
			return undefined;
	}
}
