import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LATEST_FORMAT, migrateProgress } from '../src/migrate';
import { checkInsFrom } from '../src/streak';
import { decodeProgress } from '../src/transfer';
import { validateLocalState } from '../src/storage';
import { SKILLS } from '../src/catalog';
import { decideSync, sameProgress } from '../src/sync';
import type { AppState } from '../src/progress';

// These fixtures freeze old formats and the migration inputs. Keep every later
// migration able to read them; tests never rewrite them.
const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const rawSnapshot = JSON.parse(
  fixture('compact-full-snapshot.json'),
) as Record<string, any>;

function questionFingerprints(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(questionFingerprints);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => [
    ...(key === 'lastQ' && typeof child === 'string' ? [child] : []),
    ...questionFingerprints(child),
  ]);
}

function expectCurrent(value: unknown) {
  const progress = value as {
    formatVersion: number;
    curriculumVersion: string;
    pendingDiagnostics: unknown[];
    skills: Record<string, any>;
  };
  expect(progress.formatVersion).toBe(LATEST_FORMAT);
  expect(progress.curriculumVersion).toBe('ap-calculus-1');
  expect(progress.pendingDiagnostics).toEqual([]);
  expect(Object.values(progress.skills).every((skill) => !('recent' in skill))).toBe(true);
  for (const skill of Object.values(progress.skills)) {
    expect(typeof skill.mastery).toBe('number');
    expect(Number.isInteger(skill.observations)).toBe(true);
  }
  const fingerprints = questionFingerprints(value);
  expect(fingerprints.length).toBeGreaterThan(0);
  expect(fingerprints.every((q) => /^q2:[a-f0-9]{8}$/.test(q))).toBe(true);
}

describe('frozen fixtures stay readable by the current code', () => {
  it('migrates the full v1 snapshot and frozen DSP1 / DSP2 profiles 1, 2 and 3', () => {
    const migratedSnapshot = migrateProgress(rawSnapshot).progress;
    const dsp1 = decodeProgress(fixture('dsp1.txt'));
    const profile1 = decodeProgress(fixture('dsp2-profile1.txt'));
    const profile2 = decodeProgress(fixture('dsp2-profile2.txt'));
    const profile3 = decodeProgress(fixture('dsp2-profile3.txt'));

    [migratedSnapshot, dsp1, profile1, profile2, profile3].forEach(expectCurrent);
    expect(dsp1).toEqual({ ...migratedSnapshot, exportedAt: rawSnapshot.exportedAt });
    expect(profile3).toEqual({ ...migratedSnapshot, exportedAt: rawSnapshot.exportedAt });
    expect(dsp1.unlocked.derivatives).toBe(rawSnapshot.unlockedLevel);
    expect(dsp1.sequence).toBe(rawSnapshot.sequence);
    expect(Object.keys(dsp1.skills).sort()).toEqual(Object.keys(rawSnapshot.skills).sort());
    for (const id of Object.keys(rawSnapshot.skills))
      expect(dsp1.skills[id].card).toEqual(rawSnapshot.skills[id].card);
    // Every frozen skill is Basic passed but not Ready, so it seeds at 0.82.
    for (const progress of [migratedSnapshot, dsp1, profile1, profile2, profile3])
      expect(Object.values(progress.skills).every((skill: any) => skill.mastery === 0.82)).toBe(true);
    expect(fixture('dsp2-profile2.txt').trim()).toHaveLength(1540);
    expect(fixture('dsp2-profile3.txt').trim()).toHaveLength(1200);
  });

  it('migrates both frozen v1 local states and the frozen v2 local state, dropping v1 sessions', () => {
    const local = JSON.parse(fixture('local-state-v1.json')) as AppState;
    const q2Local = JSON.parse(fixture('local-state-v1-q2.json')) as AppState;
    const v2Local = JSON.parse(fixture('local-state-v2.json')) as AppState;
    const result = validateLocalState(local);
    const q2Result = validateLocalState(q2Local);
    const v2Result = validateLocalState(v2Local);

    expect(result.migrated).toBe(true);
    expect(result.from).toBe(1);
    expect(result.state.session).toBeUndefined();
    expectCurrent(result.state.progress);
    expect(q2Result.migrated).toBe(true);
    expect(q2Result.from).toBe(1);
    expect(q2Result.state.session).toBeUndefined();
    expectCurrent(q2Result.state.progress);
    expect(v2Result.migrated).toBe(true);
    expect(v2Result.from).toBe(2);
    expect(v2Result.state.session).toBeUndefined();
    expectCurrent(v2Result.state.progress);

    for (const progress of [result.state.progress, q2Result.state.progress])
      expect(Object.values(progress.skills).every((skill) => skill.mastery === 0.82)).toBe(true);
    expect(v2Result.state.progress.skills.constant.mastery).toBe(0.82);
    expect(v2Result.state.progress.skills.power.mastery).toBe(0.92);
    expect(v2Result.state.progress.skills.sum.mastery).toBe(0.55);

    // The fixture's saved question is frozen data, even though v1 sessions are
    // intentionally discarded when the progress is migrated.
    expect(q2Local.session?.current?.question.templateKey).toBe('implicit.ellipse');
    expect(q2Local.session?.current?.question.domain.curve?.type).toBe('graph');
  });

  // `readings-1.5.0.json` holds what the released version 1.5.0 made of each
  // fixture (format 3). Later versions change four fields and add the check-ins, and nothing else.
  it('keeps every value that version 1.5.0 read from each frozen fixture', () => {
    const readings = JSON.parse(fixture('readings-1.5.0.json')) as Record<string, any>;
    expect(Object.keys(readings)).toHaveLength(10);
    for (const [name, old] of Object.entries(readings)) {
      const text = fixture(name);
      const now = name.endsWith('.txt')
        ? decodeProgress(text)
        : migrateProgress(
            name === 'compact-full-snapshot.json' ? JSON.parse(text) : JSON.parse(text).progress,
          ).progress;
      const { unlockedLevel, ...rest } = old;
      expect(now, name).toEqual({
        ...rest,
        formatVersion: 4,
        curriculumVersion: 'ap-calculus-1',
        skillCount: SKILLS.length,
        unlocked: { derivatives: unlockedLevel, integrals: 1, limits: 1 },
        checkIns: checkInsFrom(old.practiceDays),
      });
      expect(Object.keys(now.skills), name).toEqual(Object.keys(old.skills));
    }
  });

  it('keeps the open question of a format 3 state, as a Derivatives session', () => {
    const saved = JSON.parse(fixture('local-state-v3.json'));
    const { state, migrated, from } = validateLocalState(structuredClone(saved));
    expect(from).toBe(3);
    expect(migrated).toBe(true);
    expect(saved.session.current.question.templateKey).toBe('product.mix.tangent_secant');
    expect(state).toEqual({
      ...saved,
      progress: state.progress,
      session: { ...saved.session, strand: 'derivatives' },
    });
    // The migration is not practice, so sync sees no new work on this device.
    expect(state.progress.updatedAt).toBe(saved.progress.updatedAt);
    const again = validateLocalState(structuredClone(state));
    expect(again.migrated).toBe(false);
    expect(again.state).toEqual(state);
  });

  it('keeps every value and both open questions of a state of version 1.6.0', () => {
    const saved = JSON.parse(fixture('local-state-v4-48.json'));
    const { state, migrated, from } = validateLocalState(structuredClone(saved));
    expect({ from, migrated }).toEqual({ from: 4, migrated: true });
    expect(saved.session.current && saved.parked.derivatives.current).toBeTruthy();
    expect(state).toEqual({
      ...saved,
      progress: {
        ...saved.progress, skillCount: 64, unlocked: { ...saved.progress.unlocked, limits: 1 },
        checkIns: checkInsFrom(saved.progress.practiceDays),
      },
    });
    expect(validateLocalState(structuredClone(state)).migrated).toBe(false);
  });

  it('keeps every value, the check-ins and the week of a state of version 1.10.0, saved and online', () => {
    const saved = JSON.parse(fixture('local-state-1.10.0.json'));
    expect(saved.progress.checkIns.total).toBeGreaterThan(1);
    expect(saved.progress.week.solved).toBeGreaterThan(1);
    const { state, migrated, from } = validateLocalState(structuredClone(saved));
    expect({ from, migrated }).toEqual({ from: 4, migrated: true });
    expect(state).toEqual({
      ...saved,
      progress: { ...saved.progress, skillCount: 64, unlocked: { ...saved.progress.unlocked, limits: 1 } },
    });
    const online = decodeProgress(fixture('dsp2-profile6-48.txt'));
    expect(online).toMatchObject({ skillCount: 64, checkIns: saved.progress.checkIns, week: saved.progress.week });
    expect(sameProgress(state.progress, online)).toBe(true);
    // The update is not practice: a device that was up to date has nothing to ask.
    const mark = { revision: 7, updatedAt: state.progress.updatedAt };
    expect(decideSync(mark, state.progress, { revision: 7, progress: online })).toBe('none');
  });

  it('reads the profile 4 code of that state as the same progress', () => {
    const { state } = validateLocalState(JSON.parse(fixture('local-state-v3.json')));
    const online = decodeProgress(fixture('dsp2-profile4.txt'));
    expect(sameProgress(state.progress, online)).toBe(true);
    const mark = { revision: 7, updatedAt: state.progress.updatedAt };
    expect(decideSync(mark, state.progress, { revision: 7, progress: online })).toBe('none');
    expect(decideSync(undefined, state.progress, { revision: 7, progress: online })).toBe('adopt');
  });

  it('loads the frozen golden generator output at its full size', () => {
    const golden = JSON.parse(fixture('generator-1.1.0.json')) as unknown[];
    expect(golden).toHaveLength(26 * 2 * 20);
  });
});
