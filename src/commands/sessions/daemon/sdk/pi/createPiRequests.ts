import { type PiRecord, piRecord } from "./piRecord";

type Pending = {
	resolve: (data: Record<string, unknown>) => void;
	reject: (error: Error) => void;
};

export function createPiRequests() {
	const pending = new Map<string, Pending>();
	let closed: Error | undefined;
	return {
		open: async (id: string): Promise<Record<string, unknown>> => {
			if (closed) throw closed;
			return new Promise((resolve, reject) => {
				pending.set(id, { resolve, reject });
			});
		},
		settle: (response: PiRecord): void => {
			const id = String(response.id);
			const request = pending.get(id);
			if (!request) return;
			pending.delete(id);
			if (response.success) request.resolve(piRecord(response.data));
			else request.reject(new Error(String(response.error)));
		},
		close: (reason: Error): void => {
			closed = reason;
			for (const request of pending.values()) request.reject(reason);
			pending.clear();
		},
	};
}
