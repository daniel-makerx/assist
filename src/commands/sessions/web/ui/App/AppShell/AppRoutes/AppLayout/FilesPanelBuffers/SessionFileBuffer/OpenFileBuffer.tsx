import { useLayoutEffect } from "react";
import { ErrorSnackbar } from "../../../../../../ErrorSnackbar";
import { useFileContent } from "../../../../../useFileContent";
import { forgetOpenFile, publishOpenFile } from "../../../../../useOpenFile";
import { useFileBuffer } from "../../../NodeScopedFileView/FileView/useFileViewState/useFileBuffer";
import { DiscardEditsPrompt } from "./OpenFileBuffer/DiscardEditsPrompt";
import { useLeavePageWarning } from "./OpenFileBuffer/useLeavePageWarning";

export function OpenFileBuffer({
	sessionId,
	cwd,
	path,
}: {
	sessionId: string;
	cwd: string;
	path: string;
}) {
	const state = useFileContent(cwd, path);
	const buffer = useFileBuffer(cwd, path, state);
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
