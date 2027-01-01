import Box from "@mui/material/Box";
import { changeFilesPanel } from "../../../../../../changeFilesPanel";
import {
	updateFilesPanel,
	useFilesPanel,
} from "../../../../../../useFilesPanel";
import { FilesMatches } from "./FilesTreeList/FilesMatches";
import { FilesTreeFolder } from "./FilesTreeFolder";

const listSx = {
	flex: 1,
	minHeight: 0,
	overflow: "auto",
	pb: 1,
	px: 0.75,
} as const;

/** The folder tree, or the matching files while there is a filter. */
export function FilesTreeList({
	sessionId,
	cwd,
}: {
	sessionId: string;
	cwd: string;
}) {
	const { path, expanded, filter } = useFilesPanel(sessionId);
	const query = filter.trim();

	const onToggleFolder = (folder: string) =>
		updateFilesPanel(sessionId, {
			expanded: expanded.includes(folder)
				? expanded.filter((open) => open !== folder)
				: [...expanded, folder],
		});

	const files = {
		cwd,
		activePath: path,
		onSelectFile: (next: string) => {
			if (next !== path) changeFilesPanel(sessionId, { path: next });
		},
	};

	return (
		<Box component="nav" aria-label="Worktree files" sx={listSx}>
			{query ? (
				<FilesMatches {...files} filter={query} />
			) : (
				<FilesTreeFolder
					{...files}
					folder=""
					depth={0}
					expanded={expanded}
					onToggleFolder={onToggleFolder}
				/>
			)}
		</Box>
	);
}
