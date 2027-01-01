/** Rules follows the selected session, so it has one key; the others are per session. */
export function panelKey(
	kind: "diff" | "files" | "preview" | "rules",
	sessionId?: string | null,
): string {
	return kind === "rules" ? kind : `${kind}:${sessionId ?? ""}`;
}
