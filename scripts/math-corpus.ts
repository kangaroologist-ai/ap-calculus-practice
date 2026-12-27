import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillsOf } from '../src/catalog';
import { GENERATOR_VERSION, generateQuestion } from '../src/questions';
import { TEMPLATES } from '../src/templates';
import type { Question, Skill } from '../src/types';

const SEEDS_PER_TEMPLATE = 100;
const INTEGRAL_SEEDS_PER_TEMPLATE = 20;
const LIMIT_SEEDS_PER_TEMPLATE = 20;

interface CorpusQuestion extends Question {
  corpus: {
    templateIndex: number;
    seedIndex: number;
  };
}

interface CorpusPart {
  seedsPerTemplate: number;
  skillCount: number;
  questionCount: number;
  counts: Record<string, number>;
  // Per-skill template counts, so an independent checker (check_math.py) can
  // validate corpus size without hardcoding "2 templates per skill".
  templateCounts: Record<string, number>;
  questions: CorpusQuestion[];
}

// The top level is the Derivatives part; `integrals` and `limits` have the same
// shape and their own counts.
interface MathCorpus extends CorpusPart {
  schemaVersion: 1;
  generatorVersion: string;
  integrals: CorpusPart;
  limits: CorpusPart;
}

function outputPath(): string {
  const explicit = process.argv.find((arg) => arg.startsWith('--out='));
  if (explicit) return resolve(process.cwd(), explicit.slice('--out='.length));
  return resolve(dirname(dirname(fileURLToPath(import.meta.url))), 'artifacts', 'math-corpus.json');
}

function makeSeed(skillId: string, templateIndex: number, seedIndex: number): string {
  return `${skillId}:template-${templateIndex}:seed-${String(seedIndex).padStart(3, '0')}`;
}

function generatePart(skills: Skill[], seedsPerTemplate: number): CorpusPart {
  const questions: CorpusQuestion[] = [];
  const counts: Record<string, number> = {};
  const templateCounts: Record<string, number> = {};

  for (const skill of skills) {
    counts[skill.id] = 0;
    const templateCount = TEMPLATES[skill.id].length;
    templateCounts[skill.id] = templateCount;
    for (let templateIndex = 0; templateIndex < templateCount; templateIndex += 1) {
      for (let seedIndex = 0; seedIndex < seedsPerTemplate; seedIndex += 1) {
        const seed = makeSeed(skill.id, templateIndex, seedIndex);
        const template = TEMPLATES[skill.id][templateIndex];
        const question = generateQuestion(skill.id, seed, {
          key: template.key,
          role: template.role,
          ok: () => true,
        });
        if (question.template !== templateIndex) {
          throw new Error(`${skill.id} generated template ${question.template}, expected ${templateIndex}`);
        }
        if (question.templateKey !== template.key || question.role !== template.role) {
          throw new Error(`${skill.id} generated inconsistent template metadata for ${template.key}`);
        }
        // A question that takes too many taps is drawn again as seed:1, seed:2, …
        if (question.seed !== seed && !/^:\d+$/.test(question.seed.replace(seed, ''))) {
          throw new Error(`${skill.id} changed the requested seed ${seed}`);
        }
        if (question.family !== skill.id || question.primarySkill !== skill.id) {
          throw new Error(`${skill.id} returned an inconsistent family identity`);
        }
        questions.push({ ...question, corpus: { templateIndex, seedIndex } });
        counts[skill.id] += 1;
      }
    }
  }

  for (const skill of skills) {
    const expected = templateCounts[skill.id] * seedsPerTemplate;
    if (counts[skill.id] !== expected) {
      throw new Error(`${skill.id} has ${counts[skill.id]} questions, expected ${expected}`);
    }
  }

  return {
    seedsPerTemplate,
    skillCount: skills.length,
    questionCount: questions.length,
    counts,
    templateCounts,
    questions,
  };
}

function generateCorpus(): MathCorpus {
  return {
    schemaVersion: 1,
    generatorVersion: GENERATOR_VERSION,
    ...generatePart(skillsOf('derivatives'), SEEDS_PER_TEMPLATE),
    // A level that is not written yet has skills without templates.
    integrals: generatePart(
      skillsOf('integrals').filter((skill) => TEMPLATES[skill.id]?.length),
      INTEGRAL_SEEDS_PER_TEMPLATE,
    ),
    limits: generatePart(
      skillsOf('limits').filter((skill) => TEMPLATES[skill.id]?.length),
      LIMIT_SEEDS_PER_TEMPLATE,
    ),
  };
}

const corpus = generateCorpus();
const target = outputPath();
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(corpus, null, 2)}\n`, 'utf8');

console.log(
  JSON.stringify(
    {
      output: target,
      generatorVersion: corpus.generatorVersion,
      skills: corpus.skillCount,
      questions: corpus.questionCount,
      integralSkills: corpus.integrals.skillCount,
      integralQuestions: corpus.integrals.questionCount,
      limitSkills: corpus.limits.skillCount,
      limitQuestions: corpus.limits.questionCount,
    },
    null,
    2,
  ),
);
