import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import type { OpenFile } from "../../../../../../../useOpenFile";

export function FilesConflictDialog({
	buffer,
}: {
	buffer: OpenFile["buffer"];
}) {
	return (
		<Dialog open onClose={buffer.cancelConflict} maxWidth="xs" fullWidth>
			<DialogTitle>This file changed on disk</DialogTitle>
			<DialogContent>
				<DialogContentText>
					It changed after you opened it. Overwrite replaces that version with
					yours. Reload discards your edits.
				</DialogContentText>
			</DialogContent>
			<DialogActions>
				<Button onClick={buffer.cancelConflict}>Cancel</Button>
				<Button variant="outlined" onClick={buffer.reload}>
					Reload from disk
				</Button>
				<Button variant="contained" color="error" onClick={buffer.overwrite}>
					Overwrite
				</Button>
			</DialogActions>
		</Dialog>
	);
}
