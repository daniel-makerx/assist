import { type FilesPanelChange, updateFilesPanel } from "./useFilesPanel";
import { hasUnsavedFile } from "./useOpenFile";

/** Closes the panel or opens another file, first asking about unsaved edits. */
export function changeFilesPanel(sessionId: string, change: FilesPanelChange) {
	updateFilesPanel(
		sessionId,
		hasUnsavedFile(sessionId) ? { pending: change } : change,
	);
}
