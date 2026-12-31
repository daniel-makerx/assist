type Entry = Record<string, unknown>;

export function piMessage(entry: Entry): Entry {
	const { message } = entry;
	return entry.type === "message" && message && typeof message === "object"
		? (message as Entry)
		: {};
}
