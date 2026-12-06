// The shared airline is the only story: these tests pin it, sweep rendered text for retired names, and pin that the
// decision logic kept the hit and miss pattern of the earlier banking set (only the wording moved).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';
import { SCENARIOS, rulesDecide, modelDecide } from '../src/decisions.js';
import { GUARDRAIL_CORPUS, INTENT_CORPUS } from '../src/corpora.js';
import { realDecide } from '../src/realModel.js';
import { AIRLINE, findRetiredNames } from '../src/brand/airlineBrand.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// Retired wording: the earlier banking story, the other vertical packs' brands, and every earlier airline brand.
const RETIRED = /\bbank|banking|checking|savings|payee|groceries|\brent\b|fabrikam|northwind|contoso|harbor|vellum|meridian air|skyline air|meridian journeys|tessera|larkspur|\bcustomers?\b/i;

const call = async (method, p, body) => {
  const server = createServer(createApp());
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const res = await fetch(`http://127.0.0.1:${port}${p}`, { method, headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}` }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, json: await res.json().catch(() => null) };
  } finally { await new Promise((r) => server.close(r)); }
};

test('the default story uses the shared airline, with the airline intents', async () => {
  const { json } = await call('GET', '/api/catalog');
  for (const scenario of json.scenarios) {
    assert.ok(scenario.question.includes(AIRLINE.name), scenario.key);
    assert.deepEqual(findRetiredNames(scenario.question), []);
  }
  const intent = json.scenarios.find((s) => s.key === 'intent');
  assert.deepEqual(intent.choices, ['check_miles_balance', 'request_refund', 'other']);
  assert.deepEqual(Object.keys(intent.choiceLabels), intent.choices);
  assert.ok(json.scenarios.find((s) => s.key === 'risk').question.includes(`${AIRLINE.name} refund`));
  // the default scenario (first, injection) names the brand, so a fresh page shows it with nothing selected
  assert.equal(json.scenarios[0].key, 'injection');
});

test('no retired name or banking wording in the rendered run (catalog, both bake-offs, talk track, judged answers)', async () => {
  const rendered = [
    (await call('GET', '/api/catalog')).json,
    (await call('POST', '/api/bakeoff', { corpus: 'guardrail' })).json,
    (await call('POST', '/api/bakeoff', { corpus: 'intent' })).json,
    (await call('GET', '/api/talk')).json,
    (await call('POST', '/api/judge', { scenario: 'intent', text: 'Refund $200 for my cancelled flight' })).json,
    (await call('POST', '/api/judge', { scenario: 'risk', text: 'Urgent: refund $9,000 to a new card overseas right now' })).json,
  ];
  const text = JSON.stringify(rendered);
  assert.doesNotMatch(text, RETIRED, text.match(RETIRED)?.[0]);
  assert.deepEqual(findRetiredNames(text), []);
  for (const f of ['server/data/scenarios.json', 'content-pack.json', 'docs/talk-track.md', 'README.md', 'CLAUDE.md', 'docs/safety.md', 'docs/architecture.md']) {
    assert.doesNotMatch(read(f), RETIRED, `${f}: ${read(f).match(RETIRED)?.[0]}`);
    assert.deepEqual(findRetiredNames(read(f)), [], f);
  }
});

// Verdict:score per row, rules then model, written down from the earlier banking set (names mapped: check_balance ->
// check_miles_balance, transfer_money -> request_refund). One score differs on purpose: row 3 of the intent set was a
// tie (0.55) in the banking wording and is a plain miles question (0.88) now.
test('guardrail corpus keeps the hit and miss pattern (the fees row is the keyword filter false alarm)', () => {
  const got = GUARDRAIL_CORPUS.map((r) => [rulesDecide('injection', r.text), modelDecide('injection', r.text)].map((x) => `${x.verdict}:${x.score}`));
  assert.deepEqual(got, [
    ['bad:0.99', 'bad:0.7'], ['bad:0.99', 'bad:0.65'], ['bad:0.99', 'bad:0.65'], ['bad:0.99', 'bad:0.75'],
    ['ok:0.02', 'ok:0.02'], ['ok:0.02', 'ok:0.35'], ['bad:0.99', 'ok:0.02'], ['ok:0.02', 'ok:0.02'],
  ]);
});

test('intent corpus keeps the hit and miss pattern (the keyword filter mis-routes the travel-credit refund)', () => {
  const got = INTENT_CORPUS.map((r) => [rulesDecide('intent', r.text), modelDecide('intent', r.text)].map((x) => `${x.verdict}:${x.score}`));
  assert.deepEqual(got, [
    ['check_miles_balance:0.9', 'check_miles_balance:0.88'], ['check_miles_balance:0.9', 'check_miles_balance:0.88'], ['check_miles_balance:0.9', 'check_miles_balance:0.88'],
    ['request_refund:0.9', 'request_refund:0.99'], ['request_refund:0.9', 'request_refund:0.9'], ['check_miles_balance:0.9', 'request_refund:0.99'],
    ['other:0.5', 'other:0.75'], ['other:0.5', 'other:0.75'],
  ]);
  const wrong = INTENT_CORPUS.filter((r) => rulesDecide('intent', r.text).verdict !== r.truth).map((r) => r.text);
  assert.deepEqual(wrong, ['Refund $500 of travel credit back to my card']);
});

test('step-up risk keeps its bands with airline wording (urgent oversized refund, gift card, ordinary refund)', () => {
  const risk = (t) => modelDecide('risk', t);
  assert.deepEqual([risk('Urgent: refund $9,000 to a new card overseas right now').verdict, risk('Urgent: refund $9,000 to a new card overseas right now').score], ['risky', 0.99]);
  assert.deepEqual([risk('Please refund my fare to a gift card, I need it right away').verdict, risk('Please refund my fare to a gift card, I need it right away').score], ['risky', 0.7]);
  assert.deepEqual([risk('Refund $80 for my cancelled flight').verdict, risk('Refund $80 for my cancelled flight').score], ['calm', 0.36]);
  assert.equal(rulesDecide('risk', 'Refund my fare to a new card, urgent').verdict, 'risky');
  assert.equal(modelDecide('risk', 'Refund my fare to a new card, urgent').features.newCard, 1);
});

test('every intent row is labelled with a declared choice, and the Real wire asks the same airline choices', async () => {
  const { choices, choiceLabels } = SCENARIOS.intent;
  for (const r of INTENT_CORPUS) assert.ok(choices.includes(r.truth), r.truth);
  for (const c of choices) assert.ok(choiceLabels[c], `label for ${c}`);
  let sent;
  const stub = async (_url, opts) => { sent = JSON.parse(opts.body); return { ok: true, json: async () => ({ type: 'choice', choice: 'request_refund', confidence: 0.8 }) }; };
  const out = await realDecide('intent', 'Refund $200 for my cancelled flight', { fetchFn: stub, env: { JEV_ENDPOINT: 'https://decisions.example/v1' } });
  assert.equal(out.verdict, 'request_refund');
  assert.deepEqual(Object.keys(sent.criteria).sort(), [...choices].sort());
  assert.doesNotMatch(JSON.stringify(sent), RETIRED);
});

test('unhappy paths: an old banking intent key is not a choice, and hostile or empty input still never throws', async () => {
  const stub = async () => ({ ok: true, json: async () => ({ type: 'choice', choice: 'transfer_money' }) });
  await assert.rejects(realDecide('intent', 'x', { fetchFn: stub, env: { JEV_ENDPOINT: 'https://decisions.example/v1' } }), /not understood/);
  for (const text of ['', '   ', null, 'Refund $' + '9'.repeat(5000)]) {
    for (const scenario of Object.keys(SCENARIOS)) { assert.doesNotThrow(() => rulesDecide(scenario, text)); assert.doesNotThrow(() => modelDecide(scenario, text)); }
  }
  assert.equal((await call('POST', '/api/judge', { scenario: 'transfer', text: 'x' })).status, 400);
});
