import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { daemonLog } from "../../daemonLog";
import { quoteForLog } from "../createSdkMessageQueue";
import { createPiRequests } from "./createPiRequests";
import { type PiRecord, parsePiRecord } from "./piRecord";
import { splitPiRecords } from "./splitPiRecords";

export type PiRpc = ReturnType<typeof createPiRpc>;

export function createPiRpc(
	child: ChildProcessWithoutNullStreams,
	label: string,
	onEvent: (record: PiRecord) => void,
) {
	const requests = createPiRequests();
	const write = (record: Record<string, unknown>) => {
		if (child.stdin.writable) child.stdin.write(`${JSON.stringify(record)}\n`);
	};
	child.stdin.on("error", (error) =>
		daemonLog(`${label} pi stdin error: ${error.message}`),
	);
	child.stdout.setEncoding("utf8");
	child.stdout.on(
		"data",
		splitPiRecords((line) => {
			const record = parsePiRecord(line);
			if (!record)
				daemonLog(`${label} pi stdout is not a record: ${quoteForLog(line)}`);
			else if (record.type === "response") requests.settle(record);
			else onEvent(record);
		}),
	);
	return {
		write,
		request: (command: Record<string, unknown> & { type: string }) => {
			const id = randomUUID();
			const response = requests.open(id);
			write({ id, ...command });
			return response;
		},
		close: requests.close,
	};
}
