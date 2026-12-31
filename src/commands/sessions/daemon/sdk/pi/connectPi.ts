import type { ChildProcessWithoutNullStreams } from "node:child_process";
import type { DrivenSessionContext } from "../DrivenSessionDriver";
import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import { createPiContextReporter } from "./createPiContextReporter";
import { createPiConversation } from "./createPiConversation";
import { createPiDialogs } from "./createPiDialogs";
import { createPiModelReporter } from "./createPiModelReporter";
import { createPiRpc } from "./createPiRpc";
import { createPiTurns } from "./createPiTurns";
import { logPiProblem } from "./logPiProblem";
import { piEventTurnEvents } from "./piEventTurnEvents";

/** Routes the records pi writes to the parts of the driver that follow them. */
export function connectPi(
	child: ChildProcessWithoutNullStreams,
	{ opts, label, control }: DrivenSessionContext,
	push: (...events: DrivenTurnEvent[]) => void,
) {
	const modelEvents = createPiModelReporter();
	const { request, write, close } = createPiRpc(child, label, (record) => {
		turns.observe(record);
		dialogs.observe(record);
		contextUsage.observe(record);
		logPiProblem(record, label);
		push(...piEventTurnEvents(record), ...modelEvents(record));
	});
	const dialogs = createPiDialogs(label, opts.sessionId, write);
	const contextUsage = createPiContextReporter(label, opts.sessionId, request);
	const conversation = createPiConversation(
		label,
		request,
		push,
		control.emit,
		contextUsage.report,
	);
	const turns = createPiTurns(label, request, push, conversation.clear);
	return { turns, dialogs, bind: conversation.bind, close };
}
