import { spawn } from "node:child_process";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

function setStatus(status: "running" | "waiting"): void {
	try {
		const child = spawn("assist", ["sessions", "set-status", status], {
			stdio: "ignore",
			detached: true,
		});
		child.on("error", () => {});
		child.unref();
	} catch {}
}

export default function (pi: ExtensionAPI) {
	// why: the daemon that drives this pi owns its status, and a report from here can land after the next turn has started
	if (process.env.ASSIST_SDK_AGENT === "1") return;

	pi.on("agent_start", () => {
		setStatus("running");
	});
	pi.on("agent_settled", () => {
		setStatus("waiting");
	});
}
