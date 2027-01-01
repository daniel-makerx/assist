import Typography from "@mui/material/Typography";
import { useFileSearch } from "../../../../../../../AppShell/AppOverlays/FilePaletteLayer/FilePalette/useFileSearch";
import { FilesMatchRow } from "./FilesMatches/FilesMatchRow";

function matchesMessage(search: ReturnType<typeof useFileSearch>) {
	if (search.loading) return "Loading…";
	return search.error ? "Couldn't search files." : "No files match.";
}

/** The best-ranked files for the filter, in one flat list. */
export function FilesMatches({
	cwd,
	filter,
	activePath,
	onSelectFile,
}: {
	cwd: string;
	filter: string;
	activePath: string | null;
	onSelectFile: (path: string) => void;
}) {
	const search = useFileSearch(cwd, filter);

	if (search.files.length === 0)
		return (
			<Typography
				variant="caption"
				component="p"
				color="text.secondary"
				role="status"
				sx={{ px: 0.75, py: 0.5 }}
			>
				{matchesMessage(search)}
			</Typography>
		);

	return search.files.map((path) => (
		<FilesMatchRow
			key={path}
			path={path}
			active={path === activePath}
			onSelect={onSelectFile}
		/>
	));
}
