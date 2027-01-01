import { useEffect, useReducer } from "react";

/** Whole seconds since `startedAt` (epoch ms), re-rendering every second. */
export function useTickingSeconds(
	startedAt: number | undefined,
): number | undefined {
	const [, tick] = useReducer((ticks: number) => ticks + 1, 0);
	useEffect(() => {
		if (startedAt === undefined) return;
		const timer = setInterval(tick, 1000);
		return () => clearInterval(timer);
	}, [startedAt]);
	if (startedAt === undefined) return undefined;
	return Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
}
