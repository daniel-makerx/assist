import { daemonLog } from "../../daemonLog";
import { quoteForLog } from "../createSdkMessageQueue";
import type { PiRpc } from "./createPiRpc";
import { openPiDialog } from "./openPiDialog";
import type { PiRecord } from "./piRecord";

const DIALOGS = new Set(["select", "confirm", "input", "editor"]);

/** Puts pi's dialogs to the user in the session's preview pane. pi blocks on a
 * dialog until it gets a reply, so each one gets exactly one, whatever happens. */
export function createPiDialogs(
	label: string,
	sessionId: string | undefined,
	write: PiRpc["write"],
) {
	const open = new Map<string, (reason: string) => void>();
	let ended: string | undefined;
	const cancelAll = (reason: string) => {
		for (const cancel of open.values()) cancel(reason);
	};
	return {
		observe: (record: PiRecord): void => {
			if (record.type !== "extension_ui_request") return;
			if (!DIALOGS.has(String(record.method))) return;
			const id = String(record.id);
			const name = `${label} pi ${String(record.method)} dialog ${id}`;
			daemonLog(`${name} opened: ${quoteForLog(String(record.title))}`);
			const cancel = openPiDialog(record, sessionId, ({ reply, outcome }) => {
				open.delete(id);
				daemonLog(`${name} ${outcome}`);
				write({ type: "extension_ui_response", id, ...reply });
			});
			open.set(id, cancel);
			if (ended) cancel(ended);
		},
		cancelAll,
		end: (reason: string): void => {
			ended ??= reason;
			cancelAll(reason);
		},
	};
}
