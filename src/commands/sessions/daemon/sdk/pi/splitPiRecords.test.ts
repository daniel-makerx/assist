import { describe, expect, it } from "vitest";
import { splitPiRecords } from "./splitPiRecords";

function split(...chunks: string[]): string[] {
	const lines: string[] = [];
	const push = splitPiRecords((line) => lines.push(line));
	for (const chunk of chunks) push(chunk);
	return lines;
}

describe("splitPiRecords", () => {
	it("joins a record that arrives in pieces and holds back an unfinished one", () => {
		expect(split('{"a"', ":1", '}\n{"b":2}\n{"c"')).toEqual([
			'{"a":1}',
			'{"b":2}',
		]);
	});

	it("keeps U+2028 and U+2029 inside a record", () => {
		const record = JSON.stringify({ text: "one\u2028two\u2029three" });
		expect(split(`${record}\n`)).toEqual([record]);
	});

	it("accepts CRLF and skips blank lines", () => {
		expect(split('{"a":1}\r\n\n{"b":2}\r', "\n")).toEqual([
			'{"a":1}',
			'{"b":2}',
		]);
	});
});
