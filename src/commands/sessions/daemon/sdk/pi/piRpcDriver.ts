import { randomUUID } from "node:crypto";
import type { DrivenSessionDriver } from "../DrivenSessionDriver";
import { bindPiConversation } from "./bindPiConversation";
import { createPiDialogs } from "./createPiDialogs";
import { createPiModelReporter } from "./createPiModelReporter";
import { createPiRpc } from "./createPiRpc";
import { createPiTurns } from "./createPiTurns";
import { createTurnEventQueue } from "./createTurnEventQueue";
import { logPiProblem } from "./logPiProblem";
import { piEventTurnEvents } from "./piEventTurnEvents";
import { startPiChild } from "./startPiChild";
import { stopPiChild } from "./stopPiChild";
import { watchPiExit } from "./watchPiExit";

export const piRpcDriver: DrivenSessionDriver = {
	harness: "pi",
	start: (context) => {
		const { opts, label, abort, control, input } = context;
		const child = startPiChild(context, opts.conversationId ?? randomUUID());
		control.attach(child);
		const queue = createTurnEventQueue();
		const modelEvents = createPiModelReporter();
		const rpc = createPiRpc(child, label, (record) => {
			turns.observe(record);
			dialogs.observe(record);
			logPiProblem(record, label);
			queue.push(...piEventTurnEvents(record), ...modelEvents(record));
		});
		const dialogs = createPiDialogs(label, opts.sessionId, rpc.write);
		const turns = createPiTurns(label, rpc.request, queue.push);
		watchPiExit(child, label, (error) => {
			dialogs.end("pi has exited");
			rpc.close(error ?? new Error("pi has exited"));
			queue.end(error);
		});
		abort.signal.addEventListener("abort", () => {
			dialogs.end("the session ended");
			stopPiChild(child, label);
		});
		void bindPiConversation(label, rpc.request, queue.push);
		void turns.sendAll(input);
		return {
			events: queue.events,
			interrupt: () => {
				/* why: the abort goes first, so pi stops the turn instead of
				 * acting on the cancelled dialog. */
				const interrupted = turns.interrupt();
				dialogs.cancelAll("the turn was interrupted");
				return interrupted;
			},
		};
	},
};
