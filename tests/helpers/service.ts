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
interface Totals {
  day: string;
  today: number;
  run: number;
  until: string | null;
  week: string;
  solved: number;
  days: number;
  at: number;
}
interface Saved {
  revision: number;
  totals?: Totals;
  progress: string | null;
  updatedAt: number | null;
  savedAt: number | null;
}
interface Place {
  account: number;
  name: string;
  solved: number;
  at: number;
}
interface Session {
  account: number;
  form: boolean;
  // The sessions of one sign-in end together.
  family: string;
  expires: number;
}

const token = () => randomBytes(32).toString("base64url");
const challengeOf = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");
const PROGRESS = /^DSP2\.[a-f0-9]{8}\.[A-Za-z0-9_-]+$/;
const MINUTE = 60_000, DAY = 24 * 60 * MINUTE;
const TICKET_MS = MINUTE, SIGN_OUT_MS = 10 * MINUTE;
const MAX_BODY = 64 * 1024, SAVES = 60, SAVES_MS = 10 * MINUTE;

export class Service {
  readonly people = new Map<number, Person>();
  private keys = new Map<number, string>();
  readonly progress = new Map<number, Saved>();
  readonly sessions = new Map<string, Session>();
  private tickets = new Map<string, { account: number; challenge: string; family: string; expires: number }>();
  private signOuts = new Map<string, { account: number; expires: number }>();
  private saves = new Map<number, { count: number; until: number }>();
  // The reminder of a sign-in, and the last time that an account chose.
  readonly reminders = new Map<string, { account: number; minute: number; zone: string; address: Record<string, string> | null }>();
  private times = new Map<number, number>();
  // Off the leaderboard by the student's own choice.
  readonly offBoard = new Set<number>();
  // The push service has ended the address of these sign-ins.
  readonly ended = new Set<string>();
  // The public half of an invented key pair.
  readonly pushKey = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
  // What was asked, for tests: "PUT /api/progress".
  readonly log: string[] = [];
  // No request gets an answer.
  offline = false;
  tooMany = false;
  // 503, for every route or for one, such as "PUT /api/progress".
  failing: boolean | string = false;
  /** The second address of the home; undefined: there is only one. */
  second: string | undefined;
  now: () => number = () => Date.now();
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
  open(account: number, form = false, family = token()) {
    const id = token(),
      group = this.people.get(account)?.group,
      days = group === "teacher" || group === "owner" ? 30 : 180;
    this.sessions.set(id, { account, form, family, expires: this.now() + days * DAY });
    return { token: id, cookies: this.cookies(id, account) };
  }

  /** What the home does when somebody is signed in there and continues. */
  ticket(account: number, challenge: string, family = token()) {
    const id = token();
    this.tickets.set(id, { account, challenge, family, expires: this.now() + TICKET_MS });
    return id;
  }

  ticketLives(id: string) {
    return (this.tickets.get(id)?.expires ?? 0) > this.now();
  }

  /** The value of a sign-out that starts at the home. */
  signOutValue(account: number) {
    const v = token();
    this.signOuts.set(v, { account, expires: this.now() + SIGN_OUT_MS });
    return v;
  }

  /** Signed out elsewhere: by the devices page, or a new password. */
  end(account: number) {
    for (const [id, session] of this.sessions)
      if (session.account === account) this.sessions.delete(id);
  }

  private live(id: string) {
    const session = this.sessions.get(id);
    return session && session.expires > this.now() ? session : undefined;
  }

  /** A sign-in on a browser that still carries a session ends that one's family. */
  private replace(jar: Map<string, string>, family?: string) {
    const id = jar.get("__Host-s") ?? "",
      old = this.live(id);
    if (!old) return;
    // A ticket of the same family: only the old practice session goes.
    if (old.family === family) this.sessions.delete(id);
    else
      for (const [other, session] of this.sessions)
        if (session.family === old.family) this.sessions.delete(other);
  }

  private cookies(session: string, account: number) {
    return [
      `__Host-s=${session}; Path=/; Max-Age=86400; HttpOnly; Secure; SameSite=Lax`,
      `signed-in=${account}; Path=/; Max-Age=86400; Secure; SameSite=Lax`,
    ];
  }

  async handle(request: Request): Promise<Response> {
    const response = await this.answer(request);
    response.headers.set("Date", new Date(this.now()).toUTCString());
    return response;
  }

  private async answer(request: Request): Promise<Response> {
    const url = new URL(request.url),
      route = `${request.method} ${url.pathname}`;
    this.log.push(route);
    if (this.offline) throw new TypeError("offline");
    if (this.failing === true || this.failing === route) return fail(503, "unavailable");
    const origin = request.headers.get("Origin");
    if (request.method !== "GET" && origin && origin !== this.practiceOrigin)
      return fail(403, "not_allowed");
    const jar = cookiesOf(request),
      session = this.live(jar.get("__Host-s") ?? "");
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
      if (!ticket || ticket.expires <= this.now() || ticket.challenge !== challengeOf(verifier))
        return seeOther(`${this.practiceOrigin}/?signin=again`);
      this.replace(jar, ticket.family);
      return seeOther(
        `${this.practiceOrigin}/${to === "teacher" ? "teacher" : ""}`,
        [
          ...this.open(ticket.account, false, ticket.family).cookies,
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
      this.replace(jar);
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
    if (route === "GET /api/reminder") {
      const mine = this.reminders.get(session.family);
      return reply({
        on: !!mine?.address,
        minute: (mine?.address ? mine.minute : this.times.get(session.account)) ?? 1200,
        zone: mine?.address ? mine.zone : null,
        key: this.pushKey,
        ended: this.ended.has(session.family),
      });
    }
    if (route === "PUT /api/reminder") {
      const body = await bodyOf(request),
        { minute, zone, address } = body ?? {};
      if (typeof minute !== "number" || minute % 30 || minute < 420 || minute > 1290 || typeof zone !== "string" || address === undefined)
        return fail(422, "bad_message");
      if (body!.account !== session.account) return fail(409, "other_account");
      this.times.set(session.account, minute);
      this.ended.delete(session.family);
      this.reminders.set(session.family, { account: session.account, minute, zone, address: address as Record<string, string> | null });
      return new Response(null, { status: 204 });
    }
    if (route === "POST /api/signout") {
      const body = await bodyOf(request);
      if (!body) return fail(422, "bad_message");
      if (body.v !== undefined) {
        const value = this.signOuts.get(body.v as string);
        if (value?.account !== session.account || value.expires <= this.now()) return fail(409, "confirm");
        this.signOuts.delete(body.v as string);
      }
      this.sessions.delete(jar.get("__Host-s")!);
      this.reminders.delete(session.family);
      if (this.second && body.v === undefined && !session.form)
        return reply({ url: `${this.second}/api/out?at=practice.test&signout=${token()}` }, 200, ENDED);
      return new Response(null, { status: 204, headers: lines(ENDED) });
    }
    if (route === "GET /api/board") return reply(this.boards(session.account));
    if (route === "PUT /api/board") {
      const body = await bodyOf(request);
      if (typeof body?.hidden !== "boolean") return fail(422, "bad_message");
      if (body.account !== session.account) return fail(409, "other_account");
      if (!this.isStudent(session.account)) return fail(403, "not_allowed");
      if (body.hidden) this.offBoard.add(session.account);
      else this.offBoard.delete(session.account);
      return new Response(null, { status: 204 });
    }
    if (route === "GET /api/teacher") return this.teacher(session.account);
    return fail(404, "not_found");
  }

  private isStudent(account: number) {
    const group = this.people.get(account)?.group;
    return group === "student" || group === "own-student";
  }
  /** The first places of these students: never more than half of them. */
  private first(most: number, among: (p: Person) => boolean) {
    const students = [...this.people.values()].filter((p) => this.isStudent(p.id) && among(p)),
      size = Math.min(most, Math.floor(students.length / 2)),
      places = students
        .map((p): Place => {
          const totals = this.progress.get(p.id)?.totals;
          return { account: p.id, name: p.name.split(" ")[0], solved: totals?.solved ?? 0, at: totals?.at ?? 0 };
        })
        .filter((p) => p.solved && !this.offBoard.has(p.account))
        .sort((a, b) => b.solved - a.solved || a.at - b.at)
        .slice(0, size);
    return { size, places };
  }
  private boards(account: number) {
    const me = this.people.get(account)!,
      student = this.isStudent(account),
      hidden = this.offBoard.has(account),
      board = (name: string, counted: boolean, { size, places }: { size: number; places: Place[] }) => ({
        name, size, counted: student && !hidden && counted,
        places: places.map((p) => ({ name: p.name, solved: p.solved, own: p.account === account })),
      }),
      real = (p: Person) => p.classes.some((c) => c.prefix !== "TEST");
    return {
      hidden: student ? hidden : null,
      solved: student ? (this.progress.get(account)?.totals?.solved ?? 0) : null,
      classes: me.classes.map((c) => board(c.name, true, this.first(3, (p) => p.classes.some((each) => each.prefix === c.prefix)))),
      all: me.group === "teacher" ? null : board("", real(me), this.first(5, real)),
    };
  }
  private own(account: number) {
    if (!this.isStudent(account)) return { place: null, hidden: null };
    const places = this.people.get(account)!.classes
      .map((c) => this.first(3, (p) => p.classes.some((each) => each.prefix === c.prefix)).places.findIndex((p) => p.account === account) + 1)
      .filter(Boolean);
    return { place: places.length ? Math.min(...places) : null, hidden: this.offBoard.has(account) };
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
      ...this.own(account),
    };
  }

  private async put(request: Request, session: Session) {
    if ((await request.clone().arrayBuffer()).byteLength > MAX_BODY) return fail(413, "too_large");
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
    let saves = this.saves.get(session.account);
    if (!saves || saves.until <= this.now())
      this.saves.set(session.account, (saves = { count: 0, until: this.now() + SAVES_MS }));
    if (this.tooMany || saves.count >= SAVES) return fail(429, "too_many");
    saves.count++;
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
      savedAt: this.now(),
      totals: body.totals as Totals | undefined,
    });
    return reply({ revision, ...this.own(session.account) });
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
          solved: saved?.totals?.solved ?? 0,
          days: saved?.totals?.days ?? 0,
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
