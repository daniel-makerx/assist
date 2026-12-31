import { askPiQuestion } from "./askPiQuestion";
import { piDialogQuestion } from "./piDialogQuestion";
import {
	cancelledDialog,
	piDialogReply,
	type SettledDialog,
} from "./piDialogReply";
import type { PiRecord } from "./piRecord";

/** Asks the user in the preview pane. Never rejects: whatever goes wrong cancels the dialog. */
export async function decidePiDialog(
	record: PiRecord,
	sessionId: string | undefined,
	signal: AbortSignal,
): Promise<SettledDialog> {
	const question = piDialogQuestion(record);
	if (!sessionId || !question)
		return cancelledDialog("the preview pane cannot show it");
	try {
		const id = String(record.id);
		const outcome = await askPiQuestion(sessionId, id, question, signal);
		return piDialogReply(record.method, question, outcome);
	} catch (error) {
		return cancelledDialog(
			error instanceof Error ? error.message : String(error),
		);
	}
}
