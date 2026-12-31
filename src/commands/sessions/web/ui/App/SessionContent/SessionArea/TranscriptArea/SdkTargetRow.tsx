import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useId, useState } from "react";
import { SdkTailDots } from "./SdkTailDots";
import { SdkTargetLine, type SdkTargetLineProps } from "./SdkTargetLine";
import { sdkTargetSx } from "./sdkTargetSx";
import { DisclosureChevron } from "./TranscriptPane/TranscriptRow/DisclosureChevron";

export function SdkTargetRow(line: SdkTargetLineProps) {
	const [open, setOpen] = useState(false);
	const fullId = useId();
	return (
		<>
			<Box role="status" aria-live="polite">
				<ButtonBase
					title={line.target}
					aria-expanded={open}
					aria-controls={open ? fullId : undefined}
					onClick={() => setOpen(!open)}
					sx={sdkTargetSx.button}
				>
					<SdkTailDots />
					<SdkTargetLine {...line} />
					<DisclosureChevron open={open} />
				</ButtonBase>
			</Box>
			{open && (
				<Box component="pre" id={fullId} tabIndex={0} sx={sdkTargetSx.full}>
					{line.target}
				</Box>
			)}
		</>
	);
}
