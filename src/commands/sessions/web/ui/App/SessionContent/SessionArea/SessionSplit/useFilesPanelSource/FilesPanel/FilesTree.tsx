import Box from "@mui/material/Box";
import type { Theme } from "@mui/material/styles";
import { changeFilesPanel } from "../../../../../changeFilesPanel";
import { updateFilesPanel, useFilesPanel } from "../../../../../useFilesPanel";
import { FilesTreeFolder } from "./FilesTree/FilesTreeFolder";

const treeSx = {
	width: 208,
	flexShrink: 0,
	overflow: "auto",
	py: 1,
	px: 0.75,
	borderRight: 1,
	borderColor: (t: Theme) => t.tokens.color.lineSoft,
} as const;

export function FilesTree({
	sessionId,
	cwd,
}: {
	sessionId: string;
	cwd: string;
}) {
	const { path, expanded } = useFilesPanel(sessionId);

	const onToggleFolder = (folder: string) =>
		updateFilesPanel(sessionId, {
			expanded: expanded.includes(folder)
				? expanded.filter((open) => open !== folder)
				: [...expanded, folder],
		});

	return (
		<Box component="nav" aria-label="Worktree files" sx={treeSx}>
			<FilesTreeFolder
				cwd={cwd}
				folder=""
				depth={0}
				expanded={expanded}
				activePath={path}
				onToggleFolder={onToggleFolder}
				onSelectFile={(next) => {
					if (next !== path) changeFilesPanel(sessionId, { path: next });
				}}
			/>
		</Box>
	);
}
