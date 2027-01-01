import { stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { respondJson } from "../../../shared/web";
import { getFileTarget } from "./getFileTarget";

/** Answers a missing file with a null time, as a poll expects files to go. */
export async function fileMtime(
	req: IncomingMessage,
	res: ServerResponse,
): Promise<void> {
	const resolved = getFileTarget(req, res);
	if (!resolved) return;
	const info = await stat(resolved.target).catch(() => null);
	respondJson(res, 200, { mtimeMs: info?.isFile() ? info.mtimeMs : null });
}
