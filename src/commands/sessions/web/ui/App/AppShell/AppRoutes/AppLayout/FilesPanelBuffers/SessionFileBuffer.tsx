import { useFilesPanel } from "../../../../useFilesPanel";
import { OpenFileBuffer } from "./SessionFileBuffer/OpenFileBuffer";

export function SessionFileBuffer({
	sessionId,
	cwd,
}: {
	sessionId: string;
	cwd: string;
}) {
	const { open, path } = useFilesPanel(sessionId);
	if (!open || path === null) return null;
	return (
		<OpenFileBuffer key={path} sessionId={sessionId} cwd={cwd} path={path} />
	);
}
