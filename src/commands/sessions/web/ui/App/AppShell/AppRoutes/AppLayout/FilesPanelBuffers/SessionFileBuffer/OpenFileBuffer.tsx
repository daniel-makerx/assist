import { useLayoutEffect } from "react";
import { ErrorSnackbar } from "../../../../../../ErrorSnackbar";
import { forgetOpenFile, publishOpenFile } from "../../../../../useOpenFile";
import { DiscardEditsPrompt } from "./OpenFileBuffer/DiscardEditsPrompt";
import { useLeavePageWarning } from "./OpenFileBuffer/useLeavePageWarning";
import { usePanelFile } from "./OpenFileBuffer/usePanelFile";

export function OpenFileBuffer({
	sessionId,
	cwd,
	path,
}: {
	sessionId: string;
	cwd: string;
	path: string;
}) {
	const { state, buffer } = usePanelFile(cwd, path);
	useLeavePageWarning(buffer.dirty);

	// why: the editor must get each keystroke back before the next one, or it resets to the older text
	useLayoutEffect(() => {
		publishOpenFile(sessionId, { path, state, buffer });
	});
	useLayoutEffect(() => () => forgetOpenFile(sessionId), [sessionId]);

	return (
		<>
			<DiscardEditsPrompt sessionId={sessionId} />
			<ErrorSnackbar error={buffer.error} onClose={buffer.clearError} />
		</>
	);
}
