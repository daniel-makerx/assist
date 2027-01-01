import { useTheme } from "@mui/material/styles";
import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { SessionInfo } from "../../../types";
import { filesRegion } from "../../filesRegion";
import { focusRegion } from "../../focusRegion";
import { sessionRegion } from "../../sessionRegion";
import { openFilesPanel, toggleFilesPanel } from "../../toggleFilesPanel";
import { useCaptureHotkey } from "../../useCaptureHotkey";
import { filesPanelState } from "../../useFilesPanel";
import { useShortcut } from "../../useShortcut";

export function useToggleFilesHotkey(
	sessions: SessionInfo[],
	activeId: string | null,
): void {
	const id = sessions.find((s) => s.id === activeId && s.cwd)?.id;
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const ringColor = useTheme().palette.primary.main;

	useCaptureHotkey(
		useShortcut("toggleFiles").matches,
		useCallback(() => {
			if (id === undefined) return;
			const files = filesRegion(id);
			// why: a panel left open on a page that isn't showing it is revealed, not closed unseen
			if (files.locate()) toggleFilesPanel(id);
			else openFilesPanel(id);
			if (pathname !== "/sessions") navigate("/sessions");
			const target = filesPanelState(id).open
				? files
				: sessionRegion("terminal", id);
			focusRegion(target, ringColor);
		}, [id, pathname, navigate, ringColor]),
	);
}
