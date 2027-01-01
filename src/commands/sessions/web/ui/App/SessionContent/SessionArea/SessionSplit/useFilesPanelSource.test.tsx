// @vitest-environment jsdom
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { ThemeProvider, useTheme } from "@mui/material/styles";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSessionInfo } from "../../../../../../../../test/mothers/makeSessionInfo";
import type { SessionInfo } from "../../../../types";
import { SplitPanel } from "../../../SplitPanel";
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
		}) => (
			<pre
				data-testid="editor"
				data-language={props.language}
				data-read-only={props.readOnly}
			>
				{props.value}
			</pre>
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

function respond(url: URL) {
	if (url.pathname === "/api/files/folder") {
		const body = folders[url.searchParams.get("folder") ?? ""];
		return Response.json(body);
	}
	const path = url.searchParams.get("path");
	if (path === "gone.md") return Response.json({}, { status: 404 });
	if (path === "huge.md") return Response.json({}, { status: 413 });
	return Response.json({ content: `text of ${path}`, mtimeMs: 1 });
}

function Split({ session }: { session: SessionInfo }) {
	const files = useFilesPanelSource(session, sessions);
	return (
		<SplitPanel sources={[files]}>
			<FilesButton sessionId={session.id} />
		</SplitPanel>
	);
}

function view(session: SessionInfo) {
	return (
		<MemoryRouter>
			<WithTokens>
				<Split session={session} />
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

function panel(): HTMLElement {
	return screen.getByRole("region", { name: "Files", hidden: true });
}

beforeEach(() => {
	width = 1400;
	requests = [];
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
		vi.fn(async (input: string) => {
			requests.push(input);
			return respond(new URL(input, "http://localhost"));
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

	it("shows the selected file read-only in the editor", async () => {
		render(view(one));
		click("Open files");
		await findRow("src");
		await findRow("a.ts");

		const editor = await screen.findByTestId("editor");
		expect(editor.textContent).toBe("text of src/a.ts");
		expect(editor.dataset.language).toBe("typescript");
		expect(editor.dataset.readOnly).toBe("true");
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
		expect((await screen.findByTestId("editor")).textContent).toBe(
			"text of README.md",
		);
	});
});
