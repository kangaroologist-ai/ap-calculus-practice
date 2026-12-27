import { describe, expect, it } from 'vitest';
import {
  chooseNext,
  freshProgress,
  masteryOf,
  recordOutcome,
  stateFor,
  todayCount,
  type Current,
  type Progress,
} from '../src/progress';
import { skillById, skillsOf } from '../src/catalog';
import { grade } from '../src/grading';
import { latex } from '../src/math';
import { generateQuestion } from '../src/questions';
import { decodeProgress, encodeProgress, makePortableProgress } from '../src/transfer';
import { TEMPLATES } from '../src/templates';
import {
  blanksOf,
  dropTile,
  emptyTiles,
  fitsSheet,
  hasTiles,
  isFilled,
  isTyped,
  moveBlank,
  putTile,
  shownAnswer,
  takeBlank,
  TILE_KEYS,
  tileAnswer,
  tileSlip,
  tileTex,
  withoutDots,
} from '../src/tiles';
import type { Config, Question, Role, Strand, TileFill, TilePart, TileSheet, Verdict } from '../src/types';

const NOW = Date.parse('2026-12-27T02:00:00.000Z');
const config: Config = {
  schemaVersion: 1,
  revision: 'tiles',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 12,
};
const RIGHT: Verdict = { status: 'correct', evidence: 'symbolic' },
  WRONG: Verdict = { status: 'incorrect', feedbackCode: 'incorrect' };

const skillOf = (key: string): string => key.replace(/\.(basic|mix)\..*$/, '');
const tileQuestion = (key: string, seed: string): Question & { tiles: TileSheet } => {
  const q = generateQuestion(skillOf(key), seed, { key, ok: () => true, tiles: true });
  if (!q.tiles) throw new Error(`${key} came without tiles`);
  return q as Question & { tiles: TileSheet };
};

/** The places of the tiles that are multiplied with each other. */
function products(shape: TilePart[]): number[][] {
  const groups: number[][] = [];
  let blank = 0;
  const line = (parts: TilePart[]): void => {
    let group: number[] = [];
    const close = (): void => {
      if (group.length > 1) groups.push(group);
      group = [];
    };
    const outer: number[][] = [];
    for (const part of parts) {
      if (part === 'o') {
        close();
        blank++;
      } else if (part === 'E') group.push(blank++);
      else if (part === '(') {
        outer.push(group);
        group = [];
      } else if (part === ')') {
        close();
        group = outer.pop() ?? [];
      } else if (typeof part === 'object') {
        close();
        line(part.top);
        line(part.bottom);
      }
    }
    close();
  };
  line(shape);
  return groups;
}

describe('the sheets', () => {
  it('belong to 16 templates; 13 of them are never typed', () => {
    expect(TILE_KEYS.size).toBe(16);
    expect([...TILE_KEYS].filter((key) => !isTyped(key))).toHaveLength(13);
    const known = new Set(Object.values(TEMPLATES).flatMap((list) => list.map(({ key }) => key)));
    for (const key of TILE_KEYS) expect(known.has(key), key).toBe(true);
  });

  // 200 draws of each were checked before the release (docs/reviews/2026-12-27-tiles-keyboard).
  it.each([...TILE_KEYS])('%s: the key is right, in any order of the factors, and each mistake is named', (key) => {
    for (let seed = 0; seed < 6; seed++) {
      const q = tileQuestion(key, `tiles:${seed}`),
        { bank, shape, key: fill, slips } = q.tiles;
      const about = `${q.prompt} with ${tileAnswer(q.tiles, fill)}`;
      const kinds = blanksOf(shape);
      expect(bank.length, about).toBeLessThanOrEqual(9);
      const decoys = bank.length - kinds.filter((kind) => kind === 'E').length;
      expect(decoys, about).toBeGreaterThanOrEqual(2);
      expect(decoys, about).toBeLessThanOrEqual(3);
      expect(bank.map(tileTex).join(' '), about).not.toMatch(/\\cdot|\\times/);
      expect(grade(q, [tileAnswer(q.tiles, fill)]).status, about).toBe('correct');
      for (const group of products(shape)) {
        const swapped = [...fill];
        group.forEach((at, i) => (swapped[at] = fill[group[(i + 1) % group.length]]));
        expect(grade(q, [tileAnswer(q.tiles, swapped)]).status, `${about}, swapped`).toBe('correct');
      }
      expect(slips.length, about).toBeGreaterThan(0);
      for (const slip of slips) {
        const own = tileAnswer(q.tiles, slip.fill);
        expect(grade(q, [own]).status, `${about}: ${own}`).toBe('incorrect');
        expect(tileSlip(q, slip.fill), `${about}: ${own}`).toBe(slip.text);
      }
      expect(tileSlip(q, fill)).toBeUndefined();
      // The finished line shows no multiplication signs.
      expect(shownAnswer(q.tiles, fill), about).not.toMatch(/\\cdot|\\times/);
    }
  });

  it('give the same tiles again for the same question', () => {
    const [a, b] = [0, 1].map(() => tileQuestion('combine.basic.product_quotient', 'again').tiles);
    expect(a).toEqual(b);
  });

  it('come only when they are asked for', () => {
    for (const key of ['quotient.mix.function_quadratic', 'int.parts-ln.basic.power'])
      expect(generateQuestion(skillOf(key), 'plain', { key, ok: () => true }).tiles).toBeUndefined();
  });
});

describe('filling', () => {
  const sheet: TileSheet = {
    shape: ['E', 'E', 'o', { top: ['E'], bottom: ['E'] }],
    bank: ['x', 2, ['Sin', 'x'], ['Cos', 'x'], 3],
    key: [1, 0, '+', 2, 4],
    slips: [],
  };

  it('goes from blank to blank and puts a sign and a tile where it belongs', () => {
    let s = emptyTiles(sheet);
    expect(s.on).toBe(0);
    s = putTile(sheet, s, 1);
    expect(s).toEqual({ fill: [1, null, null, null, null], on: 1 });
    // A sign goes into the next empty sign blank; the empty tile blank stays the next one.
    s = putTile(sheet, s, '-');
    expect(s.fill).toEqual([1, null, '-', null, null]);
    s = putTile(sheet, { ...s, on: 1 }, 0);
    expect(s.on).toBe(3);
    // A tile that is used already is not in the bank.
    expect(putTile(sheet, s, 0)).toBe(s);
    s = putTile(sheet, putTile(sheet, s, 2), 4);
    expect(s).toEqual({ fill: [1, 0, '-', 2, 4], on: -1 });
    expect(isFilled(s.fill)).toBe(true);
  });

  it('takes tiles back', () => {
    const full = { fill: [1, 0, '+', 2, 4] as TileFill, on: -1 };
    expect(dropTile(full)).toEqual({ fill: [1, 0, '+', 2, null], on: 4 });
    expect(dropTile(dropTile(full)).fill).toEqual([1, 0, '+', null, null]);
    expect(takeBlank(full, 1)).toEqual({ fill: [1, null, '+', 2, 4], on: 1 });
    // A tile over a full blank changes it.
    expect(putTile(sheet, { ...full, on: 0 }, 3).fill).toEqual([3, 0, '+', 2, 4]);
    expect(dropTile(emptyTiles(sheet))).toEqual(emptyTiles(sheet));
  });

  it('moves in a circle', () => {
    expect(moveBlank(emptyTiles(sheet), -1).on).toBe(4);
    expect(moveBlank({ ...emptyTiles(sheet), on: 4 }, 1).on).toBe(0);
    expect(moveBlank({ ...emptyTiles(sheet), on: -1 }, -1).on).toBe(4);
  });

  it('keeps a saved filling only when it fits', () => {
    expect(fitsSheet(sheet, { fill: [1, 0, '+', 2, null], on: 4 })).toBe(true);
    for (const fill of [[1], [1, 1, '+', 2, 4], ['+', 0, '+', 2, 4], [9, 0, '+', 2, 4]] as TileFill[])
      expect(fitsSheet(sheet, { fill, on: 0 })).toBe(false);
    expect(fitsSheet(sheet, undefined)).toBe(false);
  });

  it('writes no multiplication signs', () => {
    expect(withoutDots(latex(['Multiply', 8, ['Power', 2, 'x']]))).toBe('8\\left(2^{x}\\right)');
    expect(withoutDots(latex(['Multiply', 2, 'x', ['Sin', 'x']]))).not.toContain('cdot');
  });
});

// ---- Which question comes, and what it changes ----

/** Every base skill is learned, so the long lines are open. */
function ready(strand: Strand): Progress {
  const p = freshProgress(config, NOW);
  p.unlocked[strand] = Math.max(...skillsOf(strand).map(({ level }) => level));
  for (const { id } of skillsOf(strand)) {
    const s = stateFor(p, id, NOW);
    s.basic = { ...s.basic, passed: true };
  }
  return p;
}
const answer = (p: Progress, current: Current, verdict: Verdict, now = NOW): void => {
  recordOutcome(p, current, config, verdict, now);
};
const currentOf = (chosen: Pick<Current, 'question' | 'reason' | 'extra'>): Current => ({
  ...chosen,
  draft: [''],
  hintsUsed: 0,
  recorded: false,
  closed: false,
});
/** Works through questions until the skill has come up `n` times. */
function served(p: Progress, strand: Strand, id: string, n: number, answers: (q: Question) => Verdict): Current[] {
  const own: Current[] = [];
  for (let i = 0; i < 400 && own.length < n; i++) {
    const current = currentOf(chooseNext(p, config, strand, NOW));
    const mine = current.question.primarySkill === id;
    if (mine) own.push(current);
    answer(p, current, mine ? answers(current.question) : RIGHT);
  }
  return own;
}

describe('the turn of a tile question', () => {
  it('comes first in a line, once, and after a wrong typed answer', () => {
    const p = freshProgress(config, NOW);
    p.unlocked.derivatives = skillById('combine').level;
    for (const { id, level } of skillsOf('derivatives'))
      if (level < p.unlocked.derivatives) {
        const s = stateFor(p, id, NOW);
        s.basic.passed = s.mix.passed = true;
        s.card.due = NOW + 1e12;
      }
    const turns = [WRONG, WRONG, RIGHT, RIGHT, WRONG, RIGHT, RIGHT];
    let i = 0;
    const own = served(p, 'derivatives', 'combine', 7, () => turns[i++]);
    // Tiles; typed and wrong; tiles; typed; typed and wrong; tiles; typed.
    expect(own.slice(0, 7).map(({ question }) => (question.tiles ? 'tiles' : 'typed'))).toEqual([
      'tiles', 'typed', 'tiles', 'typed', 'typed', 'tiles', 'typed',
    ]);
    for (const { question } of own) expect(question.tiles ? hasTiles(question.templateKey) : isTyped(question.templateKey)).toBe(true);
  });

  it('never comes in a spaced review', () => {
    for (const strand of ['derivatives', 'integrals'] as const) {
      const p = ready(strand);
      for (const { id } of skillsOf(strand)) {
        const s = p.skills[id];
        s.mix = { ...s.mix, passed: true };
        s.card.due = NOW - 1000;
      }
      // Each skill is due once; after them nothing is left for the day.
      let reviews = 0;
      for (;; reviews++) {
        let current: Current;
        try {
          current = currentOf(chooseNext(p, config, strand, NOW));
        } catch {
          break;
        }
        expect(current.reason).toBe('Spaced review');
        expect(current.question.tiles, current.question.templateKey).toBeUndefined();
        expect(isTyped(current.question.templateKey)).toBe(true);
        answer(p, current, RIGHT);
      }
      expect(reviews).toBeGreaterThan(5);
    }
  });

  it('leaves the skill as it was and counts for the day', () => {
    for (const verdict of [RIGHT, WRONG]) {
      const p = ready('derivatives');
      const q = tileQuestion('combine.basic.product_quotient', 'count');
      // Reading the estimate writes its first value.
      const mastery = masteryOf(p, 'combine');
      const before = structuredClone(p.skills);
      const { bySkill } = structuredClone(p) as Progress & { bySkill?: unknown };
      const today = todayCount(p, NOW);
      answer(p, currentOf({ question: q, reason: 'New skill' }), verdict);
      const { lastSeen: _seen, lastTemplate: _key, tiles, ...after } = p.skills.combine;
      const { lastSeen: _seen0, lastTemplate: _key0, tiles: _tiles0, ...was } = before.combine;
      expect(after).toEqual(was);
      expect(tiles?.last).toBe(true);
      expect(masteryOf(p, 'combine')).toBe(mastery);
      expect((p as Progress & { bySkill?: unknown }).bySkill).toEqual(bySkill);
      for (const id of Object.keys(before)) if (id !== 'combine') expect(p.skills[id]).toEqual(before[id]);
      expect(todayCount(p, NOW)).toBe(today + (verdict === RIGHT ? 1 : 0));
      expect(p.streak).toBe(verdict === RIGHT ? 1 : 0);
    }
  });

  it('teaches no skill to a student who only gets tiles right', () => {
    const p = ready('derivatives');
    const ids = [...new Set([...TILE_KEYS].map(skillOf))].filter((id) => !id.startsWith('int.'));
    for (const id of ids) p.skills[id].basic.passed = false;
    for (const key of TILE_KEYS)
      if (!key.startsWith('int.'))
        for (let i = 0; i < 10; i++)
          answer(p, currentOf({ question: tileQuestion(key, `only:${i}`), reason: 'New skill' }), RIGHT);
    for (const id of ids) {
      expect(p.skills[id].basic.passed, id).toBe(false);
      expect(p.skills[id].mix.passed, id).toBe(false);
    }
  });

  it('is not part of a progress code, and a code still opens', () => {
    const p = ready('derivatives'),
      now = Date.now();
    answer(p, currentOf({ question: tileQuestion('combine.basic.product_quotient', 'code'), reason: 'New skill' }), RIGHT, now);
    expect(p.skills.combine.tiles).toEqual({ last: true });
    const back = decodeProgress(encodeProgress(makePortableProgress(p)));
    expect(back.skills.combine.basic.passed).toBe(true);
    expect(JSON.stringify(back)).not.toContain('tiles');
  });
});

describe('typed templates', () => {
  it('are at least two in each line that has tiles', () => {
    for (const strand of ['derivatives', 'integrals'] as const)
      for (const { id } of skillsOf(strand))
        for (const role of ['basic', 'mix'] as Role[]) {
          const list = TEMPLATES[id].filter((t) => t.role === role);
          if (list.some(({ key }) => hasTiles(key))) expect(list.filter(({ key }) => isTyped(key)).length, `${id} ${role}`).toBeGreaterThanOrEqual(2);
        }
  });
});
