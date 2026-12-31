import type {
	DrivenSessionOpts,
	SessionProcess,
} from "../../../../../shared/harnessAdapters/types";
import { spawnDrivenSession } from "../spawnDrivenSession";
import { piRpcDriver } from "./piRpcDriver";

export function spawnPiRpc(opts: DrivenSessionOpts): SessionProcess {
	if (opts.resumeId) throw new Error("pi sessions cannot be resumed yet");
	return spawnDrivenSession(opts, piRpcDriver);
}
