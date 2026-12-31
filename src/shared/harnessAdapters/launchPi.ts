import { spawnPi } from "../spawnPi";
import type { SpawnResult } from "../spawnInherit";
import { launchSdkViaDaemon } from "./launchSdkViaDaemon";

type PiLaunchOptions = { conversationId?: string; cwd: string; model?: string };

export function launchPi(
	prompt: string,
	{ conversationId, cwd, model }: PiLaunchOptions,
): SpawnResult {
	if (process.env.ASSIST_SDK_SESSION === "1")
		return launchSdkViaDaemon({
			harness: "pi",
			prompt,
			cwd,
			conversationId,
			model,
		});
	return spawnPi(prompt, { cwd, model });
}
