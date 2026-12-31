import { asRecord } from "../asRecord";

const MAX_LENGTH = 4000;

const TARGET_KEYS = [
	"file_path",
	"path",
	"notebook_path",
	"command",
	"pattern",
	"skill",
	"url",
	"query",
	"description",
	"prompt",
];

export function piToolTarget(args: unknown): string {
	const input = asRecord(args) ?? {};
	const target =
		TARGET_KEYS.map((key) => input[key])
			.filter((value) => typeof value === "string")
			.map((value) => value.trim())
			.find(Boolean) ?? "";
	return target.length > MAX_LENGTH
		? `${target.slice(0, MAX_LENGTH)}…`
		: target;
}
