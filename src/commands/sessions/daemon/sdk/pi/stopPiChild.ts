import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { daemonLog } from "../../daemonLog";

const GRACE_MS = 5000;

/* why: closing stdin asks pi to shut down in order, which also ends the
 * commands it runs; a pi that never finishes shutting down is killed. */
export function stopPiChild(
	child: ChildProcessWithoutNullStreams,
	label: string,
): void {
	child.stdin.end();
	const { pid } = child;
	if (!pid || child.exitCode !== null || child.signalCode !== null) return;
	const timer = setTimeout(() => {
		daemonLog(`${label} pi still running ${GRACE_MS}ms after stop: killing`);
		try {
			if (process.platform === "win32") child.kill("SIGKILL");
			else process.kill(-pid, "SIGKILL");
		} catch {
			child.kill("SIGKILL");
		}
	}, GRACE_MS);
	timer.unref();
	child.once("exit", () => clearTimeout(timer));
}
