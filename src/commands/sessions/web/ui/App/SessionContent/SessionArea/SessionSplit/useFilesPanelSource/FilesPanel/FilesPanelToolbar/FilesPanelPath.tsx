import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { FileTypeIcon } from "../../../../../../FileTypeIcon";

const rowSx = {
	flex: 1,
	minWidth: 0,
	display: "flex",
	alignItems: "center",
	gap: 0.75,
} as const;

const unsavedSx = {
	width: 7,
	height: 7,
	flexShrink: 0,
	borderRadius: "50%",
	bgcolor: "primary.main",
} as const;

export function FilesPanelPath({
	path,
	dirty,
}: {
	path: string | null;
	dirty: boolean;
}) {
	if (path === null) return <Box sx={rowSx} />;
	const cut = path.lastIndexOf("/") + 1;

	return (
		<Box sx={rowSx}>
			<FileTypeIcon path={path} />
			<Typography
				noWrap
				title={path}
				color="text.secondary"
				sx={{ fontFamily: "fontFamilyMono", fontSize: 12 }}
			>
				{path.slice(0, cut)}
				<Box component="span" sx={{ color: "text.primary" }}>
					{path.slice(cut)}
				</Box>
			</Typography>
			{dirty && (
				<Box
					component="span"
					role="img"
					aria-label="Unsaved changes"
					title="Unsaved changes"
					sx={unsavedSx}
				/>
			)}
		</Box>
	);
}
