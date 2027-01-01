import type { FileContentState } from "../../../../../../../fetchFileContent";
import type { SavedFile } from "../../../../../NodeScopedFileView/FileView/useFileViewState/useFileBuffer/saveFileContent";

/** Null for a file that was not there, or undefined when there is no time to compare. */
export function loadedMtime(
	state: FileContentState,
	saved: SavedFile,
): number | null | undefined {
	if (state.status === "ready") return saved.mtimeMs;
	return state.status === "absent" ? null : undefined;
}
