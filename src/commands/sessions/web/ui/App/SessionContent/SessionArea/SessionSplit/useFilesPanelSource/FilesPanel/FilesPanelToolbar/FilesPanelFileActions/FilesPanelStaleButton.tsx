import RefreshIcon from "@mui/icons-material/Refresh";
import Button from "@mui/material/Button";
import { ConfirmDialog } from "../../../../../../../../../../../backlog/web/ui/components/ConfirmDialog";
import { useShiftSkipConfirm } from "../../../../../../../../useShiftSkipConfirm";
import type { OpenFile } from "../../../../../../../useOpenFile";
import { useChangedOnDisk } from "./FilesPanelStaleButton/useChangedOnDisk";

const TITLE = "This file changed on disk. Click to reload it.";

export function FilesPanelStaleButton({
	sessionId,
	cwd,
	path,
	buffer,
}: {
	sessionId: string;
	cwd: string;
	path: string;
	buffer: OpenFile["buffer"];
}) {
	const changed = useChangedOnDisk(sessionId, cwd, path, buffer.mtimeMs);
	const { confirming, close, triggerHandlers, withHint } = useShiftSkipConfirm(
		buffer.reload,
		{ needsConfirm: buffer.dirty },
	);
	// why: a save changes the disk before its new time gets back here
	if (!changed || buffer.busy) return null;

	return (
		<>
			<Button
				size="small"
				variant="tonal"
				color="warning"
				startIcon={<RefreshIcon />}
				title={buffer.dirty ? withHint(TITLE) : TITLE}
				{...triggerHandlers}
				sx={{ flexShrink: 0 }}
			>
				Changed on disk
			</Button>
			{confirming && (
				<ConfirmDialog
					title="Discard unsaved changes?"
					message="Reloading replaces your edits with the version on disk."
					confirmLabel="Discard and reload"
					onConfirm={() => {
						close();
						buffer.reload();
					}}
					onCancel={close}
				/>
			)}
		</>
	);
}
