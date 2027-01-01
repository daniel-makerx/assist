import { ConfirmDialog } from "../../../../../../../../../../backlog/web/ui/components/ConfirmDialog";
import {
	updateFilesPanel,
	useFilesPanel,
} from "../../../../../../useFilesPanel";

export function DiscardEditsPrompt({ sessionId }: { sessionId: string }) {
	const { pending } = useFilesPanel(sessionId);
	if (!pending) return null;

	return (
		<ConfirmDialog
			title="Discard unsaved changes?"
			message="This file has unsaved changes that will be lost."
			confirmLabel="Discard"
			onConfirm={() =>
				updateFilesPanel(sessionId, { ...pending, pending: undefined })
			}
			onCancel={() => updateFilesPanel(sessionId, { pending: undefined })}
		/>
	);
}
