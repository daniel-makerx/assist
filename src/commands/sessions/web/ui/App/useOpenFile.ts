import { useSyncExternalStore } from "react";
import type { useFileBuffer } from "./AppShell/AppRoutes/NodeScopedFileView/FileView/useFileViewState/useFileBuffer";
import type { FileContentState } from "./fetchFileContent";

export type OpenFile = {
	path: string;
	state: FileContentState;
	buffer: ReturnType<typeof useFileBuffer>;
};

const files = new Map<string, OpenFile>();
const changes = new EventTarget();

function subscribe(listener: () => void) {
	changes.addEventListener("change", listener);
	return () => changes.removeEventListener("change", listener);
}

function set(sessionId: string, file: OpenFile | undefined) {
	if (file) files.set(sessionId, file);
	else files.delete(sessionId);
	changes.dispatchEvent(new Event("change"));
}

export function publishOpenFile(sessionId: string, file: OpenFile) {
	set(sessionId, file);
}

export function forgetOpenFile(sessionId: string) {
	set(sessionId, undefined);
}

export function hasUnsavedFile(sessionId: string): boolean {
	return files.get(sessionId)?.buffer.dirty ?? false;
}

/** The session's open file, or undefined until the one at `path` is published. */
export function useOpenFile(
	sessionId: string,
	path: string | null,
): OpenFile | undefined {
	const file = useSyncExternalStore(
		subscribe,
		() => files.get(sessionId),
		() => undefined,
	);
	return file?.path === path ? file : undefined;
}
