// Where push requests may connect (M6b, defence in depth). Server-only.
//
// lib/push-subscription.ts only lets endpoints on the known push services through, and checks that
// both URL parsers read the same host. In case a push service host ever resolved to an internal
// address (or the check above had a hole), web-push sends through pushAgent(): an https.Agent whose
// DNS lookup refuses every address that isn't on the public internet, and which refuses to connect
// to such an address written directly as the host.
import "server-only";
import { type LookupAddress, type LookupAllOptions, type LookupOneOptions, lookup as dnsLookup } from "node:dns";
import { Agent, type AgentOptions } from "node:https";
import { BlockList, isIP } from "node:net";
import type { Socket } from "node:net";

/** Not on the public internet: loopback, private, link-local, shared (CGNAT), reserved and the like. */
const BLOCKED = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], // "this network"
  ["10.0.0.0", 8], // private (RFC 1918)
  ["100.64.0.0", 10], // shared address space (CGNAT)
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local (cloud metadata services live here)
  ["172.16.0.0", 12], // private (RFC 1918)
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.168.0.0", 16], // private (RFC 1918)
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, and broadcast
  ["192.88.99.0", 24], // former 6to4 relay anycast
] as const) {
  BLOCKED.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 128], // unspecified
  ["::1", 128], // loopback
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
  ["fec0::", 10], // site-local (deprecated)
  ["ff00::", 8], // multicast
  ["2001:db8::", 32], // documentation
  ["100::", 64], // discard
  ["2001::", 32], // Teredo (tunnels to an IPv4 address)
  ["2002::", 16], // 6to4 (tunnels to an IPv4 address)
  ["64:ff9b:1::", 48], // NAT64 local use
  ["::ffff:0:0:0", 96], // SIIT (IPv4-translated)
] as const) {
  BLOCKED.addSubnet(net, prefix, "ipv6");
}

/** The IPv4 address inside an IPv4-mapped, IPv4-compatible or NAT64 IPv6 address, or null. */
function embeddedIpv4(address: string): string | null {
  const lower = address.toLowerCase();
  const dotted = /^(?:::ffff:|::|64:ff9b::)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(lower);
  if (dotted) return dotted[1];
  const hex = /^(?:::ffff:|::|64:ff9b::)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(lower);
  if (hex) {
    const high = Number.parseInt(hex[1], 16);
    const low = Number.parseInt(hex[2], 16);
    return [high >> 8, high & 255, low >> 8, low & 255].join(".");
  }
  return null;
}

/** True for an address push requests must never reach (anything that isn't a public IP address). */
export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return BLOCKED.check(address, "ipv4");
  if (family === 6) {
    const inner = embeddedIpv4(address);
    if (inner !== null) return isIP(inner) !== 4 || BLOCKED.check(inner, "ipv4");
    return BLOCKED.check(address, "ipv6");
  }
  return true;
}

class BlockedAddressError extends Error {
  readonly code = "EPUSHBLOCKED";
  constructor() {
    super("A push request was refused: the address isn't on the public internet.");
    this.name = "BlockedAddressError";
  }
}

type LookupCallback = (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

/**
 * dns.lookup, refusing the answer if any address in it is blocked (so a name that resolves to a
 * public and a private address can't be used either). Same signature as dns.lookup, as the socket
 * connect option `lookup` expects, with or without `all`.
 */
export function safeLookup(hostname: string, options: LookupOneOptions | LookupAllOptions | number, callback: LookupCallback): void {
  const opts = typeof options === "number" ? { family: options } : options;
  dnsLookup(hostname, { ...opts, all: true }, (error, addresses) => {
    if (error) return callback(error, opts.all ? [] : "", undefined);
    if (addresses.length === 0 || addresses.some((a) => isBlockedAddress(a.address))) return callback(new BlockedAddressError(), opts.all ? [] : "", undefined);
    if (opts.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

/** An https.Agent that only connects to public addresses. */
export class PublicOnlyAgent extends Agent {
  constructor(options: AgentOptions = {}) {
    super({ ...options, lookup: safeLookup as AgentOptions["lookup"] });
  }

  // An address written as the host skips DNS (and so the lookup above): check it here.
  override createConnection(...args: Parameters<Agent["createConnection"]>): ReturnType<Agent["createConnection"]> {
    const [options, callback] = args as unknown as [{ host?: string; hostname?: string }, ((error: Error | null, socket?: Socket) => void) | undefined];
    const host = (options?.host ?? options?.hostname ?? "").replace(/^\[|\]$/g, "");
    if (isIP(host) && isBlockedAddress(host)) {
      const error = new BlockedAddressError();
      if (typeof callback === "function") {
        callback(error);
        return undefined as unknown as ReturnType<Agent["createConnection"]>;
      }
      throw error;
    }
    return super.createConnection(...args);
  }
}

let agent: PublicOnlyAgent | null = null;

/** The one agent push requests go through (keeps connections to the push services alive). */
export function pushAgent(): PublicOnlyAgent {
  agent ??= new PublicOnlyAgent({ keepAlive: true, maxSockets: 16 });
  return agent;
}
