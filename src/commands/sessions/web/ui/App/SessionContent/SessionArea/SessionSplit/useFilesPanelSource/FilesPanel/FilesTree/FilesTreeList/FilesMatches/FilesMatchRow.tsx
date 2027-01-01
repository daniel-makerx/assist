import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import {
	diffFileTreeActiveRowSx,
	diffFileTreeNameSx,
	diffFileTreeRowSx,
} from "../../../../../../../../DiffContent/DiffViewBody/DiffFileTree/diffFileTreeRowSx";
import { slateTreeSx } from "../../../../../../../../DiffContent/DiffViewBody/DiffFileTree/slateTreeSx";

const stackedSx = {
	flexDirection: "column",
	alignItems: "stretch",
	gap: 0,
	px: 0.75,
	textAlign: "left",
} as const;

/** A match with its folder below the name, as the same name can be in several folders. */
export function FilesMatchRow({
	path,
	active,
	onSelect,
}: {
	path: string;
	active: boolean;
	onSelect: (path: string) => void;
}) {
	const cut = path.lastIndexOf("/");

	return (
		<Box sx={[active && diffFileTreeActiveRowSx, slateTreeSx(active)]}>
			<ButtonBase
				title={path}
				onClick={() => onSelect(path)}
				aria-current={active || undefined}
				sx={{ ...diffFileTreeRowSx, ...stackedSx }}
			>
				<Typography component="span" sx={diffFileTreeNameSx}>
					{path.slice(cut + 1)}
				</Typography>
				{cut !== -1 && (
					<Typography
						component="span"
						variant="caption"
						color="text.secondary"
						noWrap
					>
						{path.slice(0, cut)}
					</Typography>
				)}
			</ButtonBase>
		</Box>
	);
}
