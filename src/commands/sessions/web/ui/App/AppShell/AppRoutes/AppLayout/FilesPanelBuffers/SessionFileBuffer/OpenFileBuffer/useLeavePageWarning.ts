import { useEffect } from "react";

export function useLeavePageWarning(dirty: boolean): void {
	useEffect(() => {
		if (!dirty) return;
		const controller = new AbortController();
		globalThis.addEventListener(
			"beforeunload",
			(event) => event.preventDefault(),
			{ signal: controller.signal },
		);
		return () => controller.abort();
	}, [dirty]);
}
