import Typography from "@mui/material/Typography";

export function FilesTreeNote({
	status,
	indent,
}: {
	status: "loading" | "error";
	indent: string;
}) {
	return (
		<Typography
			variant="caption"
			component="p"
			color="text.secondary"
			sx={{ pl: indent, py: 0.5 }}
		>
			{status === "loading" ? "Loading…" : "Couldn't list this folder."}
		</Typography>
	);
}
