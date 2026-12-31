import type { SdkSessionControl } from "../createSdkSessionProcess";
import type { DrivenTurnEvent } from "../DrivenTurnEvent";
import { bindPiConversation } from "./bindPiConversation";
import { clearPiConversation } from "./clearPiConversation";
import type { PiRpc } from "./createPiRpc";

export function createPiConversation(
	label: string,
	request: PiRpc["request"],
	push: (event: DrivenTurnEvent) => void,
	emit: SdkSessionControl["emit"],
	reportContext: () => Promise<void>,
) {
	const bind = () => bindPiConversation(label, request, push);
	return {
		bind,
		clear: async (): Promise<void> => {
			const cleared = await clearPiConversation(label, request);
			// why: no transcript ever holds "/clear", so its pending row would stay
			emit({ kind: "pending", texts: [] });
			if (!cleared) return;
			await bind();
			await reportContext();
		},
	};
}
