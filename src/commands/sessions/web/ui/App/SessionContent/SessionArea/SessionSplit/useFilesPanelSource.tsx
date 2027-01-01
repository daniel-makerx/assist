import { useCallback, useEffect } from "react";
import type { SessionInfo } from "../../../../types";
import { ApiNodeContext } from "../../../../useApiNode";
import { panelKey } from "../../../SplitPanel/panelKey";
import type { SplitPanelSource } from "../../../SplitPanel/SplitPanelSource";
import {
	filesPanelState,
	pruneFilesPanels,
	updateFilesPanel,
	useFilesPanel,
} from "../../../useFilesPanel";
import { FilesPanel } from "./useFilesPanelSource/FilesPanel";

export function useFilesPanelSource(
	session: SessionInfo | undefined,
	sessions: SessionInfo[],
): SplitPanelSource {
	const sessionId = session?.id ?? null;
	const { open, mode } = useFilesPanel(sessionId);
	const liveKey = sessions.map((s) => s.id).join(" ");

	useEffect(() => {
		if (liveKey !== "") pruneFilesPanels(liveKey.split(" "));
	}, [liveKey]);

	const onToggleMode = useCallback(() => {
		if (sessionId === null) return;
		const full = filesPanelState(sessionId).mode === "full";
		updateFilesPanel(sessionId, { mode: full ? "half" : "full" });
	}, [sessionId]);

	return {
		key: panelKey("files", sessionId),
		content:
			open && session?.cwd ? (
				// why: the panel stays mounted while it slides out, when the next session's node is already in context
				<ApiNodeContext.Provider key={session.id} value={session.node}>
					<FilesPanel sessionId={session.id} cwd={session.cwd} />
				</ApiNodeContext.Provider>
			) : null,
		mode,
		onToggleMode,
	};
}
