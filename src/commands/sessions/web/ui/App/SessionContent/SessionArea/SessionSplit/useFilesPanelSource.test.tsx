// @vitest-environment jsdom
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { ThemeProvider, useTheme } from "@mui/material/styles";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSessionInfo } from "../../../../../../../../test/mothers/makeSessionInfo";
import type { SessionInfo } from "../../../../types";
import { SplitPanel } from "../../../SplitPanel";
import { FilesPanelBuffers } from "../../../AppShell/AppRoutes/AppLayout/FilesPanelBuffers";
import { pruneFilesPanels } from "../../../useFilesPanel";
import { FilesButton } from "../../SessionActionButtons/SessionWorkspaceButtons/FilesButton";
import { useFilesPanelSource } from "./useFilesPanelSource";

vi.mock(
	"../../../AppShell/AppRoutes/NodeScopedFileView/FileView/FileViewBody/MonacoEditor",
	() => ({
		MonacoEditor: (props: {
			value: string;
			language?: string;
			readOnly?: boolean;
			onChange?: (value: string) => void;
		}) => (
			<textarea
				data-testid="editor"
				data-language={props.language}
				readOnly={props.readOnly}
				value={props.value}
				onChange={(event) => props.onChange?.(event.target.value)}
			/>
		),
	}),
);

const one = makeSessionInfo({ id: "one", cwd: "/one" });
const two = makeSessionInfo({ id: "two", cwd: "/two", node: "mac" });
const sessions = [one, two];

const folders: Record<string, { folders: string[]; files: string[] }> = {
	"": { folders: ["src"], files: ["gone.md", "huge.md", "README.md"] },
	src: { folders: [], files: ["a.ts"] },
};

let width = 1400;
let requests: string[] = [];
let checks: string[] = [];
let saves: { url: string; body: { content: string; mtimeMs: number } }[] = [];
let disk: { content?: string; mtimeMs: number | null } = { mtimeMs: 1 };
let saveResponse: () => Response;

function saveToDisk() {
	if (disk.mtimeMs === null || saves.at(-1)?.body.mtimeMs !== disk.mtimeMs)
		return Response.json({}, { status: 409 });
	disk = { content: "formatted", mtimeMs: disk.mtimeMs + 1 };
	return Response.json(disk);
}

function respond(url: URL) {
	if (url.pathname === "/api/files/folder") {
		const body = folders[url.searchParams.get("folder") ?? ""];
		return Response.json(body);
	}
	if (url.pathname === "/api/files") {
		const query = url.searchParams.get("q") ?? "";
		const files = ["src/a.ts", "README.md"].filter((file) =>
			file.toLowerCase().includes(query),
		);
		return Response.json({ files });
	}
	const path = url.searchParams.get("path");
	const gone = path === "gone.md" || disk.mtimeMs === null;
	if (url.pathname === "/api/file/mtime")
		return Response.json({ mtimeMs: gone ? null : disk.mtimeMs });
	if (gone) return Response.json({}, { status: 404 });
	if (path === "huge.md") return Response.json({}, { status: 413 });
	return Response.json({ content: `text of ${path}`, ...disk });
}

function Split({
	session,
	live,
}: {
	session: SessionInfo;
	live: SessionInfo[];
}) {
	const files = useFilesPanelSource(session, live);
	return (
		<SplitPanel sources={[files]}>
			<FilesButton sessionId={session.id} />
		</SplitPanel>
	);
}

function view(session: SessionInfo, live = sessions) {
	return (
		<MemoryRouter>
			<WithTokens>
				<FilesPanelBuffers sessions={live} />
				<Split session={session} live={live} />
			</WithTokens>
		</MemoryRouter>
	);
}

const lineTokens = { color: { lineSoft: "#111111", raised: "#222222" } };

function WithTokens({ children }: { children: ReactNode }) {
	const theme = useTheme();
	return (
		<ThemeProvider theme={{ ...theme, tokens: lineTokens }}>
			{children}
		</ThemeProvider>
	);
}

const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const findRow = async (name: string) =>
	fireEvent.click(await screen.findByText(name));

const findEditor = async () =>
	(await screen.findByTestId("editor")) as HTMLTextAreaElement;
const type = (value: string) =>
	fireEvent.change(screen.getByTestId("editor"), { target: { value } });
const unsaved = () => screen.queryByRole("img", { name: "Unsaved changes" });

async function editReadme(session = one) {
	const rendered = render(view(session));
	click("Open files");
	await findRow("README.md");
	await findEditor();
	type("mine");
	return rendered;
}

function leavePage(): boolean {
	const event = new Event("beforeunload", { cancelable: true });
	globalThis.dispatchEvent(event);
	return event.defaultPrevented;
}

function panel(): HTMLElement {
	return screen.getByRole("region", { name: "Files", hidden: true });
}

beforeEach(() => {
	width = 1400;
	requests = [];
	checks = [];
	saves = [];
	disk = { mtimeMs: 1 };
	saveResponse = saveToDisk;
	vi.stubGlobal(
		"ResizeObserver",
		class {
			constructor(private readonly callback: ResizeObserverCallback) {}
			observe() {
				this.callback(
					[{ contentRect: { width } } as ResizeObserverEntry],
					this as unknown as ResizeObserver,
				);
			}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.stubGlobal(
		"fetch",
		vi.fn(async (input: string, init?: RequestInit) => {
			if (init?.method === "POST") {
				saves.push({ url: input, body: JSON.parse(String(init.body)) });
				return saveResponse();
			}
			const url = new URL(input, "http://localhost");
			if (url.pathname === "/api/file/mtime") checks.push(input);
			else requests.push(input);
			return respond(url);
		}),
	);
});

afterEach(() => {
	cleanup();
	act(() => pruneFilesPanels([]));
	vi.unstubAllGlobals();
});

describe("Files panel", () => {
	it("opens and closes from the Files button", async () => {
		render(view(one));
		expect(button("Open files").getAttribute("aria-pressed")).toBe("false");

		click("Open files");
		expect(await screen.findByText("README.md")).toBeTruthy();
		expect(screen.getByText("Select a file to view it.")).toBeTruthy();

		click("Close files");
		expect(panel().closest('[aria-hidden="true"]')).not.toBeNull();
	});

	it("loads a folder only when it is expanded, and hides it when collapsed", async () => {
		render(view(one));
		click("Open files");

		await screen.findByText("src");
		expect(requests).toEqual(["/api/files/folder?cwd=%2Fone&folder="]);

		await findRow("src");
		expect(await screen.findByText("a.ts")).toBeTruthy();
		expect(requests.at(-1)).toBe("/api/files/folder?cwd=%2Fone&folder=src");

		await findRow("src");
		expect(screen.queryByText("a.ts")).toBeNull();
	});

	it("shows the selected file in the editor", async () => {
		render(view(one));
		click("Open files");
		await findRow("src");
		await findRow("a.ts");

		const editor = await findEditor();
		expect(editor.value).toBe("text of src/a.ts");
		expect(editor.dataset.language).toBe("typescript");
		expect(editor.readOnly).toBe(false);
		expect(unsaved()).toBeNull();
		expect(button("Save")).toHaveProperty("disabled", true);
		expect(screen.getByTitle("src/a.ts")).toBeTruthy();
	});

	it("says it is loading, then that a file is missing or too large", async () => {
		render(view(one));
		click("Open files");

		await findRow("gone.md");
		expect(screen.getByRole("status").textContent).toBe("Loading…");
		expect(
			await screen.findByText("This file is not in the working tree."),
		).toBeTruthy();

		await findRow("huge.md");
		expect(
			await screen.findByText("This file is too large to display (over 2 MB)."),
		).toBeTruthy();
		expect(screen.queryByTestId("editor")).toBeNull();
	});

	it("reports a folder that cannot be listed", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({}, { status: 500 })),
		);
		render(view(one));
		click("Open files");

		expect(await screen.findByText("Couldn't list this folder.")).toBeTruthy();
	});

	it("switches between half and full width", async () => {
		render(view(one));
		click("Open files");

		click("Fill the window with files");

		expect(button("Show terminal beside files")).toBeTruthy();
	});

	it("hides the tree at first in a narrow window", async () => {
		width = 600;
		render(view(one));
		click("Open files");

		await waitFor(() => expect(button("Show file tree")).toBeTruthy());
		expect(screen.queryByRole("navigation")).toBeNull();

		click("Show file tree");
		expect(await screen.findByText("README.md")).toBeTruthy();
	});

	it("keeps each session's panel and reads a linked session's files from its node", async () => {
		const { rerender } = render(view(one));
		click("Open files");
		await findRow("README.md");
		await screen.findByTestId("editor");

		rerender(view(two));
		expect(button("Open files")).toBeTruthy();
		click("Open files");
		await waitFor(() =>
			expect(requests.at(-1)).toBe(
				"/api/files/folder?cwd=%2Ftwo&folder=&node=mac",
			),
		);

		rerender(view(one));
		expect((await findEditor()).value).toBe("text of README.md");
	});
});

describe("Files panel filter", () => {
	const input = () => screen.getByPlaceholderText("Filter files by name");
	const filter = (value: string) =>
		fireEvent.change(input(), { target: { value } });

	async function openTree(session = one) {
		const rendered = render(view(session));
		click("Open files");
		await screen.findByText("src");
		return rendered;
	}

	it("lists matches from the session's node in place of the tree, and opens one", async () => {
		await openTree(two);

		filter("a.ts");

		const match = await screen.findByTitle("src/a.ts");
		expect(screen.queryByText("README.md")).toBeNull();
		expect(requests.at(-1)).toBe("/api/files?cwd=%2Ftwo&q=a.ts&node=mac");

		fireEvent.click(match);
		expect((await findEditor()).value).toBe("text of src/a.ts");
		expect(match.getAttribute("aria-current")).toBe("true");
	});

	it("says when no files match", async () => {
		await openTree();

		filter("zzz");

		expect(await screen.findByText("No files match.")).toBeTruthy();
	});

	it("reports a failed search", async () => {
		await openTree();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => Response.json({}, { status: 500 })),
		);

		filter("a");

		expect(await screen.findByText("Couldn't search files.")).toBeTruthy();
	});

	it.each([
		["emptied", () => filter("")],
		["left blank", () => filter("  ")],
		["escaped", () => fireEvent.keyDown(input(), { key: "Escape" })],
	])("restores the tree and its open folders when %s", async (_, clear) => {
		await openTree();
		await findRow("src");
		await screen.findByText("a.ts");
		filter("readme");
		await screen.findByTitle("README.md");
		expect(screen.queryByText("a.ts")).toBeNull();

		clear();

		expect(await screen.findByText("a.ts")).toBeTruthy();
		expect(screen.getByText("huge.md")).toBeTruthy();
	});

	it("keeps each session's filter", async () => {
		const { rerender } = await openTree();
		filter("readme");

		rerender(view(two));
		click("Open files");
		expect(input()).toHaveProperty("value", "");

		rerender(view(one));
		expect(input()).toHaveProperty("value", "readme");
	});
});

describe("Files panel edits", () => {
	it("marks an edit unsaved and saves it to the session's node", async () => {
		await editReadme(two);
		expect(unsaved()).not.toBeNull();

		click("Save");

		await waitFor(() => expect(unsaved()).toBeNull());
		expect(saves).toEqual([
			{
				url: "/api/file?cwd=%2Ftwo&path=README.md&node=mac",
				body: { content: "mine", mtimeMs: 1 },
			},
		]);
		expect((await findEditor()).value).toBe("formatted");
	});

	it("saves with Mod+S", async () => {
		await editReadme();

		fireEvent.keyDown(document.body, {
			key: "s",
			code: "KeyS",
			ctrlKey: true,
		});

		await waitFor(() => expect(unsaved()).toBeNull());
		expect(saves).toHaveLength(1);
	});

	it("keeps the edit and shows the reason when a save fails", async () => {
		saveResponse = () => Response.json({ error: "Disk full" }, { status: 500 });
		await editReadme();

		click("Save");

		expect(await screen.findByText("Disk full")).toBeTruthy();
		expect((await findEditor()).value).toBe("mine");
		expect(unsaved()).not.toBeNull();
	});

	it("asks before opening another file over unsaved edits", async () => {
		await editReadme();

		await findRow("huge.md");
		expect(screen.getByText("Discard unsaved changes?")).toBeTruthy();
		click("Cancel");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect((await findEditor()).value).toBe("mine");

		await findRow("huge.md");
		click("Discard");
		expect(await screen.findByText(/too large to display/)).toBeTruthy();
	});

	it("does not ask when the open file is selected again", async () => {
		await editReadme();

		fireEvent.click(
			within(screen.getByRole("navigation")).getByText("README.md"),
		);

		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it.each(["Close files", "Close"])(
		"asks before %s discards unsaved edits",
		async (name) => {
			await editReadme();

			click(name);
			expect(button("Discard")).toBeTruthy();
			expect(panel().closest('[aria-hidden="true"]')).not.toBeNull();
			click("Discard");

			await waitFor(() => expect(button("Open files")).toBeTruthy());
			click("Open files");
			await waitFor(async () =>
				expect((await findEditor()).value).toBe("text of README.md"),
			);
			expect(unsaved()).toBeNull();
		},
	);

	it("keeps unsaved edits across a session switch and warns on leaving", async () => {
		const { rerender } = await editReadme();

		rerender(view(two));
		expect(leavePage()).toBe(true);
		rerender(view(one));

		expect((await findEditor()).value).toBe("mine");
		expect(unsaved()).not.toBeNull();

		click("Save");
		await waitFor(() => expect(leavePage()).toBe(false));
	});

	it("keeps unsaved edits while a dropped link hides the session", async () => {
		const { rerender } = await editReadme(two);

		rerender(view(one, [one]));
		rerender(view(two));

		expect((await findEditor()).value).toBe("mine");
	});
});

describe("Files panel when the file changes on disk", () => {
	const stale = () => screen.queryByRole("button", { name: "Changed on disk" });
	const recheck = () =>
		act(async () => {
			globalThis.dispatchEvent(new Event("focus"));
		});

	async function changeOnDisk(mtimeMs: number | null = 9) {
		disk = { content: "theirs", mtimeMs };
		await recheck();
	}

	async function saveOverNewerVersion(session = one) {
		const rendered = await editReadme(session);
		disk = { content: "theirs", mtimeMs: 9 };
		click("Save");
		await screen.findByText("This file changed on disk");
		return rendered;
	}

	async function openReadme() {
		const rendered = render(view(one));
		click("Open files");
		await findRow("README.md");
		await findEditor();
		await recheck();
		return rendered;
	}

	it("offers a reload within 5 seconds, leaving the editor alone until clicked", async () => {
		await openReadme();
		expect(stale()).toBeNull();

		disk = { content: "theirs", mtimeMs: 9 };
		await waitFor(() => expect(stale()).not.toBeNull(), { timeout: 5000 });
		expect((await findEditor()).value).toBe("text of README.md");

		click("Changed on disk");
		await waitFor(async () =>
			expect((await findEditor()).value).toBe("theirs"),
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(stale()).toBeNull();
		await recheck();
		expect(stale()).toBeNull();
	}, 10_000);

	it("asks before a reload discards unsaved edits", async () => {
		await editReadme();
		await changeOnDisk();

		click("Changed on disk");
		click("Cancel");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect((await findEditor()).value).toBe("mine");

		click("Changed on disk");
		click("Discard and reload");
		await waitFor(async () =>
			expect((await findEditor()).value).toBe("theirs"),
		);
		expect(unsaved()).toBeNull();
	});

	it("does not take its own save for a change on disk", async () => {
		await editReadme();

		click("Save");

		await waitFor(() => expect(unsaved()).toBeNull());
		await recheck();
		expect(stale()).toBeNull();
	});

	it("notices a deleted file, and one that comes back", async () => {
		await openReadme();
		await changeOnDisk(null);
		click("Changed on disk");
		expect(await screen.findByText(/not in the working tree/)).toBeTruthy();

		await changeOnDisk();
		click("Changed on disk");
		expect((await findEditor()).value).toBe("theirs");
	});

	it("notices a change made while another session was shown", async () => {
		const { rerender } = await openReadme();
		rerender(view(two));
		click("Open files");
		checks = [];
		await changeOnDisk();
		expect(checks).toEqual([]);

		rerender(view(one));

		await waitFor(() => expect(stale()).not.toBeNull());
		expect((await findEditor()).value).toBe("text of README.md");
	});

	it("overwrites the newer version on the session's node", async () => {
		await saveOverNewerVersion(two);

		click("Overwrite");

		await waitFor(() => expect(unsaved()).toBeNull());
		expect(saves.map((save) => save.body)).toEqual([
			{ content: "mine", mtimeMs: 1 },
			{ content: "mine", mtimeMs: 9 },
		]);
		expect(checks.at(-1)).toBe(
			"/api/file/mtime?cwd=%2Ftwo&path=README.md&node=mac",
		);
	});

	it("reloads the newer version instead of saving", async () => {
		await saveOverNewerVersion();

		click("Reload from disk");

		await waitFor(async () =>
			expect((await findEditor()).value).toBe("theirs"),
		);
		expect(unsaved()).toBeNull();
		expect(saves).toHaveLength(1);
	});

	it("keeps the edits when the conflict is cancelled", async () => {
		await saveOverNewerVersion();

		click("Cancel");

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect((await findEditor()).value).toBe("mine");
		expect(unsaved()).not.toBeNull();
		expect(saves).toHaveLength(1);
	});

	it("keeps the edits when the file to overwrite was deleted", async () => {
		await saveOverNewerVersion();
		disk = { mtimeMs: null };

		click("Overwrite");

		expect(await screen.findByText(/This file was deleted/)).toBeTruthy();
		expect((await findEditor()).value).toBe("mine");
	});
});
