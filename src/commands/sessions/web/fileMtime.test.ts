import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	utimesSync,
	writeFileSync,
} from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

const mockRespondJson = vi.fn();

vi.mock("../../../shared/web", () => ({
	respondJson: (...args: unknown[]) => mockRespondJson(...args),
}));

import { fileMtime } from "./fileMtime";

const root = mkdtempSync(join(tmpdir(), "assist-file-mtime-"));
mkdirSync(join(root, "docs"));
writeFileSync(join(root, "a.ts"), "1\n");

afterAll(() => rmSync(root, { recursive: true, force: true }));

async function request(path: string) {
	const query = new URLSearchParams({ cwd: root, path });
	await fileMtime(
		{ url: `/api/file/mtime?${query}` } as IncomingMessage,
		{} as ServerResponse,
	);
	return mockRespondJson.mock.lastCall?.slice(1);
}

describe("fileMtime", () => {
	it("follows the file's modification time", async () => {
		utimesSync(join(root, "a.ts"), 10, 10);
		expect(await request("a.ts")).toEqual([200, { mtimeMs: 10_000 }]);

		utimesSync(join(root, "a.ts"), 20, 20);
		expect(await request("a.ts")).toEqual([200, { mtimeMs: 20_000 }]);
	});

	it.each(["gone.ts", "docs"])("has no time for %s", async (path) => {
		expect(await request(path)).toEqual([200, { mtimeMs: null }]);
	});

	it("rejects a path outside the cwd", async () => {
		expect((await request("../outside.ts"))?.[0]).toBe(400);
	});
});
