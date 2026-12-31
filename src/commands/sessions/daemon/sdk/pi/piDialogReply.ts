import type { AskQuestion } from "../../../shared/askQuestionInputSchema";
import type { PreviewOutcome } from "../../../shared/PreviewOutcome";
import { CONFIRM_YES } from "./piDialogQuestion";

type PiDialogReply =
	| { value: string }
	| { confirmed: boolean }
	| { cancelled: true };

export type SettledDialog = { reply: PiDialogReply; outcome: string };

export function cancelledDialog(reason: string): SettledDialog {
	return { reply: { cancelled: true }, outcome: `cancelled: ${reason}` };
}

export function piDialogReply(
	method: unknown,
	{ question, options }: AskQuestion,
	outcome: PreviewOutcome,
): SettledDialog {
	if (typeof outcome !== "object" || !("decision" in outcome))
		return cancelledDialog("the question was replaced");
	if (outcome.decision === "reject")
		return cancelledDialog(outcome.reason ?? "closed without an answer");
	/* why: autopilot takes the first option when none is recommended, which on a
	 * permission question would run a command that nobody has looked at. */
	if (outcome.autopilot)
		return cancelledDialog("autopilot does not answer pi's dialogs");
	const answer = outcome.answers?.[question];
	if (!options.some(({ label }) => label === answer) || answer === undefined)
		return cancelledDialog("the answer is not one of the options");
	return {
		reply:
			method === "confirm"
				? { confirmed: answer === CONFIRM_YES }
				: { value: answer },
		outcome: `answered: ${answer}`,
	};
}
