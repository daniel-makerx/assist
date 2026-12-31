import { daemonLog } from "../../daemonLog";
import type { PiRpc } from "./createPiRpc";

/** Resolves to whether pi now has a new conversation. An extension can refuse it. */
export async function clearPiConversation(
	label: string,
	request: PiRpc["request"],
): Promise<boolean> {
	try {
		const { cancelled } = await request({ type: "new_session" });
		daemonLog(
			`${label} pi /clear: ${cancelled ? "cancelled by an extension, conversation kept" : "new conversation started"}`,
		);
		return !cancelled;
	} catch (error) {
		daemonLog(
			`${label} pi /clear failed: ${error instanceof Error ? error.message : String(error)}`,
		);
		return false;
	}
}
