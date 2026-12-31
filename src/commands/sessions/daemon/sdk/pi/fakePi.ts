import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { vi } from "vitest";

export type PiCommand = Record<string, unknown> & { id: string; type: string };

/** A stand-in for the `pi --mode rpc` child process, for tests. */
export function fakePi() {
	const child = Object.assign(new EventEmitter(), {
		pid: undefined as number | undefined,
		exitCode: null as number | null,
		signalCode: null,
		stdin: new PassThrough(),
		stdout: new PassThrough(),
		stderr: new PassThrough(),
		kill: vi.fn(),
	});
	const received: PiCommand[] = [];
	child.stdin.setEncoding("utf8");
	child.stdin.on("data", (chunk: string) => {
		for (const line of chunk.split("\n").filter(Boolean))
			received.push(JSON.parse(line));
	});
	const emit = (record: Record<string, unknown>) =>
		child.stdout.write(`${JSON.stringify(record)}\n`);
	return {
		child,
		emit,
		commands: (type: string) => received.filter((c) => c.type === type),
		reply: (command: PiCommand, response: Record<string, unknown> = {}) =>
			emit({ type: "response", id: command.id, success: true, ...response }),
		exit: (code: number) => {
			child.exitCode = code;
			child.emit("exit", code, null);
			child.emit("close", code, null);
		},
	};
}
