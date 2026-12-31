import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { daemonLog } from "../../daemonLog";
import { splitPiRecords } from "./splitPiRecords";

const MAX_LINE = 300;

export function logPiStderr(
	child: ChildProcessWithoutNullStreams,
	label: string,
): void {
	const log = splitPiRecords((line) =>
		daemonLog(`${label} pi stderr: ${line.slice(0, MAX_LINE)}`),
	);
	child.stderr.setEncoding("utf8");
	child.stderr.on("data", log);
	child.stderr.on("end", () => log("\n"));
}
