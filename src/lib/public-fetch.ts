import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

// Everything that isn't the public internet: this machine, private networks, cloud metadata and reserved ranges.
const blocked4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) blocked4.addSubnet(net, bits);
const public6 = new BlockList();
public6.addSubnet("2000::", 3, "ipv6");
const blocked6 = new BlockList();
blocked6.addSubnet("2001::", 23, "ipv6");
blocked6.addSubnet("2001:db8::", 32, "ipv6");
blocked6.addSubnet("2002::", 16, "ipv6"); // wraps an IPv4 address

export function isPublicAddress(ip: string): boolean {
  if (isIP(ip) === 4) return !blocked4.check(ip);
  if (isIP(ip) === 6) return public6.check(ip, "ipv6") && !blocked6.check(ip, "ipv6");
  return false;
}

// Checked at the moment of connecting, so a name can't point somewhere else after passing the check.
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, found) => {
    const addresses = (found as LookupAddress[] | undefined)?.filter(a => isPublicAddress(a.address)) ?? [];
    if (err || !addresses.length) callback(err ?? Object.assign(new Error("Not a public address"), { code: "ENOTFOUND" }), "", 4);
    else if (options.all) callback(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

export interface PublicResponse { url: string; type: string; body: Buffer; }

/** Reads an https address somebody typed in. Refuses anything private, very large or slow. */
export async function fetchPublic(address: string, maxBytes: number, redirects = 5): Promise<PublicResponse> {
  const url = new URL(address);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (url.protocol !== "https:" || url.port || url.username || isIP(host)) throw new Error("Only ordinary https addresses can be read.");

  const res = await new Promise<PublicResponse | { redirect: string }>((resolve, reject) => {
    const req = request(url, {
      lookup: publicLookup,
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; site-preview)", Accept: "text/html,image/*;q=0.9,*/*;q=0.5", "Accept-Encoding": "identity" },
    }, r => {
      const status = r.statusCode ?? 0;
      if (status >= 300 && status < 400 && r.headers.location) { r.destroy(); resolve({ redirect: r.headers.location }); return; }
      if (status !== 200 || (r.headers["content-encoding"] ?? "identity") !== "identity") { r.destroy(); reject(new Error(`Answered ${status}`)); return; }
      const chunks: Buffer[] = [];
      let size = 0;
      r.on("data", (c: Buffer) => {
        size += c.length;
        if (size > maxBytes) { r.destroy(); reject(new Error("Too large")); } else chunks.push(c);
      });
      r.on("end", () => resolve({ url: url.href, type: (r.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase(), body: Buffer.concat(chunks) }));
      r.on("error", reject);
    });
    req.on("error", reject);
    req.end();
  });

  if (!("redirect" in res)) return res;
  if (!redirects) throw new Error("Too many redirects");
  return fetchPublic(new URL(res.redirect, url).href, maxBytes, redirects - 1);
}
