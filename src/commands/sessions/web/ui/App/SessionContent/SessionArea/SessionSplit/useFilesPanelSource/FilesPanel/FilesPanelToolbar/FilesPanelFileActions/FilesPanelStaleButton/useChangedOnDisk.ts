import { useEffect, useState } from "react";
import { recheckWhileOpen } from "../../../../../../../../../recheckWhileOpen";
import { useApiNode } from "../../../../../../../../../useApiNode";
import { fetchFileMtime } from "../../../../../../../../fetchFileMtime";
import { panelKey } from "../../../../../../../../SplitPanel/panelKey";
import { isPanelBuried } from "../../../../../../../../SplitPanel/raisePanel";

const CHECK_INTERVAL_MS = 3000;

/** Whether the disk's time differs from `loaded`, checked while the panel shows. */
export function useChangedOnDisk(
	sessionId: string,
	cwd: string,
	path: string,
	loaded: number | null | undefined,
): boolean {
	const node = useApiNode();
	const [checked, setChecked] = useState({ loaded, disk: loaded });

	useEffect(() => {
		if (loaded === undefined) return;
		const controller = new AbortController();
		const { signal } = controller;
		let checking = false;
		const check = async () => {
			if (checking || document.hidden) return;
			if (isPanelBuried(panelKey("files", sessionId))) return;
			checking = true;
			try {
				const init = { signal, capture: false };
				const disk = await fetchFileMtime(cwd, path, node, init);
				if (!signal.aborted) setChecked({ loaded, disk });
			} catch {
				// the last answer stands until a check succeeds
			} finally {
				checking = false;
			}
		};
		const stop = recheckWhileOpen(check, CHECK_INTERVAL_MS);
		return () => {
			stop();
			controller.abort();
		};
	}, [sessionId, cwd, path, node, loaded]);

	return checked.loaded === loaded && checked.disk !== loaded;
}
