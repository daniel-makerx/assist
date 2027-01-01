import { formatToolElapsed } from "../../../../../../../../shared/formatToolElapsed";
import { useTickingSeconds } from "./useTickingSeconds";

export function RunningMeta({ startedAt }: { startedAt: number }) {
	const seconds = useTickingSeconds(startedAt);
	return <span>Running · {formatToolElapsed(seconds ?? 0)}</span>;
}
