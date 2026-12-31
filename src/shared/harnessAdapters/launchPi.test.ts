import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { spawnPi } from "../spawnPi";
import { launchSdkViaDaemon } from "./launchSdkViaDaemon";
import { piAdapter } from "./piAdapter";

vi.mock("../spawnPi", () => ({ spawnPi: vi.fn() }));
vi.mock("./launchSdkViaDaemon", () => ({ launchSdkViaDaemon: vi.fn() }));

const options = { cwd: "/repo", conversationId: "conv-1", model: "qwen" };

describe("pi workflow launches", () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => vi.unstubAllEnvs());

	it("goes through the daemon inside a driven workflow", () => {
		vi.stubEnv("ASSIST_SDK_SESSION", "1");

		piAdapter.launchPrompt("PHASE", options);
		piAdapter.launchSkill("refine", "a1", options);

		const launch = {
			harness: "pi",
			cwd: "/repo",
			conversationId: "conv-1",
			model: "qwen",
		};
		expect(vi.mocked(launchSdkViaDaemon).mock.calls).toEqual([
			[{ ...launch, prompt: "PHASE" }],
			[{ ...launch, prompt: "/refine a1" }],
		]);
		expect(spawnPi).not.toHaveBeenCalled();
	});

	it("opens pi in the terminal otherwise", () => {
		vi.stubEnv("ASSIST_SDK_SESSION", "");

		piAdapter.launchPrompt("PHASE", options);
		piAdapter.launchSkill("refine", "a1", options);

		const terminal = { cwd: "/repo", model: "qwen" };
		expect(vi.mocked(spawnPi).mock.calls).toEqual([
			["PHASE", terminal],
			["/refine a1", terminal],
		]);
		expect(launchSdkViaDaemon).not.toHaveBeenCalled();
	});
});
