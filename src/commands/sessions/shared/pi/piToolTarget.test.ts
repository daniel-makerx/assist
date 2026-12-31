import { describe, expect, it } from "vitest";
import { piToolTarget } from "./piToolTarget";

describe("piToolTarget", () => {
	it("keeps a long command whole, with its line breaks", () => {
		const command = `npm test -- \\\n  ${"a".repeat(500)}`;
		expect(piToolTarget({ command })).toBe(command);
	});

	it("prefers the path a tool works on", () => {
		expect(piToolTarget({ pattern: "x", path: "src/a.ts" })).toBe("src/a.ts");
	});

	it("marks where it cuts a target past the cap", () => {
		expect(piToolTarget({ command: "a".repeat(5000) })).toBe(
			`${"a".repeat(4000)}…`,
		);
	});

	it.each([[undefined], [null], ["ls"], [{}], [{ command: " \n" }]])(
		"has no target for %j",
		(args) => {
			expect(piToolTarget(args)).toBe("");
		},
	);
});
