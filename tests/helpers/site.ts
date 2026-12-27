// For the browser tests: the built site and the stand-in service over HTTPS, so that the
// cookies behave as on the real site. The practice site is on 127.0.0.1, the home on
// localhost: two sites, each with its own cookies.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, existsSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { test as base } from "@playwright/test";
import { Service } from "./service";

const DIST = path.resolve("dist");
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

let certificate: { key: Buffer; cert: Buffer } | undefined;
function selfSigned() {
  if (certificate) return certificate;
  const folder = mkdtempSync(path.join(tmpdir(), "stand-in-"));
  execFileSync(
    "openssl",
    ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=localhost",
      "-keyout", path.join(folder, "key.pem"), "-out", path.join(folder, "cert.pem")],
    { stdio: "ignore" },
  );
  certificate = {
    key: readFileSync(path.join(folder, "key.pem")),
    cert: readFileSync(path.join(folder, "cert.pem")),
  };
  rmSync(folder, { recursive: true, force: true });
  return certificate;
}

async function toRequest(origin: string, incoming: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) chunks.push(chunk as Buffer);
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers))
    if (!name.startsWith(":") && typeof value === "string") headers.set(name, value);
  const method = incoming.method ?? "GET";
  return new Request(origin + incoming.url, {
    method,
    headers,
    ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
  });
}

async function send(response: Response, outgoing: ServerResponse) {
  const headers: Record<string, string | string[]> = Object.fromEntries(response.headers);
  const cookies = response.headers.getSetCookie();
  if (cookies.length) headers["set-cookie"] = cookies;
  outgoing.writeHead(response.status, headers);
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}

/** A file of the built site, with the clean addresses that Pages gives its pages. */
function file(url: URL, dist: string): Response {
  let name = path.join(dist, decodeURIComponent(url.pathname));
  if (url.pathname === "/") name = path.join(dist, "index.html");
  else if (!path.extname(name)) name += ".html";
  if (!name.startsWith(dist) || !existsSync(name) || !statSync(name).isFile())
    return new Response("not found", { status: 404 });
  return new Response(readFileSync(name), {
    headers: { "Content-Type": TYPES[path.extname(name)] ?? "application/octet-stream" },
  });
}

async function listen(
  host: string,
  answer: (request: Request) => Promise<Response>,
): Promise<{ server: Server; origin: string }> {
  let origin = "";
  const server = createServer(selfSigned(), (incoming, outgoing) => {
    void toRequest(origin, incoming)
      .then(answer)
      .then((response) => send(response, outgoing))
      // A service that is down gives no answer at all.
      .catch(() => incoming.socket.destroy());
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `https://${host}:${(server.address() as AddressInfo).port}`;
  return { server, origin };
}

export class Site {
  readonly service = new Service();
  practice = "";
  home = "";
  // Another build can take its place, as at a release.
  dist = DIST;
  // Who is signed in at the home; the real one asks "Continue as", this one continues.
  homeAccount: number | undefined;
  private servers: Server[] = [];

  async start() {
    const practice = await listen("127.0.0.1", async (request) => {
      const url = new URL(request.url);
      return url.pathname.startsWith("/api/") ? this.service.handle(request) : file(url, this.dist);
    });
    const home = await listen("localhost", async (request) => {
      const url = new URL(request.url);
      const page = (title: string) =>
        new Response(`<!doctype html><title>${title}</title><h1>${title}</h1>`, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      if (url.pathname === "/go" && this.homeAccount !== undefined) {
        const ticket = this.service.ticket(this.homeAccount, url.searchParams.get("c") ?? "");
        return Response.redirect(`${this.practice}/api/enter?ticket=${ticket}`, 303);
      }
      if (url.pathname === "/go") return page("Sign in at home");
      if (url.pathname === "/out") return page("Signed out");
      return page("Home");
    });
    this.practice = this.service.practiceOrigin = practice.origin;
    this.home = this.service.homeOrigin = home.origin;
    this.servers = [practice.server, home.server];
  }

  async stop() {
    for (const server of this.servers) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  }
}

export const test = base.extend<{ site: Site }>({
  site: async ({}, use) => {
    const site = new Site();
    await site.start();
    await use(site);
    await site.stop();
  },
  baseURL: async ({ site }, use) => use(site.practice),
});
