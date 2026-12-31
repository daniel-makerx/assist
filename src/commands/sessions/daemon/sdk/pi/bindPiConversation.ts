import { daemonLog } from "../../daemonLog";
import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import type { PiRpc } from "./createPiRpc";

export async function bindPiConversation(
	label: string,
	request: PiRpc["request"],
	push: (event: DrivenTurnEvent) => void,
): Promise<void> {
	try {
		const { sessionId } = await request({ type: "get_state" });
		daemonLog(`${label} pi ready: conversation ${String(sessionId)}`);
		push({ kind: "conversation", id: String(sessionId) });
	} catch (error) {
		daemonLog(
			`${label} pi state not read: ${error instanceof Error ? error.message : String(error)}`,
		);
	}
}
