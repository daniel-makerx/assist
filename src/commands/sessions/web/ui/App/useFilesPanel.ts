import { useSyncExternalStore } from "react";
import type { DiffPanelMode } from "./toggleDiffPanel";
import { hasUnsavedFile } from "./useOpenFile";

export type FilesPanelChange = { open: false } | { path: string };

type FilesPanelState = {
	open: boolean;
	mode: DiffPanelMode;
	path: string | null;
	expanded: readonly string[];
	filter: string;
	/** Unset until the user shows or hides the tree, so the window's width decides. */
	treeVisible?: boolean;
	/** Waiting for the user to agree to discard unsaved edits. */
	pending?: FilesPanelChange | undefined;
};

const INITIAL: FilesPanelState = {
	open: false,
	mode: "half",
	path: null,
	expanded: [],
	filter: "",
};

const panels = new Map<string, FilesPanelState>();
const listeners = new Set<() => void>();

export function filesPanelState(sessionId: string | null): FilesPanelState {
	return (sessionId !== null && panels.get(sessionId)) || INITIAL;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function updateFilesPanel(
	sessionId: string,
	next: Partial<FilesPanelState>,
) {
	panels.set(sessionId, { ...filesPanelState(sessionId), ...next });
	for (const listener of listeners) listener();
}

/** Forgets ended sessions, whose ids a later session can reuse. One with unsaved
 * edits is kept, as a dropped node link also removes its sessions for a while. */
export function pruneFilesPanels(liveSessionIds: readonly string[]) {
	const live = new Set(liveSessionIds);
	for (const id of panels.keys())
		if (!live.has(id) && !hasUnsavedFile(id)) panels.delete(id);
}

export function useFilesPanel(sessionId: string | null): FilesPanelState {
	return useSyncExternalStore(
		subscribe,
		() => filesPanelState(sessionId),
		() => INITIAL,
	);
}
