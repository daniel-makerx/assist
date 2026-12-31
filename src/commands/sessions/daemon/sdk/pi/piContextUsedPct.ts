import { piRecord } from "./piRecord";

/* why: straight after a compaction pi has no measured usage and reports null
 * until the next reply, so its own estimate of the compacted size stands in. */
export function piContextUsedPct(
	contextUsage: unknown,
	compactedTokens: unknown,
): number | undefined {
	const { tokens, contextWindow } = piRecord(contextUsage);
	const used = tokens ?? compactedTokens;
	if (typeof used !== "number" || typeof contextWindow !== "number")
		return undefined;
	if (contextWindow <= 0) return undefined;
	return Math.min(100, (used / contextWindow) * 100);
}
