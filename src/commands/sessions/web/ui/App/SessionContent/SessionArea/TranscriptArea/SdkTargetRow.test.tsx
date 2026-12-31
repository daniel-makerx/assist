// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SdkTailRow } from "./SdkTailRow";

afterEach(cleanup);

const row = (text: string, suffix = "48s") => (
	<SdkTailRow text={text} suffix={suffix} />
);
const expanded = () => screen.getByRole("button").getAttribute("aria-expanded");
const fullText = (container: HTMLElement) =>
	container.querySelector("pre")?.textContent;

describe("SdkTailRow with a target", () => {
	it("shows a short target between the step and the time", () => {
		render(row("Working · bash\nnpm test"));
		expect(screen.getByRole("status").textContent).toBe(
			"Working · bash npm test · 48s",
		);
	});

	it("cuts a long target with an ellipsis and never shrinks the time", () => {
		const command = `npm test ${"a".repeat(500)}`;
		render(row(`Working · bash\n${command}`));
		const target = getComputedStyle(screen.getByText(command));
		expect(target.textOverflow).toBe("ellipsis");
		expect(target.overflow).toBe("hidden");
		expect(getComputedStyle(screen.getByText(/48s/)).flex).toMatch(
			/^(none|0 0 auto)$/,
		);
		expect(screen.getByRole("button").title).toBe(command);
	});

	it("opens and closes a multi-line target with its line breaks", () => {
		const command = "npm test \\\n  --run · all";
		const { container } = render(row(`Working · bash\n${command}`));
		expect(screen.getByRole("status").textContent).toBe(
			String.raw`Working · bash npm test \ --run · all · 48s`,
		);
		expect(screen.getByRole("button").title).toBe(command);
		expect(expanded()).toBe("false");

		fireEvent.click(screen.getByRole("button"));
		expect(expanded()).toBe("true");
		expect(fullText(container)).toBe(command);

		fireEvent.click(screen.getByRole("button"));
		expect(expanded()).toBe("false");
		expect(fullText(container)).toBeUndefined();
	});

	it("uses a native button, so Enter and Space toggle it", () => {
		render(row("Working · bash\nls"));
		expect(screen.getByRole("button").tagName).toBe("BUTTON");
	});

	it("stays open while the time ticks and closes at the next step", () => {
		const { container, rerender } = render(row("Working · bash\nls"));
		fireEvent.click(screen.getByRole("button"));
		rerender(row("Working · bash\nls", "49s"));
		expect(fullText(container)).toBe("ls");

		rerender(row("Working · read\nsrc/a.ts"));
		expect(expanded()).toBe("false");
		expect(fullText(container)).toBeUndefined();
	});

	it.each(["Working · Writing reply", "Working · Bash", "Working"])(
		"shows %s as plain text",
		(text) => {
			render(row(text));
			expect(screen.queryByRole("button")).toBeNull();
			expect(screen.getByRole("status").textContent).toBe(`${text} · 48s`);
		},
	);
});
