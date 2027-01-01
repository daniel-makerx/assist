import { spawnSync } from "node:child_process";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

type ToolCallHandler = (
	event: { toolName: string; input: Record<string, unknown> },
	ctx: {
		hasUI: boolean;
		ui: { select: (title: string, options: string[]) => Promise<string> };
	},
) => Promise<{ block: true; reason: string } | undefined>;

type Extension = {
	default: (pi: {
		on: (event: string, handler: ToolCallHandler) => void;
	}) => void;
};

const mockSpawnSync = vi.mocked(spawnSync);
const mockSelect =
	vi.fn<(title: string, options: string[]) => Promise<string>>();

async function callBash(): ReturnType<ToolCallHandler> {
	let handler: ToolCallHandler | undefined;
	const { default: register } = await vi.importActual<Extension>(
		"../../../pi/permission-gate",
	);
	register({
		on: (_event, registered) => {
			handler = registered;
		},
	});
	if (!handler) throw new Error("the extension registered no handler");
	return handler(
		{ toolName: "bash", input: { command: "some-binary" } },
		{ hasUI: true, ui: { select: mockSelect } },
	);
}

function hookPrints(stdout: string | null): void {
	mockSpawnSync.mockReturnValue({ stdout } as never);
}

beforeEach(() => {
	vi.resetAllMocks();
	mockSelect.mockResolvedValue("No");
});

describe("pi permission-gate extension", () => {
	it.each([
		["cannot be spawned", () => hookPrints(null)],
		["returns nothing", () => hookPrints("")],
		["returns malformed JSON", () => hookPrints("Error: bad config")],
		[
			"throws",
			() =>
				mockSpawnSync.mockImplementation(() => {
					throw new Error("spawn failed");
				}),
		],
	])("prompts when the hook %s", async (_, arrange) => {
		arrange();
		expect(await callBash()).toEqual({
			block: true,
			reason: "Blocked by user",
		});
		expect(mockSelect).toHaveBeenCalledOnce();
	});

	it("runs without a prompt when the hook allows", async () => {
		hookPrints(JSON.stringify({ decision: "allow" }));
		expect(await callBash()).toBeUndefined();
		expect(mockSelect).not.toHaveBeenCalled();
	});
});
