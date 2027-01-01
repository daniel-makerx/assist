import type { SessionInfo } from "../../../../types";
import { ApiNodeContext } from "../../../../useApiNode";
import { SessionFileBuffer } from "./FilesPanelBuffers/SessionFileBuffer";
import { useBufferedSessions } from "./FilesPanelBuffers/useBufferedSessions";

/** Holds each session's open file above the Files panel, which unmounts on a
 * session switch, so unsaved edits and a save in flight outlive it. */
export function FilesPanelBuffers({ sessions }: { sessions: SessionInfo[] }) {
	return useBufferedSessions(sessions).map(({ id, cwd, node }) => (
		<ApiNodeContext.Provider key={id} value={node}>
			{cwd && <SessionFileBuffer sessionId={id} cwd={cwd} />}
		</ApiNodeContext.Provider>
	));
}
