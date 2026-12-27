import type { Page } from '@playwright/test';
import { freshProgress, type AppState } from '../../src/progress';
import type { Config, Question, Strand } from '../../src/types';
import { WHATS_NEW } from '../../src/whats-new';

/** Opens the app on one saved question. */
export async function openSavedQuestion(page: Page, strand: Strand, question: Question, width = 390): Promise<void> {
  const config: Config = {
    schemaVersion: 1,
    revision: 'keyboard-e2e',
    initialUnlockedLevel: 1,
    disabledFamilies: [],
    sessionLength: 1,
  };
  const state: AppState = {
    version: 1,
    progress: freshProgress(config),
    session: {
      strand,
      config,
      completed: 0,
      independent: 0,
      assisted: 0,
      skipped: 0,
      finished: false,
      current: { question, draft: [''], hintsUsed: 0, recorded: false, closed: false, reason: 'New skill' },
    },
  };
  await page.setViewportSize({ width, height: page.viewportSize()?.height ?? 844 });
  await page.route('**/practice-config.json', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(config),
  }));
  await page.goto('/practice-config.json');
  await page.evaluate((version) => localStorage.setItem('apcalc.whatsNewSeen', version), WHATS_NEW[0].version);
  await page.evaluate((saved) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('derivative-studio', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('state')) request.result.createObjectStore('state');
    };
    request.onerror = () => reject(request.error ?? new Error('Could not seed IndexedDB.'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('state', 'readwrite');
      transaction.objectStore('state').put(saved, 'current');
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Could not seed IndexedDB.'));
    };
    // Playwright's argument type cannot unfold the recursive Expr type.
  }), state as unknown);
  await page.goto('/');
}
