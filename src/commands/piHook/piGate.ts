import { loadConfig } from "../../shared/loadConfig";

export function piGate(): "allow" | "gate" {
	return loadConfig().harness.piAutoMode ? "allow" : "gate";
}
