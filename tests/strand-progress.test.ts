import { describe, expect, it } from 'vitest';
import { SKILLS, skillById, skillsOf } from '../src/catalog';
import {
  allEnabledReady,
  bringQuestion,
  baseOpen,
  chooseNext,
  finishQuestion,
  freshProgress,
  recordOutcome,
  stateFor,
  unlock,
  type AppState,
  type Current,
  type Progress,
  type Session,
} from '../src/progress';
import type { Config, Question, Strand } from '../src/types';

const NOW = Date.parse('2026-12-20T08:00:00.000Z');
const config: Config = {
  schemaVersion: 1,
  revision: 'strands',
  initialUnlockedLevel: 1,
  disabledFamilies: [],
  sessionLength: 12,
};

function pass(p: Progress, id: string) {
  const s = stateFor(p, id, NOW);
  s.basic = { streak: 2, passed: true, repair: false };
  s.mastery = 0.82;
}
const passLevel = (p: Progress, strand: Strand, level: number) =>
  skillsOf(strand)
    .filter((skill) => skill.level === level)
    .forEach((skill) => pass(p, skill.id));

function answer(id: string, requiredSkills: string[] = []): Current {
  const question = {
    primarySkill: id,
    supportingSkills: [],
    requiredSkills,
    templateKey: `${id}.basic.test`,
    role: 'basic',
    signature: `${id}:${Math.random()}`,
  } as unknown as Question;
  return { question, draft: [''], hintsUsed: 0, recorded: false, closed: false, reason: '' };
}
function practise(state: AppState, id: string, good = true, requiredSkills: string[] = []) {
  const current = answer(id, requiredSkills);
  state.session = {
    strand: skillById(id).strand,
    config,
    completed: 0,
    independent: 0,
    assisted: 0,
    skipped: 0,
    finished: false,
    current,
  };
  current.verdict = good
    ? { status: 'correct', evidence: 'numeric' }
    : { status: 'incorrect', feedbackCode: 'different' };
  recordOutcome(state.progress, current, config, current.verdict, NOW);
  finishQuestion(state);
}
const derivativesOf = (p: Progress) =>
  Object.fromEntries(Object.entries(p.skills).filter(([id]) => skillById(id).strand === 'derivatives'));

describe('a level for each strand', () => {
  it('opens the next Integrals level and leaves Derivatives as it was', () => {
    const p = freshProgress(config, NOW);
    passLevel(p, 'integrals', 1);
    unlock(p, config);
    expect(p.unlocked).toEqual({ derivatives: 1, integrals: 2, limits: 1 });
  });

  it('opens the next Derivatives level and leaves Integrals as it was', () => {
    const p = freshProgress(config, NOW);
    passLevel(p, 'derivatives', 1);
    unlock(p, config);
    expect(p.unlocked).toEqual({ derivatives: 2, integrals: 1, limits: 1 });
  });

  it('opens the next Limits level and leaves the other strands as they were', () => {
    const p = freshProgress(config, NOW);
    passLevel(p, 'limits', 1);
    unlock(p, config);
    expect(p.unlocked).toEqual({ derivatives: 1, integrals: 1, limits: 2 });
  });

  it('stops at the last level of each strand and never goes back', () => {
    const p = freshProgress(config, NOW);
    SKILLS.forEach((skill) => pass(p, skill.id));
    unlock(p, config);
    expect(p.unlocked).toEqual({ derivatives: 6, integrals: 7, limits: 6 });
    p.skills = {};
    unlock(p, config);
    expect(p.unlocked).toEqual({ derivatives: 6, integrals: 7, limits: 6 });
  });

  it('starts at the teacher level and passes over disabled skills', () => {
    const p = freshProgress(config, NOW);
    const ids = skillsOf('integrals').filter((skill) => skill.level === 3).map((skill) => skill.id);
    unlock(p, {
      ...config,
      strands: { integrals: { initialUnlockedLevel: 3, disabledSkills: ids } },
    });
    expect(p.unlocked).toEqual({ derivatives: 1, integrals: 4, limits: 1 });
  });

  it('answers in Integrals change no Derivatives skill, and only the shared counts', () => {
    const state: AppState = { version: 1, progress: freshProgress(config, NOW) };
    for (let i = 0; i < 4; i++) practise(state, 'power', i > 0);
    const before = structuredClone(state.progress);
    // A template that names a Derivatives skill by mistake moves nothing there.
    for (let i = 0; i < 6; i++) practise(state, 'int.power', i > 0, ['power']);
    expect(derivativesOf(state.progress)).toEqual(derivativesOf(before));
    expect(state.progress.unlocked.derivatives).toBe(before.unlocked.derivatives);
    expect(state.progress.skills['int.power'].observations).toBe(6);
    expect(state.progress.streak).toBe(5);
    expect(Object.values(state.progress.practiceDays!)).toEqual([10]);
  });

  it('counts "two other questions" before a repair inside the strand', () => {
    const state: AppState = { version: 1, progress: freshProgress(config, NOW) };
    pass(state.progress, 'power');
    state.progress.skills.power.basic.repair = true;
    state.progress.skills.power.mastery = 0.5;
    practise(state, 'int.power');
    practise(state, 'int.exp');
    expect(state.progress.skills.power.otherSinceFailure).toBe(0);
    practise(state, 'constant');
    expect(state.progress.skills.power.otherSinceFailure).toBe(1);
  });

  it('opens a skill by the level of its own strand', () => {
    const p = freshProgress(config, NOW);
    passLevel(p, 'integrals', 1);
    expect(baseOpen(p, config, skillById('int.linear'))).toBe(false);
    p.unlocked.integrals = 2;
    expect(baseOpen(p, config, skillById('int.linear'))).toBe(true);
    p.unlocked = { derivatives: 6, integrals: 1, limits: 1 };
    expect(baseOpen(p, config, skillById('int.linear'))).toBe(false);
  });

  it('has nothing to give when the teacher turned every skill of the strand off', () => {
    const off: Config = {
      ...config,
      strands: {
        integrals: { initialUnlockedLevel: 1, disabledSkills: skillsOf('integrals').map((s) => s.id) },
      },
    };
    const p = freshProgress(off, NOW);
    expect(() => chooseNext(p, off, 'integrals', NOW)).toThrow(/No enabled skills/);
    expect(chooseNext(p, off, 'derivatives', NOW).question.primarySkill).toBe('constant');
  });

  it('is ready strand by strand', () => {
    const p = freshProgress(config, NOW);
    for (const { id } of skillsOf('integrals')) {
      pass(p, id);
      p.skills[id].mix = { streak: 2, passed: true, repair: false };
    }
    expect(allEnabledReady(p, config, 'integrals')).toBe(true);
    expect(allEnabledReady(p, config, 'derivatives')).toBe(false);
  });
});

describe('a session of one strand', () => {
  const due = (p: Progress, id: string) => {
    pass(p, id);
    p.skills[id].card.due = NOW - 86_400_000;
  };

  it('never gives an Integrals review in a Derivatives session', () => {
    const p = freshProgress(config, NOW);
    skillsOf('integrals').forEach((skill) => due(p, skill.id));
    p.unlocked.integrals = 7;
    for (let i = 0; i < 30; i++) {
      const { question } = chooseNext(p, config, 'derivatives', NOW + i);
      expect(skillById(question.primarySkill).strand).toBe('derivatives');
      p.sequence++;
    }
  });

  it('never gives a Derivatives review in an Integrals session', () => {
    const p = freshProgress(config, NOW);
    skillsOf('derivatives').forEach((skill) => due(p, skill.id));
    p.unlocked.derivatives = 6;
    // T4 adds the first Integrals templates; until then the session pauses.
    for (let i = 0; i < 30; i++) {
      let id = 'int.power';
      try {
        id = chooseNext(p, config, 'integrals', NOW + i).question.primarySkill;
      } catch (error) {
        expect((error as Error).message).toBe('PRACTICE_PAUSE');
      }
      expect(skillById(id).strand).toBe('integrals');
      p.sequence++;
    }
  });
});

describe('the question of a page in front of the newer state of another tab', () => {
  const at = (id: string, question: string, part: Partial<Current> = {}): Session => ({
    strand: skillById(id).strand, config, completed: 2, independent: 0, assisted: 0, skipped: 2, finished: false,
    current: { ...answer(id), ...part, question: { ...answer(id).question, id: question } },
  });
  const newest = (session?: Session, parked?: AppState['parked']): AppState => ({
    version: 1, progress: freshProgress(config, NOW), ...(session ? { session } : {}), ...(parked ? { parked } : {}),
  });

  it('puts a question that is not recorded yet into the session of its topic', () => {
    const own = at('power', 'q1');
    const state = newest(at('power', 'q6'));
    const theirs = state.session!;
    theirs.completed = 7;
    expect(bringQuestion(state, own)).toBe(true);
    expect(state.session).toBe(theirs);
    expect(state.session!.current).toBe(own.current);
    expect(state.session!.completed).toBe(7);
  });

  it('keeps the open question of the other topic, and uses its own session when there is none', () => {
    const own = at('power', 'q1');
    const integrals = at('int.log', 'i1');
    const state = newest(integrals);
    expect(bringQuestion(state, own)).toBe(true);
    expect(state.session).toBe(own);
    expect(state.parked).toEqual({ integrals });
    const fresh = newest();
    expect(bringQuestion(fresh, own)).toBe(true);
    expect(fresh.session).toBe(own);
  });

  it('counts a question that both tabs show once', () => {
    const own = at('power', 'q1', { draft: ['2x'] });
    const state = newest(at('power', 'q1', { recorded: true, hintsUsed: 2, firstOutcome: 'again' }));
    expect(bringQuestion(state, own)).toBe(true);
    expect(own.current).toMatchObject({ draft: ['2x'], recorded: true, hintsUsed: 2, firstOutcome: 'again' });
    expect(recordOutcome(state.progress, own.current!, config, { status: 'correct', evidence: 'numeric' }, NOW)).toBe(false);
  });

  it('has nothing to record when the other tab finished a question that was recorded here', () => {
    const own = at('power', 'q1', { recorded: true });
    const state = newest(at('power', 'q2'));
    const before = structuredClone(state);
    expect(bringQuestion(state, own)).toBe(false);
    expect(state).toEqual(before);
    expect(bringQuestion(state, { ...own, current: undefined })).toBe(false);
  });
});
