import { useState } from "react";
import { useApiNode } from "../../../../../../../../useApiNode";
import { fetchFileContent } from "../../../../../../../fetchFileContent";
import { useFileContent } from "../../../../../../../useFileContent";

export function useReloadableFile(cwd: string, path: string) {
	const node = useApiNode();
	const opened = useFileContent(cwd, path);
	const [reloaded, setReloaded] = useState({ opened, state: opened });

	const reload = async () => {
		const state = await fetchFileContent(cwd, path, node);
		if (state.status === "error") throw new Error("Couldn't reload this file");
		setReloaded({ opened, state });
	};

	return {
		state: reloaded.opened === opened ? reloaded.state : opened,
		reload,
	};
}
