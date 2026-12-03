// fetch() wrapper for the importers. The admin can paste any URL, so we only
// allow public http(s) hosts (no localhost / private ranges / metadata IPs),
// re-check every redirect hop, cap the response size and time out.

import dns from "node:dns/promises";
import net from "node:net";

const USER_AGENT = "blendjam-catalog-importer/1.0";

function ipv4ToInt(ip) {
  return ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
}

function inV4Range(ip, cidr) {
  const [base, bits] = cidr.split("/");
  const mask = bits === "0" ? 0 : (~0 << (32 - Number(bits))) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

const PRIVATE_V4 = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "224.0.0.0/3",
];

export function isPrivateIp(ip) {
  if (net.isIPv4(ip)) return PRIVATE_V4.some((r) => inV4Range(ip, r));
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
  }
  return true;
}

export class FetchError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

async function assertPublicUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new FetchError("That doesn't look like a URL.", 400);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new FetchError("Only http(s) URLs can be imported.", 400);
  }
  if (url.username || url.password) throw new FetchError("URLs with credentials are not allowed.", 400);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new FetchError(`Could not resolve ${host}.`, 400);
  if (addrs.some((a) => isPrivateIp(a.address))) {
    throw new FetchError("That host points at a private network address.", 400);
  }
  return url;
}

/** GET a public URL and return its body as text. */
export async function fetchText(raw, { maxBytes = 5_000_000, timeoutMs = 15_000, accept = "text/html,*/*" } = {}) {
  let url = await assertPublicUrl(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    for (let hop = 0; hop < 5; hop++) {
      const res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": USER_AGENT, accept, "accept-language": "en-US,en;q=0.8" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        url = await assertPublicUrl(new URL(res.headers.get("location"), url).toString());
        continue;
      }
      if (!res.ok) throw new FetchError(`${url.hostname} answered ${res.status}.`, res.status === 404 ? 404 : 502);
      const reader = res.body?.getReader();
      if (!reader) return "";
      const chunks = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) {
          await reader.cancel();
          throw new FetchError("The page is too large to import.", 413);
        }
        chunks.push(value);
      }
      return Buffer.concat(chunks).toString("utf8");
    }
    throw new FetchError("Too many redirects.", 502);
  } catch (err) {
    if (err instanceof FetchError) throw err;
    if (err?.name === "AbortError") throw new FetchError("The site took too long to answer.", 504);
    throw new FetchError(`Could not reach ${url.hostname}.`, 502);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(raw, opts) {
  const text = await fetchText(raw, { accept: "application/json", ...opts });
  try {
    return JSON.parse(text);
  } catch {
    throw new FetchError("The site did not return JSON.", 502);
  }
}
