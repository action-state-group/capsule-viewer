// SPDX-License-Identifier: BSD-3-Clause
// The CI progress log (capsule-viewer#1069): what a stalled run still prints,
// and that vitest.config.ts loads it in GitHub Actions.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TestModule } from "vitest/node";
import ProgressReporter from "./setup/progress-reporter.js";

const testModule = (id: string) =>
  ({
    relativeModuleId: id,
    diagnostic: () => ({ heap: undefined }),
  }) as unknown as TestModule;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the progress reporter", () => {
  it("names a file that never ends, each minute and when the run ends", () => {
    vi.useFakeTimers();
    const out: string[] = [];
    vi.spyOn(process.stdout, "write").mockImplementation((text) => {
      out.push(String(text));
      return true;
    });
    const reporter = new ProgressReporter();
    reporter.onTestRunStart();
    reporter.onTestModuleQueued(testModule("stuck.test.ts"));
    reporter.onTestModuleQueued(testModule("ok.test.ts"));
    reporter.onTestModuleEnd(testModule("ok.test.ts"));
    vi.advanceTimersByTime(60_000);
    reporter.onTestRunEnd();
    vi.advanceTimersByTime(60_000);

    expect(out.map((line) => line.replace(/^\[[^\]]*\] /, ""))).toEqual([
      "queued stuck.test.ts\n",
      "queued ok.test.ts\n",
      "done ok.test.ts 0s worker-heap=?MiB\n",
      "queued, not ended: stuck.test.ts (60s)\n",
      "run ended; queued, not ended: stuck.test.ts (60s)\n",
    ]);
  });

  it("is loaded by a run in GitHub Actions", () => {
    const out = execFileSync(
      process.execPath,
      ["node_modules/vitest/vitest.mjs", "run", "test/hang-ceiling.test.ts"],
      {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        env: { ...process.env, GITHUB_ACTIONS: "true" },
        encoding: "utf8",
      },
    );
    expect(out).toMatch(/\] queued test\/hang-ceiling\.test\.ts\n/);
    expect(out).toMatch(/\] done test\/hang-ceiling\.test\.ts \d+s /);
  });
});
