import type { IncomingMessage, ServerResponse } from "node:http";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRespondJson = vi.fn();
const mockExecGit = vi.fn();

vi.mock("../../../shared/web", () => ({
	respondJson: (...args: unknown[]) => mockRespondJson(...args),
}));

vi.mock("./execGit", () => ({
	execGit: (...args: unknown[]) => mockExecGit(...args),
}));

import { listFolder } from "./listFolder";

async function request(query: string): Promise<[number, unknown]> {
	await listFolder(
		{ url: `/api/files/folder?${query}` } as IncomingMessage,
		{} as ServerResponse,
	);
	const [, status, body] = mockRespondJson.mock.lastCall ?? [];
	return [status, body];
}

describe("listFolder", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockExecGit.mockResolvedValue(
			"src/web/b.ts\nsrc/a.ts\nsrc-old/c.ts\nzed.md\nREADME.md\nnested-repo/\n",
		);
	});

	it("lists the root's folders and files by name", async () => {
		expect(await request("cwd=/folder-root")).toEqual([
			200,
			{
				folders: ["nested-repo", "src", "src-old"],
				files: ["README.md", "zed.md"],
			},
		]);
	});

	it("lists one folder without its siblings or deeper files", async () => {
		expect(await request("cwd=/folder-one&folder=src")).toEqual([
			200,
			{ folders: ["web"], files: ["a.ts"] },
		]);
	});

	it("lists an untracked nested repo, which git reports as a bare folder, as empty", async () => {
		const [, body] = await request("cwd=/folder-nested&folder=nested-repo");
		expect(body).toEqual({ folders: [], files: [] });
	});

	it("leaves out ignored files and reuses the cached list across folders", async () => {
		await request("cwd=/folder-cached");
		await request("cwd=/folder-cached&folder=src");
		expect(mockExecGit).toHaveBeenCalledTimes(1);
		expect(mockExecGit).toHaveBeenCalledWith(
			"/folder-cached",
			["ls-files", "--cached", "--others", "--exclude-standard"],
			expect.anything(),
		);
	});

	it("rejects a missing cwd", async () => {
		expect((await request("folder=src"))[0]).toBe(400);
	});

	it("reports a git failure", async () => {
		mockExecGit.mockRejectedValue(new Error("not a repo"));
		expect(await request("cwd=/folder-failing")).toEqual([
			500,
			{ error: "Failed to list folder" },
		]);
	});
});
