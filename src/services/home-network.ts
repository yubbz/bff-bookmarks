import { Request } from "express";

/**
 * Decides whether a request comes from the home network.
 *
 * - Through Cloudflare (tunnel): Cloudflare always sets CF-Connecting-IP to the
 *   visitor's real IP and overwrites anything the client sends, so it is home
 *   only if that IP equals the home's current public IP. The BFF runs at home,
 *   so it learns that IP by asking Cloudflare what its own egress IP is.
 * - No Cloudflare header: the request reached the BFF directly, which is only
 *   possible from the LAN; it is home only if it also comes from a private address.
 *
 * Anything uncertain (header present but home IP unknown, etc.) is treated as away.
 */

const TRACE_URL = "https://1.1.1.1/cdn-cgi/trace";
const REFRESH_MS = 5 * 60 * 1000;

let homeIp: string | null = null;

async function refreshHomeIp(): Promise<void> {
  try {
    const response = await fetch(TRACE_URL, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    const ip = /^ip=(.+)$/m.exec(text)?.[1]?.trim();
    if (!ip) throw new Error("no ip= line in trace response");
    if (ip !== homeIp) console.log(`Home public IP is now ${ip}`);
    homeIp = ip;
  } catch (error) {
    // Keep the last known IP; a single failed refresh shouldn't lock you out.
    console.error("Could not refresh home public IP:", error);
  }
}

export function startHomeIpRefresh(): void {
  void refreshHomeIp();
  setInterval(() => void refreshHomeIp(), REFRESH_MS).unref();
}

function normalizeIp(ip: string | undefined): string {
  return (ip ?? "").trim().replace(/^::ffff:/i, "").toLowerCase();
}

function isPrivateAddress(ip: string): boolean {
  return (
    /^10\./.test(ip) ||
    /^192\.168\./.test(ip) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    /^127\./.test(ip) ||
    ip === "::1" ||
    /^f[cd][0-9a-f]{2}:/.test(ip) || // fc00::/7 unique local
    /^fe[89ab][0-9a-f]:/.test(ip) // fe80::/10 link local
  );
}

export function isHomeRequest(req: Request): boolean {
  const cfIp = req.get("cf-connecting-ip");
  if (cfIp !== undefined) {
    return homeIp !== null && normalizeIp(cfIp) === normalizeIp(homeIp);
  }
  return isPrivateAddress(normalizeIp(req.socket.remoteAddress));
}
