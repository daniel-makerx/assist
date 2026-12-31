/* why: Node's readline also splits on U+2028 and U+2029, which pi may write
 * unescaped inside a JSON string, so records are split on LF alone. */
export function splitPiRecords(
	onLine: (line: string) => void,
): (chunk: string) => void {
	let partial: string[] = [];
	return (chunk) => {
		const pieces = chunk.split("\n");
		const rest = pieces.pop() ?? "";
		for (const piece of pieces) {
			const line = [...partial, piece].join("").replace(/\r$/, "");
			partial = [];
			if (line) onLine(line);
		}
		if (rest) partial.push(rest);
	};
}
