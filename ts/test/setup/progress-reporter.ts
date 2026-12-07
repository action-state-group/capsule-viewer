// A CI log that says where a run is (capsule-viewer#1069): one line when a test
// file is queued (before its imports run) and one when it ends, and once a
// minute the files still in flight. Each line carries the machine's available
// memory, since the stalls seen there ended with the runner lost to starvation.
import { readFileSync } from "node:fs";
import { freemem } from "node:os";
import type { Reporter, TestModule } from "vitest/node";

const HEARTBEAT_MS = 60_000;

function availableMiB(): number {
  try {
    const kib = /^MemAvailable:\s+(\d+)/m.exec(
      readFileSync("/proc/meminfo", "utf8"),
    )?.[1];
    if (kib !== undefined) return Math.round(Number(kib) / 1024);
  } catch {
    // Not Linux.
  }
  return Math.round(freemem() / 2 ** 20);
}

export default class ProgressReporter implements Reporter {
  private readonly inFlight = new Map<string, number>();
  private timer: NodeJS.Timeout | undefined;

  private line(text: string): void {
    process.stdout.write(
      `[progress ${new Date().toISOString().slice(11, 19)}Z mem-available=${availableMiB()}MiB] ${text}\n`,
    );
  }

  onTestRunStart(): void {
    this.timer = setInterval(() => {
      const now = Date.now();
      const files = [...this.inFlight].map(
        ([file, since]) => `${file} (${Math.round((now - since) / 1000)}s)`,
      );
      this.line(`in flight: ${files.join(", ") || "none"}`);
    }, HEARTBEAT_MS);
    this.timer.unref();
  }

  onTestModuleQueued(module: TestModule): void {
    this.inFlight.set(module.relativeModuleId, Date.now());
    this.line(`queued ${module.relativeModuleId}`);
  }

  onTestModuleEnd(module: TestModule): void {
    const since = this.inFlight.get(module.relativeModuleId);
    this.inFlight.delete(module.relativeModuleId);
    const seconds =
      since === undefined ? "?" : Math.round((Date.now() - since) / 1000);
    const heap = module.diagnostic().heap;
    const heapMiB = heap === undefined ? "?" : Math.round(heap / 2 ** 20);
    this.line(
      `done ${module.relativeModuleId} ${seconds}s worker-heap=${heapMiB}MiB`,
    );
  }

  onTestRunEnd(): void {
    clearInterval(this.timer);
  }
}
