import type { AskQuestion } from "../../../shared/askQuestionInputSchema";
import type { PreviewOutcome } from "../../../shared/PreviewOutcome";
import { requestPreviewDecision } from "../../../shared/requestPreviewDecision";

/** Opens the question in the session's preview pane. Aborting closes it there. */
export function askPiQuestion(
	sessionId: string,
	dialogId: string,
	question: AskQuestion,
	signal: AbortSignal,
): Promise<PreviewOutcome> {
	return requestPreviewDecision(
		{
			sessionId,
			requestId: dialogId,
			title: "pi is asking a question",
			body: JSON.stringify({ questions: [question] }),
			prNumber: null,
			kind: "question",
		},
		// why: a key of its own stops this question replacing one that is still open
		{ signal, previewKey: `pi-dialog ${dialogId}`, quiet: true },
	);
}
