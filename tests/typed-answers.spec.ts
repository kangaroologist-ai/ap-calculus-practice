import { expect, test } from '@playwright/test';

// Types the reference answer of three questions of each typed template with the keys of the
// math keyboard and the copied parts of the question, and grades what stands in the field.
for (const strand of ['derivatives', 'integrals', 'limits'] as const)
  test(`the reference answers of ${strand}, typed with the keyboard, are correct`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/help');
    // The first import can make Vite load the page again.
    await page.waitForLoadState('networkidle');
    const wrong = await page.evaluate(async (strandName) => {
      // The page of the dev server gives the same modules as the site. A name in a variable
      // keeps the type checker from looking for them.
      const load = (file: string) => import(/* @vite-ignore */ `/src/${file}.ts`);
      const [keyCount, keyboard, answerKeys, copy, tiles, questions, templates, catalog, grading] = await Promise.all(
        ['key-count', 'math-keyboard', 'answer-keys', 'copy-pieces', 'tiles', 'questions', 'templates', 'catalog', 'grading'].map(load),
      );
      await import(/* @vite-ignore */ '/node_modules/mathlive/mathlive.mjs' as string);
      const PRIMARY: Record<string, string> = {
        '+': 'plus', '-': 'minus', '·': 'multiply', '/': 'fraction', '^': 'power', '√': 'sqrt',
        '→': 'right', '←': 'left', '(': 'open', ')': 'close', 'e^': 'exponential', '+C': 'constant',
        '.': 'decimal', "f'(": 'fprime', "g'(": 'gprime', Infinity: 'infinity', DNE: 'dne', Diverges: 'diverges',
      };
      const SECOND: Record<string, string> = {
        y: '8',
        '²': 'power', 'ln|': 'ln', '|': 'open', Pi: 'decimal', e: 'exponential', ExponentialE: 'exponential',
        'arcsin(': 'sin', 'arccos(': 'cos', 'arctan(': 'tan', 'sec²(': 'sec', 'csc²(': 'csc', 'cot²(': 'cot',
      };
      const failures: string[] = [];
      let typed = 0;
      for (const { id } of catalog.skillsOf(strandName))
        for (const { key } of templates.TEMPLATES[id]) {
          if (!tiles.isTyped(key)) continue;
          for (const seed of [0, 1, 2]) {
            const q = questions.generateQuestion(id, `typed:${key}:${seed}`, { key, ok: () => true });
            const layout = keyboard.layoutsFor(keyboard.keyboardVars(q), q.domain.functions ?? [], q.answerKind)[0];
            const caps = layout.rows.flat();
            const cap = (name: string) => caps.find((k: { class?: string }) => k.class?.split(' ').includes(`practice-key-${name}`));
            const pieces = copy.copyPieces(q);
            const values: string[] = [];
            const lists: string[][] = keyCount.answerKeys(q);
            for (const list of lists) {
              const field = document.createElement('math-field') as HTMLElement & { value: string };
              document.body.append(field);
              field.focus();
              answerKeys.startTyping();
              for (const name of list) {
                if (name.startsWith('copy ')) {
                  const tree = name.slice(5);
                  const piece = pieces.find(({ e }: { e: unknown }) => JSON.stringify(keyCount.tidy(e)) === tree);
                  answerKeys.copyInto(field, piece.tex, copy.isSum(piece.e));
                  continue;
                }
                const command = SECOND[name] !== undefined && !PRIMARY[name] && !cap(name)
                  ? cap(SECOND[name])?.shift?.command
                  : cap(PRIMARY[name] ?? name.replace(/\($/, ''))?.command;
                if (!command) failures.push(`${key}: no key for ${name}`);
                else answerKeys.pressKey(field, command);
              }
              values.push(field.value);
              field.remove();
            }
            typed++;
            const verdict = grading.grade(q, values);
            if (verdict.status !== 'correct')
              failures.push(`${key} ${q.prompt}: ${JSON.stringify(verdict)}: ${lists.map((l) => l.join(' ')).join(' | ')} gives ${values.join(' | ')}`);
          }
        }
      return { typed, failures };
    }, strand);
    expect(wrong.failures).toEqual([]);
    expect(wrong.typed).toBeGreaterThan(100);
  });
