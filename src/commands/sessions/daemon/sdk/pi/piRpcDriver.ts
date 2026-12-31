import { randomUUID } from "node:crypto";
import type { DrivenSessionDriver } from "../DrivenSessionDriver";
import { bindPiConversation } from "./bindPiConversation";
import { cancelPiDialog } from "./cancelPiDialog";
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
			cancelPiDialog(record, label, rpc.write);
			logPiProblem(record, label);
			queue.push(...piEventTurnEvents(record), ...modelEvents(record));
		});
		const turns = createPiTurns(label, rpc.request, queue.push);
		watchPiExit(child, label, (error) => {
			rpc.close(error ?? new Error("pi has exited"));
			queue.end(error);
		});
		abort.signal.addEventListener("abort", () => stopPiChild(child, label));
		void bindPiConversation(label, rpc.request, queue.push);
		void turns.sendAll(input);
		return { events: queue.events, interrupt: turns.interrupt };
	},
};
