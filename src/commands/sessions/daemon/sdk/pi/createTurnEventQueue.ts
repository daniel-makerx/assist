import type { DrivenTurnEvent } from "../DrivenTurnEvent";

export function createTurnEventQueue() {
	const queue: DrivenTurnEvent[] = [];
	let ended: { error?: Error } | undefined;
	let wake: (() => void) | undefined;
	const notify = () => {
		wake?.();
		wake = undefined;
	};
	async function* events(): AsyncGenerator<DrivenTurnEvent> {
		while (true) {
			const next = queue.shift();
			if (next) yield next;
			else if (ended?.error) throw ended.error;
			else if (ended) return;
			else
				await new Promise<void>((resolve) => {
					wake = resolve;
				});
		}
	}
	return {
		events: events(),
		push: (...events: DrivenTurnEvent[]) => {
			if (ended) return;
			queue.push(...events);
			notify();
		},
		end: (error?: Error) => {
			ended ??= { error };
			notify();
		},
	};
}
