import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type * as NodeOs from "node:os";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockHome = vi.hoisted(() => ({ dir: "" }));
const mockReadStdin = vi.fn<() => Promise<string>>();

vi.mock("node:os", async (importOriginal) => ({
	...(await importOriginal<typeof NodeOs>()),
	homedir: () => mockHome.dir,
}));
vi.mock("../../lib/readStdin", () => ({ readStdin: () => mockReadStdin() }));
vi.mock("../backlog/isDocsLocked", () => ({ isDocsLocked: async () => false }));
vi.mock("../cliHook/logDeniedToolCall", () => ({ logDeniedToolCall: vi.fn() }));

import { _resetCaches } from "../../shared/matchesAllow";
import { piHook } from "../piHook";

let base: string;
let repo: string;

function writeConfig(piAutoMode: boolean, pattern?: string): void {
	const deny = pattern
		? `deny:\n  - pattern: "${pattern}"\n    message: Blocked by rule\n`
		: "";
	writeFileSync(
		join(repo, "assist.yml"),
		`harness:\n  piAutoMode: ${piAutoMode}\n${deny}`,
	);
}

function writeClaudeSettings(key: "allow" | "deny", entry: string): void {
	mkdirSync(join(repo, ".claude"), { recursive: true });
	writeFileSync(
		join(repo, ".claude", "settings.json"),
		JSON.stringify({ permissions: { [key]: [entry] } }),
	);
}

async function runCommand(
	command: string,
): Promise<{ decision: string; reason?: string }> {
	mockReadStdin.mockResolvedValue(
		JSON.stringify({ toolName: "bash", input: { command } }),
	);
	const log = vi.spyOn(console, "log").mockImplementation(() => {});
	await piHook();
	const output = log.mock.calls[0][0];
	log.mockRestore();
	return JSON.parse(output);
}

beforeEach(() => {
	base = mkdtempSync(join(tmpdir(), "assist-pi-wildcard-"));
	repo = join(base, "repo");
	mockHome.dir = join(base, "home");
	mkdirSync(repo);
	mkdirSync(mockHome.dir);
	vi.spyOn(process, "cwd").mockReturnValue(repo);
	_resetCaches();
});

afterEach(() => {
	vi.restoreAllMocks();
	_resetCaches();
	rmSync(base, { recursive: true, force: true });
});

describe("assist.yml deny wildcards in pi auto mode", () => {
	it.each([
		["git push * --force", "git push origin main --force"],
		["git push * --force", "some-binary && git push origin main --force"],
		["git push *", "git push"],
		["git push *", "git push origin main"],
	])("%s blocks %s", async (pattern, command) => {
		writeConfig(true, pattern);
		expect(await runCommand(command)).toEqual({
			decision: "deny",
			reason: "Blocked by rule",
		});
	});

	it.each([
		"git push origin main",
		"git push origin main && some-binary --force",
	])("git push * --force does not block %s", async (command) => {
		writeConfig(true, "git push * --force");
		expect(await runCommand(command)).toEqual({ decision: "allow" });
	});
});

describe("Claude settings wildcards", () => {
	it.each([
		["Bash(git push * --force)", "git push origin main --force"],
		["Bash(git push * --force)", "some-binary && git push origin --force"],
		["Bash(git push * --force:*)", "git push origin --force main"],
		["Bash(git push *)", "git push"],
		["Bash(git push:*)", "git push origin main"],
	])("deny %s blocks %s", async (entry, command) => {
		writeConfig(true);
		writeClaudeSettings("deny", entry);
		expect(await runCommand(command)).toEqual({
			decision: "deny",
			reason: expect.stringContaining("Denied by settings: git push"),
		});
	});

	it.each([
		["Bash(git push * --force)", "git push origin main"],
		["Bash(git push)", "git push origin main"],
	])("deny %s does not block %s", async (entry, command) => {
		writeConfig(true);
		writeClaudeSettings("deny", entry);
		expect(await runCommand(command)).toEqual({ decision: "allow" });
	});

	it("does not expand * in an allow rule", async () => {
		writeConfig(false);
		writeClaudeSettings("allow", "Bash(some-binary *)");
		expect(await runCommand("some-binary --flag")).toEqual({
			decision: "gate",
		});
	});
});
