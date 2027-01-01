import Box from "@mui/material/Box";
import type { Theme } from "@mui/material/styles";
import { CloseViewButton } from "../../../../../CloseViewButton";
import { DIFF_TOOLBAR_HEIGHT } from "../../../../../DiffContent/DiffToolbar";
import { DiffToolbarRule } from "../../../../../DiffContent/DiffToolbar/DiffToolbarRule";
import { DiffTreeToggle } from "../../../../../DiffContent/DiffToolbar/DiffTreeToggle";
import { DiffModeToggle } from "../../../../../DiffModeToggle";
import { useSplitPanelContext } from "../../../../../SplitPanel/useSplitPanelContext";
import type { OpenFile } from "../../../../../useOpenFile";
import { FilesPanelFileActions } from "./FilesPanelToolbar/FilesPanelFileActions";
import { FilesPanelPath } from "./FilesPanelToolbar/FilesPanelPath";

const toolbarSx = {
	flexShrink: 0,
	minHeight: DIFF_TOOLBAR_HEIGHT,
	display: "flex",
	alignItems: "center",
	gap: 0.75,
	px: 1.25,
	borderBottom: 1,
	borderColor: (t: Theme) => t.tokens.color.lineSoft,
} as const;

export function FilesPanelToolbar({
	sessionId,
	cwd,
	path,
	file,
	treeVisible,
	onToggleTree,
	onClose,
}: {
	sessionId: string;
	cwd: string;
	path: string | null;
	file: OpenFile | undefined;
	treeVisible: boolean;
	onToggleTree: () => void;
	onClose: () => void;
}) {
	const { mode, stacked, onToggleMode } = useSplitPanelContext();

	return (
		<Box sx={toolbarSx}>
			<DiffTreeToggle treeVisible={treeVisible} onToggleTree={onToggleTree} />
			<DiffToolbarRule />
			<FilesPanelPath path={path} dirty={file?.buffer.dirty ?? false} />
			{file && (
				<FilesPanelFileActions sessionId={sessionId} cwd={cwd} file={file} />
			)}
			<DiffToolbarRule />
			{onToggleMode && (
				<DiffModeToggle
					mode={mode}
					onToggleMode={onToggleMode}
					subject="files"
					placement={stacked ? "above" : "beside"}
				/>
			)}
			<CloseViewButton onClose={onClose} />
		</Box>
	);
}
