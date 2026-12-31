export type PiRecord = Record<string, unknown> & { type: string };

export function piRecord(value: unknown): Record<string, unknown> {
	return value && typeof value === "object"
		? (value as Record<string, unknown>)
		: {};
}

export function parsePiRecord(line: string): PiRecord | undefined {
	try {
		const parsed = piRecord(JSON.parse(line));
		return typeof parsed.type === "string" ? (parsed as PiRecord) : undefined;
	} catch {
		return undefined;
	}
}
