/* V-ACT daily generator — Phần 4: Tư duy khoa học (Logic, PTSL, Suy luận khoa học) */
(function (root) {
'use strict';
const V = root.VACT;
const { fr, frT, vn, num, Q, mc, tryGen, perms, C, MI, polish } = V;

/* ========== LOGIC: sắp xếp thứ tự ========== */
const FRAMES = [
  { names: ['M', 'N', 'P', 'Q', 'R', 'S'], intro: l => `Có 6 vận động viên ${l} xếp thành một hàng dọc theo thứ tự từ vị trí 1 đến vị trí 6, mỗi vị trí đúng một người. Biết rằng:`, unit: 'vận động viên', before: 'đứng trước', imm: 'đứng ngay trước', adj: 'đứng cạnh nhau', P: p => `vị trí thứ ${p + 1}`, first: 'vị trí thứ 1', last: 'vị trí thứ 6', ord: 'Thứ tự nào sau đây (từ vị trí 1 đến 6) có thể là cách xếp hàng của các vận động viên?' },
  { names: ['F', 'G', 'H', 'J', 'K', 'L'], intro: l => `Phòng khám xếp lịch nội soi buổi sáng cho 6 bệnh nhân ${l}. Mỗi ca kéo dài 30 phút, ca đầu tiên bắt đầu lúc 08h00 và ca cuối cùng lúc 10h30, mỗi ca một bệnh nhân. Lịch khám tuân theo các tiêu chí:`, unit: 'bệnh nhân', before: 'được khám trước', imm: 'được khám ngay trước', adj: 'được khám ở hai ca liền nhau', P: p => `ca ${['08h00', '08h30', '09h00', '09h30', '10h00', '10h30'][p]}`, first: 'ca 08h00', last: 'ca 10h30', ord: 'Lịch khám (theo thứ tự từ 08h00 đến 10h30) nào dưới đây thỏa mãn các tiêu chí trên?' },
  { names: ['T', 'U', 'V', 'X', 'Y', 'Z'], intro: l => `Một chương trình văn nghệ có 6 tiết mục ${l} được biểu diễn lần lượt, mỗi lượt một tiết mục (lượt 1 đến lượt 6). Ban tổ chức sắp xếp theo các yêu cầu:`, unit: 'tiết mục', before: 'diễn trước', imm: 'diễn ngay trước', adj: 'diễn ở hai lượt liền nhau', P: p => `lượt thứ ${p + 1}`, first: 'lượt thứ 1', last: 'lượt thứ 6', ord: 'Thứ tự biểu diễn (từ lượt 1 đến lượt 6) nào sau đây có thể xảy ra?' },
];
function chk(c, pos) {
  const a = pos[c.a], b = c.b != null ? pos[c.b] : null;
  switch (c.t) {
    case 'before': return a < b; case 'imm': return b - a === 1; case 'adj': return Math.abs(a - b) === 1; case 'nadj': return Math.abs(a - b) !== 1;
    case 'gap': return Math.abs(a - b) - 1 === c.k; case 'diff': return b - a === c.k; case 'npos': return a !== c.p; case 'pos': return a === c.p;
    case 'end': return a === 0 || a === 5; case 'nend': return a !== 0 && a !== 5;
  }
}
function ctext(c, F) {
  switch (c.t) {
    case 'before': return `${c.a} ${F.before} ${c.b}`; case 'imm': return `${c.a} ${F.imm} ${c.b}`; case 'adj': return `${c.a} và ${c.b} ${F.adj}`;
    case 'nadj': return `${c.a} và ${c.b} không ${F.adj}`; case 'gap': return `Có đúng ${c.k} ${F.unit} ở giữa ${c.a} và ${c.b}`;
    case 'diff': return `${c.a} ${F.before} ${c.b} đúng ${c.k} vị trí`; case 'npos': return `${c.a} không ở ${F.P(c.p)}`; case 'pos': return `${c.a} ở ${F.P(c.p)}`;
    case 'end': return `${c.a} ở ${F.first} hoặc ${F.last}`; case 'nend': return `${c.a} không ở ${F.first} cũng không ở ${F.last}`;
  }
}
const posOf = p => { const m = {}; p.forEach((x, i) => m[x] = i); return m; };
function randCons(rng, S, names, types) {
  const pos = posOf(S); const t = rng.pick(types); const [a, b] = rng.sample(names, 2);
  const c = { t, a, b };
  if (t === 'gap') { c.k = Math.abs(pos[a] - pos[b]) - 1; if (c.k === 0) c.t = 'adj'; }
  if (t === 'diff') { if (pos[a] > pos[b]) [c.a, c.b] = [b, a]; c.k = Math.abs(pos[a] - pos[b]); if (c.k < 2) return null; }
  if (t === 'before' && pos[a] > pos[b]) [c.a, c.b] = [b, a];
  if (t === 'imm') { if (Math.abs(pos[a] - pos[b]) !== 1) return null; if (pos[a] > pos[b]) [c.a, c.b] = [b, a]; }
  if (t === 'adj' && Math.abs(pos[a] - pos[b]) !== 1) return null;
  if (t === 'npos') { delete c.b; let p; do { p = rng.int(0, 5); } while (p === pos[a]); c.p = p; }
  if (t === 'pos') { delete c.b; c.p = pos[a]; }
  if (t === 'end' || t === 'nend') delete c.b;
  if (!chk(c, pos)) return null; return c;
}
const fmtP = (p) => p.join(', ');
function orderPuzzle(rng, lv) {
  const F = rng.pick(FRAMES), names = F.names, S = rng.shuffle(names), ALL = perms(names);
  const cons = []; const types = ['before', 'before', 'imm', 'adj', 'nadj', 'gap', 'diff', 'npos', 'end', 'nend'];
  let valid = ALL; const [lo, hi] = lv === 3 ? [4, 9] : [3, 7];
  for (let it = 0; it < 60 && (valid.length > hi || cons.length < 4); it++) {
    const c = randCons(rng, S, names, types); if (!c) continue;
    const nv = valid.filter(p => chk(c, posOf(p))); if (nv.length === valid.length || nv.length < lo) continue; cons.push(c); valid = nv;
  }
  if (valid.length < lo || valid.length > hi || cons.length > 6) throw 0;
  const holds = (c, set) => set.every(p => chk(c, posOf(p))), some = (c, set) => set.some(p => chk(c, posOf(p)));
  const stem = F.intro(names.join(', ')) + '<ul class="cons">' + cons.map(c => '<li>' + ctext(c, F) + '.</li>').join('') + '</ul>';
  const qs = [];
  // Q1 phương án có thể
  { const good = rng.pick(valid); const bad = rng.shuffle(ALL.filter(p => cons.filter(c => !chk(c, posOf(p))).length === 1)).slice(0, 3);
    if (bad.length < 3) throw 0; const why = bad.map(p => fmtP(p) + ' vi phạm "' + ctext(cons.find(c => !chk(c, posOf(p))), F) + '"');
    qs.push(Q({ topic: 'Logic – sắp xếp', stem, q: F.ord, h: 'Đừng xếp từ đầu. Lấy từng điều kiện, quét qua cả 4 phương án và gạch bỏ phương án vi phạm — điều kiện "cứng" (cạnh nhau, khoảng cách cố định) loại nhanh nhất.', s: 'Loại trừ: ' + why.join('; ') + '. Còn lại <b>' + fmtP(good) + '</b>.' }, rng, fmtP(good), bad.map(fmtP))); }
  // Q2 nếu ... thì ai ở vị trí j
  { let done = false;
    for (let t = 0; t < 80 && !done; t++) { const x = rng.pick(names), p = rng.int(0, 5); const cond = { t: 'pos', a: x, p }; const sub = valid.filter(v => chk(cond, posOf(v))); if (!sub.length || sub.length === valid.length) continue;
      const j = rng.int(0, 5); if (j === p) continue; const occ = [...new Set(sub.map(v => v[j]))].sort(); if (occ.length > 2) continue;
      const ans = occ.join(' hoặc '); const others = names.filter(n => !occ.includes(n) && n !== x);
      const wr = occ.length === 1 ? rng.shuffle(others).slice(0, 3) : rng.shuffle([[occ[0], others[0]], [others[1], occ[1]], [others[0], others[2]], [others[1], others[2]]].map(a => a.sort().join(' hoặc ')));
      qs.push(Q({ topic: 'Logic – điều kiện giả định', stem, q: `Nếu ${x} ở ${F.P(p)} thì ${F.unit} nào ở ${F.P(j)}?`, h: `Đặt ${x} vào ${F.P(p)} trước, sau đó ưu tiên các điều kiện liên quan trực tiếp tới ${x}. Liệt kê tất cả các cách xếp còn lại — có thể có nhiều hơn một!`, s: `Khi ${x} ở ${F.P(p)}, các cách xếp hợp lệ là: ${sub.map(fmtP).join(' | ')}. Ở ${F.P(j)} chỉ có thể là <b>${ans}</b>.` }, rng, ans, wr)); done = true; }
    if (!done) throw 0; }
  // Q3 phải đúng (có/không có điều kiện)
  { let set = valid, pre = 'Phát biểu nào sau đây <b>phải</b> đúng?', condTxt = '';
    if (lv === 3) { for (let t = 0; t < 50; t++) { const c = randCons(rng, rng.pick(valid), names, ['before', 'adj', 'npos']); if (!c) continue; const sub = valid.filter(v => chk(c, posOf(v))); if (sub.length >= 2 && sub.length < valid.length) { set = sub; condTxt = ctext(c, F); pre = `Nếu ${condTxt} thì phát biểu nào sau đây <b>phải</b> đúng?`; break; } } }
    const pool = []; for (const a of names) { for (let p = 0; p < 6; p++) pool.push({ t: 'pos', a, p }); for (const b of names) if (a !== b) { pool.push({ t: 'before', a, b }); if (a < b) pool.push({ t: 'adj', a, b }); } }
    const isCons = c => cons.some(k => ctext(k, F) === ctext(c, F));
    const must = rng.shuffle(pool.filter(c => holds(c, set) && !isCons(c) && !(c.t === 'before' && cons.some(k => (k.t === 'before' || k.t === 'imm' || k.t === 'diff') && k.a === c.a && k.b === c.b))));
    const may = rng.shuffle(pool.filter(c => some(c, set) && !holds(c, set))); if (!must.length || may.length < 3) throw 0;
    const ans = ctext(must[0], F);
    qs.push(Q({ topic: 'Logic – suy luận chắc chắn', stem, q: pre, h: '"Phải đúng" nghĩa là đúng trong MỌI cách xếp hợp lệ. Mẹo: một phương án chỉ cần sai ở MỘT cách xếp là bị loại — hãy tìm phản ví dụ cho từng phương án.', s: `Các cách xếp hợp lệ${condTxt ? ' (với ' + condTxt + ')' : ''}: ${set.map(fmtP).join(' | ')}. Chỉ "<b>${ans}</b>" đúng ở tất cả; ba phương án còn lại đều có phản ví dụ.` }, rng, ans, may.slice(0, 3).map(c => ctext(c, F)))); }
  // Q4 thêm điều kiện để xác định duy nhất
  { const pool = []; for (const a of names) { for (let p = 0; p < 6; p++) pool.push({ t: 'pos', a, p }); for (const b of names) if (a !== b) pool.push({ t: 'before', a, b }); }
    const res = pool.map(c => ({ c, n: valid.filter(v => chk(c, posOf(v))).length }));
    const good = rng.shuffle(res.filter(r => r.n === 1)); const bad = rng.shuffle(res.filter(r => r.n >= 2 && r.n < valid.length));
    if (good.length && bad.length >= 3) {
      const g = good[0].c, sol = valid.find(v => chk(g, posOf(v)));
      qs.push(Q({ topic: 'Logic – điều kiện đủ', stem, q: `Có thể xác định chính xác thứ tự của cả 6 ${F.unit} nếu biết thêm điều nào sau đây?`, h: 'Với mỗi phương án, thêm nó vào hệ điều kiện và đếm số cách xếp còn lại. Phương án đúng phải "chốt" được duy nhất MỘT cách.', s: `Có ${valid.length} cách xếp hợp lệ. Thêm "${ctext(g, F)}" thì chỉ còn <b>${fmtP(sol)}</b>; mỗi phương án khác vẫn để lại từ 2 cách trở lên.` }, rng, ctext(g, F), bad.slice(0, 3).map(r => ctext(r.c, F))));
    } else {
      const triv = c => cons.some(k => (c.t === 'before' && ['before', 'imm', 'diff'].includes(k.t) && k.a === c.b && k.b === c.a) || (c.t === 'pos' && k.t === 'npos' && k.a === c.a && k.p === c.p));
      const never = rng.shuffle(pool.filter(c => !some(c, valid) && !triv(c))), can = rng.shuffle(pool.filter(c => some(c, valid))); if (!never.length || can.length < 3) throw 0;
      qs.push(Q({ topic: 'Logic – loại trừ', stem, q: 'Phát biểu nào sau đây <b>không thể</b> đúng?', h: 'Một phát biểu "có thể đúng" chỉ cần MỘT cách xếp hợp lệ làm nó đúng. Hãy tìm ví dụ cho từng phương án.', s: `Kiểm tra trên ${valid.length} cách xếp hợp lệ: "<b>${ctext(never[0], F)}</b>" không xảy ra ở cách nào.` }, rng, ctext(never[0], F), can.slice(0, 3).map(c => ctext(c, F))));
    }
  }
  return qs;
}

/* ========== LOGIC: phân nhóm ========== */
function groupPuzzle(rng, lv) {
  const names = rng.pick([['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà'], ['K', 'L', 'M', 'N', 'O', 'P']]);
  const G = rng.pick([['Xanh', 'Đỏ'], ['Sáng', 'Chiều']]); const team = rng.pick([['đội', 'Đội'], ['ca trực', 'Ca']]);
  const lab = x => team[1] + ' ' + x;
  const ALL = []; for (let m = 0; m < 64; m++) { let c = 0; for (let i = 0; i < 6; i++) if (m >> i & 1) c++; if (c === 3) ALL.push(m); }
  const inA = (m, x) => !!(m >> names.indexOf(x) & 1);
  const types = ['same', 'diff', 'imp', 'impN', 'in'];
  const ok = (c, m) => { const a = inA(m, c.a), b = c.b ? inA(m, c.b) : null; switch (c.t) { case 'same': return a === b; case 'diff': return a !== b; case 'imp': return !a || !b; case 'impN': return a || b; case 'in': return a === c.v; } };
  const txt = c => { switch (c.t) { case 'same': return `${c.a} và ${c.b} ở cùng một ${team[0]}`; case 'diff': return `${c.a} và ${c.b} không ở cùng ${team[0]}`; case 'imp': return `Nếu ${c.a} ở ${lab(G[0])} thì ${c.b} ở ${lab(G[1])}`; case 'impN': return `Nếu ${c.a} ở ${lab(G[1])} thì ${c.b} ở ${lab(G[0])}`; case 'in': return `${c.a} ở ${lab(c.v ? G[0] : G[1])}`; } };
  const S = rng.pick(ALL); const cons = []; let valid = ALL;
  for (let i = 0; i < 60 && (valid.length > (lv === 3 ? 5 : 4) || cons.length < 3); i++) { const t = rng.pick(types); const [a, b] = rng.sample(names, 2); const c = { t, a, b: t === 'in' ? null : b, v: inA(S, a) }; if (!ok(c, S)) continue; const nv = valid.filter(m => ok(c, m)); if (nv.length === valid.length || nv.length < 2) continue; cons.push(c); valid = nv; }
  if (valid.length < 2 || valid.length > 5 || cons.length > 5) throw 0;
  const listA = m => names.filter(x => inA(m, x)).join(', ');
  const stem = `Sáu bạn ${names.join(', ')} được chia thành hai ${team[0]}: ${lab(G[0])} và ${lab(G[1])}, mỗi ${team[0]} đúng 3 bạn. Việc chia tuân theo các điều kiện:<ul class="cons">${cons.map(c => '<li>' + txt(c) + '.</li>').join('')}</ul>`;
  const qs = [];
  const bad = rng.shuffle(ALL.filter(m => !valid.includes(m)));
  qs.push(Q({ topic: 'Logic – phân nhóm', stem, q: `Danh sách nào sau đây có thể là ${lab(G[0])}?`, h: 'Với mỗi phương án, suy ra luôn đội còn lại rồi đối chiếu từng điều kiện. Câu "Nếu… thì…" chỉ bị vi phạm khi vế trước đúng mà vế sau sai.', s: `Các cách chia hợp lệ cho ${lab(G[0])}: ${valid.map(listA).join(' | ')}. Đáp án: <b>${listA(valid[0])}</b>.` }, rng, listA(valid[0]), bad.slice(0, 3).map(listA)));
  const stm = []; for (const x of names) { stm.push({ t: 'in', a: x, v: true }, { t: 'in', a: x, v: false }); for (const y of names) if (x < y) stm.push({ t: 'same', a: x, b: y }, { t: 'diff', a: x, b: y }); }
  const must = rng.shuffle(stm.filter(c => valid.every(m => ok(c, m)) && !cons.some(k => txt(k) === txt(c)))), may = rng.shuffle(stm.filter(c => valid.some(m => ok(c, m)) && !valid.every(m => ok(c, m))));
  if (!must.length || may.length < 3) throw 0;
  qs.push(Q({ topic: 'Logic – phân nhóm', stem, q: 'Phát biểu nào sau đây <b>luôn</b> đúng?', h: 'Liệt kê đủ tất cả cách chia hợp lệ (không nhiều đâu!) rồi kiểm tra phương án nào đúng trong mọi trường hợp.', s: `Có ${valid.length} cách chia hợp lệ; "<b>${txt(must[0])}</b>" đúng ở mọi cách.` }, rng, txt(must[0]), may.slice(0, 3).map(txt)));
  for (let t = 0; t < 40 && qs.length < 3; t++) { const x = rng.pick(names), v = rng.chance(.5); const c = { t: 'in', a: x, v }; const sub = valid.filter(m => ok(c, m)); if (!sub.length || sub.length === valid.length) continue;
    const m2 = sub.length === 1 ? sub[0] : null; const ms = stm.filter(s => s.a !== x && sub.every(m => ok(s, m)) && !valid.every(m => ok(s, m))); const ns = stm.filter(s => s.a !== x && !sub.some(m => ok(s, m)));
    if (!ms.length || ns.length < 3) continue; const pick = rng.pick(ms);
    qs.push(Q({ topic: 'Logic – phân nhóm', stem, q: `Nếu ${x} ở ${lab(v ? G[0] : G[1])} thì điều nào sau đây phải đúng?`, h: `Cố định ${x} trước, kéo theo các điều kiện "dây chuyền" có chứa ${x}.`, s: `Với điều kiện này, ${lab(G[0])} chỉ có thể là: ${sub.map(listA).join(' | ')}. Suy ra <b>${txt(pick)}</b>.` }, rng, txt(pick), rng.shuffle(ns).slice(0, 3).map(txt))); }
  const neg = c => c.t === 'same' ? Object.assign({}, c, { t: 'diff' }) : c.t === 'diff' ? Object.assign({}, c, { t: 'same' }) : Object.assign({}, c, { v: !c.v });
  const ctx = new Set(cons.map(txt)); const trivial = c => ctx.has(txt(c)) || ctx.has(txt(neg(c)));
  const never = stm.filter(c => !valid.some(m => ok(c, m)) && !trivial(c)), can = stm.filter(c => valid.some(m => ok(c, m)) && !trivial(c));
  if (never.length && can.length >= 3) { const n0 = rng.pick(never); qs.push(Q({ topic: 'Logic – phân nhóm', stem, q: 'Điều nào sau đây <b>không thể</b> xảy ra?', h: 'Phương án "có thể" chỉ cần một cách chia minh họa. Phương án đúng là cái không có cách chia nào thỏa.', s: `Không cách chia hợp lệ nào có "<b>${txt(n0)}</b>".` }, rng, txt(n0), rng.shuffle(can).slice(0, 3).map(txt))); }
  if (qs.length < 4) throw 0; return qs.slice(0, 4);
}

/* ========== PTSL ========== */
function lineSVG(xs, ys, ylab) {
  const W = 560, H = 270, L = 58, R = 18, T = 26, B = 40; const mx = Math.max(...ys) * 1.15, step = Math.pow(10, Math.floor(Math.log10(mx))) / 2; const top = Math.ceil(mx / step) * step;
  const X = i => L + i * (W - L - R) / (xs.length - 1), Y = v => T + (H - T - B) * (1 - v / top);
  let g = ''; for (let v = 0; v <= top + 1e-9; v += step * 2) g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${vn(v, 0)}</text>`;
  const pts = ys.map((v, i) => X(i) + ',' + Y(v)).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}<text class="ax" x="${L}" y="14">${ylab}</text><polyline class="ln" points="${pts}"/>` + ys.map((v, i) => `<circle class="pt" cx="${X(i)}" cy="${Y(v)}" r="4"/><text class="vl" x="${X(i)}" y="${Y(v) - 9}" text-anchor="middle">${vn(v, 0)}</text><text class="ax" x="${X(i)}" y="${H - 16}" text-anchor="middle">${xs[i]}</text>`).join('') + '</svg>';
}
function barSVG(labels, vals, ylab) {
  const W = 560, H = 270, L = 50, R = 12, T = 26, B = 40; const mx = Math.max(...vals) * 1.18; const step = Math.max(5, Math.pow(10, Math.floor(Math.log10(mx))) / 2); const top = Math.ceil(mx / step) * step;
  const bw = (W - L - R) / labels.length, Y = v => T + (H - T - B) * (1 - v / top);
  let g = ''; for (let v = 0; v <= top + 1e-9; v += step * 2) g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}<text class="ax" x="${L}" y="14">${ylab}</text>` + vals.map((v, i) => `<rect class="br" x="${L + i * bw + 2}" y="${Y(v)}" width="${bw - 4}" height="${Y(0) - Y(v)}"/><text class="vl" x="${L + i * bw + bw / 2}" y="${Y(v) - 6}" text-anchor="middle">${v}</text><text class="ax" x="${L + i * bw + bw / 2}" y="${H - 16}" text-anchor="middle">${labels[i]}</text>`).join('') + '</svg>';
}
const pc = (x, dp = 2) => vn(x, dp) + '%';
function psLine(rng, lv) {
  const sc = rng.pick([{ t: 'dân số của thị trấn X', u: 'người', y0: 1990, st: 5, v0: [800, 2500] }, { t: 'doanh thu của công ty Y', u: 'tỉ đồng', y0: 2014, st: 2, v0: [120, 400] }, { t: 'số lượt khách du lịch đến tỉnh Z', u: 'nghìn lượt', y0: 2000, st: 4, v0: [300, 900] }]);
  const n = 7, xs = [...Array(n).keys()].map(i => sc.y0 + i * sc.st); let v = rng.int(...sc.v0); const ys = [v];
  for (let i = 1; i < n; i++) { v = Math.round(v * (rng.int(-6, 45) / 100 + 1) / 10) * 10; ys.push(v); }
  const rate = ys.map((y, i) => i ? (y - ys[i - 1]) / ys[i - 1] : null), absd = ys.map((y, i) => i ? y - ys[i - 1] : null);
  const ib = rate.indexOf(Math.max(...rate.slice(1))), ia = absd.indexOf(Math.max(...absd.slice(1))); if (ib === ia && lv === 3) throw 0;
  if (rate.slice(1).filter(r => Math.abs(r - rate[ib]) < .005).length > 1) throw 0;
  const stem = `Biểu đồ dưới đây thể hiện ${sc.t} (đơn vị: ${sc.u}) giai đoạn ${xs[0]} – ${xs[n - 1]}.` + lineSVG(xs, ys, sc.u);
  const qs = []; const i = rng.int(0, 2), j = rng.int(i + 2, n - 1); const g = (ys[j] - ys[i]) / ys[i] * 100;
  qs.push(Q({ topic: 'PTSL – tỉ lệ tăng', stem, q: `Từ năm ${xs[i]} đến năm ${xs[j]}, ${sc.t} tăng bao nhiêu phần trăm?`, h: 'Thần chú: giá trị đứng sau cụm "so với" (ở đây là năm đầu) là mẫu số. Tỉ lệ tăng = (sau − trước)/trước.', s: `(${vn(ys[j], 0)} − ${vn(ys[i], 0)}) / ${vn(ys[i], 0)} × 100% ≈ <b>${pc(g)}</b>.` }, rng, pc(g), [pc((ys[j] - ys[i]) / ys[j] * 100), pc(ys[j] / ys[i] * 100), pc(g / (j - i)), pc(g + 10)]));
  const per = k => `${xs[k - 1]} – ${xs[k]}`; const opts = rng.shuffle([...Array(n - 1).keys()].map(k => k + 1).filter(k => k !== ib)); const wr = (ia !== ib ? [ia] : []).concat(opts.filter(k => k !== ia)).slice(0, 3);
  qs.push(Q({ topic: 'PTSL – tốc độ tăng', stem, q: 'Giai đoạn nào có tỉ lệ tăng cao nhất so với năm đầu giai đoạn?', h: 'Bẫy kinh điển: giai đoạn tăng NHIỀU nhất (hiệu số lớn nhất) chưa chắc là giai đoạn tăng NHANH nhất (tỉ lệ lớn nhất). Tính tỉ lệ cho từng giai đoạn.', s: `Tỉ lệ tăng từng giai đoạn: ${rate.slice(1).map((r, k) => per(k + 1) + ': ' + pc(r * 100, 1)).join('; ')}. Cao nhất: <b>${per(ib)}</b>.` }, rng, per(ib), wr.map(per)));
  const avg = ys.reduce((a, b) => a + b, 0) / n;
  qs.push(Q({ topic: 'PTSL – trung bình', stem, q: `Trung bình mỗi năm được khảo sát trong biểu đồ, ${sc.t} là bao nhiêu ${sc.u}?`, h: 'Cộng tất cả các giá trị trên biểu đồ rồi chia cho SỐ ĐIỂM DỮ LIỆU (không phải số năm của giai đoạn).', s: `(${ys.map(x => vn(x, 0)).join(' + ')}) / ${n} ≈ <b>${vn(avg, 2)}</b>.` }, rng, vn(avg, 2), [vn(ys.reduce((a, b) => a + b, 0) / (xs[n - 1] - xs[0]), 2), vn((ys[0] + ys[n - 1]) / 2, 2), vn(avg * (n - 1) / n, 2), vn(avg + 25, 2)]));
  const pred = ys[n - 1] * (1 + rate[ib]);
  qs.push(Q({ topic: 'PTSL – cập nhật số liệu', stem, q: `Giả sử giai đoạn ${xs[n - 1]} – ${xs[n - 1] + sc.st}, ${sc.t} tăng với đúng tỉ lệ như giai đoạn có tỉ lệ tăng cao nhất trong biểu đồ. Giá trị năm ${xs[n - 1] + sc.st} xấp xỉ`, h: 'Hai bước: (1) xác định tỉ lệ tăng cao nhất — bạn vừa làm ở câu trước; (2) nhân năm cuối với (1 + tỉ lệ), đừng cộng hiệu số tuyệt đối.', s: `Tỉ lệ cao nhất ≈ ${pc(rate[ib] * 100)}. Năm ${xs[n - 1] + sc.st}: ${vn(ys[n - 1], 0)} × (1 + ${vn(rate[ib], 4)}) ≈ <b>${vn(pred, 0)}</b>.` }, rng, vn(pred, 0), [vn(ys[n - 1] + absd[ib], 0), vn(ys[n - 1] + absd[ia], 0) === vn(ys[n - 1] + absd[ib], 0) ? vn(pred * 1.05, 0) : vn(ys[n - 1] + absd[ia], 0), vn(ys[n - 1] * (1 + rate[n - 1]), 0), vn(pred * .95, 0)]));
  return qs;
}
function psTable(rng) {
  const items = rng.sample([['Gạo', [1800, 3200], [480, 620]], ['Cà phê', [600, 1300], [2200, 4200]], ['Hạt điều', [300, 600], [5200, 6800]], ['Hồ tiêu', [150, 280], [3000, 5500]], ['Cao su', [900, 1600], [1300, 1800]], ['Sắn', [1500, 2600], [250, 400]]], 4);
  const yr = rng.int(2019, 2025);
  const rows = items.map(([n, vr, pr]) => { const vol = rng.int(vr[0] / 10, vr[1] / 10) * 10; const price = rng.int(pr[0], pr[1]); return { n, vol, val: Math.round(vol * price / 1000) }; });
  const tot = rows.reduce((a, r) => a + r.val, 0); const k = rng.int(0, 3);
  const table = `<table class="dt"><tr><th>Mặt hàng</th><th>Sản lượng (nghìn tấn)</th><th>Kim ngạch (triệu USD)</th></tr>${rows.map(r => `<tr><td>${r.n}</td><td>${vn(r.vol, 0)}</td><td>${vn(r.val, 0)}</td></tr>`).join('')}</table>`;
  const stem = `Bảng sau cho biết sản lượng và kim ngạch xuất khẩu một số nông sản của tỉnh T năm ${yr}.` + table;
  const qs = []; const sh = rows[k].val / tot * 100;
  qs.push(Q({ topic: 'PTSL – tỉ trọng', stem, q: `Kim ngạch xuất khẩu ${rows[k].n.toLowerCase()} chiếm bao nhiêu phần trăm tổng kim ngạch của 4 mặt hàng trong bảng?`, h: 'Tỉ trọng = phần / tổng × 100%. Cẩn thận đọc đúng cột (kim ngạch, không phải sản lượng).', s: `${vn(rows[k].val, 0)} / ${vn(tot, 0)} × 100% ≈ <b>${pc(sh)}</b>.` }, rng, pc(sh), [pc(rows[k].vol / rows.reduce((a, r) => a + r.vol, 0) * 100), pc(rows[k].val / (tot - rows[k].val) * 100), pc(sh + 5), pc(sh * .8)]));
  const price = rows.map(r => r.val / r.vol * 1000); const im = price.indexOf(Math.max(...price)); const iv = rows.map(r => r.val).indexOf(Math.max(...rows.map(r => r.val)));
  qs.push(Q({ topic: 'PTSL – lập công thức', stem, q: 'Mặt hàng nào có giá xuất khẩu trung bình (USD/tấn) cao nhất?', h: 'Giá trung bình = kim ngạch / sản lượng. Đổi đơn vị: triệu USD / nghìn tấn = ? USD/tấn. Mặt hàng có kim ngạch lớn nhất chưa chắc có giá cao nhất.', s: `Giá TB (USD/tấn): ${rows.map((r, i) => r.n + ' ≈ ' + vn(price[i], 0)).join('; ')}. Cao nhất: <b>${rows[im].n}</b>.` }, rng, rows[im].n, rows.filter((_, i) => i !== im).map(r => r.n)));
  const [a, b] = rng.sample([0, 1, 2, 3], 2); const d = Math.abs(price[a] - price[b]);
  qs.push(Q({ topic: 'PTSL – chênh lệch', stem, q: `Chênh lệch giá xuất khẩu trung bình giữa ${rows[a].n.toLowerCase()} và ${rows[b].n.toLowerCase()} xấp xỉ bao nhiêu USD/tấn?`, h: 'Tính giá trung bình của từng mặt hàng (kim ngạch/sản lượng, đổi đơn vị cẩn thận) rồi lấy hiệu.', s: `${vn(price[a], 0)} và ${vn(price[b], 0)} USD/tấn ⇒ chênh lệch ≈ <b>${vn(d, 0)}</b> USD/tấn.` }, rng, vn(d, 0), [vn(d / 1000, 2), vn(Math.abs(rows[a].val - rows[b].val), 0), vn(d * 1.1, 0), vn(Math.abs(price[a] + price[b]) / 2, 0)]));
  const inc = rng.pick([10, 15, 20, 25]); const nt = tot + rows[k].val * inc / 100;
  qs.push(Q({ topic: 'PTSL – cập nhật số liệu', stem, q: `Năm sau, sản lượng ${rows[k].n.toLowerCase()} tăng ${inc}% còn giá xuất khẩu trung bình giảm 10%; các mặt hàng khác giữ nguyên. Tổng kim ngạch của 4 mặt hàng năm sau xấp xỉ`, h: 'Kim ngạch = sản lượng × giá. Khi cả hai cùng thay đổi theo %, kim ngạch thay đổi theo TÍCH hai hệ số, không phải tổng.', s: `Kim ngạch mới của ${rows[k].n.toLowerCase()} = ${vn(rows[k].val, 0)} × ${vn(1 + inc / 100, 2)} × 0,9 ⇒ tổng ≈ <b>${vn(tot - rows[k].val + rows[k].val * (1 + inc / 100) * .9, 0)} triệu USD</b>.` }, rng, vn(tot - rows[k].val + rows[k].val * (1 + inc / 100) * .9, 0) + ' triệu USD', [vn(nt, 0) + ' triệu USD', vn(tot - rows[k].val + rows[k].val * (1 + (inc - 10) / 100), 0) + ' triệu USD', vn(tot * (1 + inc / 100) * .9, 0) + ' triệu USD', vn(tot, 0) + ' triệu USD']));
  return qs;
}
function psHist(rng, lv) {
  const labels = ['[0; 2)', '[2; 4)', '[4; 6)', '[6; 8)', '[8; 10]']; const mids = [1, 3, 5, 7, 9];
  const f = [rng.int(2, 12), rng.int(8, 30), rng.int(25, 60), rng.int(25, 60), rng.int(6, 25)]; const N = f.reduce((a, b) => a + b, 0);
  const stem = `Biểu đồ sau thể hiện phân bố điểm bài kiểm tra Toán của ${N} học sinh khối 12 một trường THPT (mỗi cột là số học sinh có điểm thuộc nửa khoảng tương ứng).` + barSVG(labels, f, 'Số học sinh');
  const qs = []; const ge6 = (f[3] + f[4]) / N * 100;
  qs.push(Q({ topic: 'PTSL – tần số', stem, q: 'Tỉ lệ học sinh đạt từ 6 điểm trở lên là', h: 'Xác định đúng những cột ứng với "từ 6 trở lên", cộng lại rồi chia cho tổng số học sinh.', s: `(${f[3]} + ${f[4]}) / ${N} × 100% ≈ <b>${pc(ge6)}</b>.` }, rng, pc(ge6), [pc((f[2] + f[3] + f[4]) / N * 100), pc(f[3] / N * 100), pc((f[3] + f[4]) / (N - f[3] - f[4]) * 100), pc(ge6 + 3)]));
  const mean = f.reduce((a, x, i) => a + x * mids[i], 0) / N;
  qs.push(Q({ topic: 'PTSL – trung bình theo tần số', stem, q: 'Điểm trung bình (ước lượng) của học sinh, dùng giá trị đại diện là trung điểm mỗi khoảng, bằng', h: 'Trung bình có trọng số: Σ(tần số × giá trị đại diện) / tổng tần số. Giá trị đại diện của [2; 4) là bao nhiêu?', s: `x̄ = (${f.map((x, i) => x + '·' + mids[i]).join(' + ')}) / ${N} ≈ <b>${vn(mean, 2)}</b>.` }, rng, vn(mean, 2), [vn(f.reduce((a, x, i) => a + x * i * 2, 0) / N, 2), vn(f.reduce((a, x) => a + x, 0) / 5, 2), vn(mean + .5, 2), vn(mean - .35, 2)]));
  let cum = 0, m = 0; while (cum + f[m] < N / 2) { cum += f[m]; m++; } const med = 2 * m + (N / 2 - cum) / f[m] * 2;
  qs.push(Q({ topic: 'PTSL – trung vị mẫu ghép nhóm', stem, q: 'Trung vị (ước lượng) của mẫu số liệu ghép nhóm trên xấp xỉ', h: 'Tìm nhóm chứa trung vị: nhóm đầu tiên có tần số tích lũy ≥ n/2. Rồi dùng công thức Me = u_m + (n/2 − C)/n_m · h.', s: `n/2 = ${vn(N / 2, 1)}, nhóm chứa trung vị là ${labels[m]}, C = ${cum}. Me = ${2 * m} + (${vn(N / 2, 1)} − ${cum})/${f[m]}·2 ≈ <b>${vn(med, 2)}</b>.` }, rng, vn(med, 2), [vn(2 * m + 1, 2), vn(mean, 2), vn(2 * m + (N / 2 - cum) / f[m], 2), vn(med + .4, 2)]));
  const add = rng.pick([10, 15, 20]); const nr = (f[4] + add) / (N + add) * 100;
  qs.push(Q({ topic: 'PTSL – cập nhật số liệu', stem, q: `Sau khi chấm phúc khảo, có thêm ${add} học sinh ở trường khác được gộp vào thống kê và tất cả đều đạt điểm thuộc [8; 10]. Tỉ lệ học sinh đạt từ 8 điểm trở lên lúc này là`, h: 'Cả tử số VÀ mẫu số đều thay đổi khi thêm học sinh.', s: `(${f[4]} + ${add}) / (${N} + ${add}) × 100% ≈ <b>${pc(nr)}</b>.` }, rng, pc(nr), [pc((f[4] + add) / N * 100), pc(f[4] / N * 100 + add / 10), pc(f[4] / (N + add) * 100), pc(nr + 2.5)]));
  return qs;
}

/* ========== SUY LUẬN KHOA HỌC (cụm 3 câu) ========== */
const SC = [];
SC.push({ id: 'Lí-khí', f(rng) {
  const p1 = rng.pick([1, 1.2, 1.5, 2]), V1 = rng.pick([6, 8, 10, 12]), T1 = rng.pick([280, 300, 320]); const [fn, fd] = rng.pick([[1, 2], [2, 3], [3, 4], [3, 5]]); const V2 = V1 * fn / fd, dT = rng.pick([60, 90, 120, 150]), T3 = T1 + dT;
  const p2 = p1 * V1 / V2, p3 = p2 * T3 / T1, T4 = T3 * V1 / V2 - 273; const P = x => vn(x, 2) + '·10⁵ Pa';
  const stem = `Một học sinh làm thí nghiệm với một lượng khí lí tưởng xác định trong xilanh có pít-tông. Trạng thái (1): áp suất ${vn(p1, 1)}·10⁵ Pa, thể tích ${V1} L, nhiệt độ ${T1} K.<br>• Quá trình (1)→(2): nén đẳng nhiệt đến thể tích ${vn(V2, 2).replace(/,00$/, '')} L.<br>• Quá trình (2)→(3): giữ nguyên thể tích, nung nóng thêm ${dT} °C.<br>• Quá trình (3)→(4): cho khí giãn nở đẳng áp đến khi thể tích trở lại ${V1} L.`;
  return [
    Q({ topic: 'Vật lí – khí lí tưởng', stem, q: 'Áp suất của khí ở trạng thái (2) là', h: 'Đẳng nhiệt: tích nào không đổi? Thể tích giảm thì áp suất tăng hay giảm, theo tỉ lệ nào?', s: `p₁V₁ = p₂V₂ ⇒ p₂ = ${vn(p1, 1)}·${V1}/${vn(V2, 2)} ≈ <b>${P(p2)}</b>.` }, rng, P(p2), [P(p1 * V2 / V1), P(p2 * 1.1), P(p1 + p2 / 2), P(p2 / 2)]),
    Q({ topic: 'Vật lí – khí lí tưởng', stem, q: 'Áp suất của khí ở trạng thái (3) là', h: 'Đẳng tích: p/T không đổi — với T là nhiệt độ TUYỆT ĐỐI. "Tăng thêm 60 °C" nghĩa là tăng thêm bao nhiêu K?', s: `p₃ = p₂·T₃/T₁ = ${vn(p2, 3)}·${T3}/${T1} ≈ <b>${P(p3)}</b>.` }, rng, P(p3), [P(p2 * (T1 - 273 + dT) / (T1 - 273)), P(p2 * T1 / T3), P(p1 * T3 / T1), P(p3 * 1.08)]),
    Q({ topic: 'Vật lí – khí lí tưởng', stem, q: 'Nhiệt độ của khí ở trạng thái (4) là', h: 'Đẳng áp: V/T không đổi. Tính T₄ theo K rồi mới đổi sang °C nếu đáp án dùng °C.', s: `T₄ = T₃·V₁/V₂ = ${T3}·${V1}/${vn(V2, 2)} ≈ ${vn(T4 + 273, 1)} K ⇒ t₄ ≈ <b>${vn(T4, 1)} °C</b>.` }, rng, vn(T4, 1) + ' °C', [vn(T4 + 273, 1) + ' °C', vn(T3 * V2 / V1 - 273, 1) + ' °C', vn((T3 - 273) * V1 / V2, 1) + ' °C', vn(T4 + 20, 1) + ' °C']),
  ];
} });
SC.push({ id: 'Lí-mạch', f(rng) {
  const E = rng.pick([6, 9, 12, 24]), r = rng.pick([0.5, 1, 2]), R1 = rng.int(2, 6), [R2, R3] = rng.pick([[3, 6], [4, 12], [6, 6], [6, 12], [2, 3], [4, 4], [10, 15]]);
  const R23 = R2 * R3 / (R2 + R3), RN = R1 + R23, I = E / (RN + r), I2 = I * R3 / (R2 + R3), H = RN / (RN + r) * 100; const A = x => vn(x, 2) + ' A';
  const stem = `Một mạch điện gồm nguồn có suất điện động E = ${E} V, điện trở trong r = ${vn(r, 1).replace(/,0$/, '')} Ω mắc với mạch ngoài: điện trở R₁ = ${R1} Ω mắc nối tiếp với cụm (R₂ // R₃), trong đó R₂ = ${R2} Ω, R₃ = ${R3} Ω. Bỏ qua điện trở dây nối.`;
  return [
    Q({ topic: 'Vật lí – dòng điện', stem, q: 'Cường độ dòng điện chạy qua nguồn là', h: 'Tính điện trở tương đương của cụm song song trước, rồi điện trở mạch ngoài. Định luật Ôm toàn mạch — đừng quên r.', s: `R₂₃ = ${vn(R23, 2)} Ω, R<sub>N</sub> = ${vn(RN, 2)} Ω. I = E/(R<sub>N</sub> + r) ≈ <b>${A(I)}</b>.` }, rng, A(I), [A(E / RN), A(E / (R1 + R2 + R3 + r)), A(I * 1.2), A(E / (R1 + r))]),
    Q({ topic: 'Vật lí – dòng điện', stem, q: 'Cường độ dòng điện qua R₂ là', h: 'Trong mạch song song, dòng chia tỉ lệ NGHỊCH với điện trở. Điện trở nhỏ hơn nhận dòng lớn hơn.', s: `I₂ = I·R₃/(R₂ + R₃) ≈ <b>${A(I2)}</b>.` }, rng, A(I2), [A(I * R2 / (R2 + R3)), A(I / 2), A(I), A(E / R2)]),
    Q({ topic: 'Vật lí – dòng điện', stem, q: 'Hiệu suất của nguồn điện là', h: 'H = U/E = R_N/(R_N + r). Hiệu suất là phần năng lượng có ích ở mạch ngoài.', s: `H = ${vn(RN, 2)}/(${vn(RN, 2)} + ${vn(r, 1)}) ≈ <b>${pc(H, 1)}</b>.` }, rng, pc(H, 1), [pc(100 - H, 1), pc(R1 / (RN + r) * 100, 1), pc(H - 5, 1), pc(RN / (RN + 2 * r) * 100, 1)]),
  ];
} });
SC.push({ id: 'Lí-phóng xạ', f(rng) {
  const iso = rng.pick([{ p: '²¹⁰₈₄Po', d: '²⁰⁶₈₂Pb', Ap: 210, Ad: 206, T: 138, u: 'ngày' }, { p: '²²⁶₈₈Ra', d: '²²²₈₆Rn', Ap: 226, Ad: 222, T: 1600, u: 'năm' }]);
  const H0 = rng.pick([800, 960, 1200, 1600]); const ts = [0, iso.T / 2, iso.T, 2 * iso.T];
  const tbl = `<table class="dt"><tr><th>Thời điểm t (${iso.u})</th>${ts.map(t => `<td>${vn(t, 0)}</td>`).join('')}</tr><tr><th>Độ phóng xạ (Bq)</th>${ts.map(t => `<td>${vn(H0 * 2 ** (-t / iso.T), 1)}</td>`).join('')}</tr></table>`;
  const stem = `Hạt nhân ${iso.p} phóng xạ α và biến đổi thành hạt nhân bền ${iso.d}. Một nhóm nghiên cứu đo độ phóng xạ của một mẫu ${iso.p} nguyên chất tại một số thời điểm và thu được bảng sau:` + tbl + `Coi khối lượng hạt nhân (theo u) xấp xỉ bằng số khối.`;
  const t2 = 1.5 * iso.T, dec = (1 - 2 ** -1.5) * 100; const m0 = rng.pick([2.1, 4.2, 10.5, 21]); const t3 = 2 * iso.T; const mD = m0 * (1 - 0.25) * iso.Ad / iso.Ap;
  const ttarget = iso.T * Math.log2(10);
  return [
    Q({ topic: 'Vật lí – hạt nhân', stem, q: 'Tính từ thời điểm t = 0, sau bao lâu độ phóng xạ của mẫu chỉ còn 10% giá trị ban đầu?', h: 'Đọc chu kì bán rã từ bảng: sau bao lâu độ phóng xạ còn một nửa? Sau đó giải 2^(−t/T) = 0,1 bằng logarit.', s: `Từ bảng, T = ${iso.T} ${iso.u}. 2^(−t/T) = 0,1 ⇒ t = T·log₂10 ≈ <b>${vn(ttarget, 0)} ${iso.u}</b>.` }, rng, vn(ttarget, 0) + ' ' + iso.u, [vn(iso.T * 10, 0) + ' ' + iso.u, vn(iso.T * 0.9 * 4, 0) + ' ' + iso.u, vn(iso.T * Math.log(10), 0) + ' ' + iso.u, vn(iso.T * 3, 0) + ' ' + iso.u]),
    Q({ topic: 'Vật lí – hạt nhân', stem, q: `Sau ${vn(t2, 0)} ${iso.u} kể từ t = 0, phần trăm số hạt nhân ${iso.p} đã bị phân rã là`, h: 'Số hạt còn lại N = N₀·2^(−t/T). Câu hỏi hỏi phần ĐÃ phân rã chứ không phải phần còn lại.', s: `t/T = 1,5 ⇒ còn lại 2^(−1,5) ≈ 35,36% ⇒ đã phân rã ≈ <b>${pc(dec)}</b>.` }, rng, pc(dec), [pc(100 - dec), pc(75), pc(50 * 1.5), pc(dec - 4)]),
    Q({ topic: 'Vật lí – hạt nhân', stem, q: `Ban đầu mẫu có ${vn(m0, 2)} g ${iso.p} nguyên chất. Khối lượng ${iso.d} được tạo thành sau ${vn(t3, 0)} ${iso.u} là`, h: 'Số hạt nhân con tạo ra = số hạt nhân mẹ đã phân rã. Đổi sang khối lượng thì phải nhân theo tỉ lệ số khối con/mẹ.', s: `Số mol mẹ đã phân rã = (m₀/${iso.Ap})·(1 − 2⁻²). m = n·${iso.Ad} ≈ <b>${vn(mD, 2)} g</b>.` }, rng, vn(mD, 2) + ' g', [vn(m0 * .75, 2) + ' g', vn(m0 * .25 * iso.Ad / iso.Ap, 2) + ' g', vn(m0 * .5 * iso.Ad / iso.Ap, 2) + ' g', vn(m0 * .75 * iso.Ap / iso.Ad, 2) + ' g']),
  ];
} });
SC.push({ id: 'Lí-giao thoa', f(rng) {
  const lam = rng.int(12, 30), d = rng.int(4, 9) * lam + rng.int(1, lam - 1); if ((2 * d) % lam === 0) throw 0;
  let nmax = 0, nmin = 0; for (let k = -30; k <= 30; k++) { if (Math.abs(k * lam) < d) nmax++; if (Math.abs((k + .5) * lam) < d) nmin++; }
  const n = rng.int(2, 4), half = rng.chance(.5); const delta = (n + (half ? .5 : 0)) * lam; const d2 = rng.int(30, 60), d1 = d2 + delta;
  const right = half ? `Cực tiểu; giữa M và trung trực S₁S₂ có ${n} vân cực đại` : `Cực đại bậc ${n}; giữa M và trung trực S₁S₂ có ${n - 1} vân cực đại`;
  const wr = half ? [`Cực đại bậc ${n}; giữa M và trung trực S₁S₂ có ${n - 1} vân cực đại`, `Cực tiểu; giữa M và trung trực S₁S₂ có ${n + 1} vân cực đại`, `Cực đại bậc ${n + 1}; giữa M và trung trực S₁S₂ có ${n} vân cực đại`] : [`Cực tiểu; giữa M và trung trực S₁S₂ có ${n} vân cực đại`, `Cực đại bậc ${n}; giữa M và trung trực S₁S₂ có ${n} vân cực đại`, `Cực đại bậc ${n - 1}; giữa M và trung trực S₁S₂ có ${n - 2} vân cực đại`];
  const stem = `Trong thí nghiệm giao thoa sóng nước, hai nguồn kết hợp S₁, S₂ dao động cùng pha, cách nhau ${vn(d / 10, 1)} cm, phát sóng có bước sóng λ = ${vn(lam / 10, 1)} cm. Coi biên độ sóng không đổi khi truyền đi.`;
  return [
    Q({ topic: 'Vật lí – giao thoa sóng', stem, q: 'Số điểm dao động với biên độ cực đại trên đoạn thẳng S₁S₂ (không kể hai nguồn) là', h: 'Cực đại: d₁ − d₂ = kλ. Trên đoạn S₁S₂, hiệu đường đi chạy trong khoảng nào? Đếm số nguyên k thỏa mãn.', s: `−S₁S₂ < kλ < S₁S₂ ⇔ ${vn(-d / lam, 2)} < k < ${vn(d / lam, 2)} ⇒ <b>${nmax}</b> giá trị k.` }, rng, nmax, [nmax + 2, nmax - 2, nmin, nmax + 1]),
    Q({ topic: 'Vật lí – giao thoa sóng', stem, q: 'Số điểm dao động với biên độ cực tiểu trên đoạn S₁S₂ là', h: 'Cực tiểu: d₁ − d₂ = (k + ½)λ. Lập bất phương trình cho k như câu trước.', s: `−S₁S₂ < (k + ½)λ < S₁S₂ ⇒ <b>${nmin}</b> giá trị k.` }, rng, nmin, [nmin + 2, nmax, nmin - 2, nmin + 1]),
    Q({ topic: 'Vật lí – giao thoa sóng', stem, q: `Điểm M trên mặt nước cách S₁, S₂ lần lượt ${vn(d1 / 10, 2)} cm và ${vn(d2 / 10, 2)} cm. Nhận xét nào đúng về M?`, h: 'Tính (d₁ − d₂)/λ. Số nguyên → cực đại; số bán nguyên → cực tiểu. Đường trung trực là vân cực đại bậc 0 — có tính nó không?', s: `(d₁ − d₂)/λ = ${vn(delta / lam, 1)} ⇒ <b>${right}</b>.` }, rng, right, wr),
  ];
} });
SC.push({ id: 'Lí-dao động', f(rng) {
  const [k, m, w] = rng.pick([[100, 1, 10], [100, .25, 20], [25, 1, 5], [400, 1, 20], [40, .1, 20]]); const A = rng.pick([4, 5, 6, 8, 10]);
  const h2 = r => A % 2 ? `${A}√${r}/2` : `${A / 2 === 1 ? '' : A / 2}√${r}`, hA = A % 2 ? `${A}/2` : `${A / 2}`;
  const posL = [[1, '+A', 0], [0, `+${h2(3)}`, Math.PI / 6], [0, `+${h2(2)}`, Math.PI / 4], [0, `+${hA}`, Math.PI / 3], [0, '0', Math.PI / 2], [0, `−${hA}`, 2 * Math.PI / 3], [0, `−${h2(2)}`, 3 * Math.PI / 4], [0, `−${h2(3)}`, 5 * Math.PI / 6], [-1, '−A', Math.PI]];
  const [i1, i2] = rng.sample([...Array(9).keys()], 2).sort((a, b) => a - b); const dphi = posL[i2][2] - posL[i1][2]; const T = 2 * Math.PI / w; const dt = dphi / w;
  const vmax = w * A, W = .5 * k * (A / 100) ** 2 * 1000;
  const lab = i => posL[i][1].replace('+A', `+${A}`).replace('−A', `−${A}`) + ' cm';
  const stem = `Một con lắc lò xo nằm ngang gồm vật nhỏ khối lượng ${vn(m, 2).replace(/,00$/, '')} kg gắn vào lò xo có độ cứng ${k} N/m. Kéo vật lệch khỏi vị trí cân bằng ${A} cm rồi thả nhẹ, vật dao động điều hòa. Bỏ qua mọi ma sát.`;
  return [
    Q({ topic: 'Vật lí – dao động', stem, q: 'Tốc độ cực đại của vật là', h: 'ω = √(k/m). Biên độ bằng độ lệch ban đầu vì thả nhẹ (v₀ = 0). Nhớ đổi đơn vị.', s: `ω = √(${k}/${vn(m, 2)}) = ${w} rad/s; v<sub>max</sub> = ωA = <b>${vmax} cm/s</b>.` }, rng, vmax + ' cm/s', [w * w * A + ' cm/s', (vmax / 2) + ' cm/s', Math.round(vmax / (2 * Math.PI)) + ' cm/s', (vmax * 2) + ' cm/s']),
    Q({ topic: 'Vật lí – dao động', stem, q: 'Cơ năng của con lắc là', h: 'W = ½kA² với A tính bằng mét.', s: `W = ½·${k}·(${vn(A / 100, 2)})² = <b>${vn(W, 1)} mJ</b>.` }, rng, vn(W, 1) + ' mJ', [vn(W * 2, 1) + ' mJ', vn(W / 100, 2) + ' mJ', vn(.5 * k * A * A / 10, 1) + ' mJ', vn(W / 2, 1) + ' mJ']),
    Q({ topic: 'Vật lí – dao động', stem, q: `Khoảng thời gian ngắn nhất để vật đi từ vị trí có li độ ${lab(i1)} đến vị trí có li độ ${lab(i2)} là`, h: 'Dùng đường tròn lượng giác: mỗi li độ ứng với một góc. Thời gian = góc quét / ω. Chọn cung NGẮN nhất nối hai vị trí.', s: `Góc quét ngắn nhất Δφ = ${vn(dphi / Math.PI, 3).replace(/0+$/, '')}π rad ⇒ Δt = Δφ/ω ≈ <b>${vn(dt, 3)} s</b> (= T·${frT(Math.round(dphi / Math.PI * 12), 24)}).` }, rng, vn(dt, 3) + ' s', [vn(dt * 2, 3) + ' s', vn(dt / 2, 3) + ' s', vn(T - dt, 3) + ' s', vn(dt + T / 12, 3) + ' s']),
  ];
} });
SC.push({ id: 'Hóa-kim loại', f(rng) {
  const pair = rng.pick([[['Mg', 24, 2], ['Al', 27, 3]], [['Fe', 56, 2], ['Zn', 65, 2]], [['Zn', 65, 2], ['Al', 27, 3]], [['Mg', 24, 2], ['Zn', 65, 2]], [['Mg', 24, 2], ['Fe', 56, 2]]]);
  const x = rng.int(1, 6) * .05, y = rng.int(1, 6) * .05; const m = pair[0][1] * x + pair[1][1] * y, nH = (pair[0][2] * x + pair[1][2] * y) / 2, Vh = nH * 24.79;
  const pct = pair[1][1] * y / m * 100, salt = m + 71 * nH, Vacid = 2 * nH / 2 * 1000;
  const stem = `Hòa tan hoàn toàn ${vn(m, 2)} gam hỗn hợp X gồm ${pair[0][0]} và ${pair[1][0]} bằng dung dịch HCl dư, thu được ${vn(Vh, 3)} lít khí H₂ (đkc, 1 mol khí chiếm 24,79 L) và dung dịch Y. (Nguyên tử khối: H = 1, Cl = 35,5, Mg = 24, Al = 27, Fe = 56, Zn = 65.)`;
  return [
    Q({ topic: 'Hóa học – kim loại', stem, q: `Phần trăm khối lượng của ${pair[1][0]} trong X là`, h: 'Hai ẩn số mol, hai phương trình: một từ khối lượng hỗn hợp, một từ bảo toàn electron (số mol H₂ × 2 = tổng hóa trị × số mol kim loại). Fe tác dụng HCl cho Fe hóa trị mấy?', s: `Gọi n<sub>${pair[0][0]}</sub> = a, n<sub>${pair[1][0]}</sub> = b: ${pair[0][1]}a + ${pair[1][1]}b = ${vn(m, 2)}; ${pair[0][2]}a + ${pair[1][2]}b = 2·${vn(nH, 3)}. ⇒ a = ${vn(x, 2)}, b = ${vn(y, 2)} ⇒ %${pair[1][0]} ≈ <b>${pc(pct)}</b>.` }, rng, pc(pct), [pc(100 - pct), pc(y / (x + y) * 100), pc(pct + 6), pc(pct * .85)]),
    Q({ topic: 'Hóa học – kim loại', stem, q: 'Cô cạn dung dịch Y, khối lượng muối khan thu được là', h: 'Không cần biết từng kim loại! m<sub>muối</sub> = m<sub>kim loại</sub> + m<sub>gốc Cl⁻</sub>, và n<sub>Cl⁻</sub> liên hệ với n<sub>H₂</sub> thế nào?', s: `n<sub>Cl⁻</sub> = 2n<sub>H₂</sub> = ${vn(2 * nH, 3)} mol ⇒ m = ${vn(m, 2)} + 35,5·${vn(2 * nH, 3)} = <b>${vn(salt, 2)} g</b>.` }, rng, vn(salt, 2) + ' g', [vn(m + 35.5 * nH, 2) + ' g', vn(m + 36.5 * 2 * nH, 2) + ' g', vn(m + 71 * 2 * nH, 2) + ' g', vn(salt - 2 * nH, 2) + ' g']),
    Q({ topic: 'Hóa học – kim loại', stem, q: 'Thể tích dung dịch HCl 2M tối thiểu cần dùng để hòa tan vừa hết lượng X trên là', h: 'Bảo toàn nguyên tố H: n<sub>HCl</sub> phản ứng = ? × n<sub>H₂</sub>.', s: `n<sub>HCl</sub> = 2n<sub>H₂</sub> = ${vn(2 * nH, 3)} mol ⇒ V = ${vn(2 * nH, 3)}/2 = <b>${vn(Vacid, 0)} mL</b>.` }, rng, vn(Vacid, 0) + ' mL', [vn(Vacid * 2, 0) + ' mL', vn(Vacid / 2, 0) + ' mL', vn(nH * 1000, 0) === vn(Vacid, 0) ? vn(Vacid * 1.5, 0) + ' mL' : vn(nH * 1000, 0) + ' mL', vn(Vacid * 1.2, 0) + ' mL']),
  ];
} });
SC.push({ id: 'Hóa-tốc độ', f(rng) {
  const g = rng.pick([2, 3]), t0 = rng.pick([g === 2 ? 640 : 810, g === 2 ? 1280 : 2430, g === 2 ? 960 : 1620]);
  const tbl = `<table class="dt"><tr><th>Nhiệt độ (°C)</th><td>20</td><td>30</td><td>40</td></tr><tr><th>Thời gian phản ứng (s)</th><td>${t0}</td><td>${t0 / g}</td><td>${t0 / g / g}</td></tr></table>`;
  const stem = 'Một nhóm học sinh khảo sát ảnh hưởng của nhiệt độ đến tốc độ phản ứng giữa dung dịch Na₂S₂O₃ và dung dịch H₂SO₄ (đo thời gian đến khi xuất hiện kết tủa che khuất dấu X dưới đáy cốc). Giữ nguyên nồng độ và thể tích, kết quả như bảng:' + tbl + 'Giả thiết tốc độ phản ứng tỉ lệ nghịch với thời gian phản ứng và hệ số nhiệt độ Van’t Hoff không đổi trong khoảng nhiệt độ khảo sát.';
  const t60 = t0 / g ** 4, ratio = g ** 4.5; const kk = rng.int(5, 6);
  return [
    Q({ topic: 'Hóa học – tốc độ phản ứng', stem, q: 'Thời gian phản ứng khi tiến hành ở 60 °C là', h: 'Từ bảng suy ra hệ số nhiệt độ γ: mỗi khi tăng 10 °C, thời gian giảm bao nhiêu lần? Từ 20 °C lên 60 °C là mấy lần "10 °C"?', s: `γ = ${g}. Từ 20 °C đến 60 °C tăng 4 lần 10 °C ⇒ t = ${t0}/${g}⁴ = <b>${vn(t60, 2).replace(/,00$/, '')} s</b>.` }, rng, vn(t60, 2).replace(/,00$/, '') + ' s', [vn(t0 / g / 4, 2).replace(/,00$/, '') + ' s', vn(t0 / g ** 3, 2).replace(/,00$/, '') + ' s', vn(t0 / (4 * g), 2).replace(/,00$/, '') + ' s', vn(t0 / g ** 5, 2).replace(/,00$/, '') + ' s']),
    Q({ topic: 'Hóa học – tốc độ phản ứng', stem, q: 'Tốc độ phản ứng ở 75 °C gấp bao nhiêu lần tốc độ phản ứng ở 30 °C?', h: 'v₂/v₁ = γ^(ΔT/10). ΔT/10 không nhất thiết là số nguyên.', s: `ΔT = 45 °C ⇒ v₂/v₁ = ${g}^4,5 ≈ <b>${vn(ratio, 2)}</b>.` }, rng, vn(ratio, 2), [vn(g ** 4, 2), vn(g * 4.5, 2), vn(g ** 5, 2), vn(4.5, 2)]),
    Q({ topic: 'Hóa học – tốc độ phản ứng', stem, q: `Để phản ứng kết thúc trong ${vn(t0 / g ** kk, 2).replace(/,00$/, '')} s thì cần tiến hành ở nhiệt độ`, h: 'Đặt ẩn n = ΔT/10, giải γⁿ = t₀/t. Sau đó T = 20 + 10n.', s: `${g}ⁿ = ${t0}/${vn(t0 / g ** kk, 2)} = ${g ** kk} ⇒ n = ${kk} ⇒ T = 20 + ${10 * kk} = <b>${20 + 10 * kk} °C</b>.` }, rng, (20 + 10 * kk) + ' °C', [(10 * kk) + ' °C', (30 + 10 * kk) + ' °C', (10 + 10 * kk) + ' °C', (20 + 5 * kk) + ' °C']),
  ];
} });
SC.push({ id: 'Hóa-điện phân', f(rng) {
  const ne = rng.pick([.02, .04, .05, .06, .08, .1]), [I, fac] = rng.pick([[1.93, 50000], [3.86, 25000], [9.65, 10000]]); const t = ne * fac; const mCu = 32 * ne, VO2 = ne / 4 * 24.79; const m2 = rng.pick([.64, 1.28, 1.6, 1.92, 2.56]); const t2 = m2 / 32 * 96500 / I;
  const stem = `Điện phân dung dịch CuSO₄ dư với hai điện cực trơ, cường độ dòng điện không đổi I = ${vn(I, 2)} A, trong thời gian ${vn(t, 0)} giây. Hiệu suất điện phân 100%. (F = 96 500 C/mol; Cu = 64; khí ở đkc: 1 mol chiếm 24,79 L.)`;
  return [
    Q({ topic: 'Hóa học – điện phân', stem, q: 'Khối lượng Cu bám vào catot là', h: 'n<sub>e</sub> = It/F. Mỗi ion Cu²⁺ nhận mấy electron?', s: `n<sub>e</sub> = ${vn(I, 2)}·${vn(t, 0)}/96500 = ${vn(ne, 2)} mol ⇒ n<sub>Cu</sub> = ${vn(ne / 2, 3)} ⇒ m = <b>${vn(mCu, 2)} g</b>.` }, rng, vn(mCu, 2) + ' g', [vn(64 * ne, 2) + ' g', vn(16 * ne, 2) + ' g', vn(mCu * 1.5, 2) + ' g', vn(32 * ne / 96.5, 3) + ' g']),
    Q({ topic: 'Hóa học – điện phân', stem, q: 'Thể tích khí thoát ra ở anot là', h: 'Ở anot nước bị oxi hóa: 2H₂O → O₂ + 4H⁺ + 4e. Mỗi mol O₂ cần bao nhiêu mol electron?', s: `n<sub>O₂</sub> = n<sub>e</sub>/4 = ${vn(ne / 4, 3)} mol ⇒ V = <b>${vn(VO2, 3)} L</b>.` }, rng, vn(VO2, 3) + ' L', [vn(ne / 2 * 24.79, 3) + ' L', vn(ne * 24.79, 3) + ' L', vn(ne / 4 * 22.4, 3) + ' L', vn(ne / 3 * 24.79, 3) + ' L']),
    Q({ topic: 'Hóa học – điện phân', stem, q: `Giữ nguyên cường độ dòng điện, thời gian cần thiết để thu được ${vn(m2, 2)} g Cu ở catot là`, h: 'Đi ngược: m<sub>Cu</sub> → n<sub>Cu</sub> → n<sub>e</sub> → t = n<sub>e</sub>F/I.', s: `n<sub>e</sub> = 2·${vn(m2, 2)}/64 = ${vn(m2 / 32, 3)} mol ⇒ t = ${vn(m2 / 32, 3)}·96500/${vn(I, 2)} ≈ <b>${vn(t2, 0)} s</b>.` }, rng, vn(t2, 0) + ' s', [vn(t2 / 2, 0) + ' s', vn(t2 * 2, 0) + ' s', vn(t2 / 60, 1) + ' s', vn(t2 * 1.25, 0) + ' s']),
  ];
} });
SC.push({ id: 'Hóa-cân bằng', f(rng) {
  const a = rng.pick([.4, .5, .6, .8, 1]), b = rng.pick([.4, .5, .6, .8, 1]); const Vv = rng.pick([1, 2]); const x = Math.min(a, b) * rng.pick([.6, .7, .75, .8]);
  const K = 4 * x * x / ((a - x) * (b - x)); const H = x / Math.min(a, b) * 100; const c = rng.pick([.3, .5, 1]); const sK = Math.sqrt(K); const y = c * sK / (2 + sK);
  const stem = `Cho ${vn(a, 1)} mol H₂ và ${vn(b, 1)} mol I₂ vào bình kín dung tích ${Vv} L, nung nóng ở nhiệt độ T không đổi. Phản ứng: H₂(g) + I₂(g) ⇌ 2HI(g). Khi hệ đạt cân bằng, trong bình có ${vn(2 * x, 3)} mol HI.`;
  return [
    Q({ topic: 'Hóa học – cân bằng', stem, q: 'Hằng số cân bằng K<sub>C</sub> của phản ứng ở nhiệt độ T là', h: 'Lập bảng "ban đầu – phản ứng – cân bằng" theo mol. Với phản ứng này tổng số mol khí hai vế bằng nhau — thể tích bình có ảnh hưởng đến K<sub>C</sub> không?', s: `n<sub>H₂ pư</sub> = ${vn(x, 3)}. K<sub>C</sub> = (${vn(2 * x, 3)})²/[(${vn(a - x, 3)})(${vn(b - x, 3)})] ≈ <b>${vn(K, 2)}</b>.` }, rng, vn(K, 2), [vn(K / 4, 2), vn(2 * x / ((a - x) * (b - x)), 2), vn(K / Vv / 2, 2), vn(K * 1.3, 2)]),
    Q({ topic: 'Hóa học – cân bằng', stem, q: 'Hiệu suất của phản ứng (tính theo chất thiếu) là', h: 'Hiệu suất tính theo chất sẽ hết trước nếu phản ứng hoàn toàn. Chất nào?', s: `H = ${vn(x, 3)}/${vn(Math.min(a, b), 1)} × 100% = <b>${pc(H, 1)}</b>.` }, rng, pc(H, 1), [pc(x / Math.max(a, b) * 100, 1), pc(2 * x / (a + b) * 100 === H ? H + 10 : 2 * x / (a + b) * 100, 1), pc(100 - H, 1), pc(H / 2, 1)]),
    Q({ topic: 'Hóa học – cân bằng', stem, q: `Ở cùng nhiệt độ T, nếu cho ${vn(c, 1)} mol H₂ và ${vn(c, 1)} mol I₂ vào bình đó thì lượng HI lúc cân bằng là`, h: 'K<sub>C</sub> chỉ phụ thuộc nhiệt độ — dùng lại K vừa tính. Khi hai chất đầu bằng nhau, lấy căn hai vế cho nhanh.', s: `(2y)²/(${vn(c, 1)} − y)² = K ⇒ 2y/(${vn(c, 1)} − y) = √K ≈ ${vn(sK, 3)} ⇒ y ≈ ${vn(y, 3)} ⇒ n<sub>HI</sub> ≈ <b>${vn(2 * y, 3)} mol</b>.` }, rng, vn(2 * y, 3) + ' mol', [vn(y, 3) + ' mol', vn(2 * c * H / 100, 3) + ' mol', vn(2 * c, 3) + ' mol', vn(2 * y * .9, 3) + ' mol']),
  ];
} });
SC.push({ id: 'Sinh-di truyền', f(rng) {
  const genes = ['A', 'B', 'D']; const p2 = genes.map(() => rng.chance(.55) ? 'het' : 'rec'); if (p2.every(x => x === 'het')) p2[rng.int(0, 2)] = 'rec'; if (p2.every(x => x === 'rec')) p2[0] = 'het';
  const gt = (g, t) => t === 'het' ? g + g.toLowerCase() : g.toLowerCase() + g.toLowerCase(); const P2 = genes.map((g, i) => gt(g, p2[i])).join('');
  const pd = p2.map(t => t === 'het' ? [3, 4] : [1, 2]); const allD = pd.reduce((acc, [n, d]) => [acc[0] * n, acc[1] * d], [1, 1]);
  let ex2 = [0, 1]; const add = (A, B) => red2(A[0] * B[1] + B[0] * A[1], A[1] * B[1]); function red2(n, d) { const g = V.gcd(n, d); return [n / g, d / g]; }
  for (let skip = 0; skip < 3; skip++) { let t = [1, 1]; pd.forEach(([n, d], i) => { t = i === skip ? [t[0] * (d - n), t[1] * d] : [t[0] * n, t[1] * d]; }); ex2 = add(ex2, t); }
  const dist = p2.map(t => t === 'het' ? [1 / 4, 1 / 2, 1 / 4] : [1 / 2, 1 / 2]); let conv = [1]; dist.forEach(dd => { const o = Array(conv.length + dd.length - 1).fill(0); conv.forEach((x, i) => dd.forEach((y, j) => o[i + j] += x * y)); conv = o; });
  const p3 = conv[3] || 0; const den = 2 ** (p2.filter(t => t === 'het').length * 2 + p2.filter(t => t === 'rec').length); const p3n = Math.round(p3 * den);
  const stem = `Ở một loài thực vật, mỗi gen quy định một tính trạng, alen trội là trội hoàn toàn; ba cặp gen A/a, B/b, D/d nằm trên ba cặp nhiễm sắc thể thường khác nhau. Tiến hành phép lai P: AaBbDd × ${P2}. Biết không xảy ra đột biến.`;
  return [
    Q({ topic: 'Sinh học – di truyền', stem, q: 'Ở F₁, tỉ lệ cá thể có kiểu hình trội về cả ba tính trạng là', h: 'Tách riêng từng cặp gen: Aa × Aa cho tỉ lệ trội là bao nhiêu? Aa × aa thì sao? Các cặp phân li độc lập nên nhân xác suất.', s: `Tỉ lệ trội từng cặp: ${pd.map(([n, d]) => n + '/' + d).join(', ')}. Nhân lại: <b>${frT(...allD)}</b>.` }, rng, fr(...allD), [fr(27, 64), fr(allD[0], allD[1] * 2), fr(allD[0] + 1, allD[1]), fr(9, 16), fr(3, 16)]),
    Q({ topic: 'Sinh học – di truyền', stem, q: 'Ở F₁, tỉ lệ cá thể có kiểu hình trội về đúng hai trong ba tính trạng là', h: '"Đúng hai" = có 3 trường hợp, tùy tính trạng nào là lặn. Tính từng trường hợp rồi cộng.', s: `Cộng 3 trường hợp (lặn A, lặn B hoặc lặn D) được <b>${frT(...ex2)}</b>.` }, rng, fr(...ex2), [fr(ex2[0], ex2[1] * 3), fr(27, 64), fr(ex2[0] + 2, ex2[1]), fr(9, 32), fr(allD[0], allD[1])]),
    Q({ topic: 'Sinh học – di truyền', stem, q: 'Ở F₁, tỉ lệ cá thể mang đúng 3 alen trội trong kiểu gen là', h: 'Với mỗi cặp gen, liệt kê xác suất con nhận 0, 1, 2 alen trội. Sau đó "cộng dồn" để tổng số alen trội bằng 3 — giống bài toán tung xúc xắc.', s: `Phân phối số alen trội mỗi cặp rồi tổ hợp lại: P(tổng = 3) = <b>${frT(p3n, den)}</b>.` }, rng, fr(p3n, den), [fr(p3n + 1, den), fr(C(6, 3), 64), fr(p3n, den * 2), fr(Math.max(1, p3n - 2), den), fr(3, 8)]),
  ];
} });
SC.push({ id: 'Sinh-quần thể', f(rng) {
  const qd = rng.pick([10, 20, 25, 50, 100]); const qn = 1; const p = [qd - 1, qd];
  const het = [2 * (qd - 1), qd * qd]; const car = [2, qd + 1]; const child = [1, (qd + 1) ** 2];
  const stem = `Một bệnh di truyền ở người do alen lặn a nằm trên nhiễm sắc thể thường quy định, alen trội A quy định kiểu hình bình thường. Một quần thể người đang ở trạng thái cân bằng di truyền có tỉ lệ người mắc bệnh là 1/${vn(qd * qd, 0)}.`;
  return [
    Q({ topic: 'Sinh học – quần thể', stem, q: 'Tỉ lệ người có kiểu gen dị hợp trong quần thể là', h: 'Cân bằng Hardy–Weinberg: tỉ lệ aa = q². Tìm q, suy ra p, rồi tần số Aa = 2pq.', s: `q² = 1/${qd * qd} ⇒ q = 1/${qd}, p = ${qd - 1}/${qd}. 2pq = <b>${frT(...het)}</b>.` }, rng, fr(...het), [fr(1, qd), fr(qd - 1, qd * qd), fr(2, qd), fr(het[0] + 2, het[1])]),
    Q({ topic: 'Sinh học – quần thể', stem, q: 'Một người bình thường trong quần thể. Xác suất người này mang alen gây bệnh là', h: 'Biết người đó BÌNH THƯỜNG → loại nhóm aa khỏi không gian mẫu. P(Aa | bình thường) = 2pq/(p² + 2pq).', s: `2pq/(p² + 2pq) = 2q/(1 + q) = <b>${frT(...car)}</b>.` }, rng, fr(...car), [fr(...het), fr(2, qd), fr(1, qd + 1), fr(2, qd + 2)]),
    Q({ topic: 'Sinh học – quần thể', stem, q: 'Một cặp vợ chồng đều bình thường, không có quan hệ họ hàng, thuộc quần thể trên. Xác suất họ sinh con đầu lòng mắc bệnh là', h: 'Cần cả bố và mẹ đều là Aa (dùng xác suất có điều kiện ở câu trước), rồi con nhận aa với xác suất 1/4.', s: `(${frT(...car)})² × ¼ = <b>${frT(...child)}</b>.` }, rng, fr(...child), [fr(4, (qd + 1) ** 2), fr(1, qd * qd), fr(1, 4 * qd * qd), fr(1, 2 * (qd + 1) ** 2)]),
  ];
} });

/* ---- lắp phần Tư duy khoa học: 4 câu Logic/PTSL + 2 cụm KH (6 câu) ---- */
V.tdkhPart = function (rng, level) {
  const out = [];
  const lvl = level === 1 ? 2 : 3;
  const kinds = [['order', orderPuzzle], ['group', groupPuzzle], ['line', psLine], ['table', psTable], ['hist', psHist]];
  const [kn, kf] = rng.pick(kinds);
  const lp = tryGen(kf, rng, lvl, 80).slice(0, 4); lp.forEach(q => { q.sec = 'tdkh'; q.sub = kn === 'order' || kn === 'group' ? 'Logic' : 'Phân tích số liệu'; q.grp = 'L-' + kn; q.lv = lvl; polish(q); }); out.push(...lp);
  const physics = SC.filter(s => s.id.startsWith('Lí')), other = SC.filter(s => !s.id.startsWith('Lí'));
  const picks = [rng.pick(physics), rng.pick(other)];
  for (const g of picks) { const qs = tryGen(g.f, rng, lvl, 60); qs.forEach(q => { q.sec = 'tdkh'; q.sub = 'Suy luận khoa học'; q.grp = 'S-' + g.id; q.lv = lvl; polish(q); }); out.push(...qs); }
  return out;
};
V.TDKH = { orderPuzzle, groupPuzzle, psLine, psTable, psHist, SC };
if (typeof module !== 'undefined') module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
