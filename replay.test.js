const test = require("node:test");
const assert = require("node:assert/strict");
const { generateBars, replay } = require("./replay.js");
const sample = [[10,10],[10,12],[15,9],[8,10]].map(([open,close]) => ({open,close}));

test("fixed seeds reproduce the same scenario; different seeds change it", () => {
  assert.deepEqual(replay(generateBars(42)), replay(generateBars(42)));
  assert.notDeepEqual(generateBars(42), generateBars(43));
});
test("signals cannot fill on the decision bar", () => {
  const r = replay(sample, { lookback: 2, costBps: 0, capital: 150 });
  assert.deepEqual(r.points.map(p => p.fill), [null, null, "enter", "exit"]);
  assert.equal(r.trades[0].shares, 10);
  assert.equal(r.trades[0].pnl, -70);
  assert.equal(r.points[3].cash, 80);
  assert.equal(r.points.at(-1).pending, "enter");
});
test("prefix of the replay does not change with future observations", () => {
  const bars = generateBars();
  assert.deepEqual(replay(bars).points.slice(0,90), replay(bars.slice(0,90)).points);
});
test("ledger and final equity reconcile after both fees", () => {
  const r = replay(sample, { lookback: 2, costBps: 50 });
  const shares = r.capital / (15 * 1.005);
  assert.ok(Math.abs(r.costs - shares * 23 * 0.005) < 1e-8);
  assert.ok(Math.abs(r.points.at(-1).equity - shares * 8 * 0.995) < 1e-8);
});
test("open holdings are marked without forcing an exit", () => {
  const r = replay(sample.slice(0,3), { lookback: 2, costBps: 0, capital: 150 });
  assert.equal(r.trades.length, 0);
  assert.equal(r.points.at(-1).equity, 90);
});
test("invalid prices are rejected", () => {
  assert.throws(() => replay([{open:1, close:NaN}]), RangeError);
});
