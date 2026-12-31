import { useEffect, useState } from "react";

type Anchor = { seconds: number; at: number; step?: string };

/** Counts up from `seconds`, restarting when `seconds` or `step` changes. */
export function useTickingSeconds(
	seconds: number | undefined,
	step?: string,
): number | undefined {
	const [anchor, setAnchor] = useState<Anchor>();
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (seconds === undefined) return;
		const at = Date.now();
		setAnchor({ seconds, at, step });
		setNow(at);
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [seconds, step]);
	if (seconds === undefined) return undefined;
	if (anchor?.seconds !== seconds || anchor.step !== step) return seconds;
	return seconds + Math.max(0, Math.floor((now - anchor.at) / 1000));
}
