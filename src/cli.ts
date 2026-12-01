#!/usr/bin/env node
import process from "node:process";
import { execPath } from "node:process";
import { delimiter } from "node:path";
import { loadConfig, splitAllowedRoots } from "./config/env.js";
import { initEnv } from "./config/bootstrap.js";
import { createRuntime, startHttpServer } from "./server/http.js";
import { checkOpencodeCli } from "./opencode/setup.js";
import { getSetupGuide } from "./setupGuide.js";
import { startCloudflareTunnel } from "./tunnel/cloudflare.js";
import { startTailscaleFunnel } from "./tunnel/tailscale.js";
import { getServiceStatus, installService, uninstallService } from "./service/launchd.js";

function hasFlag(flag: string): boolean { return process.argv.slice(2).includes(flag); }
function getArgValue(name: string): string | undefined {
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (item === name) return argv[i + 1];
    if (item?.startsWith(`${name}=`)) return item.slice(name.length + 1);
  }
  return undefined;
}

function printHelp(): void {
  console.log(`opencode-chatgpt-bridge

Usage:
  opencode-chatgpt-bridge init [--allowed-roots <path${delimiter}path>]
  opencode-chatgpt-bridge start [options]
  opencode-chatgpt-bridge doctor [options]

Common options:
  --host <host>                  Bridge host, default 127.0.0.1
  --port <port>                  Bridge port, default 8787
  --allowed-roots <paths>        Repository roots separated by "${delimiter}"
  --token <token>                Bearer token for /mcp
  --tunnel cloudflare|tailscale|none
  --opencode-bin <bin>           opencode binary, default opencode

Built-in background service commands currently use macOS LaunchAgents.
`);
}

function printServiceStatus(status: Awaited<ReturnType<typeof getServiceStatus>>): void {
  console.log(JSON.stringify(status, null, 2));
  if (status.loaded) console.log(`Service is loaded${status.pid ? ` with pid ${status.pid}` : ""}.`);
  else if (status.installed) console.log("Service file exists but is not loaded.");
  else console.log("Service is not installed.");
  console.log(`Logs: ${status.stdoutPath}`);
  console.log(`Errors: ${status.stderrPath}`);
}

async function main(): Promise<void> {
  const command = process.argv[2]?.startsWith("--") ? "start" : process.argv[2] ?? "start";
  if (command === "help" || hasFlag("--help") || hasFlag("-h")) { printHelp(); return; }
  if (["install-service", "uninstall-service", "service-status"].includes(command) && process.platform === "win32") {
    throw new Error("The built-in background service uses macOS LaunchAgents and is not supported on Windows. Run `pnpm start` in a terminal.");
  }
  if (command === "init") {
    const rootsValue = getArgValue("--allowed-roots");
    const roots = rootsValue ? splitAllowedRoots(rootsValue) : undefined;
    const result = await initEnv({ allowedRoots: roots, force: hasFlag("--force") });
    if (result.created) console.log(`Created ${result.path}\nNext: run ` + "`pnpm run build`" + " and then " + "`pnpm start`" + ".");
    else console.log(`${result.path} already exists. Use --force to overwrite.`);
    return;
  }
  if (command === "install-service") {
    const config = loadConfig(process.argv.slice(3));
    const status = await installService({ repoDir: process.cwd(), nodeBin: execPath, tailscaleBin: config.tailscaleBin, bridgeToken: config.bridgeToken });
    printServiceStatus(status); return;
  }
  if (command === "uninstall-service") { printServiceStatus(await uninstallService()); return; }
  if (command === "service-status") { printServiceStatus(await getServiceStatus()); return; }
  const config = loadConfig(command === "start" || command === "doctor" ? process.argv.slice(3) : process.argv.slice(2));
  const opencodeStatus = await checkOpencodeCli(config);
  if (command === "doctor") { console.log(getSetupGuide({ config, localUrl: `http://${config.host}:${config.port}`, opencodeStatus })); return; }
  const runtime = createRuntime(config);
  await startHttpServer(runtime);
  const localUrl = `http://${config.host}:${config.port}`;
  let publicUrl: string | undefined;
  let tunnelProcess: import("node:child_process").ChildProcess | undefined;
  if (config.tunnel === "cloudflare") {
    console.log("Starting Cloudflare quick tunnel...");
    const tunnel = startCloudflareTunnel(config.cloudflaredBin, localUrl);
    tunnelProcess = tunnel.process; publicUrl = await tunnel.url;
  }
  if (config.tunnel === "tailscale") {
    console.log("Starting Tailscale Funnel...");
    const tunnel = startTailscaleFunnel(config.tailscaleBin, localUrl);
    tunnelProcess = tunnel.process; publicUrl = await tunnel.url;
  }
  if (tunnelProcess) {
    const stopTunnel = () => tunnelProcess?.kill();
    process.once("exit", stopTunnel); process.once("SIGINT", stopTunnel); process.once("SIGTERM", stopTunnel);
  }
  console.log(getSetupGuide({ config, localUrl, publicUrl, opencodeStatus }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});