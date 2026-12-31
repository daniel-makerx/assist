import { randomUUID } from "node:crypto";
import type { DrivenSessionDriver } from "../DrivenSessionDriver";
import { connectPi } from "./connectPi";
import { createTurnEventQueue } from "./createTurnEventQueue";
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
		const { turns, dialogs, bind, close } = connectPi(
			child,
			context,
			queue.push,
		);
		watchPiExit(child, label, (error) => {
			dialogs.end("pi has exited");
			close(error ?? new Error("pi has exited"));
			queue.end(error);
		});
		abort.signal.addEventListener("abort", () => {
			dialogs.end("the session ended");
			stopPiChild(child, label);
		});
		void bind();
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
