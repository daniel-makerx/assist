import Box from "@mui/material/Box";
import { FILES_REGION_ATTRIBUTE } from "../../../../filesRegion";
import { useSplitPanelContext } from "../../../../SplitPanel/useSplitPanelContext";
import { changeFilesPanel } from "../../../../changeFilesPanel";
import { updateFilesPanel, useFilesPanel } from "../../../../useFilesPanel";
import { useOpenFile } from "../../../../useOpenFile";
import { FilesPanelBody } from "./FilesPanel/FilesPanelBody";
import { FilesPanelToolbar } from "./FilesPanel/FilesPanelToolbar";

const columnSx = {
	flex: 1,
	minWidth: 0,
	display: "flex",
	flexDirection: "column",
	overflow: "hidden",
	bgcolor: "background.paper",
	borderColor: "divider",
	"&:focus": { outline: "none" },
} as const;

export function FilesPanel({
	sessionId,
	cwd,
}: {
	sessionId: string;
	cwd: string;
}) {
	const { path, treeVisible: chosen } = useFilesPanel(sessionId);
	const file = useOpenFile(sessionId, path);
	const { full, stacked } = useSplitPanelContext();
	const treeVisible = chosen ?? !stacked;
	const edge = stacked ? { borderTop: 1 } : { borderLeft: 1 };

	return (
		<Box
			component="section"
			aria-label="Files"
			{...{ [FILES_REGION_ATTRIBUTE]: sessionId }}
			tabIndex={-1}
			sx={[columnSx, !full && edge]}
		>
			<FilesPanelToolbar
				path={path}
				file={file}
				sessionId={sessionId}
				cwd={cwd}
				treeVisible={treeVisible}
				onToggleTree={() =>
					updateFilesPanel(sessionId, { treeVisible: !treeVisible })
				}
				onClose={() => changeFilesPanel(sessionId, { open: false })}
			/>
			<FilesPanelBody
				sessionId={sessionId}
				cwd={cwd}
				path={path}
				file={file}
				treeVisible={treeVisible}
			/>
		</Box>
	);
}
