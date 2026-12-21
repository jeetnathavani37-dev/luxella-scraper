// After a store's run, hide the pieces of that store that this run did not see (sold out / removed / not refreshed),
// so the catalogue never shows a dead link or an old price for days. Guarded twice: here (the run must have saved at
// least minFresh pieces) and in lx-catalog (it re-counts the pieces seen since `before` and refuses below minFresh).
// Usage: await retireStale(FN, KEY, 'gt_', started, saved, 300)
async function retireStale(fn, key, prefix, before, saved, minFresh) {
  if (!prefix || !before) return 0;
  if (!(saved >= minFresh)) { console.log('retire', prefix, 'skipped: run saved', saved, '< min', minFresh); return 0; }
  try {
    const r = await fetch(fn, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-lx-key': key }, body: JSON.stringify({ action: 'retire', prefix, before, min_fresh: minFresh }) });
    const j = await r.json().catch(() => ({}));
    console.log('retire', prefix, j.ok ? 'hid ' + (j.retired || 0) + ' stale pieces' : 'refused: ' + (j.error || r.status));
    return j.retired || 0;
  } catch (e) { console.log('retire', prefix, 'fail', e.message); return 0; }
}
module.exports = { retireStale };
