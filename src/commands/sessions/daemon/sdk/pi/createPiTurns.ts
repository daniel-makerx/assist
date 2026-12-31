import { daemonLog } from "../../daemonLog";
import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import type { PiRecord } from "./piRecord";
import type { PiRpc } from "./createPiRpc";

export function createPiTurns(
	label: string,
	request: PiRpc["request"],
	push: (event: DrivenTurnEvent) => void,
) {
	let active = false;
	let accepting = Promise.resolve();
	const settleUnstarted = () => {
		if (!active) push({ kind: "status", status: "waiting" });
	};
	const prompt = async (message: string): Promise<void> => {
		push({ kind: "status", status: "running" });
		try {
			/* why: an extension can start a run of its own, and pi refuses a prompt
			 * sent during one unless it says how to queue. */
			const { disposition } = await request({
				type: "prompt",
				message,
				streamingBehavior: "followUp",
			});
			if (disposition === "handled") settleUnstarted();
		} catch (error) {
			daemonLog(
				`${label} pi prompt rejected: ${error instanceof Error ? error.message : String(error)}`,
			);
			settleUnstarted();
		}
	};
	return {
		observe: (record: PiRecord): void => {
			if (record.type === "agent_start") active = true;
			if (record.type === "agent_settled") active = false;
		},
		sendAll: async (input: AsyncIterable<string>): Promise<void> => {
			for await (const text of input) {
				accepting = prompt(text);
				await accepting;
			}
		},
		/* why: pi ignores an abort that arrives before it has accepted the prompt. */
		interrupt: async (): Promise<void> => {
			if (!active) await accepting;
			await request({ type: "abort" });
		},
	};
}
