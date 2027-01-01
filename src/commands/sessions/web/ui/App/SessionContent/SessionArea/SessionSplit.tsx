import type { ReactNode } from "react";
import { SplitPanel } from "../../SplitPanel";
import { useRulesPanelSource } from "../../useRulesPanelSource";
import { useDiffPanelSource } from "./SessionDiffSplit/useDiffPanelSource";
import { useFilesPanelSource } from "./SessionSplit/useFilesPanelSource";
import {
	type SendPrDecision,
	useSessionPreviewSource,
} from "./SessionPreviewSplit/useSessionPreviewSource";
import type { SessionInfo } from "../../../types";

/** The selected session's one side panel: the newest of its diff, its preview, its files and Rules. */
export function SessionSplit({
	session,
	sessions,
	sendInput,
	sendPrDecision,
	children,
}: {
	session: SessionInfo | undefined;
	sessions: SessionInfo[];
	sendInput: (sessionId: string, data: string) => void;
	sendPrDecision: SendPrDecision;
	children: ReactNode;
}) {
	const sessionId = session?.id ?? null;
	const diff = useDiffPanelSource(sessionId, sessions, sendInput);
	const preview = useSessionPreviewSource(session, sendPrDecision, sendInput);
	const rules = useRulesPanelSource(sessionId);
	const files = useFilesPanelSource(session, sessions);
	return (
		<SplitPanel sources={[diff, preview, rules, files]}>{children}</SplitPanel>
	);
}
