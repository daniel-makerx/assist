import { DIFF_TREE_INDENT } from "../../../../../../DiffContent/DiffViewBody/DiffFileTree/diffFileTreeRowSx";
import { DiffFileTreeDirRow } from "../../../../../../DiffContent/DiffViewBody/DiffFileTree/DiffFileTreeRows/DiffFileTreeDirRow";
import { FilesTreeFileRow } from "./FilesTreeFolder/FilesTreeFileRow";
import { FilesTreeNote } from "./FilesTreeFolder/FilesTreeNote";
import { useFolderEntries } from "./FilesTreeFolder/useFolderEntries";

type Props = {
	cwd: string;
	folder: string;
	depth: number;
	expanded: readonly string[];
	activePath: string | null;
	onToggleFolder: (folder: string) => void;
	onSelectFile: (path: string) => void;
};

/** One folder's rows; it is mounted only while expanded, so it loads on expansion. */
export function FilesTreeFolder(props: Props) {
	const { cwd, folder, depth, expanded, activePath } = props;
	const state = useFolderEntries(cwd, folder);
	const indent = `${depth * DIFF_TREE_INDENT}px`;

	if (state.status !== "ready")
		return <FilesTreeNote status={state.status} indent={indent} />;

	const pathOf = (name: string) => (folder ? `${folder}/${name}` : name);

	return (
		<>
			{state.folders.map((name) => {
				const path = pathOf(name);
				const open = expanded.includes(path);
				return (
					<div key={path}>
						<DiffFileTreeDirRow
							name={name}
							path={path}
							paths={[]}
							collapsed={!open}
							indent={indent}
							onToggle={() => props.onToggleFolder(path)}
						/>
						{open && (
							<FilesTreeFolder {...props} folder={path} depth={depth + 1} />
						)}
					</div>
				);
			})}
			{state.files.map((name) => (
				<FilesTreeFileRow
					key={name}
					name={name}
					path={pathOf(name)}
					indent={indent}
					active={pathOf(name) === activePath}
					onSelect={props.onSelectFile}
				/>
			))}
		</>
	);
}
