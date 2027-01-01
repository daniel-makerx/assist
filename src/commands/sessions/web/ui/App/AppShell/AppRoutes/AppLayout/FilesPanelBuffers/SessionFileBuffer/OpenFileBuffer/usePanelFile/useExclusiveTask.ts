import { useState } from "react";

/** Runs one task at a time, ignoring any started while it is busy. */
export function useExclusiveTask() {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const run = async (task: () => Promise<void>) => {
		if (busy) return;
		setBusy(true);
		try {
			await task();
		} catch (error) {
			setError(error instanceof Error ? error.message : String(error));
		} finally {
			setBusy(false);
		}
	};

	return { busy, error, clearError: () => setError(null), run };
}
