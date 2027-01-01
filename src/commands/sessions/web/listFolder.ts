import type { IncomingMessage, ServerResponse } from "node:http";
import { respondJson } from "../../../shared/web";
import { folderEntries } from "./folderEntries";
import { getCwdParam } from "./getCwdParam";
import { repoFiles } from "./listFiles";

export async function listFolder(
	req: IncomingMessage,
	res: ServerResponse,
): Promise<void> {
	const cwd = getCwdParam(req, res);
	if (!cwd) return;
	const { searchParams } = new URL(req.url ?? "/", "http://localhost");
	const folder = searchParams.get("folder") ?? "";
	try {
		respondJson(res, 200, folderEntries(await repoFiles(cwd), folder));
	} catch {
		respondJson(res, 500, { error: "Failed to list folder" });
	}
}
