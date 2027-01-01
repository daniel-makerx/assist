import Box from "@mui/material/Box";
import { MonacoEditor } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/FileViewBody/MonacoEditor";
import { monacoLanguageForPath } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/FileViewBody/monacoLanguageForPath";
import { fileViewMessage } from "../../../../../AppShell/AppRoutes/NodeScopedFileView/FileView/fileViewMessage";
import { useFileContent } from "../../../../../useFileContent";
import { FilesPanelMessage } from "./FilesPanelMessage";

export function FilesPanelFile({ cwd, path }: { cwd: string; path: string }) {
	const state = useFileContent(cwd, path);

	if (state.status === "loading")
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
				value={state.content}
				language={monacoLanguageForPath(path)}
				height="100%"
				readOnly
			/>
		</Box>
	);
}
