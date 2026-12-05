// Where push requests may connect (M6b review, B1 defence in depth): the address filter, the DNS
// lookup that applies it, and the https.Agent web-push sends through. No request leaves the
// machine: the names used resolve locally (localhost) or are IP addresses (no DNS query).
import { request } from "node:https";
import { describe, expect, it } from "vitest";
import { PublicOnlyAgent, isBlockedAddress, pushAgent, safeLookup } from "@/lib/push-network";

describe("isBlockedAddress", () => {
  it.each([
    "127.0.0.1",
    "127.255.255.254",
    "0.0.0.0",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "100.127.255.255",
    "192.0.0.8",
    "198.18.0.1",
    "224.0.0.1",
    "255.255.255.255",
    "::",
    "::1",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "FE80::abcd",
    "ff02::1",
    "::ffff:127.0.0.1",
    "::ffff:10.0.0.5",
    "::ffff:169.254.169.254",
    "::ffff:7f00:1",
    "::ffff:a9fe:a9fe",
    "::127.0.0.1",
    "64:ff9b::10.0.0.5",
    "64:ff9b::a00:5",
    "2001:db8::1",
    "192.88.99.1",
    "2002:7f00:1::",
    "2001:0:4136:e378::1",
    "64:ff9b:1::a00:1",
    "::ffff:0:7f00:1",
    "not an address",
    "",
  ])("blocks %s", (address) => {
    expect(isBlockedAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "142.250.80.10", "17.253.144.10", "172.32.0.1", "100.128.0.1", "2607:f8b0:4004:c07::5f", "2a00:1450:4001:82a::200a", "::ffff:8.8.8.8", "64:ff9b::808:808"])("allows %s", (address) => {
    expect(isBlockedAddress(address)).toBe(false);
  });
});

const lookup = (host: string, options: Parameters<typeof safeLookup>[1]) =>
  new Promise<{ error: NodeJS.ErrnoException | null; address: unknown; family?: number }>((resolve) => {
    safeLookup(host, options, (error, address, family) => resolve({ error, address, family }));
  });

describe("safeLookup", () => {
  it("refuses names and addresses that resolve to internal addresses, in both answer shapes", async () => {
    for (const host of ["localhost", "127.0.0.1", "10.0.0.5", "169.254.169.254", "::1"]) {
      expect((await lookup(host, {})).error, host).toMatchObject({ code: "EPUSHBLOCKED" });
      expect((await lookup(host, { all: true })).error, host).toMatchObject({ code: "EPUSHBLOCKED" });
    }
  });

  it("passes public addresses through in the shape asked for", async () => {
    expect(await lookup("8.8.8.8", {})).toEqual({ error: null, address: "8.8.8.8", family: 4 });
    expect(await lookup("8.8.8.8", 4)).toEqual({ error: null, address: "8.8.8.8", family: 4 });
    expect(await lookup("8.8.8.8", { all: true })).toEqual({ error: null, address: [{ address: "8.8.8.8", family: 4 }], family: undefined });
  });
});

/** An https request through the agent; resolves with the error it failed with. */
function failure(agent: PublicOnlyAgent, hostname: string): Promise<NodeJS.ErrnoException> {
  return new Promise((resolve, reject) => {
    const req = request({ hostname, port: 9, path: "/", method: "POST", agent, timeout: 2000 }, () => reject(new Error("expected no response")));
    req.on("error", (error) => resolve(error as NodeJS.ErrnoException));
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.end();
  });
}

describe("PublicOnlyAgent", () => {
  it("refuses to connect to a name that resolves to an internal address", async () => {
    expect(await failure(new PublicOnlyAgent(), "localhost")).toMatchObject({ code: "EPUSHBLOCKED" });
  });

  it("refuses an internal address written as the host (no DNS lookup happens for those)", async () => {
    for (const host of ["127.0.0.1", "10.0.0.5", "169.254.169.254", "::1"]) {
      expect(await failure(new PublicOnlyAgent(), host), host).toMatchObject({ code: "EPUSHBLOCKED" });
    }
  });

  it("is one shared agent for every push request", () => {
    expect(pushAgent()).toBe(pushAgent());
    expect(pushAgent()).toBeInstanceOf(PublicOnlyAgent);
  });
});
