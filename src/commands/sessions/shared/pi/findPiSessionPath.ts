import { type Dirent, readdirSync } from "node:fs";
import { join } from "node:path";
import { harnesses } from "../../../../shared/harnesses";

function entriesOf(dir: string): Dirent[] {
	try {
		return readdirSync(dir, { withFileTypes: true });
	} catch {
		return [];
	}
}

export function findPiSessionPath(conversationId: string): string | null {
	if (!conversationId) return null;
	const root = join(harnesses.pi.homeDir, "sessions");
	const suffix = `_${conversationId}.jsonl`;
	for (const project of entriesOf(root)) {
		if (!project.isDirectory()) continue;
		const dir = join(root, project.name);
		const file = entriesOf(dir).find((entry) => entry.name.endsWith(suffix));
		if (file) return join(dir, file.name);
	}
	return null;
}
