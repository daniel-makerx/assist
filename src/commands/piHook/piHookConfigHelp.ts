import type { ConfigHelpEntry } from "../../shared/configHelp";

export const piHookConfigHelp: ConfigHelpEntry[] = [
	{
		key: "harness.piAutoMode",
		setter: "assist config set harness.piAutoMode <true|false>",
		note: "when true, pi runs any command that no deny rule blocks without prompting; defaults to false. Committed in a repo's assist.yml, it applies to everyone who runs pi through assist there",
	},
];
