const API = 'api/';                     // Alonovo API, relative to the page: /api/ on shoppingforabetter.world, /i/alonovo-shop/api/ on the demo
const ALONOVO = 'https://alonovo.cooperation.org';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const usd = p => p ? '$' + (p % 1 ? p.toFixed(2) : p) : '';
const store = { get: (k, d) => JSON.parse(localStorage.getItem(k) || 'null') ?? d, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>', BACK = '<svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg>', X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
let D, state = { q: '', aisle: '', max: 0 };
let lists = store.get('lists', [{ n: 'Shopping list', i: [] }, { n: 'Wish list', i: [] }]);
let curve = store.get('curve', true);     // graded against its own category; off = the plain grade
let cares = store.get('cares', {});     // issue name -> 0 skip, 1 care, 2 most; absent = 1

/* ---------- what we know about a product ---------- */
const company = p => D.companies[p.c];
const ownerOf = brand => D.companies[D.brands[brand]];
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '');
const good = g => /^[AB]/.test(g || '');
function owner(p) { const c = company(p) || ownerOf(p.b); if (c?.o) return D.companies[c.o]; const o = ownerOf(p.b); return o && c && o.n !== c.n ? o : c && c.n !== p.b ? c : null; }   // the company that owns the brand (Company.parent)
function facts(p) {
  if (p.l?.length) return p.l;
  const c = company(p); if (!c || c.g) return [];
  return c.v.flatMap(v => v.i).filter(i => good(i.g) && /Cruelty|B Corp|Green America/.test(i.t + i.n)).map(i => i.t.replace('Certified ', ''));
}
function rank(p) {                      // higher is better; follows the person's own values
  const c = company(p);
  if (!c) return p.l?.length ? .45 : p.src === 'maker' ? .2 : -.1;
  let sum = 0, w = 0;
  for (const v of c.v) { const k = cares[v.n] ?? 1; const f = k === 2 ? 4 : k; sum += v.s * f; w += f; }
  const own = w ? sum / w : 0;
  if (c.g) { const base = { A: 1, B: .6, C: 0, D: -.5, F: -1 }[c.g[0]]; return Object.keys(cares).length ? own * .7 + base * .3 : base + own / 10; }
  return facts(p).length ? .5 + own / 20 : own > 0 ? .1 : -.1;
}
const snapshot = p => /facts\.|wikimedia/.test(p.m || '');   // shopper's own photo, not the maker's
const shown = p => good(company(p)?.g) || facts(p).length && !(owner(p)?.g && !good(owner(p).g)) || p.src === 'maker';

/* ---------- pieces ---------- */
const chip = (g, cls = '') => g ? `<span class="g ${g[0]} ${cls}">${g}</span>` : `<span class="g ${cls}" title="Fewer than 2 issues covered">?</span>`;
const tag = p => company(p)?.g ? chip(company(p).g) : facts(p)[0] ? `<span class="fact">${esc(facts(p)[0])}</span>` : '';
const where = p => p.u || 'https://www.google.com/search?udm=28&q=' + encodeURIComponent(p.t.toLowerCase().startsWith(p.b.toLowerCase()) ? p.t : p.b + ' ' + p.t);
const near = p => 'https://www.google.com/maps/search/' + encodeURIComponent(p.t + ' near me');
const saved = p => lists.some(l => l.i.some(x => x.id === p.id));
const picture = p => p.m ? `<img src="${esc(p.m)}" alt="" loading="lazy">` : `<b>${esc(p.b)}</b>`;
const buy = p => `<a class="buy ${p.u ? '' : 'alt'}" href="${esc(where(p))}" target="_blank" rel="noopener ${p.src === 'maker' ? 'sponsored' : ''}">${p.u ? 'Buy' : 'Find'} ↗</a>`;
const card = p => `<article class="card"><button class="pic" data-open="${p.id}" aria-label="${esc(p.t)}">${picture(p)}</button><span class="tag">${tag(p)}${company(p)?.ice || owner(p)?.ice ? `<span class="ice">${esc(iceWord(company(p)?.ice || owner(p).ice))}</span>` : ''}</span>
  <div class="t">${esc(p.t)}</div><div class="by">${esc(p.t.startsWith(p.b) ? owner(p)?.n || '' : p.b)}</div>
  <div class="act"><span class="price">${usd(p.p)}</span>${buy(p)}<button class="add" data-add="${p.id}" aria-pressed="${saved(p)}" aria-label="Add to a list">${PLUS}</button></div></article>`;
const iceWord = i => i.label || (i.kind === 'direct' ? 'ICE detention and deportation' : 'ICE contracts');
const iceLabel = c => c?.ice ? `<button class="ice ${c.ice.kind}" data-ice="${esc(c.k)}">${esc(iceWord(c.ice))}</button>` : '';
const big = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(1) + ' billion' : n >= 1e6 ? '$' + (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' million' : '$' + Math.round(n).toLocaleString('en-US');
const iceList = kind => Object.values(D.companies).filter(c => c.ice?.kind === kind).sort((a, b) => (b.ice.paid || 0) - (a.ice.paid || 0));
const iceRow = c => `<button data-ice="${esc(c.k)}">${esc(c.n)}${c.ice.paid > 0 ? ` <span>${big(c.ice.paid)}</span>` : ''}</button>`;
const iceAll = () => `<h2>ICE detention and deportation</h2><div class="ladder wrap">${iceList('direct').map(iceRow).join('')}</div><h2>Other ICE contracts</h2><div class="ladder wrap">${iceList('indirect').map(iceRow).join('')}</div><h2>ICE at its stores</h2><div class="ladder wrap">${iceList('stores').map(iceRow).join('')}</div><div class="date">Committed since October 2024, <a href="https://www.usaspending.gov" target="_blank" rel="noopener">usaspending.gov ↗</a></div>`;
function iceSheet(k) {
  const c = Object.values(D.companies).find(c => String(c.k) === k), i = c.ice;
  open(`<div class="sheet one"><div><div class="own" style="border:0;padding:0">${chip(c.g, 'big')}<div><h1>${esc(c.n)}</h1><div class="by">${esc(iceWord(i))}${i.paid > 0 ? `, ${big(i.paid)} since October 2024` : ''}</div></div></div>
  <ul class="awards">${(i.quotes || []).map(w => `<li><b>${esc(w.on)}</b><div>“${esc(w.q)}”<small><span class="src"><a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.by)} ↗</a></span></small></div></li>`).join('')}${(i.awards || []).map(w => `<li><b>${big(w.usd)}</b><div><q>${esc(w.what)}</q><small>${esc(w.from)} to ${esc(w.until)} <span class="src"><a href="${esc(w.url)}" target="_blank" rel="noopener">usaspending.gov ↗</a></span></small></div></li>`).join('')}</ul>${iceAll()}</div></div>`);
}
const against = c => !c?.from && c?.g && curve && c.n2 > 1 && !['Tobacco', 'Private prisons'].includes(c.c) ? `<button class="by peers" data-peers="${esc(c.c)}">Compared with ${c.n2 - 1} others in ${esc(c.c)}</button>` : '';
const peerSheet = cat => open(`<div class="sheet one"><div><h1>${esc(cat)}</h1><div class="ladder peerlist">${Object.values(D.companies).filter(c => c.c === cat && !c.from).sort((a, b) => RAW.indexOf(a.g) - RAW.indexOf(b.g) || a.n.localeCompare(b.n)).map(c => `<button data-company="${esc(c.k)}">${chip(c.g, 'sm')}${esc(c.n)}</button>`).join('')}</div></div></div>`);
const DOCS = [];                        // documents behind a grade with more than one, opened in a popup
const ev = (g, docs, title) => !docs.length ? chip(g, 'sm') : docs.length === 1
  ? `<a class="ev" href="${esc(docs[0].u)}" target="_blank" rel="noopener" aria-label="Source">${chip(g, 'sm')}</a>`
  : `<button class="ev" data-docs="${DOCS.push({ title, docs }) - 1}" aria-label="Sources">${chip(g, 'sm')}</button>`;
const docSheet = n => { const d = DOCS[n]; open(`<div class="sheet one"><div><h1>${esc(d.title)}</h1><ul class="docs">${d.docs.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(new URL(x.u).hostname.replace('www.', ''))}${x.on ? ', ' + x.on.slice(0, 10) : ''} ↗</a></li>`).join('')}</ul></div></div>`); };
const finding = i => `<li>${ev(i.g, i.s || [], i.t)}<div>${esc(i.t)}<small>${esc(i.n)}</small></div></li>`;
const byGrade = (a, b) => a.g < b.g ? -1 : 1;
// every finding is shown and counts; findings in the same group are shown together under the group's own grade
const findings = c => `<ul class="finds">${[...c.v].sort(byGrade).map(v => v.i.length > 1
  ? `<li class="grp"><div class="grp-head">${ev(v.g, v.i.flatMap(i => i.s || []), v.n)}<b>${esc(v.n)}</b></div><ul>${[...v.i].sort(byGrade).map(finding).join('')}</ul></li>`
  : finding(v.i[0])).join('')}</ul>`;

/* ---------- search: a kind of thing, a brand, or anything in a name ---------- */
const SAME = { grocery: 'groceries', food: 'groceries', cosmetics: 'beauty', sneakers: 'shoes', sneaker: 'shoes', shoe: 'shoes', lotion: 'moisturizer', 'face cream': 'moisturizer', skincare: 'skin', backpack: 'bags', bag: 'bags', perfume: 'fragrance', necklace: 'jewelry', earring: 'earrings', shirt: 'clothes', 'dish detergent': 'dish soap', detergent: 'laundry detergent', computer: 'laptops', laptop: 'laptops', phone: 'phones', tv: 'tvs', chips: 'potato chips', pop: 'soda', 'baby shower': 'baby gifts', headphone: 'headphones', earbuds: 'headphones', hat: 'hats', rug: 'rugs', candle: 'candles' };
function find(q) {
  q = plain(q.trim()); q = SAME[q] || q;
  const words = q.split(/\s+/), names = [...new Set([...Object.keys(D.brands), ...D.items.map(p => p.b), ...Object.values(D.companies).map(c => c.n)])];
  const brand = q.length > 2 && (names.find(b => plain(b) === q) || q.length > 3 && names.filter(b => plain(b).startsWith(q)).sort((a, b) => a.length - b.length)[0]);
  const group = Object.keys(GROUPS).find(g => g.toLowerCase() === q);
  if (group) { const all = mix(D.items.filter(p => GROUPS[group].includes(p.a) && (p.m || p.u))); return { items: [...all.filter(shown), ...order(all.filter(p => !shown(p)))], kind: q, mixed: true }; }
  const kindHit = D.items.filter(p => p.k === q || p.a.toLowerCase() === q);
  // whole words first ("bra" finds bras, not Conagra Brands); any part of a word only when nothing matches whole
  const said = p => ' ' + plain(`${p.t} ${p.b} ${p.k} ${p.a} ${(p.l || []).join(' ')}`).replace(/[^a-z0-9&]+/g, ' ') + ' ';
  const whole = words.map(w => new RegExp(` ${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)? `));
  const exact = D.items.filter(p => { const s = said(p); return whole.every(r => r.test(s)); });
  const text = exact.length ? exact : D.items.filter(p => { const s = said(p); return words.every(w => s.includes(w)); });
  if (kindHit.length) { const near = new Set(kindHit.map(p => p.a)); return { items: [...new Set([...kindHit, ...text.filter(p => near.has(p.a))])], kind: q }; }
  if (brand) {
    const as = Object.values(D.companies).find(c => c.n === brand), own = D.items.filter(p => p.b === brand || as && company(p) === as), kinds = [...new Set(own.map(p => p.k))];
    const g = rank(own[0] || { c: D.brands[brand], b: brand });
    return { brand, kind: kinds[0], items: own, better: D.items.filter(p => kinds.includes(p.k) && p.b !== brand && rank(p) > g + .05 && (good(company(p)?.g) || facts(p).length || p.src === 'maker')) };
  }
  return { items: text, kind: text.length && new Set(text.map(p => p.k)).size === 1 ? text[0].k : '' };
}
function ladder(kind, on, lead = '') {             // the same kind of thing, best grade first
  const seen = new Map();
  D.items.filter(p => p.k === kind || p.a.toLowerCase() === kind).forEach(p => { const g = company(p)?.g; if (g && !seen.has(p.b)) seen.set(p.b, { g, r: rank(p) }); });
  const all = [...seen].sort((a, b) => b[1].r - a[1].r);
  return all.length < 2 ? '' : `<div class="ladder">${lead}${all.map(([b, x]) => `<button data-q="${esc(b)}" class="${b === on ? 'on' : ''}">${chip(x.g, 'sm')}${esc(b)}</button>`).join('')}</div>`;
}
const FOOD = { 'maple syrup': '', 'olive oil': '', 'coconut milk': 'coconut water', 'almond milk': 'plant milk', 'oat milk': 'plant milk', 'soy milk': 'plant milk', cheddar: 'cheese', parmesan: 'cheese', mozzarella: 'cheese', beans: 'canned beans', tomatoes: 'canned tomatoes', tuna: 'canned tuna', soup: 'canned soup', cereal: 'cold cereal', oats: 'oatmeal', bread: 'sliced bread', egg: 'eggs', spaghetti: 'pasta', noodles: 'pasta', chocolate: 'chocolate chips', 'peanut butter': 'nut butter', mayo: 'mayonnaise', toothbrushes: 'toothbrush', tissues: 'facial tissue', batteries: 'batteries', 'cocoa powder': '', flour: '', sugar: '', 'baking powder': '' };
function lineItem(text) {              // "2 cups oat milk, warmed" -> the best thing to buy for it
  const t = ' ' + plain(text).replace(/[^a-z0-9& -]/g, ' ').replace(/\s+/g, ' ') + ' ', has = w => new RegExp(`(^| )${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?( |$)`).test(t);
  const kinds = [...new Set(D.items.map(p => p.k))], table = [...Object.entries({ ...SAME, ...FOOD }), ...kinds.map(k => [k, k])].sort((a, b) => b[0].length - a[0].length);
  const brand = [...new Set(D.items.map(p => p.b))].filter(b => b.length > 3 && has(plain(b))).sort((a, b) => b.length - a.length)[0];
  const named = brand && order(D.items.filter(p => p.b === brand))[0], hit = table.find(([w]) => has(w)), kind = named?.k || hit?.[1];
  const best = kind ? inBudget(order(D.items.filter(p => p.k === kind && (p.a !== 'Pets' || /dog|cat|pet/.test(t)) && (named ? company(p)?.g || facts(p).length : company(p)?.g !== 'F'))).sort((x, y) => !!(company(y)?.g || facts(y).length) - !!(company(x)?.g || facts(x).length)))[0] : null;
  const pick = named && (!best || rank(best) <= rank(named) + .05) ? named : best;
  return { text, pick, from: named && pick !== named ? named : null };
}
let plan = store.get('plan', '');
const lines = () => plan.split(/\n|;/).map(l => l.replace(/^[\s\-*•\[\]x\d.)]*(?=\D)/i, m => /\d/.test(m) && !/[.)]/.test(m) ? m : '').trim()).filter(l => l && !/^(ingredients|directions|instructions|shopping list|for the .*):?$/i.test(l)).slice(0, 60);
function planPage() {
  const rows = lines().map(lineItem), got = rows.filter(x => x.pick);
  return `<div class="plan"><textarea id="plan" aria-label="List or recipe" placeholder="yogurt\nCheerios\n2 cups oat milk\nshampoo">${esc(plan)}</textarea><div><div class="bar"><label class="chip">Open a file<input type="file" id="planFile" accept=".txt,.md,.csv,text/*" hidden></label>${got.length ? '<button class="chip gold" data-keep>Save as a list</button>' : ''}</div>
  <div id="picks">${tally({ i: got.map(x => ({ id: x.pick.id, done: 1 })) })}${rows.map(x => `<div class="li"><div><small>${esc(x.text)}</small>${x.pick ? `<b>${esc(x.pick.t)}</b><div class="by">${x.from ? `${chip(company(x.from)?.g, 'sm')} ${esc(x.from.b)} → ` : ''}${esc(x.pick.b)} ${usd(x.pick.p)}</div>` : ''}</div>${x.pick?.m ? `<img src="${esc(x.pick.m)}" alt="">` : ''}${x.pick ? `<span class="tag">${tag(x.pick)}</span>${buy(x.pick)}` : `<a class="buy alt" target="_blank" rel="noopener" href="https://www.google.com/search?udm=28&q=${encodeURIComponent(x.text)}">Find ↗</a>`}</div>`).join('')}</div></div></div>`;
}
/* ---------- the good a list does, in facts ---------- */
function tally(l) {
  const sums = new Map(), add = (k, p, done) => { const s = sums.get(k) || { n: 0, did: 0 }; s.n++; if (done) s.did++; sums.set(k, s); };
  l.i.forEach(x => { const p = D.items[x.id]; if (!p) return; if (good(company(p)?.g)) add('A and B companies', p, x.done); facts(p).forEach(f => add(f, p, x.done)); });
  return sums.size ? `<div class="tally">${[...sums].sort((a, b) => b[1].n - a[1].n).slice(0, 6).map(([k, s]) => `<div style="--on:${Math.round(100 * s.did / s.n)}%"><b>${s.n}</b>${esc(k)}</div>`).join('')}</div>` : '';
}
const order = a => a.slice().sort((x, y) => rank(y) - rank(x) || !!y.m - !!x.m || x.r - y.r);
const inBudget = a => state.max ? a.filter(p => p.p && p.p <= state.max) : a;
function mix(a) {                       // best sellers from every aisle, no brand twice in a row
  const by = new Map(); order(a).sort((x, y) => snapshot(x) - snapshot(y) || x.r - y.r).forEach(p => by.set(p.b, [...(by.get(p.b) || []), p]));
  const out = []; let left = [...by.values()].sort((x, y) => snapshot(x[0]) - snapshot(y[0]) || rank(y[0]) - rank(x[0]));
  const aisles = []; left.forEach(l => { const k = l[0].a; (aisles.find(z => z.k === k) || aisles[aisles.push({ k, l: [] }) - 1]).l.push(l); });
  for (let n = 0; out.length < a.length; n++) { const before = out.length; for (const z of aisles) { const l = z.l[n % z.l.length], p = l[Math.floor(n / z.l.length)]; if (p) out.push(p); } if (out.length === before && n > 60) break; }
  return out;
}

/* ---------- pages ---------- */
const FILTER = '<svg viewBox="0 0 24 24"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="18" r="2"/></svg>';
const filterLabel = () => { const n = Object.keys(cares).length; return `Filter${n ? ' · ' + n : ''}`; };   // curve on/off is shown in the popup and under each curved grade
const filterChip = () => `<button class="chip filter" data-filter>${FILTER}${filterLabel()}</button>`;
const filterStep = () => `<button class="filter" data-filter>${FILTER}${filterLabel()}</button>`;
const filterCircle = () => `<button class="fcircle" data-filter aria-label="Filter: curve and values"><span class="all">${FILTER}</span>${filterLabel()}</button>`;
const valueRows = () => Object.keys(D.issues).map(n => `<div class="val"><span>${esc(n)}</span><div class="seg">${['Skip', 'Care', 'Most'].map((t, i) => `<button data-care="${esc(n)}" data-w="${i}" aria-pressed="${(cares[n] ?? 1) === i}">${t}</button>`).join('')}</div></div>`).join('');
function filters() { open(`<div class="sheet one"><div><h1>Filter</h1><div class="val"><span>Curve, each company against its own category</span><div class="seg"><button data-curve="1" aria-pressed="${curve}">On</button><button data-curve="0" aria-pressed="${!curve}">Off</button></div></div><h2>Values</h2>${valueRows()}</div></div>`); }
const applyCurve = () => Object.values(D.companies).forEach(c => { c.cg ??= c.g; c.g = curve ? c.cg : c.p; });
const budget = withFilter => { const prices = D.items.some(p => p.p); return prices || withFilter ? `<div class="bar line">${withFilter ? filterChip() : ''}${!prices ? '' : [0, 10, 25, 50, 100].map(m => `<button class="chip" data-max="${m}" aria-pressed="${state.max === m}">${m ? 'Under $' + m : 'Any price'}</button>`).join('')}</div>` : ''; };
const GROUPS = { Groceries: ['Snacks', 'Chocolate', 'Drinks', 'Pantry', 'Dairy', 'Meat', 'Frozen'], Beauty: ['Skin', 'Makeup', 'Hair', 'Body', 'Fragrance'] };
const groupOf = a => Object.keys(GROUPS).find(g => g === a || GROUPS[g].includes(a));
function aisles() {
  const pics = new Map(); mix(D.items.filter(p => p.m && shown(p))).forEach(p => pics.has(p.a) || pics.set(p.a, p.m));
  D.items.forEach(p => p.m && !pics.has(p.a) && pics.set(p.a, p.m));
  const circle = (a, m, on) => `<button data-q="${a}" aria-pressed="${on}"><img src="${esc(m)}" alt="" loading="lazy">${a}</button>`, picOf = a => pics.get(a) || pics.get(GROUPS[a]?.find(x => pics.has(x)));
  const now = [...Object.keys(GROUPS), ...pics.keys()].find(a => a.toLowerCase() === plain(state.q)), g = now && groupOf(now);
  return rail(filterCircle() + (g ? `<button data-all><span class="all">${BACK}</span>All</button>${[g, ...GROUPS[g]].filter(picOf).map(a => circle(a, picOf(a), a === now)).join('')}`
    : [...Object.keys(GROUPS), ...[...pics.keys()].filter(a => !groupOf(a))].map(a => circle(a, picOf(a), a === now)).join('')));
}
// a carousel: thin arrows at the ends, each shown only while there is more to that side
const NEXT = '<svg viewBox="0 0 24 24"><path d="m10 6 6 6-6 6"/></svg>';
const rail = html => `<div class="rail"><button class="arrow prev" data-slide="-1" aria-label="Scroll aisles left" hidden>${BACK}</button><div class="aisles">${html}</div><button class="arrow next" data-slide="1" aria-label="Scroll aisles right" hidden>${NEXT}</button></div>`;
const arrows = () => document.querySelectorAll('.rail').forEach(r => { const a = r.querySelector('.aisles'); r.querySelector('.prev').hidden = a.scrollLeft < 4; r.querySelector('.next').hidden = a.scrollLeft + a.clientWidth > a.scrollWidth - 4; });
document.addEventListener('scroll', e => e.target.classList?.contains('aisles') && arrows(), true); addEventListener('resize', arrows);
const RAW = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'];
function bigBrands() {                  // All page: the 100 brands with the most products, best plain grade first (no category, so no curve)
  const by = new Map(); D.items.forEach(p => { const c = company(p) || ownerOf(p.b); if (!c?.p) return; const x = by.get(p.b) || { c, n: 0 }; x.n++; by.set(p.b, x); });
  const top = [...by].sort((a, b) => b[1].n - a[1].n).slice(0, 100).sort((a, b) => RAW.indexOf(a[1].c.p) - RAW.indexOf(b[1].c.p) || b[1].n - a[1].n);
  return `<div class="ladder">${top.map(([b, x]) => `<button data-q="${esc(b)}">${chip(x.c.p, 'sm')}${esc(b)}</button>`).join('')}</div>`;
}
function shop() {
  if (!state.q) return aisles() + bigBrands() + budget(false) + `<div class="grid">${inBudget(mix(D.items.filter(p => p.m && shown(p)))).slice(0, 60).map(card).join('')}</div>`;
  const r = find(state.q);
  if (r.brand) {
    const c = ownerOf(r.brand) || company(r.items[0] || {}), self = Object.values(D.companies).find(c => c.n === r.brand), use = self?.n === r.brand ? self : c, own = use !== c || c?.n !== r.brand ? c : null;
    return `<section class="brand">${use ? chip(use.g, 'big') : `<span class="fact">${esc(r.items[0].l?.[0] || '')}</span>`}<div><h1>${esc(r.brand)}</h1>${own ? `<div class="by">${esc(own.n)}${own !== use ? ' ' + chip(own.g, 'sm') : ''}</div>` : ''}${use ? against(use) + iceLabel(use.ice ? use : own) + findings(use) : `<div class="by">${esc((r.items[0].l || []).join(' · '))}</div>`}</div></section>`
      + (L => budget(!L) + L)(ladder(r.kind, r.brand, filterStep())) + (r.better?.length ? `<h2>Better ${esc(r.kind)}</h2><div class="grid">${inBudget(order(r.better)).slice(0, 12).map(card).join('')}</div>` : '')
      + (r.items.length ? `<h2>${esc(r.brand)}</h2><div class="grid">${r.items.map(card).join('')}</div>` : '');
  }
  const kind = r.kind || state.q;
  const A = r.mixed || D.items.some(p => p.a.toLowerCase() === state.q.toLowerCase()) ? aisles() : '', L = ladder(kind, undefined, A ? '' : filterStep());
  return A + budget(!A && !L) + L + `<div class="grid">${inBudget(r.mixed ? r.items : order(r.items)).slice(0, 80).map(card).join('') || `<a class="buy" target="_blank" rel="noopener" href="https://www.google.com/search?udm=28&q=${encodeURIComponent(state.q)}">${esc(state.q)} ↗</a>`}</div>`;
}
function learn() {
  return budget(true) + Object.entries(D.issues).map(([n, parts]) => {
    const all = Object.values(D.companies).map(c => ({ c, v: c.v.find(v => v.n === n) })).filter(x => x.v).sort((a, b) => b.v.s - a.v.s), pick = all.length > 12 ? [...all.slice(0, 6), ...all.slice(-6)] : all;
    if (n === 'ICE Collaboration') return `<section class="issue"><div class="icebox">${iceAll()}</div></section>`;
    return `<section class="issue"><h2>${esc(n)}</h2><p>${parts.map(p => esc(p.d.match(/^.+?[.)](?= [A-Z]|$)|^.+/)[0])).join('<br>')}</p><div class="ladder">${pick.map(x => `<button data-company="${esc(x.c.k)}">${chip(x.v.g, 'sm')}${esc(x.c.n)}</button>`).join('')}</div></section>`;
  }).join('');
}
const GUIDES = [['For kids', p => /baby|kid|onesie|child/i.test(p.t + p.k) || p.a === 'Toys'], ['Style and jewelry', p => ['Jewelry', 'Clothes', 'Bags', 'Shoes'].includes(p.a)], ['Self-care', p => ['Skin', 'Fragrance', 'Body'].includes(p.a)], ['Home and kitchen', p => ['Home', 'Kitchen'].includes(p.a)], ['Gifts with purpose', p => (p.l || []).some(l => /Indigenous|Women|LGBT|BIPOC|Disabled/.test(l))], ['Stocking stuffers under $15', p => p.p && p.p < 15 && ['Jewelry', 'Body', 'Makeup', 'Snacks', 'Toys', 'Skin'].includes(p.a)]];
const guides = () => GUIDES.filter(([, f]) => D.items.some(f)).map(([n, f]) => `<h2>${n}</h2><div class="row">${mix(D.items.filter(p => p.m && shown(p) && f(p))).slice(0, 16).map(card).join('')}</div>`).join('');
function listView(l, n, guest) {
  return `<section class="list" data-list="${n}"><div class="lh">${guest ? `<h1>${esc(l.n)}</h1>` : `<input value="${esc(l.n)}" aria-label="List name" data-rename="${n}"><button class="chip" data-share="${n}">Share</button><button class="chip" onclick="print()">Print</button>`}</div>${tally(l)}
  ${l.i.map(x => ({ x, p: D.items[x.id] })).filter(o => o.p).map(({ x, p }) => `<div class="li"><input type="checkbox" ${x.done ? 'checked' : ''} data-done="${n}:${p.id}" aria-label="Got it">${p.m ? `<img src="${esc(p.m)}" alt="">` : ''}<div><b>${esc(p.t)}</b><div class="by">${esc(p.b)} ${usd(p.p)} · <a href="${near(p)}" target="_blank" rel="noopener">Near me ↗</a></div></div><span class="tag">${tag(p)}</span>${buy(p)}${guest ? '' : `<button class="add" data-drop="${n}:${p.id}" aria-label="Remove">${X}</button>`}</div>`).join('')}</section>`;
}
function my() {
  return `<div class="my"><section><h1>Values</h1>${budget(true)}${valueRows()}</section>
  <section><h1>Lists</h1><div class="bar">${['Baby shower', 'Wedding', 'Graduation', 'Birthday', 'Groceries'].map(n => `<button class="chip" data-new="${n}">+ ${n}</button>`).join('')}</div>${lists.map((l, n) => listView(l, n)).join('')}</section></div>`;
}
function guest(code) {
  const l = JSON.parse(decodeURIComponent(escape(atob(code)))), most = l.v || [];
  return listView({ n: l.n, i: l.i.map(id => ({ id })) }, -1, true) + (most.length ? `<div class="bar">${most.map(n => `<span class="fact">${esc(n)}</span>`).join('')}</div>` : '');
}

/* ---------- opening a product, a list picker, the scanner ---------- */
function open(html) { $('#sheet').innerHTML = `<button class="icon close" data-close aria-label="Close">${X}</button>` + html; if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0; }
function product(p) {
  const c = company(p), o = owner(p), worse = c?.g && !good(c.g), swaps = worse ? order(D.items.filter(x => x.k === p.k && x.b !== p.b && rank(x) > rank(p) + .05 && (good(company(x)?.g) || facts(x).length))).slice(0, 6) : [];
  open(`<div class="sheet"><div><div class="pic">${picture(p)}</div>${p.cr ? `<div class="credit"><a href="${esc(p.cr.pg)}" target="_blank" rel="noopener">Photo: ${esc(p.cr.by)}</a>, ${p.cr.lu ? `<a href="${esc(p.cr.lu)}" target="_blank" rel="noopener">${esc(p.cr.li)}</a>` : esc(p.cr.li)}</div>` : ''}</div><div><h1>${esc(p.t)}</h1><div class="by">${esc(p.b)}</div>
  <div class="act"><span class="price">${usd(p.p)}</span>${buy(p)}<a class="buy alt" href="${near(p)}" target="_blank" rel="noopener">Near me ↗</a><button class="add" data-add="${p.id}" aria-pressed="${saved(p)}" aria-label="Add to a list">${PLUS}</button></div>
  ${p.u ? `<div class="date">${esc(new URL(p.u).hostname.replace('www.', ''))}</div>` : ''}
  ${p.l?.length ? `<div class="bar" style="margin-top:12px">${p.l.map(l => `<span class="fact">${esc(l)}</span>`).join('')}</div>` : ''}
  ${c ? `<div class="own">${chip(c.g)}<span>${esc(c.n)}${against(c)}${iceLabel(c)}</span></div>${o && o !== c ? `<div class="own" style="border:0;padding-top:10px">${chip(o.g)}<span>Owned by ${esc(o.n)}${iceLabel(o)}</span></div>` : ''}${findings(c)}<p><a href="${ALONOVO}/company/${encodeURIComponent(c.k)}" target="_blank" rel="noopener">All the data on Alonovo ↗</a></p>` : ''}
  </div></div>${swaps.length ? `<div style="padding:0 24px 24px"><h2 style="margin-top:0">Better ${esc(p.k)}</h2><div class="row">${swaps.map(card).join('')}</div></div>` : ''}`);
}
function companySheet(k) { const c = Object.values(D.companies).find(c => String(c.k) === k); open(`<div class="sheet one"><div><div class="own" style="border:0;padding:0">${chip(c.g, 'big')}<div><h1>${esc(c.n)}</h1>${against(c)}${iceLabel(c)}</div></div>${findings(c)}<p><a href="${ALONOVO}/company/${encodeURIComponent(c.k)}" target="_blank" rel="noopener">All the data on Alonovo ↗</a></p></div></div>`); }
function pick(id) { open(`<div class="sheet one"><div><h1>${esc(D.items[id].t)}</h1><div class="bar" style="margin-top:14px">${lists.map((l, n) => `<button class="chip" data-put="${n}:${id}" aria-pressed="${l.i.some(x => x.id === id)}">${esc(l.n)}</button>`).join('')}</div></div></div>`); }
let cam;
async function scanner() {
  open(`<div class="sheet one scan"><div><h1>Barcode</h1>${'BarcodeDetector' in window ? '<video autoplay playsinline muted></video>' : ''}<form id="code"><input inputmode="numeric" pattern="[0-9]{8,14}" aria-label="Barcode number" placeholder="0 16000 27528 7"></form><div id="hit"></div></div></div>`);
  if (!('BarcodeDetector' in window)) return $('#code input').focus();
  try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { return $('.scan video').remove(); }
  const v = $('.scan video'), det = new BarcodeDetector({ formats: ['upc_a', 'upc_e', 'ean_13', 'ean_8'] }); v.srcObject = cam;
  const t = setInterval(async () => { if (!v.isConnected) return clearInterval(t); const [b] = await det.detect(v).catch(() => []); if (b) { clearInterval(t); lookup(b.rawValue); } }, 300);
}
async function lookup(code) {
  code = code.replace(/\D/g, ''); $('#code input').value = code;
  const r = await fetch(API + 'scan/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ barcode: code }) }), x = await r.json();
  if (!x.product) return $('#hit').innerHTML = `<p><a class="buy alt" target="_blank" rel="noopener" href="https://www.google.com/search?udm=28&q=${code}">${code} ↗</a></p>`;
  const c = x.company && D.companies[x.company.id], b = (x.product.brands || '').split(',')[0].trim(), kind = D.items.find(p => p.b.toLowerCase() === b.toLowerCase())?.k;
  $('#hit').innerHTML = `<section class="brand" style="margin-top:16px">${chip(c?.g, 'big')}<div><h1>${esc(x.product.name)}</h1><div class="by">${esc(c?.n || b)}</div>${c ? findings(c) : ''}</div></section>${kind ? ladder(kind, D.items.find(p => p.k === kind && p.b.toLowerCase() === b.toLowerCase())?.b) : ''}`;
}

/* ---------- wiring ---------- */
const PAGES = { shop, learn, guides, my, plan: planPage };
function draw() {
  const h = location.hash.slice(1) || 'shop', page = h.split('=')[0].split('/')[0];
  $('#main').innerHTML = page === 'list' ? guest(h.slice(5)) : (PAGES[page] || shop)();
  arrows();
  document.querySelectorAll('#tabs a').forEach(a => a.getAttribute('href') === '#' + (page === 'plan' ? 'shop' : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
// a search is a copyable address: /?q=cotton+bras (reload, back and shared links keep it)
const urlQ = () => new URLSearchParams(location.search).get('q') || '';
const qUrl = q => location.pathname + (q ? '?' + new URLSearchParams({ q }) : '');   // stays in the page's own folder, so the demo path works too
function search(q) { state.q = q; $('#q').value = q; history.pushState(null, '', qUrl(q)); draw(); if ($('#sheet').open) $('#sheet').close(); scrollTo(0, 0); }
const save = () => { store.set('lists', lists); store.set('cares', cares); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-q],[data-all],[data-open],[data-add],[data-put],[data-max],[data-close],[data-care],[data-new],[data-drop],[data-share],[data-company],[data-keep],[data-filter],[data-curve],[data-ice],[data-docs],[data-peers],[data-slide]'); if (e.target === $('#sheet')) return $('#sheet').close(); if (!b) return;
  const d = b.dataset, two = s => s.split(':').map(Number);
  if (d.q) search(b.closest('.aisles') && state.q === d.q ? '' : d.q);   // an aisle toggles; a brand or grade button always goes to it
  else if ('all' in d) search('');
  else if (d.slide) { const a = b.parentElement.querySelector('.aisles'); a.scrollBy({ left: d.slide * a.clientWidth * .8, behavior: 'smooth' }); }
  else if (d.open) product(D.items[d.open]);
  else if (d.add) pick(+d.add);
  else if (d.put) { const [n, id] = two(d.put), l = lists[n], at = l.i.findIndex(x => x.id === id); at < 0 ? l.i.push({ id }) : l.i.splice(at, 1); save(); b.setAttribute('aria-pressed', at < 0); document.querySelectorAll(`main [data-add="${id}"]`).forEach(x => x.setAttribute('aria-pressed', saved({ id }))); }
  else if (d.max) { state.max = +d.max; draw(); }
  else if (d.ice) iceSheet(d.ice);
  else if (d.docs) docSheet(+d.docs);
  else if (d.peers) peerSheet(d.peers);
  else if ('filter' in d) filters();
  else if (d.curve) { curve = d.curve === '1'; store.set('curve', curve); applyCurve(); draw(); filters(); }
  else if ('close' in d) $('#sheet').close();
  else if (d.care) { cares[d.care] = +d.w; if (+d.w === 1) delete cares[d.care]; save(); draw(); if ($('#sheet').open) filters(); }
  else if (d.new) { lists.unshift({ n: d.new, i: [] }); save(); draw(); }
  else if (d.drop) { const [n, id] = two(d.drop); lists[n].i = lists[n].i.filter(x => x.id !== id); save(); draw(); }
  else if (d.share) { const l = lists[d.share], url = location.href.split('#')[0] + '#list=' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: l.n, i: l.i.map(x => x.id), v: Object.keys(cares).filter(k => cares[k] === 2) })))); navigator.share ? navigator.share({ title: l.n, url }).catch(() => {}) : navigator.clipboard.writeText(url).then(() => b.textContent = 'Link copied'); }
  else if (d.company) companySheet(d.company);
  else if ('keep' in d) { lists.unshift({ n: 'Shopping list', i: [...new Set(lines().map(lineItem).filter(x => x.pick).map(x => x.pick.id))].map(id => ({ id })) }); save(); location.hash = 'my'; }
});
document.addEventListener('change', e => { const d = e.target.dataset; if (d.done) { const [n, id] = d.done.split(':').map(Number); if (n >= 0) { lists[n].i.find(x => x.id === id).done = e.target.checked; save(); const t = e.target.closest('.list'); t.querySelector('.tally')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: tally(lists[n]) }).firstElementChild); } } });
document.addEventListener('change', async e => { if (e.target.id === 'planFile' && e.target.files[0]) { plan = await e.target.files[0].text(); store.set('plan', plan); draw(); } });
let planning;
document.addEventListener('input', e => { if (e.target.id === 'plan') { plan = e.target.value; store.set('plan', plan); clearTimeout(planning); planning = setTimeout(() => { const at = e.target.selectionStart; draw(); $('#plan').focus(); $('#plan').setSelectionRange(at, at); }, 350); } if (e.target.dataset.rename) { lists[e.target.dataset.rename].n = e.target.value; save(); } });
document.addEventListener('submit', e => { e.preventDefault(); e.target.id === 'code' ? lookup($('#code input').value) : ($('#q').blur(), search($('#q').value)); });
let typing; $('#q').addEventListener('input', e => { clearTimeout(typing); typing = setTimeout(() => { state.q = e.target.value; history.replaceState(null, '', qUrl(state.q)); draw(); }, 140); });
$('#scanBtn').addEventListener('click', scanner);
$('#listBtn').addEventListener('click', () => { location.hash = 'plan'; });
$('#q').addEventListener('paste', e => { const t = e.clipboardData.getData('text'); if (/\n.*\S/.test(t.trim())) { e.preventDefault(); plan = t; store.set('plan', t); location.hash = 'plan'; if (location.hash === '#plan') draw(); } });
$('#sheet').addEventListener('close', () => { cam?.getTracks().forEach(t => t.stop()); cam = null; });
const LINKS = [['About us', ALONOVO + '/about'], ['Team'], ['Data deep dive', ALONOVO], ['Data sources', ALONOVO + '/admin/browse/'], ['Get involved'], ['Donate'], ['Earned ownership', 'https://demos.linkedtrust.us/i/earned-ownership/'], ['Partnerships'], ['Policy'], ['Media'], ['Media kit'], ['Indie'], ['Local']];
const links = LINKS.map(([t, u]) => u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : `<span>${t}</span>`).join('');
$('#menu').innerHTML = `<button class="icon" aria-label="Close menu">${X}</button>` + links; $('#foot').innerHTML = links + '<p>Photos and product data: <a href="https://world.openfoodfacts.org">Open Food Facts</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>), <a href="https://commons.wikimedia.org">Wikimedia Commons</a>, and the stores linked. Credit is on each product.</p>';
const menu = on => { $('#menu').hidden = !on; $('#menuBtn').setAttribute('aria-expanded', on); };
$('#menuBtn').addEventListener('click', e => { e.stopPropagation(); menu(true); }); $('#menu .icon').addEventListener('click', () => menu(false));
document.addEventListener('click', e => { if (!$('#menu').hidden && !$('#menu').contains(e.target)) menu(false); });
document.addEventListener('keydown', e => e.key === 'Escape' && menu(false));
addEventListener('hashchange', () => { if (!['', '#shop'].includes(location.hash)) { $('#q').value = state.q = ''; history.replaceState(null, '', location.pathname + location.hash); } draw(); scrollTo(0, 0); });
addEventListener('popstate', () => { $('#q').value = state.q = urlQ(); draw(); });
const DAY = 864e5;                      // a price is shown only if it was read from the store within a day
fetch(API + 'shop/').then(r => r.json()).then(d => {
  D = d; D.items.forEach(p => { if (!(p.p && p.u && p.at && Date.now() - Date.parse(p.at) < DAY)) p.p = null; });
  $('#q').value = state.q = urlQ(); applyCurve(); draw();
});
