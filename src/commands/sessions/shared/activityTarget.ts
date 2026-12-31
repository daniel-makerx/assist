const TARGET_BREAK = "\n";

export const activityTarget = {
	join: (step: string, target: string): string =>
		target ? `${step}${TARGET_BREAK}${target}` : step,
	split: (text: string): { step: string; target: string } => {
		const at = text.indexOf(TARGET_BREAK);
		return at === -1
			? { step: text, target: "" }
			: {
					step: text.slice(0, at),
					target: text.slice(at + TARGET_BREAK.length),
				};
	},
};
