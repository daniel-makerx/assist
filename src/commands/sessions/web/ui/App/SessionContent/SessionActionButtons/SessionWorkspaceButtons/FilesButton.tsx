import { ActionButton } from "../../../ActionButton";
import { OutlineIcon } from "../../../../designSystem/OutlineIcon";
import { toggleFilesPanel } from "../../../toggleFilesPanel";
import { useFilesPanel } from "../../../useFilesPanel";

export function FilesButton({ sessionId }: { sessionId: string }) {
	const { open } = useFilesPanel(sessionId);

	return (
		<ActionButton
			label="Files"
			title={open ? "Close files" : "Open files"}
			pressed={open}
			shortcut="toggleFiles"
			icon={
				<OutlineIcon sx={{ fontSize: 14 }}>
					<path d="M4 2h5l3 3v9H4zM9 2v3h3" />
				</OutlineIcon>
			}
			onClick={(e) => {
				e.stopPropagation();
				toggleFilesPanel(sessionId);
			}}
		/>
	);
}
