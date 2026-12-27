// One store in memory for all pages; transactions run one after the other, as in a browser.
globalThis.__R ??= new Map(); let last = Promise.resolve();
const clone = (v) => (v === undefined ? v : structuredClone(v));
export async function openDB() { const R = globalThis.__R; return {
  get: async (_s, k) => clone(R.get(k)), put: async (_s, v, k) => void R.set(k, clone(v)), delete: async (_s, k) => void R.delete(k),
  transaction() { const staged = new Map(R), log = []; let aborted = false, done; return {
    store: { get: async (k) => clone(staged.get(k)), put: async (v, k) => { staged.set(k, clone(v)); log.push([k, 1]); }, delete: async (k) => { staged.delete(k); log.push([k, 0]); } },
    abort() { aborted = true; }, get done() { return (done ??= Promise.resolve().then(() => { if (!aborted) for (const [k, put] of log) put ? R.set(k, staged.get(k)) : R.delete(k); })); } }; } }; }
