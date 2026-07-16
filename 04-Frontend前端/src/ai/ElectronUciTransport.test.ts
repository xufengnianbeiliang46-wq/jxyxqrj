import { describe, expect, it } from "vitest";
import { ElectronUciTransport, type AiEngineBridge } from "./ElectronUciTransport";

describe("ElectronUciTransport", () => {
  it("forwards UCI commands and output through window.aiEngine bridge", async () => {
    const bridge = new FakeAiEngineBridge();
    const transport = new ElectronUciTransport(bridge);
    const lines: string[] = [];

    transport.onLine((line) => lines.push(line));

    await transport.start();
    await transport.send("uci");
    bridge.emitOutput("uciok");
    await transport.stop();

    expect(bridge.started).toBe(true);
    expect(bridge.commands).toEqual(["uci"]);
    expect(lines).toEqual(["uciok"]);
    expect(transport.getStatus()).toBe("stopped");
  });
});

class FakeAiEngineBridge implements AiEngineBridge {
  readonly commands: string[] = [];
  started = false;
  private outputHandler: ((line: string) => void) | null = null;
  private statusHandler: ((status: "running" | "stopped") => void) | null = null;

  async start(): Promise<void> {
    this.started = true;
    this.statusHandler?.("running");
  }

  async stop(): Promise<void> {
    this.statusHandler?.("stopped");
  }

  async sendCommand(command: string): Promise<void> {
    this.commands.push(command);
  }

  onOutput(handler: (line: string) => void): () => void {
    this.outputHandler = handler;
    return () => {
      this.outputHandler = null;
    };
  }

  onStatus(handler: (status: "running" | "stopped") => void): () => void {
    this.statusHandler = handler;
    return () => {
      this.statusHandler = null;
    };
  }

  emitOutput(line: string): void {
    this.outputHandler?.(line);
  }
}
