import Box from "@mui/material/Box";
import type { Theme } from "@mui/material/styles";
import { FilterInput } from "../../../../../../FilterInput";
import { updateFilesPanel, useFilesPanel } from "../../../../../useFilesPanel";
import { FilesTreeList } from "./FilesTree/FilesTreeList";

const columnSx = {
	width: 208,
	flexShrink: 0,
	display: "flex",
	flexDirection: "column",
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
	const { filter } = useFilesPanel(sessionId);

	const setFilter = (next: string) =>
		updateFilesPanel(sessionId, { filter: next });

	return (
		<Box sx={columnSx}>
			<FilterInput
				value={filter}
				onChange={setFilter}
				onKeyDown={(event) => {
					if (event.key === "Escape") setFilter("");
				}}
				placeholder="Filter files by name"
			/>
			<FilesTreeList sessionId={sessionId} cwd={cwd} />
		</Box>
	);
}
