import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const tsxCli = resolve("node_modules/tsx/dist/cli.mjs");

describe("CLI", () => {
  it("prints help", async () => {
    const result = await execFileAsync(process.execPath, [tsxCli, "src/cli.ts", "help"], { timeout: 10000 });
    expect(result.stdout).toContain("opencode-chatgpt-bridge init");
    expect(result.stdout).toContain("opencode-chatgpt-bridge doctor");
  });
});
