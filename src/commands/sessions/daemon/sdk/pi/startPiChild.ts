import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import { daemonLog } from "../../daemonLog";
import { resolvePtyCommand } from "../../resolvePtyCommand";
import { sessionBinDirs } from "../../sessionBinDirs";
import type { DrivenSessionContext } from "../DrivenSessionDriver";
import { logPiStderr } from "./logPiStderr";

export function startPiChild(
	{
		opts,
		label,
		childEnv,
	}: Pick<DrivenSessionContext, "opts" | "label" | "childEnv">,
	conversationId: string,
): ChildProcessWithoutNullStreams {
	const cwd = opts.cwd ?? process.cwd();
	const args = ["pi", "--mode", "rpc", "--session-id", conversationId];
	if (opts.model) args.push("--model", opts.model);
	const command = resolvePtyCommand(args, sessionBinDirs(cwd, opts.sessionId));
	const child = spawn(command.file, command.args, {
		cwd,
		env: childEnv(process.env),
		stdio: ["pipe", "pipe", "pipe"],
		/* why: its own process group, so a kill also reaches the commands pi runs */
		detached: process.platform !== "win32",
		windowsHide: true,
	});
	daemonLog(
		`${label} pi started: pid ${child.pid ?? "none"}, conversation ${conversationId}, model ${opts.model ?? "default"}, cwd ${cwd}`,
	);
	logPiStderr(child, label);
	return child;
}
