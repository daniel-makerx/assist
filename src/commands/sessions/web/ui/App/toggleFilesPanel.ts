import { changeFilesPanel } from "./changeFilesPanel";
import { panelKey } from "./SplitPanel/panelKey";
import { isPanelBuried, raisePanel } from "./SplitPanel/raisePanel";
import { filesPanelState, updateFilesPanel } from "./useFilesPanel";

export function openFilesPanel(sessionId: string) {
	updateFilesPanel(sessionId, { open: true });
	raisePanel(panelKey("files", sessionId));
}

/** A panel hidden under another comes back instead of closing unseen. */
export function toggleFilesPanel(sessionId: string) {
	if (
		filesPanelState(sessionId).open &&
		!isPanelBuried(panelKey("files", sessionId))
	)
		changeFilesPanel(sessionId, { open: false });
	else openFilesPanel(sessionId);
}
