import { z } from "zod";
import {
	type AskQuestion,
	askQuestionInputSchema,
} from "../../../shared/askQuestionInputSchema";
import type { PiRecord } from "./piRecord";

export const CONFIRM_YES = "Yes";
const CONFIRM_NO = "No";

const PARAGRAPH = "\n\n";

const dialogSchema = z.discriminatedUnion("method", [
	z.object({
		method: z.literal("select"),
		title: z.string(),
		options: z.array(z.string()),
	}),
	z.object({
		method: z.literal("confirm"),
		title: z.string(),
		message: z.string().optional(),
	}),
]);

type Wording = Pick<AskQuestion, "question" | "context"> & { detail?: string };

/* why: the pane collapses line breaks in a question and reads its context as
 * markdown, so a command in the middle of a title is moved to an option's
 * preview, which shows it exactly as pi would run it. */
function wordingOf(title: string): Wording {
	const [first, ...rest] = title.trim().split(PARAGRAPH);
	const last = rest.at(-1);
	if (rest.length < 2 || !last || last.includes("\n")) {
		const [question, ...lines] = title.trim().split("\n");
		return { question, detail: lines.join("\n").trim() };
	}
	return {
		context: first,
		question: last,
		detail: rest.slice(0, -1).join(PARAGRAPH).trim(),
	};
}

/** The dialog as one preview-pane question, or undefined when the pane's form cannot hold it. */
export function piDialogQuestion(record: PiRecord): AskQuestion | undefined {
	const dialog = dialogSchema.safeParse(record).data;
	if (!dialog) return undefined;
	const { detail, ...wording }: Wording =
		dialog.method === "select"
			? wordingOf(dialog.title)
			: { question: dialog.title.trim(), detail: dialog.message };
	const labels =
		dialog.method === "select" ? dialog.options : [CONFIRM_YES, CONFIRM_NO];
	return askQuestionInputSchema.safeParse({
		questions: [
			{
				...wording,
				header: "pi",
				multiSelect: false,
				options: labels.map((label, i) => ({
					label,
					description: "",
					...(i === 0 && detail && { preview: detail }),
				})),
			},
		],
	}).data?.questions[0];
}
