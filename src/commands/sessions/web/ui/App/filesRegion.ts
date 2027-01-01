import type { Region } from "./focusRegion";

export const FILES_REGION_ATTRIBUTE = "data-files-session-id";

export function filesRegion(sessionId: string): Region {
	return {
		locate: () =>
			globalThis.document.querySelector<HTMLElement>(
				`[${FILES_REGION_ATTRIBUTE}="${sessionId}"]`,
			),
		focus: (panel) => panel.focus({ preventScroll: true }),
	};
}
