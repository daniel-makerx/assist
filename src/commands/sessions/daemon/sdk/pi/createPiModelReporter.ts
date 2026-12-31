import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import { type PiRecord, piRecord } from "./piRecord";

export function createPiModelReporter() {
	let reported: string | undefined;
	return (record: PiRecord): DrivenTurnEvent[] => {
		if (record.type !== "message_end") return [];
		const { role, model } = piRecord(record.message);
		if (role !== "assistant" || typeof model !== "string") return [];
		if (model === reported) return [];
		reported = model;
		return [{ kind: "model", model }];
	};
}
