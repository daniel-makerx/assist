import { useState } from "react";
import { useApiNode } from "../../../../../../../useApiNode";
import { fetchFileMtime } from "../../../../../../fetchFileMtime";
import { useLoadedFile } from "../../../../NodeScopedFileView/FileView/useFileViewState/useFileBuffer/useLoadedFile";
import { loadedMtime } from "./usePanelFile/loadedMtime";
import { savePanelFile } from "./usePanelFile/savePanelFile";
import { useExclusiveTask } from "./usePanelFile/useExclusiveTask";
import { useReloadableFile } from "./usePanelFile/useReloadableFile";

/** The file page's buffer, plus reloading and overwriting a file that changed on disk. */
export function usePanelFile(cwd: string, path: string) {
	const node = useApiNode();
	const { state, reload } = useReloadableFile(cwd, path);
	const { saved, setSaved, value, setValue } = useLoadedFile(state);
	const { busy, error, clearError, run } = useExclusiveTask();
	const [conflict, setConflict] = useState(false);
	const dirty = state.status === "ready" && value !== saved.content;

	const start = (task: () => Promise<void>) => {
		setConflict(false);
		void run(task);
	};

	const write = async (mtimeMs: number) => {
		const target = { cwd, path, node };
		const result = await savePanelFile(target, { content: value, mtimeMs });
		if (result === "stale") {
			setConflict(true);
			return;
		}
		setSaved(result);
		setValue(result.content);
	};

	const overwrite = async () => {
		const mtimeMs = await fetchFileMtime(cwd, path, node);
		if (mtimeMs === null)
			throw new Error("This file was deleted, so it can't be overwritten");
		await write(mtimeMs);
	};

	return {
		state,
		buffer: {
			value,
			setValue,
			dirty,
			busy,
			conflict,
			error,
			mtimeMs: loadedMtime(state, saved),
			save: () => {
				if (dirty) start(() => write(saved.mtimeMs));
			},
			overwrite: () => start(overwrite),
			reload: () => start(reload),
			cancelConflict: () => setConflict(false),
			clearError,
		},
	};
}
