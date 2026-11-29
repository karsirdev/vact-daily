{
const V = window.VACT;
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LIMIT = 50 * 60;
const LEVELS = [
  { l: 1, name: 'Vững 900', desc: 'Thông hiểu – vận dụng, độ khó tương đương đề thật. Mục tiêu: không mất điểm ở câu "trong tầm tay".', o: .45 },
  { l: 2, name: 'Bứt phá 1000', desc: 'Một nửa là câu vận dụng nhiều bước, có tham số và bẫy điều kiện.', o: .72 },
  { l: 3, name: 'Chạm 1100', desc: 'Gần như toàn câu vận dụng cao: hàm hợp, xác suất có điều kiện, logic giả định.', o: 1 },
];
const PARTS = [{ k: 'tv', n: 'Tiếng Việt', full: 'Phần 1 · Sử dụng ngôn ngữ — Tiếng Việt' }, { k: 'ta', n: 'Tiếng Anh', full: 'Phần 1 · Sử dụng ngôn ngữ — Tiếng Anh' }, { k: 'toan', n: 'Toán học', full: 'Phần 2 · Toán học' }, { k: 'tdkh', n: 'Tư duy khoa học', full: 'Phần 3 · Tư duy khoa học' }];
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const addD = (s, k) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + k)); };
const fmtD = s => { const [y, m, d] = s.split('-'); return `${d}/${m}`; };
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/* ---------------- storage ---------------- */
const LSK = 'vact-state-v1';
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
let S = lsGet(LSK) || { v: 1, days: {}, seen: {}, set: { ai: true } };
S.set = S.set || { ai: true }; S.seen = S.seen || {}; S.days = S.days || {};
const Cloud = { col: null, ok: false, busy: false, again: false, t: null, sample: null };
const unwrap = r => { if (!r) return null; if (typeof r.data === 'function') return r.exists === false ? null : r.data(); if (r.exists === false) return null; if ('data' in r && r.data && typeof r.data === 'object' && !('days' in r)) return r.data; return r; };
function merge(a, b) {
  const out = { v: 1, days: {}, seen: Object.assign({}, a.seen), set: Object.assign({}, b.set || {}, a.set || {}) };
  for (const [k, x] of Object.entries(b.seen || {})) if (!out.seen[k] || (x.d || '') > (out.seen[k].d || '')) out.seen[k] = x;
  const rank = e => e ? ({ done: 3, doing: 2, new: 1 }[e.st] || 0) : 0;
  const dates = new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})]);
  for (const d of dates) { const A = (a.days || {})[d], B = (b.days || {})[d]; if (!A || !B) { out.days[d] = A || B; continue; }
    out.days[d] = { ex: [0, 1, 2].map(i => { const x = A.ex[i], y = B.ex[i]; if (rank(x) !== rank(y)) return rank(x) > rank(y) ? x : y; return (x && x.el || 0) >= (y && y.el || 0) ? x : y; }) }; }
  return out;
}
function save(now) {
  lsSet(LSK, S);
  if (!Cloud.col) return; clearTimeout(Cloud.t);
  Cloud.t = setTimeout(flush, now ? 0 : 1800);
}
async function flush() {
  if (!Cloud.col) return; if (Cloud.busy) { Cloud.again = true; return; }
  Cloud.busy = true;
  try { await Cloud.col.doc('state').set(JSON.parse(JSON.stringify(S))); Cloud.ok = true; setSync(); } catch (e) { Cloud.ok = false; setSync(); }
  Cloud.busy = false; if (Cloud.again) { Cloud.again = false; flush(); }
}
async function cloudGet(key) { try { return unwrap(await Cloud.col.doc(key).get()); } catch (e) { return null; } }
async function cloudSet(key, v) { try { await Cloud.col.doc(key).set(v); } catch (e) { } }
function setSync() { const el = $('#sync'); if (el) el.textContent = Cloud.col ? (Cloud.ok ? 'Đã đồng bộ tài khoản' : 'Đang lưu…') : 'Lưu trên máy này'; }
async function initCloud() {
  try {
    for (let t = 0; t < 30 && !(window.claude && window.claude.use); t++) await new Promise(r => setTimeout(r, 100));
    if (!window.claude || !window.claude.use) { setSync(); return; }
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    Cloud.sample = await window.claude.use('sample').catch(() => null);
    if (!db || !user) { render(); return; }
    const id = await user.id(); if (!id) return;
    Cloud.col = db.collection('data/users/' + id);
    const remote = await Promise.race([cloudGet('state'), new Promise(r => setTimeout(() => r('__t'), 10000))]);
    if (remote && remote !== '__t' && remote.days) { S = merge(S, remote); lsSet(LSK, S); }
    Cloud.ok = remote !== '__t'; save(true);
    if (view.name === 'home') render(); else setSync();
  } catch (e) { setSync(); }
}

/* ---------------- day & exam model ---------------- */
function ensureDay(d) { if (!S.days[d]) S.days[d] = { ex: LEVELS.map(L => ({ l: L.l, st: 'new', el: 0 })) }; return S.days[d]; }
const doneDays = () => new Set(Object.keys(S.days).filter(d => S.days[d].ex.some(e => e.st === 'done')));
function streak() { const D = doneDays(); let d = today(); if (!D.has(d)) d = addD(d, -1); let n = 0; while (D.has(d)) { n++; d = addD(d, -1); } return n; }
function bestStreak() { const D = [...doneDays()].sort(); let b = 0, c = 0, prev = null; for (const d of D) { c = prev && addD(prev, 1) === d ? c + 1 : 1; b = Math.max(b, c); prev = d; } return b; }

function bankUnits(sec) { return V.BANK[sec]; }
function unitIds(u) { return u.qs ? u.qs.map((_, i) => u.id + '#' + i) : [u.id]; }
function pickBank(sec, level, exclude, seed) {
  const r = V.RNG(seed + '|pick|' + sec), pref = level === 1 ? 2 : 3;
  const key = u => { const ss = unitIds(u).map(id => S.seen[id]); const unseen = ss.every(x => !x), wrong = ss.some(x => x && x.w); const last = ss.reduce((m, x) => x && x.d > m ? x.d : m, ''); return [unseen ? 0 : wrong ? 1 : 2, last, u.d === pref ? 0 : 1, r.f()]; };
  const cmp = (a, b) => { for (let i = 0; i < 4; i++) { if (a.k[i] < b.k[i]) return -1; if (a.k[i] > b.k[i]) return 1; } return 0; };
  const all = bankUnits(sec).filter(u => !exclude.has(u.id)).map(u => ({ u, k: key(u) })).sort(cmp);
  const out = []; let n = 0; const cl = all.find(x => x.u.qs); if (cl) { out.push(cl.u.id); n += cl.u.qs.length; }
  for (const x of all) { if (n >= 10) break; if (x.u.qs) continue; out.push(x.u.id); n++; }
  return out;
}
function shuffleQ(q, seed) { const r = V.RNG(seed); const perm = r.shuffle([0, 1, 2, 3]); return Object.assign({}, q, { o: perm.map(i => q.o[i]), a: perm.indexOf(q.a) }); }
function bankQs(sec, ids, seed) {
  const units = bankUnits(sec), out = [];
  for (const id of ids) { const u = units.find(x => x.id === id); if (!u) continue;
    if (u.qs) u.qs.forEach((q, i) => out.push(Object.assign(shuffleQ(q, seed + id + i), { sec, stem: u.stem, grp: u.id, bid: u.id + '#' + i, lv: u.d, topic: sec === 'tv' ? 'Đọc hiểu' : 'Reading' })));
    else out.push(Object.assign(shuffleQ(u, seed + id), { sec, grp: null, bid: u.id, lv: u.d, topic: sec === 'tv' ? 'Tiếng Việt' : 'Tiếng Anh' })); }
  return out.slice(0, 10);
}
function aiQs(pack, sec, seed) {
  const P = pack[sec]; const out = [];
  const stem = (sec === 'tv' ? 'Đọc văn bản và trả lời các câu hỏi:' : 'Read the passage and answer the questions.') + '<blockquote>' + esc(P.passage).replace(/\n+/g, '<br>') + '</blockquote>';
  P.pq.forEach((q, i) => out.push(Object.assign(shuffleQ(cleanQ(q), seed + sec + 'p' + i), { sec, stem, grp: 'ai-' + sec, topic: sec === 'tv' ? 'Đọc hiểu' : 'Reading', ai: 1 })));
  P.single.forEach((q, i) => out.push(Object.assign(shuffleQ(cleanQ(q), seed + sec + 's' + i), { sec, grp: null, topic: sec === 'tv' ? 'Tiếng Việt' : 'Tiếng Anh', ai: 1 })));
  return out;
}
function cleanQ(q) { return { q: esc(q.q), o: q.o.map(esc), a: q.a, h: esc(q.h), s: esc(q.s) }; }
const cache = {};
function buildExam(date, rec, pack) {
  const key = date + '|' + rec.l + '|' + (rec.lang ? rec.lang.mode : ''); if (cache[key]) return cache[key];
  const seed = `vact|${date}|${rec.l}`;
  let tv, ta;
  if (rec.lang && rec.lang.mode === 'ai' && pack) { tv = aiQs(pack, 'tv', seed); ta = aiQs(pack, 'ta', seed); }
  else { tv = bankQs('tv', rec.lang ? rec.lang.tv : [], seed); ta = bankQs('ta', rec.lang ? rec.lang.ta : [], seed); }
  const toan = V.mathPart(V.RNG(seed + '|toan'), rec.l), tdkh = V.tdkhPart(V.RNG(seed + '|tdkh'), rec.l);
  const qs = [...tv, ...ta, ...toan, ...tdkh].map((q, i) => Object.assign(q, { i }));
  return (cache[key] = qs);
}
async function getPack(date, l) {
  const k = `vact-ai-${date}-${l}`; let p = lsGet(k); if (p) return p;
  if (Cloud.col) { p = await cloudGet('ai-' + date + '-' + l); if (p && p.tv) { lsSet(k, p); return p; } }
  return null;
}

/* ---------------- AI-generated language part ---------------- */
function aiPrompt(date, l) {
  const lv = { 1: 'mức "Vững 900": chủ yếu Thông hiểu, có vài câu Vận dụng', 2: 'mức "Bứt phá 1000": một nửa Vận dụng nhiều bước', 3: 'mức "Chạm 1100": gần như toàn bộ Vận dụng, bẫy tinh vi' }[l];
  return `Bạn là chuyên gia ra đề thi Đánh giá năng lực ĐHQG-HCM (V-ACT). Hãy soạn MỚI HOÀN TOÀN phần Sử dụng ngôn ngữ cho một đề luyện ${lv}, dành cho học sinh đặt mục tiêu 900+/1200.

Yêu cầu chung:
- Mỗi câu đúng 4 phương án, chỉ 1 phương án đúng; phương án nhiễu là những bẫy học sinh hay mắc, không dùng "Cả A và B", "Tất cả đều đúng/sai".
- Không có câu dễ kiểu nhận biết thuần túy.
- Tự viết văn bản đọc hiểu. Chỉ được trích ca dao, tục ngữ hoặc văn học trung đại Việt Nam (trước năm 1930); không trích tác phẩm hiện đại còn bản quyền.
- "h" là gợi ý hướng suy nghĩ bằng tiếng Việt (tối đa 30 chữ), TUYỆT ĐỐI không lộ đáp án. "s" là lời giải ngắn bằng tiếng Việt (tối đa 50 chữ): vì sao đáp án đúng, vì sao phương án bẫy sai.
- Chỉ dùng văn bản thuần, không HTML, không markdown.

Phần Tiếng Việt (10 câu): một văn bản đọc hiểu 180–250 chữ (văn bản thông tin hoặc nghị luận về khoa học, xã hội; đánh số câu (1), (2)…) kèm 4 câu hỏi (ý chính/phương thức, chi tiết, nghĩa từ hoặc biện pháp trong ngữ cảnh, quan hệ lập luận/suy luận); và 6 câu độc lập trải đều: chính tả hoặc dùng từ Hán Việt, lỗi ngữ pháp/logic của câu, biện pháp tu từ, thành ngữ – nghĩa của từ, sắp xếp câu thành đoạn văn mạch lạc, văn học (ca dao hoặc văn học trung đại).
Phần Tiếng Anh (10 câu): một bài đọc 200–260 từ (chủ đề khoa học, xã hội, học thuật phổ thông) kèm 4 câu hỏi (main idea, vocabulary in context, detail, inference/attitude); và 6 câu độc lập: ngữ pháp nâng cao (đảo ngữ, câu điều kiện hỗn hợp, thể giả định, mệnh đề quan hệ, phân từ), từ vựng/collocation B2–C1, tìm lỗi sai (đánh dấu (A) (B) (C) (D) trong câu), chọn câu gần nghĩa nhất.

Trả về DUY NHẤT một đối tượng JSON, không kèm lời dẫn, đúng cấu trúc:
{"tv":{"passage":"...","pq":[{"q":"...","o":["...","...","...","..."],"a":0,"h":"...","s":"..."}],"single":[...]},"ta":{"passage":"...","pq":[...],"single":[...]}}
trong đó mỗi "pq" có 4 câu, mỗi "single" có 6 câu, "a" là chỉ số (0–3) của phương án đúng. Rà soát lại từng đáp án trước khi trả lời.
Mã đề: ${date}-L${l}.`;
}
function validPack(p) {
  const okQ = q => q && typeof q.q === 'string' && Array.isArray(q.o) && q.o.length === 4 && q.o.every(x => typeof x === 'string' && x.trim()) && new Set(q.o.map(x => x.trim())).size === 4 && Number.isInteger(q.a) && q.a >= 0 && q.a < 4 && typeof q.h === 'string' && typeof q.s === 'string';
  for (const k of ['tv', 'ta']) { const s = p && p[k]; if (!s || typeof s.passage !== 'string' || s.passage.length < 200 || !Array.isArray(s.pq) || !Array.isArray(s.single)) return false; s.pq = s.pq.filter(okQ).slice(0, 4); s.single = s.single.filter(okQ).slice(0, 6); if (s.pq.length < 3 || s.single.length < 5) return false; }
  return true;
}
function parseJSON(t) { if (typeof t !== 'string') return t; const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; } }
async function genAI(date, l, onProgress) {
  const sample = Cloud.sample; if (!sample) return null;
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 180000);
  try {
    const res = await sample(aiPrompt(date, l), { signal: ctl.signal, onText: ({ text }) => onProgress && onProgress(text ? text.length : 0) });
    clearTimeout(to); const p = parseJSON(res && res.text); if (!p || !validPack(p)) return null;
    // pad thiếu bằng câu ngân hàng không cần — chấp nhận 3–4 / 5–6
    const pack = { tv: p.tv, ta: p.ta, at: Date.now() };
    lsSet(`vact-ai-${date}-${l}`, pack); if (Cloud.col) cloudSet('ai-' + date + '-' + l, pack);
    return pack;
  } catch (e) { clearTimeout(to); if (e && e.code === 'not_granted') Cloud.sample = null; return null; }
}

/* ---------------- scoring ---------------- */
function score(qs, rec) {
  const per = {}; PARTS.forEach(p => per[p.k] = { c: 0, n: 0 });
  qs.forEach((q, i) => { if (rec.flag && rec.flag[i]) return; per[q.sec].n++; if (rec.ans && rec.ans[i] === q.a) per[q.sec].c++; });
  let tot = 0; const parts = {}; PARTS.forEach(p => { const x = per[p.k]; parts[p.k] = x.n ? Math.round(300 * x.c / x.n) : 0; tot += parts[p.k]; });
  const right = qs.filter((q, i) => rec.ans && rec.ans[i] === q.a).length;
  return { tot, parts, per, right };
}
function cheer(sc, k) {
  if (sc >= 1050) return `${k}! Mức điểm này đã chạm ngưỡng các ngành top của ĐHQG. Giữ nhịp như thế này và chỉ cần soi kỹ vài câu sai thôi nhé.`;
  if (sc >= 900) return `Vượt 900 rồi, mình thật sự vui cho bạn! Câu sai hôm nay chính là "mỏ vàng" — tự sửa lại từng câu trước khi xem lời giải nha.`;
  if (sc >= 750) return 'Bạn đang ở rất gần mốc 900. Đừng nản — mỗi câu bạn tự sửa được hôm nay là một câu sẽ không sai trong phòng thi.';
  return 'Đề khó thật, và việc bạn ngồi làm hết nó đã đáng khen rồi. Mình cùng xem lại từng câu, bắt đầu bằng gợi ý trước nhé — bạn sẽ ngạc nhiên vì mình tự nghĩ ra được nhiều đấy.';
}

/* ---------------- views ---------------- */
let view = { name: 'home' }; let tick = null;
function render() { clearInterval(tick); tick = null; if (view.name === 'home') renderHome(); else if (view.name === 'exam') renderExam(); else if (view.name === 'result') renderResult(); window.scrollTo(0, view.keepY || 0); view.keepY = 0; }
const LV_ICON = [
  '<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="currentColor"/><path d="M17 23l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  '<path d="M24 3c9 7 12 17 10 28H14C12 20 15 10 24 3z" fill="currentColor"/><circle cx="24" cy="17" r="4" fill="#fff"/><path d="M14 24l-7 9h8zM34 24l7 9h-8z" fill="currentColor" opacity=".75"/><path d="M19 33h10l-5 11z" fill="#ffc53d"/>',
  '<path d="M5 36h38l3-23-12 9-10-16-10 16-12-9z" fill="currentColor"/><rect x="5" y="38" width="38" height="5" rx="2" fill="currentColor" opacity=".75"/><circle cx="24" cy="25" r="3.5" fill="#fff"/>',
];
function header(light) { return `<header class="top ${light ? 'on' : ''}"><div class="brand"><span class="logo">${miniFlame(true)}</span><b>Luyện V-ACT</b><span class="sub">3 đề mỗi ngày · đích 900+</span></div><div class="hbtns"><span class="sync" id="sync"></span><button class="icon-btn" data-act="settings" aria-label="Cài đặt và sao lưu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></div></header>`; }
function miniFlame(lit, cls = '') { return `<svg class="mf ${cls}" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1c1.5 5 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1.5 4.5 3 5-1-4.5 0-9.5 1-13z" fill="${lit ? 'url(#fg)' : 'currentColor'}"/></svg>`; }
function flameSVG(lit) { return `<svg class="flame ${lit ? 'lit' : ''}" viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="fgBig" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff2e63"/><stop offset=".55" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffc53d"/></linearGradient></defs><ellipse cx="60" cy="142" rx="34" ry="6" fill="rgb(0 0 0/.18)"/><g class="outer"><path d="M60 6c8 26 42 40 42 82a42 42 0 0 1-84 0c0-20 10-31 19-40 0 15 8 23 15 25-6-23 0-48 8-67z" fill="${lit ? 'url(#fgBig)' : 'rgb(255 255 255/.28)'}"/></g><g class="inner"><path d="M60 72c4 13 19 19 19 38a19 19 0 0 1-38 0c0-10 6-15 10-19 0 7 4 11 7 12-2-11 0-22 2-31z" fill="${lit ? '#ffe9a8' : 'rgb(255 255 255/.4)'}"/></g></svg>`; }
function gaugeSVG(v, n) {
  const R = 100, cx = 130, cy = 120, a = x => Math.PI * (1 - Math.min(1200, Math.max(0, x)) / 1200);
  const P = (x, r = R) => [cx + r * Math.cos(a(x)), cy - r * Math.sin(a(x))];
  const arc = (x0, x1, r = R) => { const [x, y] = P(x0, r), [X, Y] = P(x1, r); return `M${x} ${y} A${r} ${r} 0 0 1 ${X} ${Y}`; };
  const [nx, ny] = P(v, R - 28); const [tx, ty] = P(900, R + 20); const ticks = [0, 300, 600, 1200].map(t => { const [x, y] = P(t, R - 24); return `<text x="${x}" y="${y + 4}" class="tl">${t}</text>`; }).join('');
  return `<svg class="gauge" viewBox="0 -6 260 140" role="img" aria-label="Điểm trung bình ${v}"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#ffc53d"/><stop offset=".6" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ff2e63"/></linearGradient></defs>
  <path d="${arc(0, 1200)}" class="trk"/>${n ? `<path d="${arc(0, Math.max(v, 15))}" stroke="url(#gg)" class="val"/>` : ''}<path d="${arc(900, 1200, R + 13)}" class="zone"/>${ticks}
  <text x="${tx + 8}" y="${ty}" class="tg">đích 900</text>${n ? `<circle cx="${P(v)[0]}" cy="${P(v)[1]}" r="11" class="dot"/>` : ''}
  <text x="${cx}" y="${cy - 8}" class="gv">${n ? v : '?'}</text><text x="${cx}" y="${cy + 12}" class="gs">${n ? 'điểm trung bình' : 'chưa có dữ liệu'}</text></svg>`;
}
function sparkSVG(arr) {
  if (arr.length < 2) return '<p class="empty">Làm từ 2 đề trở lên để thấy đường tiến bộ của bạn.</p>';
  const W = 640, H = 200, L = 40, R = 16, T = 16, B = 28; const X = i => L + i * (W - L - R) / (arr.length - 1), Y = v => T + (H - T - B) * (1 - v / 1200);
  const pts = arr.map((x, i) => `${X(i)},${Y(x.sc)}`).join(' ');
  const area = `M${X(0)},${Y(0)} L${pts.replace(/ /g, ' L')} L${X(arr.length - 1)},${Y(0)} Z`;
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Điểm các đề gần đây"><defs><linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1a" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></linearGradient></defs>
  ${[0, 300, 600, 900, 1200].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="${v === 900 ? 'goal' : 'gr'}"/><text x="${L - 6}" y="${Y(v) + 4}" class="ax">${v}</text>`).join('')}
  <path d="${area}" fill="url(#sa)"/><polyline points="${pts}" class="ln"/>${arr.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x.sc)}" r="5" class="pt l${x.i + 1}"><title>${fmtD(x.dt)} · Đề ${x.i + 1}: ${x.sc}</title></circle>`).join('')}
  <text x="${W - R}" y="${Y(900) - 6}" class="gl" text-anchor="end">đích 900</text></svg>`;
}
function renderHome() {
  const d = today(); const day = ensureDay(d); const st = streak(), best = bestStreak(), doneToday = day.ex.some(e => e.st === 'done'); const nDone = day.ex.filter(e => e.st === 'done').length;
  const [y, m, dd] = d.split('-').map(Number); const dow = (new Date(y, m - 1, dd).getDay() + 6) % 7; const mon = addD(d, -dow);
  const week = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w, k) => { const x = addD(mon, k); const lit = S.days[x] && S.days[x].ex.some(e => e.st === 'done'); return `<div class="wday ${x === d ? 'now' : ''} ${x > d ? 'fut' : ''}"><span class="wf ${lit ? 'lit' : ''}">${miniFlame(lit)}</span><span>${w}</span></div>`; }).join('');
  const all = []; Object.entries(S.days).forEach(([dt, x]) => x.ex.forEach((e, i) => { if (e.st === 'done') all.push({ dt, i, sc: e.sc, fin: e.fin || 0 }); }));
  all.sort((a, b) => a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : a.fin - b.fin);
  const recent = all.slice(-7); const avg = recent.length ? Math.round(recent.reduce((a, b) => a + b.sc, 0) / recent.length) : 0;
  const top = all.length ? Math.max(...all.map(x => x.sc)) : 0, ge900 = all.filter(x => x.sc >= 900).length;
  const gap = avg ? (avg >= 900 ? `Trung bình đã vượt đích ${avg - 900} điểm. Giữ phong độ nhé!` : `Còn <b>${900 - avg} điểm</b> nữa là chạm đích 900.`) : 'Làm đề đầu tiên để đồng hồ bắt đầu chạy.';
  const msg = doneToday ? (st >= 7 ? `Chuỗi ${st} ngày — kỉ luật này chính là thứ làm nên 900+. Mình tự hào về bạn lắm!` : `Lửa hôm nay đã cháy rồi. ${nDone < 3 ? 'Thử thêm một đề khó hơn không?' : 'Đủ cả 3 đề — quá xuất sắc!'}`)
    : (st ? `Chuỗi ${st} ngày đang chờ được tiếp lửa. Làm 1 đề để lên ${st + 1} ngày nha!` : 'Ngày đầu tiên của chuỗi bắt đầu từ một đề. Mình ở đây cùng bạn.');
  const D = doneDays(); const start = addD(mon, -28);
  let heat = ''; for (let w = 0; w < 5; w++) { heat += '<div class="hw">'; for (let k = 0; k < 7; k++) { const x = addD(start, w * 7 + k); const n = S.days[x] ? S.days[x].ex.filter(e => e.st === 'done').length : 0; heat += `<span class="hc h${n} ${x === d ? 'now' : ''} ${x > d ? 'fut' : ''}" title="${fmtD(x)}: ${n}/3 đề"></span>`; } heat += '</div>'; }
  const cards = day.ex.map((e, i) => { const L = LEVELS[i]; let body = '', btn = '', badge = '';
    const pips = [0, 1, 2].map(k => `<span class="pip ${k <= i ? 'on' : ''}">${miniFlame(k <= i)}</span>`).join('');
    if (e.st === 'done') { badge = `<span class="ribbon">Hoàn thành</span>`; const pc = Math.round(e.sc / 12); body = `<div class="cscore"><div class="ring" style="--p:${pc}"><span>${e.sc}</span></div><div><b>${e.right}/40</b> câu đúng<br><span class="mut">${Math.round(e.el / 60)} phút${e.sc >= 900 ? ' · vượt 900!' : ''}</span></div></div>`; btn = `<button class="btn ghost" data-act="review" data-d="${d}" data-i="${i}">Xem lại & tự sửa</button>`; }
    else if (e.st === 'doing') { const a = (e.ans || []).filter(x => x >= 0).length; badge = `<span class="ribbon doing">Đang làm</span>`; body = `<div class="cprog"><div class="track"><i style="width:${a / 40 * 100}%"></i></div><span>${a}/40 câu · còn ${Math.max(0, Math.ceil((LIMIT - e.el) / 60))} phút</span></div>`; btn = `<button class="btn" data-act="start" data-d="${d}" data-i="${i}">Làm tiếp</button>`; }
    else { body = `<ul class="facts"><li><b>40</b> câu</li><li><b>50</b> phút</li><li><b>4</b> phần</li></ul>`; btn = `<button class="btn" data-act="start" data-d="${d}" data-i="${i}">Bắt đầu</button>`; }
    return `<article class="quest l${i + 1} ${e.st}">${badge}<div class="qtop"><svg class="qi" viewBox="0 0 48 48" aria-hidden="true">${LV_ICON[i]}</svg><div><span class="qlv">Đề ${i + 1}</span><div class="pips">${pips}</div></div></div><h3>${L.name}</h3><p>${L.desc}</p>${body}${btn}</article>`; }).join('');
  app.innerHTML = `<div class="hero"><div class="wrap">${header(true)}
    <div class="hgrid"><div class="hl">
      <p class="hi">Chào ${esc(S.set.name || 'bạn')},</p><h1>${doneToday ? 'Lửa hôm nay đã cháy rực' : 'Hôm nay chinh phục mấy đề?'}</h1>
      <div class="streak">${flameSVG(doneToday)}<div><div class="n">${st}<span>ngày</span></div><div class="sl">chuỗi liên tiếp · kỉ lục ${best}</div></div></div>
      <div class="week">${week}</div><p class="msg">${msg}</p></div>
      <div class="hr"><div class="gcard"><div class="gh"><span>Đường lên 900+</span><span>TB ${recent.length || 0} đề gần nhất</span></div>${gaugeSVG(avg, recent.length)}<p class="gp">${gap}</p></div></div>
    </div></div><svg class="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C240 70 480 0 720 22s480 40 720 8V60H0z"/></svg></div>
  <div class="wrap">
  <section class="sec"><div class="sh"><h2>Nhiệm vụ hôm nay</h2><span class="mut">${fmtD(d)} · ${nDone}/3 đề</span></div><div class="quests">${cards}</div></section>
  <section class="sec two"><div class="panel"><div class="sh"><h2>Bản đồ chuỗi lửa</h2><span class="mut">5 tuần</span></div><div class="heat"><div class="hw lab">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<span>${w}</span>`).join('')}</div>${heat}</div><div class="hleg"><span>Ít</span><i class="hc h0"></i><i class="hc h1"></i><i class="hc h2"></i><i class="hc h3"></i><span>Đủ 3 đề</span></div></div>
    <div class="panel"><div class="sh"><h2>Thành tích</h2></div><div class="stats"><div class="stat"><b>${all.length}</b><span>đề đã làm</span></div><div class="stat"><b>${top || '—'}</b><span>điểm cao nhất</span></div><div class="stat"><b>${ge900}</b><span>lần chạm 900+</span></div><div class="stat"><b>${best}</b><span>ngày chuỗi dài nhất</span></div></div></div></section>
  <section class="sec panel"><div class="sh"><h2>Điểm các đề gần đây</h2><span class="mut">mỗi chấm là một đề · bấm vào lịch sử để xem lại</span></div>${sparkSVG(all.slice(-20))}
    <div class="hist">${all.slice(-9).reverse().map(x => `<button class="hitem l${x.i + 1}" data-act="review" data-d="${x.dt}" data-i="${x.i}"><span>${fmtD(x.dt)} · ${LEVELS[x.i].name}</span><b>${x.sc}</b></button>`).join('')}</div></section>
  <section class="sec panel"><div class="sh"><h2>Cấu trúc mỗi đề</h2><span class="mut">rút gọn 1/3 đề thật V-ACT</span></div>
    <div class="parts4">${[['Tiếng Việt', '10', 'Đọc hiểu, từ ngữ, ngữ pháp, tu từ, văn học'], ['Tiếng Anh', '10', 'Bài đọc, ngữ pháp nâng cao, từ vựng, tìm lỗi'], ['Toán học', '10', 'Đại số & đồ thị · Hàm số · Xác suất · Hình học'], ['Tư duy khoa học', '10', 'Logic hoặc Phân tích số liệu + 2 cụm Lí/Hóa/Sinh']].map((p, k) => `<div class="p4 c${k}"><b>${p[1]}</b><span class="pn">${p[0]}</span><span class="pd">${p[2]}</span></div>`).join('')}</div>
    <p class="mut small">Đề thật: 120 câu / 150 phút, mỗi phần 300 điểm, chấm theo IRT. Ở đây điểm quy đổi tuyến tính theo số câu đúng, chỉ để tham khảo. Toán, Logic, Phân tích số liệu và Khoa học được sinh mới mỗi ngày, đáp án do máy tính; ${Cloud.sample ? 'Tiếng Việt & Tiếng Anh do Claude soạn mới cho mỗi đề (bật/tắt trong Cài đặt), nếu không được thì dùng ngân hàng câu có sẵn.' : 'Tiếng Việt & Tiếng Anh lấy từ ngân hàng câu có sẵn, ưu tiên câu bạn chưa gặp và câu từng làm sai.'}</p>
</section>
  <footer>${inFrame ? '' : `<div class="share"><button class="btn sm" data-act="share">Chia sẻ trang cho bạn bè</button>${canInstall ? '<button class="btn ghost sm" data-act="install">Cài lên màn hình chính</button>' : ''}</div>`}Gợi ý luôn hiện trước lời giải — tự nghĩ trước nhé. Hẹn gặp bạn ở mốc 900+ của V-ACT 2027.</footer></div>
  <svg width="0" height="0" style="position:absolute"><defs><linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff2e63"/><stop offset=".6" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffc53d"/></linearGradient></defs></svg>`;
  setSync();
}
/* -------- exam -------- */
async function openExam(d, i, mode) {
  const rec = ensureDay(d).ex[i]; view.note = '';
  if (!rec.lang) {
    if (S.set.ai && Cloud.sample) {
      app.innerHTML = `<div class="hero slim"><div class="wrap">${header(true)}</div></div><div class="wrap"><div class="loading"><div class="spin"></div><h2>Claude đang soạn phần Tiếng Việt & Tiếng Anh cho đề của bạn</h2><p class="lede" style="margin:auto">Toán và Tư duy khoa học đã sẵn sàng. Thường mất 1–2 phút — hít thở sâu, uống ngụm nước nhé.</p><p id="aiprog" class="prog"></p><button class="btn ghost sm" id="skipAI">Dùng ngân hàng câu có sẵn</button></div></div>`;
      let skipped = false; $('#skipAI').onclick = () => { skipped = true; useBank(); };
      const pack = await genAI(d, rec.l, n => { const el = $('#aiprog'); if (el) el.textContent = n ? `Đã soạn ${Math.round(n / 1000)}k kí tự…` : 'Đang suy nghĩ…'; });
      if (skipped) return;
      if (pack) { rec.lang = { mode: 'ai' }; save(); return showExam(d, i, mode, pack); }
      return useBank(true);
    }
    return useBank();
  }
  const pack = rec.lang.mode === 'ai' ? await getPack(d, rec.l) : null;
  if (rec.lang.mode === 'ai' && !pack) { if (rec.st !== 'new') { modal('<h3>Chưa tải được đề</h3><p>Phần Tiếng Việt & Tiếng Anh của đề này được Claude soạn trên thiết bị khác và chưa đồng bộ về đây. Bạn thử mở lại sau ít phút nhé.</p><div class="row"><button class="btn" data-close>Đã hiểu</button></div>'); return; } rec.lang = null; return useBank(true); }
  return showExam(d, i, mode, pack);
  function useBank(failed) {
    const used = { tv: new Set(), ta: new Set() }; ensureDay(d).ex.forEach(e => { if (e.lang && e.lang.mode === 'bank') { e.lang.tv.forEach(x => used.tv.add(x)); e.lang.ta.forEach(x => used.ta.add(x)); } });
    const seed = `vact|${d}|${rec.l}`; rec.lang = { mode: 'bank', tv: pickBank('tv', rec.l, used.tv, seed), ta: pickBank('ta', rec.l, used.ta, seed) }; save();
    view.note = failed ? 'Lần này Claude chưa soạn được phần ngôn ngữ nên mình dùng ngân hàng câu có sẵn.' : '';
    showExam(d, i, mode, null);
  }
}
function showExam(d, i, mode, pack) {
  const rec = S.days[d].ex[i]; const qs = buildExam(d, rec, pack);
  if (!rec.ans || rec.ans.length !== qs.length) rec.ans = qs.map(() => -1);
  if (mode !== 'review' && rec.st === 'new') rec.st = 'doing';
  view = { name: mode === 'review' ? 'result' : 'exam', d, i, qs, filter: 'all', note: view.note }; save(); render();
}
function qBlock(q, k, rec, mode) {
  const chosen = rec.ans[k], fx = (rec.fx || {})[k] || {}, flag = rec.flag && rec.flag[k];
  const long = q.o.some(o => o.replace(/<[^>]+>/g, '').length > 38);
  const rv = mode === 'review'; const correct = chosen === q.a; const showKey = rv && (correct || fx.s || fx.r === q.a);
  const opts = q.o.map((o, j) => { let c = 'opt';
    if (!rv) { if (chosen === j) c += ' sel'; }
    else { if (showKey && j === q.a) c += ' right'; else if (j === chosen && !correct) c += ' wrong'; else if (fx.r === j && fx.r !== q.a) c += ' wrong'; }
    const dis = rv && !fx.retry ? 'disabled' : ''; return `<button class="${c}" data-act="${rv ? 'retry' : 'pick'}" data-k="${k}" data-j="${j}" ${dis}><span class="L">${'ABCD'[j]}</span><span>${o}</span></button>`; }).join('');
  let tools = '';
  if (rv) {
    const status = flag ? '<span class="tag">Đã loại khỏi tính điểm</span>' : correct ? '<span class="tag ok">Đúng</span>' : fx.r === q.a ? '<span class="tag ok">Tự sửa đúng ✓</span>' : chosen < 0 ? '<span class="tag">Bỏ trống</span>' : '<span class="tag">Sai</span>';
    const btns = [];
    if (!correct && !fx.h) btns.push(`<button class="btn ghost sm" data-act="hint" data-k="${k}">Xem gợi ý</button>`);
    if (!correct && fx.r !== q.a && !fx.s) btns.push(`<button class="btn ghost sm" data-act="retryOn" data-k="${k}">${fx.retry ? 'Chọn lại đáp án ở trên' : 'Tự làm lại'}</button>`);
    if (!fx.s) btns.push(`<button class="btn ghost sm" data-act="sol" data-k="${k}">Xem lời giải</button>`);
    if (q.ai || !correct) btns.push(`<button class="btn ghost sm" data-act="flag" data-k="${k}">${flag ? 'Tính điểm lại câu này' : 'Báo câu có vấn đề'}</button>`);
    tools = `<div class="tools">${status}${btns.join('')}</div>` + (fx.h ? `<div class="note h"><b>Gợi ý:</b> ${q.h}</div>` : '') + (fx.s ? `<div class="note s"><b>Lời giải:</b> ${q.s}</div>` : '') + (fx.r != null && fx.r !== q.a && fx.retry ? `<div class="note h">Chưa đúng — thử lại lần nữa, bạn đang gần lắm rồi.</div>` : '');
  }
  return `<div class="q ${flag ? 'flagged' : ''}" id="q${k}"><div class="qh"><span class="no">Câu ${k + 1}.</span>${rv ? `<span class="topic">${q.topic || ''}</span>` : ''}</div><div class="qt">${q.q}</div><div class="opts ${long ? 'long' : ''}">${opts}</div>${tools}</div>`;
}
function examBody(mode) {
  const { qs } = view; const rec = S.days[view.d].ex[view.i]; let html = '', last = null, lastGrp = null;
  qs.forEach((q, k) => {
    const isWrong = rec.ans[k] !== q.a; if (mode === 'review' && view.filter === 'wrong' && !isWrong) { lastGrp = null; return; }
    if (q.sec !== last) { const P = PARTS.find(p => p.k === q.sec); const n = qs.filter(x => x.sec === q.sec).length; html += `<div class="secH"><h2>${P.full}</h2><span>${n} câu</span></div>`; last = q.sec; lastGrp = null; }
    if (q.grp && q.grp !== lastGrp && q.stem) { const idx = qs.map((x, j) => x.grp === q.grp ? j : -1).filter(j => j >= 0); html += `<div class="stem"><p class="lead">Dựa vào thông tin dưới đây để trả lời các câu từ ${idx[0] + 1} đến ${idx[idx.length - 1] + 1}</p><div class="scroll">${q.stem}</div></div>`; }
    else if (!q.grp && q.stem) html += `<div class="stem"><div class="scroll">${q.stem}</div></div>`;
    lastGrp = q.grp; html += qBlock(q, k, rec, mode);
  });
  return html;
}
function sheet(mode) {
  const { qs } = view; const rec = S.days[view.d].ex[view.i]; let last = null, h = '';
  qs.forEach((q, k) => { if (q.sec !== last) { h += `<div class="arow part">${PARTS.find(p => p.k === q.sec).n}</div>`; last = q.sec; }
    h += `<div class="arow"><button class="k" data-act="jump" data-k="${k}" aria-label="Tới câu ${k + 1}">${k + 1}</button>` + [0, 1, 2, 3].map(j => { let c = 'b'; if (mode === 'review') { if (j === q.a && (rec.ans[k] === q.a)) c += ' ok'; else if (j === rec.ans[k]) c += ' no'; } else if (rec.ans[k] === j) c += ' on'; return `<button class="${c}" data-act="${mode === 'review' ? 'jump' : 'pick'}" data-k="${k}" data-j="${j}" aria-label="Câu ${k + 1} đáp án ${'ABCD'[j]}">${'ABCD'[j]}</button>`; }).join('') + '</div>'; });
  return `<div class="ans"><div class="hd"><span>PHIẾU TRẢ LỜI</span><span>${mode === 'review' ? 'đã chấm' : 'tô bằng một chạm'}</span></div><div class="ansgrid">${h}</div></div>`;
}
const mmss = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
function renderExam() {
  const rec = S.days[view.d].ex[view.i]; const L = LEVELS[view.i]; const answered = rec.ans.filter(x => x >= 0).length;
  app.innerHTML = `<div class="bar l${view.i + 1}"><div class="wrap"><div class="ttl"><svg class="qi sm" viewBox="0 0 48 48" aria-hidden="true">${LV_ICON[view.i]}</svg><div>Đề ${view.i + 1} · ${L.name}<small>Ngày ${fmtD(view.d)} · 40 câu · 50 phút</small></div></div><span class="prog" id="prog">${answered}/40</span><span class="timer" id="timer">${mmss(Math.max(0, LIMIT - rec.el))}</span><button class="btn ghost sm" data-act="home">Tạm dừng</button><button class="btn sm" data-act="submit">Nộp bài</button></div><div class="pbar"><i id="pbar" style="width:${answered / 40 * 100}%"></i></div></div>
  <div class="wrap l${view.i + 1}">${view.note ? `<p class="msg note2">${view.note}</p>` : ''}<div class="exam"><main>${examBody('do')}<div class="endsub"><p>Đã tô <b id="prog2">${answered}</b>/40 câu. Kiểm tra lại phiếu trước khi nộp nhé.</p><button class="btn" data-act="submit">Nộp bài</button></div></main><aside class="side" id="side">${sheet('do')}</aside></div></div><button class="btn sheetbtn l${view.i + 1}" data-act="sheet">Phiếu trả lời</button>`;
  let n = 0; tick = setInterval(() => { if (document.hidden) return; rec.el++; n++; const left = LIMIT - rec.el; const t = $('#timer'); if (t) { t.textContent = mmss(Math.max(0, left)); t.classList.toggle('low', left <= 300); } if (n % 15 === 0) save(); if (left <= 0) { clearInterval(tick); finish(true); } }, 1000);
}
function finish(auto) {
  const rec = S.days[view.d].ex[view.i]; const sc = score(view.qs, rec);
  Object.assign(rec, { st: 'done', sc: sc.tot, parts: sc.parts, right: sc.right, fin: Date.now(), auto: !!auto });
  view.qs.forEach((q, k) => { if (q.bid) S.seen[q.bid] = { d: view.d, w: rec.ans[k] !== q.a }; });
  save(true); view = Object.assign(view, { name: 'result', filter: 'all', fresh: true }); render();
}
function renderResult() {
  const rec = S.days[view.d].ex[view.i]; const L = LEVELS[view.i]; const sc = score(view.qs, rec); rec.sc = sc.tot; rec.parts = sc.parts; rec.right = sc.right;
  const wrong = view.qs.filter((q, k) => rec.ans[k] !== q.a).length; const fixed = Object.entries(rec.fx || {}).filter(([k, f]) => view.qs[k] && rec.ans[k] !== view.qs[k].a && f.r === view.qs[k].a).length;
  const st = streak(); const party = view.fresh;
  const conf = party ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 7) * .12}s;--c:${['#ffc53d', '#ff7a1a', '#ff2e63', '#1e90ff', '#fff'][k % 5]};--r:${(k * 47) % 360}deg"></i>`).join('')}</div>` : '';
  app.innerHTML = `<div class="bar l${view.i + 1}"><div class="wrap"><div class="ttl"><svg class="qi sm" viewBox="0 0 48 48" aria-hidden="true">${LV_ICON[view.i]}</svg><div>Đề ${view.i + 1} · ${L.name}<small>Ngày ${fmtD(view.d)} · đã nộp${rec.auto ? ' (hết giờ)' : ''} · ${Math.round(rec.el / 60)} phút</small></div></div><button class="btn ghost sm" data-act="home">Về trang chính</button></div></div>
  <div class="rhero l${view.i + 1}">${conf}<div class="wrap res"><div class="rl"><p class="hi">${party ? 'Nộp bài thành công!' : 'Kết quả đề'}</p><div class="big">${sc.tot}<small>/1200</small></div>
    <div class="rchips"><span class="rc">${sc.right}/40 câu đúng</span><span class="rc">${fixed}/${wrong} câu sai đã tự sửa</span>${party && view.d === today() ? `<span class="rc fire">${miniFlame(true)} chuỗi ${st} ngày</span>` : ''}</div>
    <p class="msg">${cheer(sc.tot, party ? 'Tuyệt vời' : 'Rất tốt')}</p></div>
    <div class="parts">${PARTS.map((p, k) => `<div class="prow"><span>${p.n}</span><div class="ptrack"><i class="c${k}" style="width:${sc.parts[p.k] / 3}%"></i></div><b>${sc.parts[p.k]}</b></div>`).join('')}<p class="small">Mỗi phần tối đa 300 điểm · quy đổi theo số câu đúng, chỉ để tham khảo.</p></div></div>
    <svg class="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C240 70 480 0 720 22s480 40 720 8V60H0z"/></svg></div>
  <div class="wrap l${view.i + 1}"><div class="filters"><button class="chip ${view.filter === 'all' ? 'on' : ''}" data-act="filter" data-f="all">Tất cả 40 câu</button><button class="chip ${view.filter === 'wrong' ? 'on' : ''}" data-act="filter" data-f="wrong">Chỉ câu sai (${wrong})</button><span class="mut small">Câu sai: <b>Xem gợi ý</b> → <b>Tự làm lại</b> → cuối cùng mới xem lời giải.</span></div>
    <div class="exam"><main>${examBody('review')}</main><aside class="side" id="side">${sheet('review')}</aside></div></div><button class="btn sheetbtn l${view.i + 1}" data-act="sheet">Phiếu trả lời</button>`;
  view.fresh = false;
}
function modal(html) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }); return m; }


/* ---------------- hồ sơ, cài đặt, sao lưu, chia sẻ ---------------- */
const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
let installEvt = null, canInstall = false;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; canInstall = true; if (view.name === 'home') render(); });
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2400); }
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
function askName(first) {
  const m = modal(`<h3>${first ? 'Chào mừng bạn!' : 'Đổi tên'}</h3><p class="lede">${first ? 'Mình nên gọi bạn là gì? Tên chỉ lưu trên máy này để trang chào bạn mỗi ngày.' : 'Tên hiển thị trên trang chính.'}</p>
    <form id="nameForm"><div class="field"><label for="nm">Tên của bạn</label><input id="nm" maxlength="30" autocomplete="given-name" value="${esc(S.set.name || '')}" placeholder="Ví dụ: Nguyên"></div><div class="row">${first ? '<button type="button" class="btn ghost" data-close>Để sau</button>' : '<button type="button" class="btn ghost" data-close>Hủy</button>'}<button class="btn" type="submit">Lưu</button></div></form>`);
  const f = m.querySelector('#nameForm'); setTimeout(() => m.querySelector('#nm').focus(), 50);
  f.addEventListener('submit', e => { e.preventDefault(); S.set.name = m.querySelector('#nm').value.trim().slice(0, 30); S.set.asked = 1; save(true); m.remove(); render(); });
  m.addEventListener('click', e => { if (e.target.closest('[data-close]')) { S.set.asked = 1; save(); } });
}
function backupCode() { return 'VACT1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function openSettings() {
  const m = modal(`<h3>Cài đặt</h3>
    <div class="setsec" style="border:0;margin-top:0;padding-top:0"><h4>Tên hiển thị</h4><p class="lede">${esc(S.set.name || 'Chưa đặt tên')}</p><div class="rowl"><button class="btn ghost sm" id="stName">Đổi tên</button></div></div>
    ${Cloud.sample ? `<div class="setsec"><h4>Đề ngôn ngữ do Claude soạn</h4><label class="toggle"><input type="checkbox" id="aiToggle" ${S.set.ai ? 'checked' : ''}>Soạn phần Tiếng Việt & Tiếng Anh mới cho mỗi đề (thêm 1–2 phút khi bắt đầu)</label></div>` : ''}
    <div class="setsec"><h4>Sao lưu tiến độ</h4><p class="lede">Tiến độ và chuỗi ngày lưu trên máy này. Sao chép mã dưới đây và cất đi (ghi chú, Zalo của chính bạn…) để chuyển sang máy khác hoặc phòng khi lỡ xóa dữ liệu trình duyệt.</p>
      <div class="rowl"><button class="btn sm" id="stCopy">Sao chép mã sao lưu</button></div>
      <div class="field"><label for="bk">Khôi phục từ mã</label><textarea id="bk" placeholder="Dán mã bắt đầu bằng VACT1: vào đây"></textarea></div><div class="rowl"><button class="btn ghost sm" id="stRestore">Khôi phục</button></div></div>
    ${inFrame ? '' : `<div class="setsec"><h4>Cài như ứng dụng</h4><p class="lede"><b>iPhone:</b> mở bằng Safari → nút Chia sẻ → "Thêm vào MH chính".<br><b>Android:</b> mở bằng Chrome → menu ⋮ → "Cài đặt ứng dụng" / "Thêm vào màn hình chính". Cài xong vẫn làm bài được khi mất mạng.</p></div>`}
    <div class="setsec"><h4>Làm lại từ đầu</h4><p class="lede">Xóa toàn bộ điểm và chuỗi ngày trên máy này.</p><div class="rowl"><button class="btn ghost sm" id="stReset">Xóa tiến độ</button></div></div>
    <div class="row"><button class="btn" data-close>Xong</button></div>`);
  m.querySelector('#stName').onclick = () => { m.remove(); askName(false); };
  m.querySelector('#stCopy').onclick = async () => { const code = backupCode(); if (await copyText(code)) toast('Đã sao chép mã sao lưu'); else { m.querySelector('#bk').value = code; m.querySelector('#bk').select(); toast('Hãy tự sao chép mã trong ô bên dưới'); } };
  m.querySelector('#stRestore').onclick = () => { const t = m.querySelector('#bk').value.trim(); try { if (!t.startsWith('VACT1:')) throw 0; const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(6))))); if (!o || !o.days) throw 0; S = merge(S, o); S.set = Object.assign({}, S.set, o.set); save(true); m.remove(); toast('Đã khôi phục tiến độ'); render(); } catch (e) { toast('Mã không hợp lệ'); } };
  m.querySelector('#stReset').onclick = (ev) => { const b = ev.currentTarget; if (b.dataset.sure) { const nm = S.set.name; S = { v: 1, days: {}, seen: {}, set: { ai: S.set.ai, name: nm, asked: 1 } }; save(true); m.remove(); toast('Đã xóa tiến độ'); render(); } else { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xác nhận'; } };
}
async function share() {
  const url = location.href.split('#')[0]; const data = { title: 'Luyện V-ACT mỗi ngày', text: 'Mỗi ngày 3 đề luyện ĐGNL ĐHQG-HCM, có chuỗi ngày và gợi ý tự sửa sai. Học cùng mình nhé!', url };
  if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (await copyText(url)) toast('Đã sao chép đường link'); else modal(`<h3>Link của trang</h3><div class="field"><input readonly value="${esc(url)}" onfocus="this.select()"></div><div class="row"><button class="btn" data-close>Xong</button></div>`);
}
if (!inFrame && 'serviceWorker' in navigator && location.protocol.startsWith('http')) { window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); }); }

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const k = +b.dataset.k, j = +b.dataset.j;
  if (act === 'settings') return openSettings();
  if (act === 'share') return share();
  if (act === 'install') { if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; canInstall = false; render(); }); } return; }
  if (act === 'start') return openExam(b.dataset.d, +b.dataset.i, 'do');
  if (act === 'review') return openExam(b.dataset.d, +b.dataset.i, 'review');
  if (act === 'home') { save(true); view = { name: 'home' }; return render(); }
  if (act === 'sheet') return $('#side').classList.toggle('open');
  if (act === 'jump') { $('#side').classList.remove('open'); const el = $('#q' + k); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); return; }
  const rec = view.d ? S.days[view.d].ex[view.i] : null;
  if (act === 'pick' && view.name === 'exam') { rec.ans[k] = rec.ans[k] === j ? -1 : j; save();
    const q = $('#q' + k); q.querySelectorAll('.opt').forEach((o, x) => o.classList.toggle('sel', rec.ans[k] === x));
    const row = $('#side').querySelectorAll('.arow:not(.part)')[k]; row.querySelectorAll('.b').forEach((o, x) => o.classList.toggle('on', rec.ans[k] === x));
    const na = rec.ans.filter(x => x >= 0).length; $('#prog').textContent = na + '/40'; $('#prog2').textContent = na; $('#pbar').style.width = na / 40 * 100 + '%'; return; }
  if (act === 'submit') { const left = rec.ans.filter(x => x < 0).length;
    const m = modal(`<h3>Nộp bài?</h3><p>${left ? `Bạn còn <b>${left} câu</b> chưa tô. V-ACT không trừ điểm câu sai — đừng để trống câu nào nhé.` : 'Bạn đã tô đủ 40 câu. Rà lại một lượt hay nộp luôn?'}</p><div class="row"><button class="btn ghost" data-close>Làm tiếp</button><button class="btn" id="okSubmit">Nộp bài</button></div>`);
    m.querySelector('#okSubmit').onclick = () => { m.remove(); clearInterval(tick); finish(false); }; return; }
  if (act === 'filter') { view.filter = b.dataset.f; return renderResult(); }
  if (!rec || !['hint', 'sol', 'retryOn', 'retry', 'flag'].includes(act) || isNaN(k)) return;
  const fx = (rec.fx = rec.fx || {}, rec.fx[k] = rec.fx[k] || {});
  const rerender = () => { view.keepY = window.scrollY; save(); renderResult(); window.scrollTo(0, view.keepY); };
  if (act === 'hint') { fx.h = 1; return rerender(); }
  if (act === 'sol') { fx.s = 1; fx.retry = 0; return rerender(); }
  if (act === 'retryOn') { fx.retry = 1; fx.h = fx.h || 0; return rerender(); }
  if (act === 'retry' && fx.retry) { fx.r = j; if (j === view.qs[k].a) { fx.retry = 0; } return rerender(); }
  if (act === 'flag') { rec.flag = rec.flag || {}; rec.flag[k] = !rec.flag[k]; return rerender(); }
});
document.addEventListener('change', e => { if (e.target.id === 'aiToggle') { S.set.ai = e.target.checked; save(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
window.addEventListener('pagehide', () => save(true));
document.addEventListener('keydown', e => { if (view.name !== 'exam' || e.target.closest('input,textarea')) return; });

render();
if (!S.set.name && !S.set.asked) setTimeout(() => askName(true), 400);
initCloud();
}
