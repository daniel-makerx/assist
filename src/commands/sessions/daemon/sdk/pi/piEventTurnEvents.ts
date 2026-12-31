import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import { SDK_WORKING_ACTIVITY } from "../sdkActivityText";
import type { PiRecord } from "./piRecord";

const activity = (detail?: string): DrivenTurnEvent => ({
	kind: "activity",
	text: detail ? `${SDK_WORKING_ACTIVITY} · ${detail}` : SDK_WORKING_ACTIVITY,
});

/* why: `agent_end` can be followed by a retry, a compaction or a queued
 * message, so only `agent_settled` returns the session to waiting. */
export function piEventTurnEvents(record: PiRecord): DrivenTurnEvent[] {
	switch (record.type) {
		case "agent_start":
			return [{ kind: "status", status: "running" }];
		case "agent_settled":
			return [{ kind: "status", status: "waiting" }];
		case "turn_start":
		case "tool_execution_end":
		case "compaction_end":
			return [activity()];
		case "tool_execution_start":
			return [activity(String(record.toolName))];
		case "compaction_start":
			return [activity("Compacting")];
		case "auto_retry_start":
			return [activity("Retrying")];
		default:
			return [];
	}
}
