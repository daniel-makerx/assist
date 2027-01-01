const REGEX_SPECIAL = /[.+?^${}()|[\]\\]/g;
const OPTIONAL_TRAILING_ARGS = / \*$/;

export function matchesWildcardPattern(
	pattern: string,
	command: string,
): boolean {
	if (!pattern.includes("*")) return false;

	const source = pattern
		.replace(OPTIONAL_TRAILING_ARGS, "")
		.replace(REGEX_SPECIAL, String.raw`\$&`)
		.replace(/\*+/g, ".*");
	return new RegExp(`^${source}(?: |$)`, "s").test(command);
}
