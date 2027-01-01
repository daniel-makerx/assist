import { useEffect, useState } from "react";
import type { FolderEntries } from "../../../../../../../../../folderEntries";
import { apiFetch } from "../../../../../../../../apiFetch";
import { reportCaughtError } from "../../../../../../../../clientFailures/reportCaughtError";
import { useApiNode } from "../../../../../../../../useApiNode";
import { withNode } from "../../../../../../../../withNode";

type FolderState =
	| { status: "loading" }
	| { status: "error" }
	| ({ status: "ready" } & FolderEntries);

async function fetchFolderEntries(
	cwd: string,
	folder: string,
	node?: string,
): Promise<FolderState> {
	try {
		const query = new URLSearchParams({ cwd, folder });
		const res = await apiFetch(withNode(`/api/files/folder?${query}`, node));
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		return { status: "ready", ...(await res.json()) };
	} catch (error) {
		reportCaughtError(error, "folder listing");
		return { status: "error" };
	}
}

export function useFolderEntries(cwd: string, folder: string): FolderState {
	const [state, setState] = useState<FolderState>({ status: "loading" });
	const node = useApiNode();

	useEffect(() => {
		let cancelled = false;
		void fetchFolderEntries(cwd, folder, node).then((next) => {
			if (!cancelled) setState(next);
		});
		return () => {
			cancelled = true;
		};
	}, [cwd, folder, node]);

	return state;
}
