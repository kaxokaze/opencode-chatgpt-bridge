# opencode-chatgpt-bridge

A standalone local MCP bridge that lets ChatGPT control `opencode` sessions running on your own computer.

## Windows quick start

Requirements: Node.js 20+, Git, pnpm 10+, OpenCode installed and authenticated, and Cloudflare Tunnel.

Install pnpm and cloudflared:

```powershell
npm install -g pnpm
winget install --id Cloudflare.cloudflared
```

Clone and build:

```powershell
git clone https://github.com/kaxokaze/opencode-chatgpt-bridge.git
cd opencode-chatgpt-bridge
pnpm install
pnpm run build
```

Initialize with the directory containing your repositories (change it to your actual folder):

```powershell
pnpm run init -- --allowed-roots "$HOME\Documents\GitHub" --force
```

Start the bridge:

```powershell
pnpm start
```

Windows initialization selects Cloudflare Tunnel by default and writes Windows-safe repository path separators. The bridge prints a public HTTPS MCP URL and tokenized connector URL. Keep the terminal open while using the connector.

If PowerShell cannot find `cloudflared` after installation, open a new PowerShell window and run `cloudflared --version`.

## macOS / Linux quick start

```bash
git clone https://github.com/yuga-hashimoto/opencode-chatgpt-bridge.git
cd opencode-chatgpt-bridge
pnpm install
pnpm run build
pnpm run init -- --allowed-roots /path/to/repos
pnpm start
```

The initializer defaults to Tailscale Funnel on macOS/Linux. Choose Cloudflare with `OPENCODE_BRIDGE_TUNNEL=cloudflare` when needed.

## Requirements

- Node.js 20+
- pnpm 10+
- `opencode` installed and authenticated locally
- `cloudflared` for Cloudflare Quick Tunnels, or Tailscale CLI for Tailscale Funnel

Run `opencode` once inside a repo and confirm your model provider is configured. The bridge starts `opencode serve` for each repo and talks to it over HTTP.

## ChatGPT setup

Open https://chatgpt.com/#settings/Connectors. Enable Developer Mode under Settings -> Apps & Connectors -> Advanced settings, then choose Settings -> Connectors -> Create. Use the public HTTPS MCP URL and token printed by the bridge. Keep the token private.

## Background startup

The bundled background service commands currently use macOS LaunchAgents and are not supported on Windows. On Windows, keep the terminal open while the bridge runs. Windows Task Scheduler support is not included yet.

## Security

- OpenCode servers bind to `127.0.0.1`; only the bridge is exposed through the tunnel.
- Keep `OPENCODE_BRIDGE_ALLOWED_ROOTS` narrow.
- Always use the generated bridge token for tunneled use.
- Review diffs before committing or pushing changes.
- Treat the bridge as a privileged local automation gateway.