// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeSessionInfo } from "../../../../../../../test/mothers/makeSessionInfo";
import { pruneFilesPanels, useFilesPanel } from "../../useFilesPanel";
import { useToggleFilesHotkey } from "./useToggleFilesHotkey";

function Shell({ cwd }: { cwd: string | undefined }) {
	const { pathname } = useLocation();
	const { open } = useFilesPanel("a");
	useToggleFilesHotkey([makeSessionInfo({ id: "a", cwd })], "a");
	return (
		<>
			<output aria-label="path">{pathname}</output>
			<div data-terminal-session-id="a">
				<textarea aria-label="terminal" />
			</div>
			{pathname === "/sessions" && open && (
				<div data-files-session-id="a" tabIndex={-1}>
					files
				</div>
			)}
		</>
	);
}

function renderShell(path = "/sessions", cwd: string | undefined = "/repo") {
	return render(
		<MemoryRouter initialEntries={[path]}>
			<Shell cwd={cwd} />
		</MemoryRouter>,
	);
}

const pressAltF = () =>
	fireEvent.keyDown(document.body, { code: "KeyF", altKey: true });

beforeEach(() => {
	pruneFilesPanels([]);
	HTMLElement.prototype.animate = () => ({}) as Animation;
});

afterEach(cleanup);

describe("useToggleFilesHotkey", () => {
	it("opens and focuses the panel, then closes it from the terminal", async () => {
		renderShell();

		pressAltF();
		const panel = await screen.findByText("files");
		await expect.poll(() => document.activeElement).toBe(panel);

		screen.getByLabelText("terminal").focus();
		pressAltF();
		expect(screen.queryByText("files")).toBeNull();
		await expect
			.poll(() => document.activeElement)
			.toBe(screen.getByLabelText("terminal"));
	});

	it("reveals a panel left open when pressed on another page", async () => {
		renderShell();
		pressAltF();
		cleanup();
		renderShell("/config");

		pressAltF();

		expect(screen.getByLabelText("path").textContent).toBe("/sessions");
		expect(await screen.findByText("files")).toBeTruthy();
	});

	it("does nothing for a session without a working directory", () => {
		renderShell("/sessions", "");

		pressAltF();

		expect(screen.queryByText("files")).toBeNull();
	});
});
