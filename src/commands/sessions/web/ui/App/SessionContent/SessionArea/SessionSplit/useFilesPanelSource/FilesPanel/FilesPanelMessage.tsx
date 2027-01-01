import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

export function FilesPanelMessage({ children }: { children: ReactNode }) {
	return (
		<Typography
			variant="body2"
			color="text.secondary"
			align="center"
			role="status"
			sx={{ flex: 1, minWidth: 0, px: 2, py: 6 }}
		>
			{children}
		</Typography>
	);
}
