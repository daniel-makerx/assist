import { daemonLog } from "../../daemonLog";
import { quoteForLog } from "../createSdkMessageQueue";
import type { PiRecord } from "./piRecord";
import type { PiRpc } from "./createPiRpc";

const DIALOGS = new Set(["select", "confirm", "input", "editor"]);

/* why: pi blocks on a dialog until the client replies, so an unanswered one would hang the turn. */
export function cancelPiDialog(
	record: PiRecord,
	label: string,
	write: PiRpc["write"],
): void {
	if (record.type !== "extension_ui_request") return;
	if (!DIALOGS.has(String(record.method))) return;
	daemonLog(
		`${label} pi ${String(record.method)} dialog cancelled: ${quoteForLog(String(record.title))}`,
	);
	write({ type: "extension_ui_response", id: record.id, cancelled: true });
}
