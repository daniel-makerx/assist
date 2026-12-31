type Block = Record<string, unknown>;

export function piContentBlocks(content: unknown): Block[] {
	if (typeof content === "string") return [{ type: "text", text: content }];
	return Array.isArray(content)
		? content.filter((block) => block && typeof block === "object")
		: [];
}

export function piContentText(content: unknown): string {
	return piContentBlocks(content)
		.filter((block) => block.type === "text" && typeof block.text === "string")
		.map((block) => String(block.text).trim())
		.filter(Boolean)
		.join("\n");
}
