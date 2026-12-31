import { decidePiDialog } from "./decidePiDialog";
import { cancelledDialog, type SettledDialog } from "./piDialogReply";
import type { PiRecord } from "./piRecord";

/** Opens the dialog in the preview pane and settles it once, on the first of an answer, a cancellation or pi's own timeout. Returns its cancel. */
export function openPiDialog(
	record: PiRecord,
	sessionId: string | undefined,
	onSettled: (settled: SettledDialog) => void,
): (reason: string) => void {
	const pane = new AbortController();
	let timer: NodeJS.Timeout | undefined;
	let done = false;
	const settle = (settled: SettledDialog) => {
		if (done) return;
		done = true;
		clearTimeout(timer);
		onSettled(settled);
		pane.abort();
	};
	const cancel = (reason: string) => settle(cancelledDialog(reason));
	/* why: pi stops waiting at its own timeout without saying so, which would
	 * leave a question in the pane that no longer decides anything. */
	if (typeof record.timeout === "number" && record.timeout > 0)
		timer = setTimeout(() => cancel("pi stopped waiting"), record.timeout);
	void decidePiDialog(record, sessionId, pane.signal).then(settle);
	return cancel;
}
