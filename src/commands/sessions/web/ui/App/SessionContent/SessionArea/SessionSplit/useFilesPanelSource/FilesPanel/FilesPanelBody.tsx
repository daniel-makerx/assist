import Box from "@mui/material/Box";
import type { OpenFile } from "../../../../../useOpenFile";
import { FilesPanelFile } from "./FilesPanelFile";
import { FilesPanelMessage } from "./FilesPanelMessage";
import { FilesTree } from "./FilesTree";

const bodySx = { flex: 1, minHeight: 0, display: "flex" } as const;

export function FilesPanelBody({
	sessionId,
	cwd,
	path,
	file,
	treeVisible,
}: {
	sessionId: string;
	cwd: string;
	path: string | null;
	file: OpenFile | undefined;
	treeVisible: boolean;
}) {
	return (
		<Box sx={bodySx}>
			{treeVisible && <FilesTree sessionId={sessionId} cwd={cwd} />}
			{path === null ? (
				<FilesPanelMessage>Select a file to view it.</FilesPanelMessage>
			) : (
				<FilesPanelFile key={path} cwd={cwd} path={path} file={file} />
			)}
		</Box>
	);
}
