import { DiffFileTreeFileRow } from "../../../../../../../DiffContent/DiffViewBody/DiffFileTree/DiffFileTreeRows/DiffFileTreeFileRow";

export function FilesTreeFileRow({
	name,
	path,
	...row
}: {
	name: string;
	path: string;
	indent: string;
	active: boolean;
	onSelect: (path: string) => void;
}) {
	return (
		<DiffFileTreeFileRow
			{...row}
			file={{
				kind: "file",
				name,
				path,
				fileKey: path,
				isNew: false,
				added: 0,
				removed: 0,
			}}
		/>
	);
}
