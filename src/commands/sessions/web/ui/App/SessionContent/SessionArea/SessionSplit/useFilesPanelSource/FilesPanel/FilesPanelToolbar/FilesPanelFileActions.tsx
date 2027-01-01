import type { OpenFile } from "../../../../../../useOpenFile";
import { FilesConflictDialog } from "./FilesPanelFileActions/FilesConflictDialog";
import { FilesPanelSaveButton } from "./FilesPanelFileActions/FilesPanelSaveButton";
import { FilesPanelStaleButton } from "./FilesPanelFileActions/FilesPanelStaleButton";

export function FilesPanelFileActions({
	sessionId,
	cwd,
	file: { path, buffer },
}: {
	sessionId: string;
	cwd: string;
	file: OpenFile;
}) {
	return (
		<>
			<FilesPanelStaleButton
				key={path}
				sessionId={sessionId}
				cwd={cwd}
				path={path}
				buffer={buffer}
			/>
			<FilesPanelSaveButton buffer={buffer} />
			{buffer.conflict && <FilesConflictDialog buffer={buffer} />}
		</>
	);
}
