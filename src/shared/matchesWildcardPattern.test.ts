import { describe, expect, it } from "vitest";
import { matchesWildcardPattern } from "./matchesWildcardPattern";

describe("matchesWildcardPattern", () => {
	it.each([
		["git push * --force", "git push origin main --force"],
		["git push * --force", "git push origin --force main"],
		["git push *", "git push"],
		["git push *", "git push origin main"],
		["git push*", "git push"],
		["git * --hard", "git reset --hard HEAD~1"],
		["npx tsc*", "npx tsc-watch"],
		["* --force", "npm publish --force"],
		["*", "anything at all"],
		["cat *.env", "cat config/.env"],
		["git commit * --no-verify", "git commit -m 'one\ntwo' --no-verify"],
	])("%s matches %s", (pattern, command) => {
		expect(matchesWildcardPattern(pattern, command)).toBe(true);
	});

	it.each([
		["git push * --force", "git push origin main"],
		["git push * --force", "git push origin --force-with-lease"],
		["git push *", "git pushy"],
		["git push *", "git status"],
		["git push *", "echo git push origin"],
		["cat *.env", "cat xenv"],
		["echo (a|b) *", "echo a"],
	])("%s does not match %s", (pattern, command) => {
		expect(matchesWildcardPattern(pattern, command)).toBe(false);
	});

	it("leaves patterns without * to the caller", () => {
		expect(matchesWildcardPattern("git push", "git push")).toBe(false);
	});
});
