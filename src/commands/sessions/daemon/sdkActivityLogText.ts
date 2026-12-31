const MAX_LENGTH = 120;

export function sdkActivityLogText(text: string | null): string {
	if (text === null) return "cleared";
	const line = text.replace(/\s+/g, " ");
	return line.length > MAX_LENGTH ? `${line.slice(0, MAX_LENGTH)}…` : line;
}
