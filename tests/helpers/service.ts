// A stand-in for the accounts service, in memory: the routes that the practice site calls, as
// the real one answers them. The real one is in another repository. All people are invented.
import { createHash, randomBytes } from "node:crypto";
import { keyOf } from "../../src/key";

type Group = "owner" | "teacher" | "student" | "own-student" | "screen";
export interface Person {
  id: number;
  group: Group;
  name: string;
  username: string;
  classes: { prefix: string; name: string; own: boolean }[];
  // Students only, on the teacher page.
  reissue?: boolean;
}
interface Saved {
  revision: number;
  progress: string | null;
  updatedAt: number | null;
  savedAt: number | null;
}
interface Session {
  account: number;
  form: boolean;
}

const token = () => randomBytes(32).toString("base64url");
const challengeOf = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");
const PROGRESS = /^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/;

export class Service {
  readonly people = new Map<number, Person>();
  private keys = new Map<number, string>();
  readonly progress = new Map<number, Saved>();
  readonly sessions = new Map<string, Session>();
  private tickets = new Map<string, { account: number; challenge: string }>();
  private signOuts = new Map<string, number>();
  // What was asked, for tests: "PUT /api/progress".
  readonly log: string[] = [];
  // No request gets an answer.
  offline = false;
  tooMany = false;
  constructor(
    public homeOrigin = "http://home.test",
    public practiceOrigin = "http://practice.test",
  ) {}

  async add(person: Person, password = "") {
    this.people.set(person.id, person);
    if (password)
      this.keys.set(person.id, await keyOf(person.username, password));
    return person;
  }

  /** A session as /api/enter or the form opens it, with the cookies of the practice site. */
  open(account: number, form = false) {
    const id = token();
    this.sessions.set(id, { account, form });
    return { token: id, cookies: this.cookies(id, account) };
  }

  /** What the home does when somebody is signed in there and continues. */
  ticket(account: number, challenge: string) {
    const id = token();
    this.tickets.set(id, { account, challenge });
    return id;
  }

  /** The value of a sign-out that starts at the home. */
  signOutValue(account: number) {
    const v = token();
    this.signOuts.set(v, account);
    return v;
  }

  /** Signed out elsewhere: by the devices page, or a new password. */
  end(account: number) {
    for (const [id, session] of this.sessions)
      if (session.account === account) this.sessions.delete(id);
  }

  private cookies(session: string, account: number) {
    return [
      `__Host-s=${session}; Path=/; Max-Age=86400; HttpOnly; Secure; SameSite=Lax`,
      `signed-in=${account}; Path=/; Max-Age=86400; Secure; SameSite=Lax`,
    ];
  }

  async handle(request: Request): Promise<Response> {
    const url = new URL(request.url),
      route = `${request.method} ${url.pathname}`;
    this.log.push(route);
    if (this.offline) throw new TypeError("offline");
    const origin = request.headers.get("Origin");
    if (request.method !== "GET" && origin && origin !== this.practiceOrigin)
      return fail(403, "not_allowed");
    const jar = cookiesOf(request),
      session = this.sessions.get(jar.get("__Host-s") ?? "");
    if (route === "GET /api/start") {
      const to =
          url.searchParams.get("to") === "teacher" ? "teacher" : "practice",
        from = url.searchParams.get("from") === "home" ? "&from=home" : "",
        verifier = token();
      return seeOther(
        `${this.homeOrigin}/go?to=${to}&c=${challengeOf(verifier)}${from}`,
        [
          `__Host-f=${to}.${verifier}; Path=/; Max-Age=1800; HttpOnly; Secure; SameSite=Lax`,
        ],
      );
    }
    if (route === "GET /api/enter") {
      const id = url.searchParams.get("ticket") ?? "",
        ticket = this.tickets.get(id),
        [to, verifier = ""] = (jar.get("__Host-f") ?? "").split(".");
      this.tickets.delete(id);
      if (!ticket || ticket.challenge !== challengeOf(verifier))
        return seeOther(`${this.practiceOrigin}/?signin=again`);
      return seeOther(
        `${this.practiceOrigin}/${to === "teacher" ? "teacher" : ""}`,
        [
          ...this.open(ticket.account).cookies,
          "__Host-f=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
        ],
      );
    }
    if (route === "GET /api/out") return seeOther(`${this.homeOrigin}/out`);
    if (route === "POST /api/session") {
      const body = await bodyOf(request);
      if (!body) return fail(422, "bad_message");
      if (this.tooMany) return fail(429, "too_many");
      const person = [...this.people.values()].find(
        (p) => p.username === body.username,
      );
      if (!person || this.keys.get(person.id) !== body.key)
        return fail(401, "bad_password");
      const { cookies } = this.open(person.id, true);
      return reply(this.me(person.id, true), 200, cookies);
    }
    // Every other route needs a session; a dead one loses its cookies.
    if (!session)
      return fail(
        401,
        "no_session",
        jar.has("__Host-s") || jar.has("signed-in") ? ENDED : [],
      );
    if (route === "GET /api/me")
      return reply(this.me(session.account, session.form));
    if (route === "PUT /api/progress") return this.put(request, session);
    if (route === "POST /api/signout") {
      const body = await bodyOf(request);
      if (!body) return fail(422, "bad_message");
      if (body.v !== undefined) {
        const account = this.signOuts.get(body.v as string);
        if (account !== session.account) return fail(409, "confirm");
        this.signOuts.delete(body.v as string);
      }
      this.sessions.delete(jar.get("__Host-s")!);
      return new Response(null, { status: 204, headers: lines(ENDED) });
    }
    if (route === "GET /api/teacher") return this.teacher(session.account);
    return fail(404, "not_found");
  }

  private me(account: number, form: boolean) {
    const { reissue: _, ...person } = this.people.get(account)!,
      saved = this.progress.get(account);
    return {
      account: person,
      revision: saved?.revision ?? 0,
      progress: saved?.progress ?? null,
      updatedAt: saved?.updatedAt ?? null,
      home: this.homeOrigin,
      form,
    };
  }

  private async put(request: Request, session: Session) {
    const body = await bodyOf(request);
    const count = (x: unknown) => Number.isSafeInteger(x) && (x as number) >= 0;
    if (
      !body ||
      !count(body.account) ||
      !count(body.baseRevision) ||
      !count(body.updatedAt) ||
      typeof body.progress !== "string" ||
      !PROGRESS.test(body.progress)
    )
      return fail(422, "bad_message");
    if (body.account !== session.account) return fail(409, "other_account");
    const saved = this.progress.get(session.account);
    if (body.baseRevision !== (saved?.revision ?? 0))
      return reply(
        {
          error: "conflict",
          message: "the online copy has changed",
          revision: saved?.revision ?? 0,
          progress: saved?.progress ?? null,
          updatedAt: saved?.updatedAt ?? null,
        },
        409,
      );
    const revision = (saved?.revision ?? 0) + 1;
    this.progress.set(session.account, {
      revision,
      progress: body.progress,
      updatedAt: body.updatedAt as number,
      savedAt: Date.now(),
    });
    return reply({ revision });
  }

  private teacher(account: number) {
    const staff = this.people.get(account)!;
    if (staff.group !== "teacher" && staff.group !== "owner")
      return fail(403, "not_allowed");
    const own = new Set(staff.classes.map((c) => c.prefix));
    const students = [...this.people.values()]
      .filter((p) => p.group === "student" || p.group === "own-student")
      .map((p) => ({
        ...p,
        seen: p.classes.filter(
          (c) => staff.group === "owner" || own.has(c.prefix),
        ),
      }))
      .filter((p) => staff.group === "owner" || p.seen.length)
      .map((p) => {
        const saved = this.progress.get(p.id);
        return {
          id: p.id,
          name: p.name,
          classes: p.seen.map((c) => c.prefix),
          revision: saved?.revision ?? 0,
          progress: saved?.progress ?? null,
          updatedAt: saved?.updatedAt ?? null,
          savedAt: saved?.savedAt ?? null,
          reissue: !!p.reissue,
        };
      });
    return reply({ classes: staff.classes, students, home: this.homeOrigin });
  }
}

const ENDED = [
  "__Host-s=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  "signed-in=; Path=/; Max-Age=0; Secure; SameSite=Lax",
];
const lines = (cookies: string[], headers = new Headers()) => {
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return headers;
};
function reply(body: unknown, status = 200, cookies: string[] = []) {
  return new Response(JSON.stringify(body), {
    status,
    headers: lines(
      cookies,
      new Headers({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, no-store",
      }),
    ),
  });
}
const fail = (status: number, error: string, cookies: string[] = []) =>
  reply({ error, message: error }, status, cookies);
const seeOther = (location: string, cookies: string[] = []) =>
  new Response(null, {
    status: 303,
    headers: lines(cookies, new Headers({ Location: location })),
  });
export const cookiesOf = (request: Request) =>
  new Map(
    (request.headers.get("Cookie") ?? "")
      .split(";")
      .map((pair) => pair.trim().split("="))
      .filter(([name, value]) => name && value)
      .map(([name, ...value]) => [name!, value.join("=")]),
  );
async function bodyOf(
  request: Request,
): Promise<Record<string, unknown> | undefined> {
  try {
    const value: unknown = await request.json();
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}
