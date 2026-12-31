import type { Theme } from "@mui/material/styles";
import { touchTarget } from "../../../../designSystem/touchTarget";
import { sessionTextSize } from "../../../sessionTextSize";

const focusRing = {
	outline: 2,
	outlineColor: "primary.main",
	outlineOffset: -2,
} as const;

const ellipsis = {
	minWidth: 0,
	overflow: "hidden",
	textOverflow: "ellipsis",
} as const;

export const sdkTargetSx = {
	button: {
		display: "flex",
		alignItems: "center",
		justifyContent: "flex-start",
		gap: 1.25,
		width: "100%",
		minHeight: touchTarget,
		py: 0.75,
		px: 1,
		borderRadius: (t: Theme) => `${t.tokens.radius.sm}px`,
		fontFamily: "inherit",
		fontSize: sessionTextSize(13),
		lineHeight: "inherit",
		color: "text.secondary",
		textAlign: "left",
		"&:hover": { bgcolor: "action.hover" },
		"&.Mui-focusVisible": focusRing,
	},
	line: { display: "flex", minWidth: 0, whiteSpace: "pre" },
	fixed: { flex: "none" },
	target: { ...ellipsis, fontFamily: "fontFamilyMono" },
	process: {
		display: "flex",
		minWidth: 0,
		overflow: "hidden",
		"& > span:first-of-type": ellipsis,
	},
	full: {
		m: 0,
		ml: 4,
		my: 0.5,
		maxHeight: (t: Theme) => t.tokens.density.resultMaxHeight,
		overflow: "auto",
		fontFamily: "fontFamilyMono",
		fontSize: sessionTextSize(13),
		lineHeight: 1.5,
		color: "text.secondary",
		whiteSpace: "pre-wrap",
		overflowWrap: "anywhere",
		"&:focus-visible": focusRing,
	},
} as const;
