import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { SDK_TAIL_SEPARATOR } from "./SdkTailDetail";
import { sdkTargetSx } from "./sdkTargetSx";

export type SdkTargetLineProps = {
	step: string;
	target: string;
	suffix?: string;
	process?: ReactNode;
};

export function SdkTargetLine({
	step,
	target,
	suffix,
	process,
}: SdkTargetLineProps) {
	return (
		<Box component="span" sx={sdkTargetSx.line}>
			<Box component="span" sx={sdkTargetSx.fixed}>
				{`${step} `}
			</Box>
			<Box component="span" sx={sdkTargetSx.target}>
				{target.replace(/\s+/g, " ")}
			</Box>
			{suffix && (
				<Box component="span" sx={sdkTargetSx.fixed}>
					{`${SDK_TAIL_SEPARATOR}${suffix}`}
				</Box>
			)}
			{process && (
				<Box component="span" sx={sdkTargetSx.process}>
					{process}
				</Box>
			)}
		</Box>
	);
}
