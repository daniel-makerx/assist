import Box from "@mui/material/Box";
import { useRef } from "react";
import { MonacoEditor } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/FileViewBody/MonacoEditor";
import { monacoLanguageForPath } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/FileViewBody/monacoLanguageForPath";
import { fileViewMessage } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/fileViewMessage";
import type { OpenFile } from "../../../../../useOpenFile";
import { FilesPanelMessage } from "./FilesPanelMessage";

export function FilesPanelFile({
	cwd,
	path,
	file,
}: {
	cwd: string;
	path: string;
	file: OpenFile | undefined;
}) {
	// why: the file is dropped as the panel closes, but the panel still shows while it slides out
	const last = useRef(file);
	if (file) last.current = file;
	const { state, buffer } = last.current ?? {};

	if (!state || !buffer || state.status === "loading")
		return <FilesPanelMessage>Loading…</FilesPanelMessage>;
	if (state.status !== "ready")
		return (
			<FilesPanelMessage>
				{fileViewMessage(state.status, path, cwd)}
			</FilesPanelMessage>
		);

	return (
		<Box sx={{ flex: 1, minWidth: 0 }}>
			<MonacoEditor
				value={buffer.value}
				language={monacoLanguageForPath(path)}
				height="100%"
				// why: a finished save or reload replaces the text, losing anything typed meanwhile
				readOnly={buffer.busy}
				onChange={buffer.setValue}
			/>
		</Box>
	);
}
