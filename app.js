const $ = id => document.getElementById(id);
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = n => usd.format(n);
const pct = n => (n > 0 ? "+" : "") + (100 * n).toFixed(2) + "%";
const tone = n => n < 0 ? "down" : "up";
let seed = 42, run, current = 259, view = "curve";

function compute() {
  run = ReplayLab.replay(ReplayLab.generateBars(seed), {
    lookback: Number($("period").value), costBps: Number($("cost").value)
  });
  const end = run.points.at(-1);
  const change = end.equity / run.capital - 1;
  $("metrics").innerHTML = [
    ["Ending equity", money(end.equity)], ["Strategy return", pct(change), tone(change)],
    ["Buy & hold", pct(end.passive / run.capital - 1)],
    ["Max drawdown", pct(run.maxDrawdown), "down"], ["Trading costs", money(run.costs)]
  ].map(([name, value, color]) =>
    '<div class="metric"><span>' + name + '</span><b class="' + (color || "") + '">' + value + '</b></div>'
  ).join("");
  $("seed").textContent = "Seed " + seed + "  /  260 sessions  /  " + run.trades.length + " closed trades";
  const table = (head, rows) =>
    '<div class="table-head">' + head.map(v => "<span>" + v + "</span>").join("") +
    '</div><div class="list">' + rows.map(([i, ...values]) =>
      '<button class="row" data-index="' + i + '">' + values.map(v => "<span>" + v + "</span>").join("") + "</button>"
    ).join("") + "</div>";
  $("audit").innerHTML = table(["Session", "Close", "Average", "Fill", "Queued"],
    run.points.map((p,i) => [i, p.session, money(p.close), p.mean == null ? "Warmup" : money(p.mean),
      p.fill || "-", p.pending || "-"]).reverse());
  $("ledger").innerHTML = table(["Entry", "Exit", "Buy", "Sell", "Net P&L"],
    run.trades.map(t => [t.end - 1, t.start, t.end, money(t.price), money(t.exit), money(t.pnl)]).reverse()) +
    "<p>Closed trades only. Select a row to inspect the exit session.</p>";
  show(view);
}

function show(page) {
  view = page;
  document.querySelectorAll("[data-page]").forEach(b => {
    const active = b.dataset.page === page;
    b.setAttribute("aria-pressed", String(active));
    $(b.dataset.page).hidden = !active;
  });
  select(page === "ledger" && run.trades.length ? run.trades.at(-1).end - 1 : current);
}

function select(i) {
  current = Math.max(0, Math.min(run.points.length - 1, i));
  const p = run.points[current];
  $("cursor").value = p.session;
  $("session").textContent = p.session;
  const summary = p.mean == null ? "Collecting the first " + run.lookback + " closes." :
    "Close " + (p.close === p.mean ? "matched" : p.close > p.mean ? "above" : "below") +
    " the " + run.lookback + "-session average. " +
    (p.pending ? "Queued " + (p.pending === "enter" ? "entry" : "exit") +
      (current === run.points.length - 1 ? "; no next bar in this sample." : " for the next open.") :
      "No change in exposure.");
  const fields = [
    ["Strategy", money(p.equity)], ["Buy & hold", money(p.passive)], ["Drawdown", pct(p.drawdown)],
    ["Open fill", p.fill ? (p.fill === "enter" ? "Buy" : "Sell") + " at " + money(p.open) : "None"],
    ["Close", money(p.close)], ["Average", p.mean == null ? "Warmup" : money(p.mean)],
    ["Position", p.shares ? p.shares.toFixed(2) + " units" : "Cash"]
  ];
  $("inspect").innerHTML = '<div class="label">Session ' + p.session + ' / 260</div><h2>' +
    (p.pending === "enter" ? "Entry queued" : p.pending ? "Exit queued" : p.shares ? "Holding" : "In cash") +
    "</h2>" + fields.map(([label,value]) => '<div class="item">' + label + "<b>" + value + "</b></div>").join("") +
    "<p>" + summary + "</p>";
  document.querySelectorAll(".row.active").forEach(b => b.classList.remove("active"));
  $(view).querySelector('[data-index="' + current + '"]')?.classList.add("active");
  if (view === "curve") draw();
}

const canvas = $("chart");
function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = devicePixelRatio || 1;
  if (!w || !h) return;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const points = run.points;
  const values = points.flatMap(p => [p.equity, p.passive]);
  const low = Math.floor(Math.min(...values) / 500) * 500;
  const high = Math.ceil(Math.max(...values) / 500) * 500;
  const x = i => 7 + i / (points.length - 1) * (w - 79);
  const y = v => 24 + (high - v) / (high - low) * (h - 62);
  ctx.font = "12px system-ui";
  ctx.fillStyle = "#9cafac";
  for (let i = 0; i <= 4; i++) {
    const v = low + i * (high - low) / 4;
    ctx.strokeStyle = "#24332e";
    ctx.beginPath(); ctx.moveTo(7,y(v)); ctx.lineTo(w - 72,y(v)); ctx.stroke();
    ctx.fillText("$" + v.toLocaleString("en-US"), w - 63, y(v) + 4);
  }
  for (const i of [0,64,129,194,259]) ctx.fillText(i + 1, x(i) - 5, h - 10);
  for (const [field, color] of [["passive","#95b3e9"], ["equity","#5deaac"]]) {
    ctx.beginPath();
    points.forEach((p,i) => ctx.lineTo(x(i), y(p[field])));
    ctx.strokeStyle = color;
    ctx.lineWidth = field === "equity" ? 2.3 : 1.4;
    ctx.stroke();
  }
  points.forEach((p,i) => {
    if (!p.fill) return;
    ctx.beginPath(); ctx.arc(x(i), y(p.equity), 4, 0, Math.PI * 2);
    ctx.fillStyle = p.fill === "exit" ? "#ff978a" : "#5deaac";
    ctx.fill(); ctx.strokeStyle = "#080e0d"; ctx.lineWidth = 1.4; ctx.stroke();
  });
  ctx.strokeStyle = "#c8dcd8";
  ctx.setLineDash([3,4]);
  ctx.beginPath(); ctx.moveTo(x(current), 16); ctx.lineTo(x(current), h - 28); ctx.stroke();
  ctx.beginPath(); ctx.arc(x(current), y(points[current].equity), 4, 0, Math.PI * 2);
  ctx.fillStyle = "white"; ctx.fill();
}

document.querySelectorAll("[data-page]").forEach(b => b.onclick = () => show(b.dataset.page));
document.querySelector(".plot").onclick = event => {
  const row = event.target.closest("[data-index]");
  if (row) select(Number(row.dataset.index));
};
canvas.onpointermove = event => select(Math.round((event.offsetX - 7) * 259 / (canvas.clientWidth - 79)));
$("cursor").oninput = e => select(Number(e.target.value) - 1);
$("period").onchange = $("cost").onchange = compute;
$("next").onclick = () => { seed++; compute(); };
window.addEventListener("resize", draw);
compute();
