import { spawnPiRpc } from "../../commands/sessions/daemon/sdk/pi/spawnPiRpc";
import { findPiSessionPath } from "../../commands/sessions/shared/pi/findPiSessionPath";
import { harnessLabel } from "./harnessLabel";
import { buildSlashCommand } from "./buildSlashCommand";
import { detectHarness } from "./detectHarness";
import { harnessCapabilityDeclarations } from "./harnessCapabilityDeclarations";
import { launchPi } from "./launchPi";
import { piConversationReader } from "./piConversationReader";
import { piExtensionProbe } from "./piExtensionProbe";
import { piToolOperations } from "./piToolOperations";
import { rejectConnectorRun } from "./rejectConnectorRun";
import type { HarnessAdapter } from "./types";

function cannotResume(): never {
	throw new Error("pi sessions cannot be resumed yet");
}

function noOneShot(): never {
	throw new Error("assist has no headless pi one-shot yet");
}

export const piAdapter: HarnessAdapter = {
	kind: "pi",
	label: harnessLabel("pi"),
	capabilities: {
		...harnessCapabilityDeclarations.pi,
		"intercept.command": piExtensionProbe,
		"intercept.fileRead": piExtensionProbe,
		"intercept.fileWrite": piExtensionProbe,
	},
	detect: () => detectHarness("pi"),
	conversation: {
		idName: "pi conversation id",
		findResumable: () => undefined,
		locate: async (conversationId) => findPiSessionPath(conversationId),
		current: () => undefined,
		boundId: ({ harnessSessionId }) => harnessSessionId,
		toRef: (harnessSessionId, cwd) => ({ cwd, harnessSessionId }),
		relocate: cannotResume,
		reader: piConversationReader,
	},
	toolOperations: piToolOperations,
	launchSkill: (skill, args, options) =>
		launchPi(buildSlashCommand(skill, args), options),
	launchPrompt: launchPi,
	resume: cannotResume,
	interactive: spawnPiRpc,
	drivenSession: spawnPiRpc,
	oneShot: noOneShot,
	structured: noOneShot,
	connectorRun: rejectConnectorRun("pi"),
	activityIdentity: () => ({ harness: "pi" }),
};
