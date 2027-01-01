import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type * as NodeOs from "node:os";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockHome = vi.hoisted(() => ({ dir: "" }));
const mockReadStdin = vi.fn<() => Promise<string>>();
const mockDocsLocked = vi.fn<() => Promise<boolean>>();

vi.mock("node:os", async (importOriginal) => ({
	...(await importOriginal<typeof NodeOs>()),
	homedir: () => mockHome.dir,
}));
vi.mock("../../lib/readStdin", () => ({ readStdin: () => mockReadStdin() }));
vi.mock("../backlog/isDocsLocked", () => ({
	isDocsLocked: () => mockDocsLocked(),
}));
vi.mock("../cliHook/logDeniedToolCall", () => ({ logDeniedToolCall: vi.fn() }));

import { _resetCaches } from "../../shared/matchesAllow";
import { piHook } from "../piHook";

const AUTO = "harness:\n  piAutoMode: true\n";
const MANUAL = "harness:\n  piAutoMode: false\n";
const DENY_TSC =
	"deny:\n  - pattern: npx tsc\n    message: Use assist verify instead\n";

let base: string;
let repo: string;

function writeRepoConfig(body: string): void {
	writeFileSync(join(repo, "assist.yml"), body);
}

function writeUserConfig(body: string): void {
	writeFileSync(join(mockHome.dir, ".assist.yml"), body);
}

function denyInClaudeSettings(root: string, file: string, entry: string): void {
	mkdirSync(join(root, ".claude"), { recursive: true });
	writeFileSync(
		join(root, ".claude", file),
		JSON.stringify({ permissions: { deny: [entry] } }),
	);
}

async function runHook(
	toolName: string,
	input: Record<string, unknown>,
): Promise<{ decision: string; reason?: string }> {
	mockReadStdin.mockResolvedValue(JSON.stringify({ toolName, input }));
	const log = vi.spyOn(console, "log").mockImplementation(() => {});
	await piHook();
	const output = log.mock.calls[0][0];
	log.mockRestore();
	return JSON.parse(output);
}

const runCommand = (command: string) => runHook("bash", { command });

beforeEach(() => {
	base = mkdtempSync(join(tmpdir(), "assist-pi-auto-"));
	repo = join(base, "repo");
	mockHome.dir = join(base, "home");
	mkdirSync(repo);
	mkdirSync(mockHome.dir);
	vi.spyOn(process, "cwd").mockReturnValue(repo);
	mockDocsLocked.mockResolvedValue(false);
	_resetCaches();
});

afterEach(() => {
	vi.restoreAllMocks();
	_resetCaches();
	rmSync(base, { recursive: true, force: true });
});

describe("piHook without auto mode", () => {
	it.each([
		["unset", ""],
		["false", MANUAL],
	])("gates an unrecognised command when piAutoMode is %s", async (_, body) => {
		writeRepoConfig(body);
		expect(await runCommand("some-binary --flag")).toEqual({
			decision: "gate",
		});
	});
});

describe("piHook in auto mode", () => {
	beforeEach(() => writeRepoConfig(AUTO));

	it.each(["some-binary --flag", "some-binary && other-binary"])(
		"allows %s",
		async (command) => {
			expect(await runCommand(command)).toEqual({ decision: "allow" });
		},
	);

	it.each([
		["repo", () => writeRepoConfig(AUTO + DENY_TSC)],
		["user", () => writeUserConfig(DENY_TSC)],
	])("denies a command in the %s assist.yml deny list", async (_, arrange) => {
		arrange();
		expect(await runCommand("some-binary && npx tsc --noEmit")).toEqual({
			decision: "deny",
			reason: "Use assist verify instead",
		});
	});

	it("denies a command blocked by a built-in rule", async () => {
		expect(await runCommand("npm run build")).toEqual({
			decision: "deny",
			reason: expect.stringContaining("assist run"),
		});
	});

	it.each([
		["user settings.json", () => mockHome.dir, "settings.json"],
		["repo settings.json", () => repo, "settings.json"],
		["repo settings.local.json", () => repo, "settings.local.json"],
	])("denies a Bash(...) deny from %s", async (_, root, file) => {
		denyInClaudeSettings(root(), file, "Bash(terraform apply:*)");
		expect(await runCommand("terraform apply -auto-approve")).toEqual({
			decision: "deny",
			reason: "Denied by settings: terraform apply",
		});
	});

	it("denies restricted paths", async () => {
		const path = "/home/me/.assist/restricted/secret.json";
		const denied = {
			decision: "deny",
			reason: expect.stringContaining(".assist/restricted"),
		};
		expect(await runCommand(`some-binary ${path}`)).toEqual(denied);
		expect(await runHook("read", { path })).toEqual(denied);
	});

	it("denies commands that write locked docs", async () => {
		mockDocsLocked.mockResolvedValue(true);
		expect(
			await runCommand("some-binary > docs/src/content/docs/guide.md"),
		).toEqual({
			decision: "deny",
			reason: expect.stringContaining("Refresh docs"),
		});
	});

	it("denies commands that write the locked schema", async () => {
		expect(await runCommand("some-binary > src/shared/db/schema.ts")).toEqual({
			decision: "deny",
			reason: expect.stringContaining("assist schema unlock"),
		});
	});
});

describe("harness.piAutoMode layering", () => {
	it.each([
		["user true, repo unset", AUTO, "harness:\n  engine: pi\n", "allow"],
		["user true, repo false", AUTO, MANUAL, "gate"],
		["user false, repo true", MANUAL, AUTO, "allow"],
	])("%s", async (_, user, project, decision) => {
		writeUserConfig(user);
		writeRepoConfig(project);
		expect(await runCommand("some-binary")).toEqual({ decision });
	});
});
