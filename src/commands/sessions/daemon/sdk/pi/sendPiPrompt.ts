import { daemonLog } from "../../daemonLog";
import type { PiRpc } from "./createPiRpc";

/** Resolves to whether pi took the prompt as a turn, which reports its own end. */
export async function sendPiPrompt(
	label: string,
	request: PiRpc["request"],
	message: string,
): Promise<boolean> {
	try {
		/* why: an extension can start a run of its own, and pi refuses a prompt
		 * sent during one unless it says how to queue. */
		const { disposition } = await request({
			type: "prompt",
			message,
			streamingBehavior: "followUp",
		});
		return disposition !== "handled";
	} catch (error) {
		daemonLog(
			`${label} pi prompt rejected: ${error instanceof Error ? error.message : String(error)}`,
		);
		return false;
	}
}
