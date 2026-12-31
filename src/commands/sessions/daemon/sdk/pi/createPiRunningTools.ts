import { activityTarget } from "../../../shared/activityTarget";
import type { PiRecord } from "./piRecord";
import { piToolTarget } from "../../../shared/pi/piToolTarget";

type RunningTool = { label: string; startedAt: number };

/** Follows the tools pi runs in parallel, so one ending can reveal another. */
export function createPiRunningTools() {
	const running = new Map<unknown, RunningTool>();
	return {
		observe: (record: PiRecord): void => {
			switch (record.type) {
				case "tool_execution_start":
					running.set(record.toolCallId, {
						label: activityTarget.join(
							String(record.toolName),
							piToolTarget(record.args),
						),
						startedAt: Date.now(),
					});
					break;
				case "tool_execution_end":
					running.delete(record.toolCallId);
					break;
				/* why: a run dropped by /clear never settles, so a new run clears too. */
				case "agent_start":
				case "agent_settled":
					running.clear();
			}
		},
		latest: (): RunningTool | undefined => [...running.values()].at(-1),
	};
}
