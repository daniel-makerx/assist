import { daemonLog } from "../../daemonLog";
import { sdkUsageSink } from "../sdkUsageSink";
import type { PiRpc } from "./createPiRpc";
import { piContextUsedPct } from "./piContextUsedPct";
import { type PiRecord, piRecord } from "./piRecord";

/** Puts pi's context usage on the session card. */
export function createPiContextReporter(
	label: string,
	sessionId: string | undefined,
	request: PiRpc["request"],
) {
	let compactedTokens: unknown;
	const report = async (): Promise<void> => {
		if (!sessionId) return;
		try {
			const { contextUsage } = await request({ type: "get_session_stats" });
			const usedPct = piContextUsedPct(contextUsage, compactedTokens);
			if (usedPct !== undefined)
				sdkUsageSink()?.session(sessionId, "pi", { responses: [], usedPct });
		} catch (error) {
			daemonLog(
				`${label} pi context usage not read: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	};
	return {
		report,
		observe: (record: PiRecord): void => {
			if (record.type === "compaction_end" && record.result)
				compactedTokens = piRecord(record.result).estimatedTokensAfter;
			else if (record.type !== "turn_end") return;
			void report();
		},
	};
}
