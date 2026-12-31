import type { ChildProcess } from "node:child_process";
import { daemonLog } from "../../daemonLog";

const DRAIN_MS = 1000;

/* why: `close` waits for every holder of pi's pipes, and a process an extension
 * left behind can hold one forever, so `exit` ends the session after a short
 * wait for the last output. */
export function watchPiExit(
	child: ChildProcess,
	label: string,
	onEnd: (error?: Error) => void,
): void {
	let ended = false;
	const end = (error?: Error) => {
		if (ended) return;
		ended = true;
		onEnd(error);
	};
	const endWith = (code: number | null, signal: NodeJS.Signals | null) =>
		end(
			code === 0
				? undefined
				: new Error(`pi exited with code ${code} signal ${signal}`),
		);
	child.on("error", (error) => {
		daemonLog(`${label} pi process error: ${error.message}`);
		if (!child.pid) end(error);
	});
	child.on("exit", (code, signal) => {
		daemonLog(`${label} pi exited: code ${code} signal ${signal}`);
		setTimeout(() => endWith(code, signal), DRAIN_MS).unref();
	});
	child.on("close", endWith);
}
