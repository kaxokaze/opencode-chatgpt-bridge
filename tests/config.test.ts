import { describe, expect, it } from "vitest";
import { delimiter, resolve } from "node:path";
import { loadConfig, maskToken, splitAllowedRoots } from "../src/config/env.js";

describe("loadConfig", () => {
  it("parses CLI arguments", () => {
    const config = loadConfig(["--host", "127.0.0.1", "--port", "9999", "--allowed-roots", `/tmp${delimiter}/var/tmp`, "--token", "secret-token", "--tunnel", "cloudflare"]);
    expect(config.host).toBe("127.0.0.1");
    expect(config.port).toBe(9999);
    expect(config.allowedRoots).toContain(resolve("/tmp"));
    expect(config.allowedRoots).toContain(resolve("/var/tmp"));
    expect(config.bridgeToken).toBe("secret-token");
    expect(config.tunnel).toBe("cloudflare");
  });
  it("keeps Windows drive letters intact when splitting roots", () => {
    const roots = splitAllowedRoots(`C:\\Users\\kaxokaze\\Projects${delimiter}D:\\Work`);
    expect(roots).toEqual([resolve("C:\\Users\\kaxokaze\\Projects"), resolve("D:\\Work")]);
  });
  it("uses a supported platform default tunnel", () => {
    expect(["cloudflare", "tailscale"]).toContain(loadConfig([]).tunnel);
  });
  it("masks tokens", () => {
    expect(maskToken("abcdefghijk")).toBe("abcd…hijk");
    expect(maskToken("short")).toBe("********");
  });
});