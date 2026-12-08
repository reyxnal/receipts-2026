const SAMPLE = `Jan — shipped a tiny tool nobody asked for, 12 people loved it
Feb — learned Postgres the hard way at 2am
Mar — 47 deploys, 1 rollback, 0 regrets
Apr — said no to a meeting, yes to a prototype
May — first paying user, cried a little
Jun — rewrote it in a weekend, deleted 4,000 lines
Aug — taught my team the thing I learned in Feb
Sep — launched in public, 300 signups in a day
Oct — broke production, fixed it, wrote the postmortem
Nov — automated the boring part of my job
Dec — still here, still shipping`;

const $ = (id) => document.getElementById(id);

function analyze(text) {
  const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean).length;
  const numbers = [...text.matchAll(/\d[\d,]*/g)].map(m => parseInt(m[0].replace(/,/g, ""), 10));
  const shipped = (text.match(/\b(ship|shipped|launch|launched|deploy|deployed|release|released|built|made)\b/gi) || []).length;
  const learned = (text.match(/\b(learn|learned|taught|studied|read)\b/gi) || []).length;
  const survived = (text.match(/\b(broke|broken|rollback|fixed|survived|failed|regret)\b/gi) || []).length;
  const items = lines.slice(0, 12).map(line => {
    const clean = line.replace(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*[—\-:]\s*/i, "");
    return { label: clean.length > 42 ? clean.slice(0, 41) + "…" : clean, qty: 1 };
  });
  return { lines: lines.length, words, biggest: Math.max(0, ...numbers), shipped, learned, survived, items };
}

function fallbackVerdict(a) {
  return `TOTAL DUE: one (1) year, paid in full.\nYou shipped ${a.shipped}×, learned ${a.learned}×, and survived ${a.survived} plot twists. Keep the receipt.`;
}

async function aiVerdict(text, a) {
  const res = await fetch("/api/wrap", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, 6000), stats: a }),
  });
  if (!res.ok) throw new Error("gateway unavailable");
  const data = await res.json();
  if (!data.verdict) throw new Error("empty verdict");
  return data.verdict;
}

$("sample").onclick = () => { $("log").value = SAMPLE; };

$("go").onclick = async () => {
  const text = $("log").value.trim();
  if (!text) { $("status").textContent = "Paste something first — or use the sample year."; return; }
  const a = analyze(text);
  $("r-date").textContent = new Date().toISOString().slice(0, 10) + " · CUSTOMER COPY";
  $("r-items").innerHTML = a.items.map(i =>
    `<div class="r-item"><span>${i.label.replace(/</g, "&lt;")}</span><span>x${i.qty}</span></div>`).join("");
  $("r-totals").innerHTML = [
    ["ENTRIES ITEMIZED", a.lines], ["WORDS SPENT", a.words],
    ["BIGGEST NUMBER", a.biggest.toLocaleString("en-US")],
    ["SHIPPED", a.shipped], ["LEARNED", a.learned], ["SURVIVED", a.survived],
  ].map(([k, v]) => `<div class="r-item"><span>${k}</span><span>${v}</span></div>`).join("");
  $("receipt").classList.remove("hidden");
  $("r-verdict").textContent = "Printing verdict…";
  $("status").textContent = "Asking Netlify AI Gateway for the verdict…";
  try {
    $("r-verdict").textContent = await aiVerdict(text, a);
    $("status").textContent = "Verdict written via Netlify AI Gateway.";
  } catch {
    $("r-verdict").textContent = fallbackVerdict(a);
    $("status").textContent = "AI Gateway not reachable here — local fallback verdict printed instead.";
  }
  $("receipt").scrollIntoView({ behavior: "smooth" });
};

$("copy").onclick = async () => {
  await navigator.clipboard.writeText($("receipt").innerText);
  $("copy").textContent = "Copied ✓";
  setTimeout(() => $("copy").textContent = "Copy receipt", 1600);
};
$("again").onclick = () => { $("receipt").classList.add("hidden"); $("log").focus(); };
