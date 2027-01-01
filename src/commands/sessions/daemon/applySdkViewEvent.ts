import type { SdkSessionEvent } from "../../../shared/harnessAdapters/types";
import type { Session } from "./createSession";
import { applySdkQueued } from "./applySdkQueued";
import { applySdkTaskList } from "./applySdkTaskList";
import { daemonLog } from "./daemonLog";
import { sdkActivityLogText } from "./sdkActivityLogText";

export function applySdkViewEvent(
	session: Session,
	event: Exclude<SdkSessionEvent, { kind: "status" | "conversation" }>,
): void {
	if (event.kind === "activity") {
		session.sdkActivity = event.text ?? undefined;
		daemonLog(
			`session ${session.id} sdk activity: ${sdkActivityLogText(event.text)}`,
		);
	} else if (event.kind === "elapsed") {
		session.sdkActivityStartedAt =
			event.seconds === null ? undefined : Date.now() - event.seconds * 1000;
	} else if (event.kind === "process") {
		session.sdkProcess = event.process ?? undefined;
	} else if (event.kind === "queued") {
		applySdkQueued(session, event);
	} else if (event.kind === "pending" || event.kind === "background") {
		applySdkTaskList(session, event);
	} else if (event.kind === "workflow") {
		session.sdkWorkflow = event.workflow ?? undefined;
	} else if (event.kind === "suggestion") {
		session.sdkPromptSuggestion = event.text ?? undefined;
	} else if (event.kind === "model") {
		session.reportedModel = event.model;
		daemonLog(`session ${session.id} sdk model: ${event.model}`);
	} else if (event.kind === "resumed") {
		session.sdkResuming = undefined;
		daemonLog(`session ${session.id} sdk resumed: composer unlocked`);
	} else {
		session.sdkInterrupting = event.pending || undefined;
		daemonLog(
			`session ${session.id} sdk interrupt ${event.pending ? "pending" : "landed"}`,
		);
	}
}
