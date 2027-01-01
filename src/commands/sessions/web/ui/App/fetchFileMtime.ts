import { apiFetch } from "../apiFetch";
import { withNode } from "../withNode";

/** The file's modified time on disk, or null when it is not there. */
export async function fetchFileMtime(
	cwd: string,
	path: string,
	node?: string,
	init?: Parameters<typeof apiFetch>[1],
): Promise<number | null> {
	const query = new URLSearchParams({ cwd, path });
	const res = await apiFetch(withNode(`/api/file/mtime?${query}`, node), init);
	if (!res.ok) throw new Error("Couldn't check the file on disk");
	const { mtimeMs } = await res.json();
	return typeof mtimeMs === "number" ? mtimeMs : null;
}
