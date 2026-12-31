import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import { SDK_WORKING_ACTIVITY } from "../sdkActivityText";
import { createPiRunningTools } from "./createPiRunningTools";
import { piMessageStep } from "./piMessageStep";
import type { PiRecord } from "./piRecord";

const step = (detail?: string, seconds = 0): DrivenTurnEvent[] => [
	{
		kind: "activity",
		text: detail ? `${SDK_WORKING_ACTIVITY} · ${detail}` : SDK_WORKING_ACTIVITY,
	},
	{ kind: "elapsed", seconds },
];

export function createPiTurnEvents() {
	const tools = createPiRunningTools();
	const toolStep = (): DrivenTurnEvent[] => {
		const tool = tools.latest();
		return tool
			? step(tool.label, (Date.now() - tool.startedAt) / 1000)
			: step();
	};
	/* why: `agent_end` can be followed by a retry, a compaction or a queued
	 * message, so only `agent_settled` returns the session to waiting. */
	return (record: PiRecord): DrivenTurnEvent[] => {
		tools.observe(record);
		switch (record.type) {
			case "agent_start":
				return [{ kind: "status", status: "running" }];
			case "agent_settled":
				return [{ kind: "status", status: "waiting" }];
			case "turn_start":
			case "compaction_end":
				return step();
			case "message_update": {
				const detail = piMessageStep(record);
				return detail ? step(detail) : [];
			}
			case "tool_execution_start":
			case "tool_execution_end":
				return toolStep();
			case "compaction_start":
				return step("Compacting");
			case "auto_retry_start":
				return step("Retrying");
			default:
				return [];
		}
	};
}
