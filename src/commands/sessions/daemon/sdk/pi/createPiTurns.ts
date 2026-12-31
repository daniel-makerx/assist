import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import type { PiRpc } from "./createPiRpc";
import type { PiRecord } from "./piRecord";
import { sendPiPrompt } from "./sendPiPrompt";

export function createPiTurns(
	label: string,
	request: PiRpc["request"],
	push: (event: DrivenTurnEvent) => void,
	clear: () => Promise<void>,
) {
	let active = false;
	let accepting = Promise.resolve();
	const take = async (message: string): Promise<void> => {
		push({ kind: "status", status: "running" });
		if (message.trim() === "/clear") {
			/* why: a run pi drops with the old conversation never reports settling. */
			active = false;
			await clear();
		} else if (await sendPiPrompt(label, request, message)) return;
		if (!active) push({ kind: "status", status: "waiting" });
	};
	return {
		observe: (record: PiRecord): void => {
			if (record.type === "agent_start") active = true;
			if (record.type === "agent_settled") active = false;
		},
		sendAll: async (input: AsyncIterable<string>): Promise<void> => {
			for await (const text of input) {
				accepting = take(text);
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
