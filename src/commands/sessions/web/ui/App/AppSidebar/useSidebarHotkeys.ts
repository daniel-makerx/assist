import type { SessionInfo, SidebarTab } from "../../types";
import type { useSessionSocket } from "../../useSessionSocket";
import { useJumpToNextWaiting } from "./useJumpToNextWaiting";
import { useRegionFocusHotkeys } from "./useRegionFocusHotkeys";
import { useToggleFilesHotkey } from "./useSidebarHotkeys/useToggleFilesHotkey";

export function useSidebarHotkeys(
	socket: ReturnType<typeof useSessionSocket>,
	sessions: SessionInfo[],
	tab: SidebarTab,
	onSelect: (id: string) => void,
	onTabChange: (tab: SidebarTab) => void,
) {
	useJumpToNextWaiting({
		sessions,
		activeId: socket.activeId,
		tab,
		onSelect,
		onTabChange,
	});
	useRegionFocusHotkeys({
		sessions: socket.sessions,
		activeId: socket.activeId,
		tab,
		onTabChange,
	});
	useToggleFilesHotkey(socket.sessions, socket.activeId);
}
