export type FolderEntries = { folders: string[]; files: string[] };

const byName = (names: Iterable<string>) =>
	[...names].sort((a, b) => a.localeCompare(b));

/** The names directly inside `folder` ("" is the root), from root-relative file paths. */
export function folderEntries(paths: string[], folder: string): FolderEntries {
	const prefix = folder ? `${folder}/` : "";
	const folders = new Set<string>();
	const files: string[] = [];
	for (const path of paths) {
		if (!path.startsWith(prefix)) continue;
		const rest = path.slice(prefix.length);
		const cut = rest.indexOf("/");
		if (cut !== -1) folders.add(rest.slice(0, cut));
		else if (rest) files.push(rest);
	}
	return { folders: byName(folders), files: byName(files) };
}
