import { daemonLog } from "../../daemonLog";
import { type PiRecord, piRecord } from "./piRecord";

function problem(record: PiRecord): string | undefined {
	switch (record.type) {
		case "auto_retry_start":
			return `retrying: ${String(record.errorMessage)}`;
		case "extension_error":
			return `extension error: ${String(record.extensionPath)} ${String(record.error)}`;
		case "message_end": {
			const { stopReason, errorMessage } = piRecord(record.message);
			return stopReason === "error"
				? `model error: ${String(errorMessage)}`
				: undefined;
		}
		case "agent_settled":
			return record.aborted ? "turn aborted" : undefined;
		default:
			return undefined;
	}
}

export function logPiProblem(record: PiRecord, label: string): void {
	const text = problem(record);
	if (text) daemonLog(`${label} pi ${text}`);
}
