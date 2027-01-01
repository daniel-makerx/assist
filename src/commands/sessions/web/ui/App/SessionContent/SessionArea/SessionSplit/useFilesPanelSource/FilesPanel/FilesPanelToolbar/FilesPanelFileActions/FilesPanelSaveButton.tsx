import Button from "@mui/material/Button";
import { useSaveHotkey } from "../../../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/useFileViewState/useSaveHotkey";
import { formatChord } from "../../../../../../../formatChord";
import type { OpenFile } from "../../../../../../../useOpenFile";
import { useShortcut } from "../../../../../../../useShortcut";

export function FilesPanelSaveButton({
	buffer,
}: {
	buffer: OpenFile["buffer"];
}) {
	const { chords } = useShortcut("save");
	useSaveHotkey(buffer.save);

	return (
		<Button
			size="small"
			variant="outlined"
			onClick={buffer.save}
			disabled={buffer.busy || !buffer.dirty}
			title={`Save (${formatChord(chords[0])})`}
			sx={{ flexShrink: 0 }}
		>
			Save
		</Button>
	);
}
