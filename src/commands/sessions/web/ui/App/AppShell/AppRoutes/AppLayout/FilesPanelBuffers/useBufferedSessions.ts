import { useRef } from "react";
import type { SessionInfo } from "../../../../../types";
import { hasUnsavedFile } from "../../../../useOpenFile";

/** The live sessions, plus any that left the list with unsaved edits. */
export function useBufferedSessions(sessions: SessionInfo[]): SessionInfo[] {
	const last = useRef(sessions);
	const live = new Set(sessions.map((s) => s.id));
	const kept = last.current.filter(
		(s) => !live.has(s.id) && hasUnsavedFile(s.id),
	);
	last.current = [...sessions, ...kept];
	return last.current;
}
