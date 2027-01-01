import { apiFetch } from "../../../../../../../../apiFetch";
import { withNode } from "../../../../../../../../withNode";
import type { SavedFile } from "../../../../../NodeScopedFileView/FileView/useFileViewState/useFileBuffer/saveFileContent";

/** Saves as the file page does, but tells a stale save from other failures. */
export async function savePanelFile(
	{ cwd, path, node }: { cwd: string; path: string; node?: string },
	file: SavedFile,
): Promise<SavedFile | "stale"> {
	const query = new URLSearchParams({ cwd, path });
	const res = await apiFetch(withNode(`/api/file?${query}`, node), {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(file),
	});
	if (res.status === 409) return "stale";
	const body = await res.json().catch(() => ({}));
	if (!res.ok) throw new Error(body.error ?? "Failed to save file");
	if (typeof body.content !== "string" || typeof body.mtimeMs !== "number")
		throw new Error("The server returned no file content");
	return { content: body.content, mtimeMs: body.mtimeMs };
}
