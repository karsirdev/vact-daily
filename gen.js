/* V-ACT daily generator — core helpers + Toán học (Phần 3)
   Mọi đáp án được tính bằng code từ tham số ngẫu nhiên có seed theo ngày. */
(function (root) {
'use strict';
const V = root.VACT || (root.VACT = {});

/* ---------- RNG ---------- */
function xmur(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; }; }
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function RNG(seed) {
  const f = mulberry(xmur(String(seed))());
  const r = {
    f, int: (a, b) => a + Math.floor(f() * (b - a + 1)),
    pick: arr => arr[Math.floor(f() * arr.length)],
    chance: p => f() < p,
    sign: () => (f() < .5 ? -1 : 1),
    shuffle: arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    sample: (arr, k) => r.shuffle(arr).slice(0, k),
    intNZ: (a, b) => { let x; do { x = r.int(a, b); } while (x === 0); return x; },
  };
  return r;
}

/* ---------- number formatting ---------- */
const MI = '−';
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
function red(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; }
function fr(n, d = 1) { [n, d] = red(n, d); const s = n < 0 ? MI : ''; n = Math.abs(n); if (d === 1) return s + n; return s + '<span class="fr"><i>' + n + '</i><i>' + d + '</i></span>'; }
function frS(a, b) { return '<span class="fr"><i>' + a + '</i><i>' + b + '</i></span>'; }
function sys(lines) { return '<span class="sys">' + lines.map(l => '<span>' + l + '</span>').join('') + '</span>'; }
function frT(n, d = 1) { [n, d] = red(n, d); return d === 1 ? String(n) : n + '/' + d; }
function vn(x, dp = 2) {
  const neg = x < 0; x = Math.abs(x);
  let s = x.toFixed(dp); let [i, f] = s.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? MI : '') + i + (f ? ',' + f : '');
}
function num(x) { return x < 0 ? MI + Math.abs(x) : String(x); }
function sqf(n) { let s = 1, t = n; for (let k = 2; k * k <= t; k++) while (t % (k * k) === 0) { t /= k * k; s *= k; } return [s, t]; } // n = s^2 t
/* value = c*sqrt(r)/d ; build from sqrt(p/q) * (kn/kd) */
function surd(p, q = 1, kn = 1, kd = 1) {
  [p, q] = red(p, q); const [s, t] = sqf(p * q); // sqrt(p/q)= s√t / q
  let [c, d] = red(s * kn, q * kd); return { c, r: t, d };
}
function fmtSurd(o, sym = '') {
  const { c, r, d } = o; let top;
  if (r === 1) top = (c === 1 && sym ? '' : String(c)) + sym;
  else top = (c === 1 ? '' : c) + sym + '√' + r;
  return d === 1 ? top : '<span class="fr"><i>' + top + '</i><i>' + d + '</i></span>';
}
function surdVal(o) { return o.c * Math.sqrt(o.r) / o.d; }
function term(c, v, first) { if (c === 0) return ''; const a = Math.abs(c); const body = (v && a === 1) ? v : a + v; return first ? (c < 0 ? MI : '') + body : (c < 0 ? ' ' + MI + ' ' : ' + ') + body; }
function poly(ts) { let o = '', f = true; for (const [c, v] of ts) { if (!c) continue; o += term(c, v, f); f = false; } return o || '0'; }
function C(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
function perms(arr) { if (arr.length <= 1) return [arr.slice()]; const out = []; arr.forEach((x, i) => { const rest = arr.slice(0, i).concat(arr.slice(i + 1)); for (const p of perms(rest)) out.push([x].concat(p)); }); return out; }

/* ---------- polish text: minus signs, < ---------- */
function pol(t) { return typeof t === 'string' ? t.replace(/ < /g, ' &lt; ').replace(/(^|[\s(;{,=\[|±·])-(\d)/g, '$1−$2') : t; }
function polish(q) { ['q', 's', 'h', 'stem'].forEach(k => { if (q[k]) q[k] = pol(q[k]); }); q.o = q.o.map(pol); return q; }
/* ---------- MC builder ---------- */
function mc(rng, correct, wrongs) {
  const seen = new Set([String(correct)]), w = [];
  for (const x of wrongs) { if (x == null || x === '') continue; const k = String(x); if (!seen.has(k)) { seen.add(k); w.push(k); } if (w.length === 3) break; }
  if (w.length < 3) throw new Error('not enough distractors');
  const o = rng.shuffle([String(correct), ...w]); return { o, a: o.indexOf(String(correct)) };
}
function Q(base, rng, correct, wrongs) { const m = mc(rng, correct, wrongs); return Object.assign({}, base, m); }
function tryGen(fn, rng, lv, tries = 40) { let last; for (let i = 0; i < tries; i++) { try { const r = fn(rng, lv); if (r) return Array.isArray(r) ? r : [r]; } catch (e) { last = e; } } throw last || new Error('gen failed'); }
function lin(r) { return r === 0 ? 'x' : '(x ' + (r < 0 ? '+ ' + (-r) : MI + ' ' + r) + ')'; }
const ROM = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

Object.assign(V, { polish, lin, frS, sys, RNG, gcd, red, fr, frT, vn, num, surd, fmtSurd, surdVal, poly, C, perms, mc, Q, tryGen, MI, sqf, ROM });

/* ================= TOÁN HỌC ================= */
const T = { I: [], II: [], III: [], IV: [] };

const sup = s => '<sup>' + s + '</sup>';
const it = s => '<i>' + s + '</i>';

/* ---- Nhóm I ---- */
// I.1 Bất phương trình mũ–log đếm nghiệm nguyên
T.I.push({ id: 'I-mulog', lv: [3], f(rng) {
  const b = rng.pick([2, 3]), k = rng.pick([1, 2, 3]), c = rng.int(1, 5), d = b === 2 ? rng.int(2, 4) : rng.int(1, 3);
  const bk = b ** k, P = b ** d; const sols = [];
  for (let x = -c + 1; x <= P + 10; x++) { const s1 = Math.sign(x * x - k * x), s2 = Math.sign(x + c - P); if (s1 * s2 <= 0) sols.push(x); }
  const n = sols.length; if (n < 3 || n > 40) throw 0;
  const strict = sols.filter(x => Math.sign(x * x - k * x) * Math.sign(x + c - P) < 0).length;
  const left = bk === b ? b + sup('x') : bk + sup('x');
  const q = `Có bao nhiêu số nguyên ${it('x')} thỏa mãn bất phương trình (${b}${sup('x²')} ${MI} ${left})[log<sub>${b}</sub>(${it('x')} + ${c}) ${MI} ${d}] ≤ 0?`;
  return Q({ topic: 'BPT mũ – logarit', q,
    h: `Đừng giải từng thừa số bằng biến đổi phức tạp. Hãy hỏi: ${b}${sup('x²')} ${MI} ${left} cùng dấu với biểu thức đa thức nào? Còn log<sub>${b}</sub>(x + ${c}) ${MI} ${d} cùng dấu với gì? Nhớ điều kiện xác định và đừng bỏ sót các nghiệm làm tích bằng 0.`,
    s: `Điều kiện ${it('x')} > ${MI}${c}. Thừa số thứ nhất cùng dấu với x² ${MI} ${k === 1 ? '' : k}x; thừa số thứ hai cùng dấu với x + ${c} ${MI} ${P}. Lập bảng xét dấu tích ≤ 0 trên miền xác định, các số nguyên thỏa mãn là {${sols.join('; ')}} → có <b>${n}</b> số.` },
    rng, n, [strict, n - 1, n + 1, n + 2, n - 2]);
} });
// I.2 Bất phương trình phân thức đếm nghiệm nguyên trong đoạn
T.I.push({ id: 'I-bptpt', lv: [2], f(rng) {
  const r1 = rng.int(-6, 2), r2 = r1 + rng.int(2, 7); let u; do { u = rng.int(-7, 8); } while (u === r1 || u === r2);
  const K = rng.pick([8, 10, 12]); const s = r1 + r2, p = r1 * r2;
  const sat = (x, strict) => { if (x === u) return false; const v = (x * x - s * x + p) * (x - u); return strict ? v < 0 : v <= 0; };
  let n = 0, ns = 0, nge = 0; for (let x = -K; x <= K; x++) { if (sat(x)) n++; if (sat(x, true)) ns++; if (x !== u && (x * x - s * x + p) * (x - u) >= 0) nge++; }
  const q = `Có bao nhiêu số nguyên ${it('x')} ∈ [${MI}${K}; ${K}] thỏa mãn <span class="nw">(${poly([[1, 'x²'], [-s, 'x'], [p, '']])}) / (${poly([[1, 'x'], [-u, '']])}) ≤ 0</span>?`;
  return Q({ topic: 'Bất phương trình', q,
    h: 'Phân tích tử thành nhân tử, lập bảng xét dấu với ba mốc. Mốc nào làm mẫu bằng 0 thì phải loại; mốc làm tử bằng 0 thì được lấy vì có dấu "=".',
    s: `Tử = (x ${r1 < 0 ? '+ ' + (-r1) : MI + ' ' + r1})(x ${r2 < 0 ? '+ ' + (-r2) : MI + ' ' + r2}), mẫu bằng 0 tại x = ${num(u)}. Xét dấu trên [${MI}${K}; ${K}] và đếm cả hai nghiệm của tử, loại x = ${num(u)}: có <b>${n}</b> số nguyên.` },
    rng, n, [ns, n + 1, nge, n - 1, n + 2]);
} });
// I.3 Quy hoạch tuyến tính
T.I.push({ id: 'I-qhtt', lv: [2, 3], f(rng, lv) {
  const x0 = rng.int(2, 6), y0 = rng.int(2, 6);
  const a1 = rng.int(1, 4), b1 = rng.int(1, 4), a2 = rng.int(1, 4), b2 = rng.int(1, 4);
  if (a1 * b2 === a2 * b1) throw 0;
  const c1 = a1 * x0 + b1 * y0, c2 = a2 * x0 + b2 * y0;
  const L = [[a1, b1, c1], [a2, b2, c2]]; if (lv === 3) { const cap = x0 + rng.int(1, 2); L.push([1, 0, cap]); }
  const p = rng.int(12, 30) / 10, qq = rng.int(12, 30) / 10;
  const lines = L.concat([[1, 0, 0, 'ge'], [0, 1, 0, 'ge']]);
  const feas = (x, y) => x > -1e-9 && y > -1e-9 && L.every(([a, b, c]) => a * x + b * y <= c + 1e-9);
  const V2 = [];
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) { const [a, b, c] = lines[i], [d, e, g] = lines[j]; const det = a * e - b * d; if (Math.abs(det) < 1e-12) continue; const x = (c * e - b * g) / det, y = (a * g - c * d) / det; if (feas(x, y) && !V2.some(v => Math.abs(v[0] - x) < 1e-9 && Math.abs(v[1] - y) < 1e-9)) V2.push([x, y]); }
  if (V2.length < (lv === 3 ? 5 : 4)) throw 0;
  const vals = V2.map(([x, y]) => Math.round((p * x + qq * y) * 100) / 100); const best = Math.max(...vals);
  const others = [...new Set(vals.filter(v => v !== best && v > 0))].sort((a, b) => b - a);
  const fmt = v => vn(v, 2).replace(/,00$/, '').replace(/(,\d)0$/, '$1') + ' triệu đồng';
  const pr = rng.pick([['tấn sản phẩm', 'Máy M', 'Máy N'], ['lô hàng', 'Dây chuyền 1', 'Dây chuyền 2']]);
  const stem = `Một phân xưởng sản xuất hai loại sản phẩm E và F. Mỗi ${pr[0]} E thu lãi ${vn(p, 1)} triệu đồng, mỗi ${pr[0]} F thu lãi ${vn(qq, 1)} triệu đồng. Để làm 1 ${pr[0]} E, ${pr[1]} chạy ${a1} giờ và ${pr[2]} chạy ${a2} giờ; để làm 1 ${pr[0]} F, ${pr[1]} chạy ${b1} giờ và ${pr[2]} chạy ${b2} giờ. Trong một ngày ${pr[1]} chạy tối đa ${c1} giờ, ${pr[2]} chạy tối đa ${c2} giờ${lv === 3 ? `, và kho chỉ nhận tối đa ${L[2][2]} ${pr[0]} E` : ''}. Sản lượng mỗi loại có thể là số thực không âm.`;
  return Q({ topic: 'Quy hoạch tuyến tính', stem, q: 'Tiền lãi lớn nhất phân xưởng có thể thu được trong một ngày là',
    h: 'Gọi x, y là sản lượng E, F. Viết hệ bất phương trình ràng buộc, vẽ miền nghiệm (đa giác), rồi chỉ cần thử hàm lãi tại các ĐỈNH của đa giác.',
    s: `Miền nghiệm có các đỉnh: ${V2.map(([x, y]) => '(' + vn(x, 2).replace(/,00$/, '') + '; ' + vn(y, 2).replace(/,00$/, '') + ')').join(', ')}. Giá trị lãi tại các đỉnh: ${vals.map(v => vn(v, 2)).join('; ')} → lớn nhất là <b>${fmt(best)}</b>.` },
    rng, fmt(best), others.map(fmt).concat([fmt(best + 0.4), fmt(best - 0.6), fmt(best + 1)]));
} });
// I.4 Quả bóng nảy — cấp số nhân
T.I.push({ id: 'I-bong', lv: [2, 3], f(rng, lv) {
  const h = rng.pick([4, 5, 6, 8, 9, 10, 12, 15]); const [qn, qd] = rng.pick([[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5]]);
  const q = qn / qd;
  if (lv === 2) {
    const tot = h * (1 + q) / (1 - q); const f = v => vn(v, 2) + ' m';
    return Q({ topic: 'Cấp số nhân lùi vô hạn', q: `Thả một quả bóng từ độ cao ${h} m. Mỗi lần chạm đất, bóng nảy lên theo phương thẳng đứng một đoạn bằng ${fr(qn, qd)} độ cao trước đó. Tổng quãng đường bóng đi được đến khi dừng hẳn là`,
      h: 'Quãng đường gồm lần rơi đầu tiên cộng với các cặp "lên – xuống" bằng nhau. Các cặp đó lập thành một cấp số nhân lùi vô hạn: số hạng đầu là gì, công bội là gì?',
      s: `S = ${h} + 2·(${h}·${frT(qn, qd)})/(1 − ${frT(qn, qd)}) = ${h}·(1 + q)/(1 − q) ≈ <b>${f(tot)}</b>.` },
      rng, f(tot), [f(h / (1 - q)), f(2 * h / (1 - q)), f(h + 2 * h * q), f(tot - h * q), f(tot + h * q)]);
  }
  const n = rng.int(4, 7); const tot = h + 2 * h * q * (1 - q ** (n - 1)) / (1 - q); const f = v => vn(v, 2) + ' m';
  const wrong1 = h + 2 * h * q * (1 - q ** n) / (1 - q), wrong2 = h * (1 - q ** n) / (1 - q), wrong3 = h + h * q * (1 - q ** (n - 1)) / (1 - q);
  return Q({ topic: 'Cấp số nhân', q: `Thả một quả bóng từ độ cao ${h} m, mỗi lần chạm đất bóng nảy lên bằng ${fr(qn, qd)} độ cao trước đó. Tổng quãng đường bóng đã đi tính từ lúc thả đến thời điểm chạm đất lần thứ ${n} là`,
    h: `Đến lần chạm đất thứ ${n}, bóng đã nảy lên bao nhiêu lần? Mỗi lần nảy đóng góp quãng đường gấp đôi độ cao. Cẩn thận với chỉ số n hay n − 1.`,
    s: `Đến lần chạm thứ ${n}, bóng đã nảy ${n - 1} lần. S = ${h} + 2·${h}·q·(1 − q${sup(n - 1)})/(1 − q) với q = ${frT(qn, qd)} ≈ <b>${f(tot)}</b>.` },
    rng, f(tot), [f(wrong1), f(wrong2), f(wrong3), f(tot + h * q)]);
} });
// I.5 Tổng 1/(u_k u_{k+1}) cấp số cộng
T.I.push({ id: 'I-csc', lv: [2, 3], f(rng, lv) {
  const u1 = rng.int(1, 4), d = rng.int(2, 6);
  if (lv === 2) {
    const N = rng.pick([20, 50, 100]); const SN = N * u1 + N * (N - 1) / 2 * d; const m = rng.pick([19, 24, 49, 29]);
    const um1 = u1 + m * d; const ans = fr(m, u1 * um1);
    return Q({ topic: 'Cấp số cộng', q: `Cho cấp số cộng (u<sub>n</sub>) có u<sub>1</sub> = ${u1} và tổng ${N} số hạng đầu S<sub>${N}</sub> = ${vn(SN, 0)}. Giá trị của M = ${frS(1, 'u<sub>1</sub>u<sub>2</sub>')} + ${frS(1, 'u<sub>2</sub>u<sub>3</sub>')} + … + ${frS(1, `u<sub>${m}</sub>u<sub>${m + 1}</sub>`)} là`,
      h: 'Bước 1: dùng S_N tìm công sai d. Bước 2: tách 1/(u_k·u_{k+1}) thành hiệu hai phân số có chung "d" ở trước để các số hạng triệt tiêu dây chuyền.',
      s: `S<sub>${N}</sub> = ${N}u<sub>1</sub> + ${N * (N - 1) / 2}d ⇒ d = ${d}. Ta có 1/(u<sub>k</sub>u<sub>k+1</sub>) = (1/d)(1/u<sub>k</sub> − 1/u<sub>k+1</sub>) nên M = (1/d)(1/u<sub>1</sub> − 1/u<sub>${m + 1}</sub>) = ${m}/(u<sub>1</sub>·u<sub>${m + 1}</sub>) = ${m}/(${u1}·${um1}) = <b>${frT(m, u1 * um1)}</b>.` },
      rng, ans, [fr(m, u1 * (um1 - d)), fr(m + 1, u1 * um1), fr(m, d * um1), fr(m - 1, u1 * um1), fr(1, d * u1)]);
  }
  const A = 2 * u1 + 4 * d, B = 2 * u1 + 6 * d; // u1+u5, u2+u6
  const ans = fr(1, d * u1);
  return Q({ topic: 'Giới hạn dãy số', q: `Cho cấp số cộng (u<sub>n</sub>) thỏa mãn u<sub>1</sub> + u<sub>5</sub> = ${A} và u<sub>2</sub> + u<sub>6</sub> = ${B}. Đặt S<sub>n</sub> = ${frS(1, 'u<sub>1</sub>u<sub>2</sub>')} + ${frS(1, 'u<sub>2</sub>u<sub>3</sub>')} + … + ${frS(1, 'u<sub>n</sub>u<sub>n+1</sub>')}. Giới hạn lim S<sub>n</sub> bằng`,
    h: 'Trừ hai điều kiện để ra d ngay, rồi tìm u₁. Tách số hạng tổng quát thành hiệu để rút gọn S_n trước khi lấy giới hạn — số hạng nào còn sống sót khi n → ∞?',
    s: `(u<sub>2</sub> + u<sub>6</sub>) − (u<sub>1</sub> + u<sub>5</sub>) = 2d = ${B - A} ⇒ d = ${d}, u<sub>1</sub> = ${u1}. S<sub>n</sub> = (1/d)(1/u<sub>1</sub> − 1/u<sub>n+1</sub>) → 1/(d·u<sub>1</sub>) = <b>${frT(1, d * u1)}</b>.` },
    rng, ans, [fr(1, u1), fr(1, d), fr(2, d * u1), fr(1, d * (u1 + d)), '+∞']);
} });
// I.6 Định lý bắt tay
T.I.push({ id: 'I-battay', lv: [2], f(rng) {
  const n = rng.int(7, 10); const deg = []; for (let i = 0; i < n - 1; i++) deg.push(rng.int(1, 4)); let last = rng.int(1, 4); if ((deg.reduce((a, b) => a + b, 0) + last) % 2) last = last === 4 ? 3 : last + 1;
  const E = (deg.reduce((a, b) => a + b, 0) + last) / 2;
  return Q({ topic: 'Lý thuyết đồ thị', q: `Một phân tử gồm ${n} nguyên tử liên kết với nhau, tổng số liên kết trong phân tử là ${E}. Các nhà khoa học xác định được số liên kết của ${n - 1} nguyên tử đầu tiên lần lượt là ${deg.join(', ')}. Nguyên tử thứ ${n} có bao nhiêu liên kết?`,
    h: 'Mỗi liên kết được "đếm" ở cả hai đầu. Vậy tổng số liên kết của từng nguyên tử liên hệ thế nào với tổng số liên kết của phân tử?',
    s: `Định lý bắt tay: tổng bậc = 2 × số cạnh = ${2 * E}. Bậc nguyên tử thứ ${n} = ${2 * E} − ${deg.reduce((a, b) => a + b, 0)} = <b>${last}</b>.` },
    rng, last, [E - deg.reduce((a, b) => a + b, 0), last + 1, last - 1, last + 2, last + 3].filter(x => x > 0));
} });
// I.7 Cây khung nhỏ nhất
function randGraph(rng, n, m) { const E = []; const key = (a, b) => a < b ? a + '-' + b : b + '-' + a; const S = new Set(); for (let i = 1; i < n; i++) { const j = rng.int(0, i - 1); E.push([j, i]); S.add(key(j, i)); } while (E.length < m) { const a = rng.int(0, n - 1), b = rng.int(0, n - 1); if (a === b || S.has(key(a, b))) continue; S.add(key(a, b)); E.push([Math.min(a, b), Math.max(a, b)]); } return E; }
function kruskal(n, E) { const p = [...Array(n).keys()]; const fd = x => p[x] === x ? x : (p[x] = fd(p[x])); let tot = 0; const used = []; for (const e of E.slice().sort((a, b) => a[2] - b[2])) { const a = fd(e[0]), b = fd(e[1]); if (a !== b) { p[a] = b; tot += e[2]; used.push(e); } } return { tot, used }; }
function matrixTable(n, E, names) { const W = Array.from({ length: n }, () => Array(n).fill(0)); E.forEach(([a, b, w]) => { W[a][b] = W[b][a] = w; }); return '<table class="mx"><tr><th></th>' + names.map(x => '<th>' + x + '</th>').join('') + '</tr>' + W.map((r, i) => '<tr><th>' + names[i] + '</th>' + r.map(v => '<td>' + v + '</td>').join('') + '</tr>').join('') + '</table>'; }
T.I.push({ id: 'I-mst', lv: [2, 3], f(rng, lv) {
  const n = 6, m = lv === 3 ? 10 : 8; const names = ROM.slice(0, n);
  const ws = rng.sample([...Array(40).keys()].map(x => (x + 3) * 10), m);
  const E = randGraph(rng, n, m).map((e, i) => [e[0], e[1], ws[i]]);
  const { tot, used } = kruskal(n, E);
  const s5 = E.map(e => e[2]).sort((a, b) => a - b).slice(0, n - 1).reduce((a, b) => a + b, 0);
  if (s5 === tot) throw 0;
  const unused = E.filter(e => !used.includes(e)).sort((a, b) => a[2] - b[2]);
  const alt = tot - Math.max(...used.map(e => e[2])) + unused[0][2];
  const stem = `Một công ty viễn thông cần kéo cáp ngầm nối ${n} thị trấn ${names.join(', ')}. Bảng sau cho chi phí (triệu đồng) của các tuyến cáp có thể xây dựng giữa hai thị trấn (số 0 nghĩa là không thể xây dựng tuyến đó):` + matrixTable(n, E, names);
  return Q({ topic: 'Cây khung nhỏ nhất', stem, q: 'Chi phí tối thiểu để mọi thị trấn đều được kết nối với nhau (trực tiếp hoặc gián tiếp) là',
    h: 'Đây là bài cây khung nhỏ nhất. Thử thuật toán Kruskal: xếp các tuyến theo chi phí tăng dần, lần lượt chọn — nhưng bỏ qua tuyến nào tạo thành chu trình. Cây khung của 6 đỉnh có đúng bao nhiêu cạnh?',
    s: `Kruskal chọn các cạnh: ${used.map(e => names[e[0]] + names[e[1]] + ' (' + e[2] + ')').join(', ')}. Tổng chi phí = <b>${tot} triệu đồng</b>. (Bẫy: cộng 5 tuyến rẻ nhất = ${s5} nhưng có chu trình.)` },
    rng, tot + ' triệu đồng', [s5 + ' triệu đồng', alt + ' triệu đồng', (tot + 20) + ' triệu đồng', (tot - 10) + ' triệu đồng']);
} });
// I.8 Người du lịch (TSP)
T.I.push({ id: 'I-tsp', lv: [3], f(rng) {
  const names = ['K', 'A', 'B', 'C', 'D']; const n = 5; const E = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) E.push([i, j, rng.int(8, 40)]);
  const W = (a, b) => E.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))[2];
  const tours = perms([1, 2, 3, 4]).map(p => ({ p, L: W(0, p[0]) + W(p[0], p[1]) + W(p[1], p[2]) + W(p[2], p[3]) + W(p[3], 0) }));
  const Ls = [...new Set(tours.map(t => t.L))].sort((a, b) => a - b); const best = Ls[0];
  let cur = 0, vis = [0], nn = 0; while (vis.length < n) { let bj = -1; for (let j = 0; j < n; j++) if (!vis.includes(j) && (bj < 0 || W(cur, j) < W(cur, bj))) bj = j; nn += W(cur, bj); cur = bj; vis.push(bj); } nn += W(cur, 0);
  if (nn === best) throw 0;
  const bt = tours.find(t => t.L === best).p;
  const stem = `Một bưu tá xuất phát từ kho K để giao hàng đến 4 địa điểm A, B, C, D, mỗi địa điểm ghé đúng một lần rồi quay về K. Thời gian di chuyển (phút) giữa hai điểm bất kỳ cho trong bảng (hai chiều như nhau):` + matrixTable(n, E, names);
  return Q({ topic: 'Chu trình Hamilton (TSP)', stem, q: 'Tổng thời gian di chuyển ít nhất để bưu tá hoàn thành công việc là',
    h: 'Với 4 điểm, số chu trình khác nhau (tính cả chiều ngược coi như một) chỉ là 4!/2 = 12. Liệt kê có hệ thống. Cẩn thận: chiến lược "luôn đi tới điểm gần nhất" KHÔNG đảm bảo tối ưu.',
    s: `Duyệt 12 chu trình, ngắn nhất là K → ${bt.map(i => names[i]).join(' → ')} → K với tổng <b>${best} phút</b>. Cách tham lam (láng giềng gần nhất) cho ${nn} phút.` },
    rng, best + ' phút', [nn + ' phút', Ls[1] + ' phút', Ls[2] + ' phút', (best - 3) + ' phút']);
} });
// I.9 Đếm đường đi Hamilton (có hình)
function graphSVG(names, E, pos) { const P = pos || names.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / names.length; return [150 + 105 * Math.cos(a), 125 + 100 * Math.sin(a)]; }); return '<svg class="gsvg" viewBox="0 0 300 250" role="img">' + E.map(([a, b]) => `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join('') + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="15"/><text x="${p[0]}" y="${p[1] + 5}">${names[i]}</text>`).join('') + '</svg>'; }
T.I.push({ id: 'I-hamilton', lv: [3], f(rng) {
  const names = ['A', 'B', 'C', 'D', 'E', 'F']; const E = randGraph(rng, 6, rng.int(8, 10)); const adj = (a, b) => E.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
  const s = 4, t = 5; let cnt = 0; const ex = [];
  for (const p of perms([0, 1, 2, 3])) { const path = [s, ...p, t]; if (path.every((v, i) => i === 0 || adj(path[i - 1], v))) { cnt++; if (ex.length < 6) ex.push(path.map(i => names[i]).join('')); } }
  if (cnt < 1 || cnt > 6) throw 0;
  return Q({ topic: 'Đường đi Hamilton', stem: 'Một khu du lịch gồm 6 địa điểm A, B, C, D, E, F được nối bởi các con đường như sơ đồ (mỗi đoạn thẳng là một con đường hai chiều):' + graphSVG(names, E),
    q: 'Một du khách muốn đi từ E qua tất cả các điểm còn lại, mỗi điểm đúng một lần, và kết thúc tại F. Số cách đi là',
    h: 'Xuất phát từ E, vẽ cây lựa chọn: ở mỗi bước chỉ đi tới điểm kề CHƯA thăm. Nhánh nào kẹt trước khi đủ 6 điểm hoặc không kết thúc ở F thì loại. Điểm có bậc thấp sẽ giúp cắt nhánh nhanh.',
    s: `Liệt kê có hệ thống được các đường: ${ex.join(', ')} → <b>${cnt}</b> cách.` },
    rng, cnt, [cnt + 1, cnt - 1, cnt + 2, 2 * cnt, cnt + 3].filter(x => x >= 0));
} });
// I.10 Hệ phương trình tham số
T.I.push({ id: 'I-hept', lv: [2], f(rng) {
  const e = rng.int(-4, 4), c1 = rng.intNZ(-3, 3), c2 = rng.intNZ(-3, 3), K = 10;
  let n = 0, roots = []; for (let m = -K; m <= K; m++) { if (m * (m + e) - c1 * c2 !== 0) n++; else roots.push(m); }
  const r1 = rng.int(-3, 3), r2 = rng.int(-3, 3);
  const q = `Cho hệ phương trình ${sys([poly([[1, 'mx'], [c1, 'y']]) + ' = ' + num(r1), poly([[c2, 'x']]) + ' + (' + poly([[1, 'm'], [e, '']]) + ')y = ' + num(r2)])} với ${it('m')} là tham số. Có bao nhiêu giá trị nguyên ${it('m')} ∈ [${MI}${K}; ${K}] để hệ có nghiệm duy nhất?`;
  return Q({ topic: 'Hệ phương trình bậc nhất', q,
    h: 'Hệ hai ẩn có nghiệm duy nhất khi và chỉ khi định thức D ≠ 0. Viết D theo m, tìm các m làm D = 0 rồi đếm phần bù trong đoạn.',
    s: `D = m(${poly([[1, 'm'], [e, '']])}) − (${num(c1)})·(${num(c2)}) = ${poly([[1, 'm²'], [e, 'm'], [-c1 * c2, '']])}. ${roots.length ? 'D = 0 tại m ∈ {' + roots.join('; ') + '} (nguyên trong đoạn)' : 'D không có nghiệm nguyên trong đoạn'}. Có 21 giá trị nguyên, loại ${roots.length} → <b>${n}</b>.` },
    rng, n, [21, n - 1, n + 1, 21 - 2 * roots.length || 19, roots.length]);
} });
// I.11 Tham số phương trình bậc hai — hai nghiệm cùng lớn hơn r
T.I.push({ id: 'I-param2', lv: [3], f(rng) {
  const p = rng.int(-3, 3), q = rng.int(-8, 8), r = rng.int(-2, 3), K = 20;
  const f = (m, x) => x * x - 2 * (m + p) * x + m * m + q;
  let n = 0, nNoF = 0, nNoS = 0, nWeak = 0;
  for (let m = -K; m <= K; m++) { const D = (m + p) ** 2 - (m * m + q); const c1 = D > 0, c2 = f(m, r) > 0, c3 = m + p > r; if (c1 && c2 && c3) n++; if (c1 && c3) nNoF++; if (c1 && c2) nNoS++; if (D >= 0 && f(m, r) >= 0 && m + p >= r) nWeak++; }
  if (n < 2 || n > 30) throw 0; if (new Set([n, nNoF, nNoS]).size < 2) throw 0;
  return Q({ topic: 'PT bậc hai chứa tham số', q: `Có bao nhiêu số nguyên ${it('m')} ∈ [${MI}${K}; ${K}] để phương trình x² ${MI} ${p === 0 ? '2mx' : '2(' + poly([[1, 'm'], [p, '']]) + ')x'} + m² ${q < 0 ? MI : '+'} ${Math.abs(q)} = 0 có hai nghiệm phân biệt đều lớn hơn ${num(r)}?`,
    h: `"Hai nghiệm cùng lớn hơn ${num(r)}" cần ĐỦ ba điều kiện: Δ' > 0, f(${num(r)}) > 0 (hệ số a > 0), và tổng hai nghiệm chia đôi > ${num(r)}. Thiếu điều kiện nào cũng dính bẫy.`,
    s: `Δ' = ${poly([[2 * p, 'm'], [p * p - q, '']])} > 0; f(${num(r)}) = ${poly([[1, 'm²'], [-2 * r, 'm'], [r * r - 2 * p * r + q, '']])} > 0; S/2 = m ${p < 0 ? MI + ' ' + (-p) : '+ ' + p} > ${num(r)}. Giao ba điều kiện với m nguyên trong [${MI}${K}; ${K}] được <b>${n}</b> giá trị.` },
    rng, n, [nNoF, nNoS, nWeak, n + 1, n - 1]);
} });
// I.12 Gửi tiết kiệm hàng tháng
T.I.push({ id: 'I-tietkiem', lv: [2, 3], f(rng) {
  const Tm = rng.pick([300, 400, 500, 600, 800]) * 1e6, r = rng.pick([0.5, 0.6, 0.65, 0.7, 0.8]) / 100, years = rng.int(2, 4), n = years * 12;
  const g = (1 + r) ** n - 1; const Mstart = Tm * r / ((1 + r) * g), Mend = Tm * r / g, simple = Tm / (n + r * n * (n + 1) / 2);
  const f = v => vn(Math.round(v / 1000) * 1000, 0) + ' đồng';
  return Q({ topic: 'Lãi kép – gửi góp', q: `Anh Hùng muốn sau ${years} năm có ${vn(Tm / 1e6, 0)} triệu đồng. Lãi suất ${vn(r * 100, 2).replace(/0$/, '')}%/tháng, lãi hàng tháng được nhập vào vốn. Anh gửi vào ngân hàng một số tiền như nhau vào ĐẦU mỗi tháng. Số tiền mỗi tháng anh phải gửi gần nhất với`,
    h: 'Khoản gửi tháng thứ nhất "nằm" trong ngân hàng bao nhiêu kỳ lãi? Khoản cuối cùng thì sao? Tổng cuối kỳ là một cấp số nhân. Chú ý: gửi đầu tháng khác gửi cuối tháng ở một thừa số (1 + r).',
    s: `Gửi đầu tháng: T = M(1 + r)[(1 + r)${sup('n')} − 1]/r với n = ${n} ⇒ M = T·r / {(1 + r)[(1 + r)${sup('n')} − 1]} ≈ <b>${f(Mstart)}</b>.` },
    rng, f(Mstart), [f(Mend), f(simple), f(Tm / n), f(Mstart * 1.02)]);
} });

/* ---- Nhóm II ---- */
// II.1 Tiệm cận
T.II.push({ id: 'II-tiemcan', lv: [2, 3], f(rng, lv) {
  if (lv === 2) {
    const d1 = rng.int(-4, 4), d2 = rng.chance(.25) ? d1 : rng.int(-4, 4); let n1 = rng.chance(.6) ? rng.pick([d1, d2]) : rng.int(-5, 5), n2 = rng.int(-5, 5);
    const k = rng.pick([1, 2, 3]);
    const den = [d1, d2], numr = [n1, n2]; const roots = [...new Set(den)];
    let va = 0; for (const r of roots) { const md = den.filter(x => x === r).length, mn = numr.filter(x => x === r).length; if (md > mn) va++; }
    const ans = va + 1; if (numr.filter(x => den.includes(x)).length === 0 && rng.chance(.5)) throw 0; if ([...numr].sort().join() === [...den].sort().join()) throw 0;
    const N = poly([[k, 'x²'], [-k * (n1 + n2), 'x'], [k * n1 * n2, '']]), D = poly([[1, 'x²'], [-(d1 + d2), 'x'], [d1 * d2, '']]);
    return Q({ topic: 'Tiệm cận đồ thị', q: `Đồ thị hàm số ${it('y')} = <span class="nw">(${N}) / (${D})</span> có bao nhiêu đường tiệm cận (đứng và ngang)?`,
      h: 'Phân tích tử và mẫu thành nhân tử TRƯỚC khi kết luận. Nghiệm của mẫu chỉ cho tiệm cận đứng nếu sau khi rút gọn nó vẫn làm mẫu bằng 0. Tiệm cận ngang xét bậc tử – mẫu.',
      s: `Tử = ${k === 1 ? '' : k}${lin(n1)}${lin(n2)}, mẫu = ${lin(d1)}${lin(d2)}. Sau rút gọn còn ${va} tiệm cận đứng; bậc tử = bậc mẫu nên có 1 tiệm cận ngang y = ${k}. Tổng: <b>${ans}</b>.` },
      rng, ans, [roots.length + 1, ans + 1, ans - 1, ans + 2, 0, 1, 2, 3, 4].filter(x => x >= 0));
  }
  const p = rng.int(-2, 5), q = rng.int(1, 3); const r1 = rng.int(-4, 6); let r2; do { r2 = rng.int(-4, 7); } while (r2 === r1);
  if (r1 === -p || r2 === -p) throw 0; const canc = q * q - p;
  const isVA = r => r > -p && r !== canc; const va = [r1, r2].filter(isVA).length; const ans = va + 1;
  if (![r1, r2].some(r => r === canc || r < -p)) throw 0;
  const D = poly([[1, 'x²'], [-(r1 + r2), 'x'], [r1 * r2, '']]);
  return Q({ topic: 'Tiệm cận (chứa căn)', q: `Đồ thị hàm số ${it('y')} = <span class="nw">(√(${poly([[1, 'x'], [p, '']])}) ${MI} ${q}) / (${D})</span> có bao nhiêu đường tiệm cận?`,
    h: 'Ba câu hỏi phải tự đặt: (1) Tập xác định có chứa nghiệm của mẫu không? (2) Nghiệm nào của mẫu cũng làm tử bằng 0 — có triệt tiêu không? (3) Khi x → +∞ (và x → −∞ có xét được không?) hàm tiến về đâu?',
    s: `TXĐ: x ≥ ${num(-p)}, x ≠ ${r1}, x ≠ ${r2}. Tử bằng 0 tại x = ${canc} (nhân liên hợp để rút gọn). Nghiệm mẫu ${r1}: ${isVA(r1) ? 'là TCĐ' : (r1 < -p ? 'ngoài TXĐ' : 'bị triệt tiêu')}; nghiệm ${r2}: ${isVA(r2) ? 'là TCĐ' : (r2 < -p ? 'ngoài TXĐ' : 'bị triệt tiêu')}. Khi x → +∞, y → 0 nên có TCN y = 0 (không xét được x → −∞). Tổng: <b>${ans}</b>.` },
    rng, ans, [3, ans + 1, ans - 1, 2, 1, 4].filter(x => x >= 0));
} });
// II.2 Đơn điệu có tham số
T.II.push({ id: 'II-dondieu', lv: [2, 3], f(rng, lv) {
  if (lv === 2) {
    const a = rng.int(-2, 3), b = rng.int(-2, 4), K = 20; const v = b < a ? 3 * a * a : -3 * b * b + 6 * a * b; const lo = Math.ceil(v);
    const n = Math.max(0, K - Math.max(lo, -K) + 1); if (n === 0 || n > 41) throw 0;
    return Q({ topic: 'Tính đơn điệu', q: `Có bao nhiêu số nguyên ${it('m')} ∈ [${MI}${K}; ${K}] để hàm số y = ${poly([[1, 'x³'], [-3 * a, 'x²']])} + mx + 1 đồng biến trên khoảng (${num(b)}; +∞)?`,
      h: 'y′ ≥ 0 trên khoảng ⇔ m ≥ một hàm của x với mọi x trong khoảng. Cô lập m, rồi tìm GTLN (hoặc cận trên) của hàm còn lại trên khoảng (b; +∞) — đỉnh parabol có nằm trong khoảng không?',
      s: `y′ = ${poly([[3, 'x²'], [-6 * a, 'x']])} + m ≥ 0 ∀x > ${num(b)} ⇔ m ≥ g(x) = ${poly([[-3, 'x²'], [6 * a, 'x']])}. Trên (${num(b)}; +∞), sup g = ${num(v)} ⇒ m ≥ ${num(v)}. Số nguyên m ∈ [${num(Math.max(lo, -K))}; ${K}]: <b>${n}</b>.` },
      rng, n, [n - 1, n + 1, K - Math.max(lo + 1, -K) + 1 === n ? n + 2 : K - Math.max(lo + 1, -K) + 1, 2 * K + 1 - n, n + 3].filter(x => x >= 0));
  }
  const k = rng.int(2, 6), a = rng.int(-k + 2, k - 1); const ok = m => m * m - k * k < 0 && m <= -a;
  let n = 0, n2 = 0, n3 = 0, n4 = 0; for (let m = -20; m <= 20; m++) { if (ok(m)) n++; if (m * m - k * k <= 0 && m <= -a) n2++; if (m * m - k * k < 0) n3++; if (m * m - k * k < 0 && m < -a) n4++; }
  if (n < 1) throw 0;
  return Q({ topic: 'Tính đơn điệu (hàm 1/1)', q: `Có bao nhiêu giá trị nguyên ${it('m')} để hàm số y = (mx + ${k * k}) / (x + m) nghịch biến trên khoảng (${MI}∞; ${num(a)})?`,
    h: 'Với hàm bậc nhất/bậc nhất cần hai ý: dấu của y′ (tử của đạo hàm phải âm thật sự — vì sao không được "≤"?) và điểm x = −m không được nằm trong khoảng đang xét.',
    s: `y′ = (m² − ${k * k})/(x + m)². Cần m² − ${k * k} < 0 ⇔ ${MI}${k} < m < ${k}; và ${MI}m ∉ (${MI}∞; ${num(a)}) ⇔ ${MI}m ≥ ${num(a)} ⇔ m ≤ ${num(-a)}. Số nguyên thỏa: <b>${n}</b>.` },
    rng, n, [n2, n3, n4, n + 1, n - 1].filter(x => x >= 0));
} });
// II.3 Diện tích giữa parabol và đường thẳng
T.II.push({ id: 'II-dientich', lv: [2, 3], f(rng, lv) {
  const a = lv === 2 ? 1 : rng.pick([-2, 2, 3, -1]); const r1 = rng.int(-3, 2), r2 = r1 + rng.int(2, 4); const p = rng.int(-3, 3), q = rng.int(-4, 4);
  const b = p - a * (r1 + r2), c = q + a * r1 * r2; const L = r2 - r1; const [An, Ad] = red(Math.abs(a) * L ** 3, 6);
  return Q({ topic: 'Ứng dụng tích phân', q: `Diện tích hình phẳng giới hạn bởi parabol y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])} và đường thẳng y = ${poly([[p, 'x'], [q, '']])} bằng`,
    h: 'Tìm hoành độ giao điểm trước. Mẹo kiểm tra nhanh: diện tích giữa parabol hệ số a và đường thẳng cắt nó tại x₁, x₂ là |a|(x₂ − x₁)³/6 — nhưng hãy tự chứng minh bằng tích phân một lần.',
    s: `Phương trình hoành độ: ${poly([[a, 'x²'], [b - p, 'x'], [c - q, '']])} = 0 ⇔ x = ${r1} hoặc x = ${r2}. S = ∫|${a === 1 ? '' : a}(x − ${r1})(x − ${r2})|dx = |a|(x₂ − x₁)³/6 = <b>${frT(An, Ad)}</b>.`.replace(/x − -/g, 'x + ') },
    rng, fr(An, Ad), [fr(Math.abs(a) * L ** 3, 3), fr(Math.abs(a) * L ** 3, 2), fr(L ** 3, 6 * (Math.abs(a) === 1 ? 2 : 1)), fr(Math.abs(a) * L ** 2, 2), fr(An + Ad, Ad)]);
} });
// II.4 Cực trị hàm hợp
T.II.push({ id: 'II-cuctri', lv: [3], f(rng) {
  const rs = rng.sample([-3, -2, -1, 0, 1, 2, 3, 4], 3).sort((x, y) => x - y); const es = rs.map(() => rng.pick([1, 1, 2]));
  const fp = u => rs.reduce((acc, r, i) => acc * (u - r) ** es[i], 1); const k = rng.int(-1, 2);
  const g = x => (2 * x - 2 * k) * fp(x * x - 2 * k * x);
  let cps = [k]; rs.forEach(r => { const D = k * k + r; if (D > 1e-12) { cps.push(k + Math.sqrt(D), k - Math.sqrt(D)); } });
  cps = cps.sort((x, y) => x - y).filter((x, i, A) => i === 0 || Math.abs(x - A[i - 1]) > 1e-7);
  const tests = [cps[0] - 1].concat(cps.slice(1).map((x, i) => (x + cps[i]) / 2)).concat([cps[cps.length - 1] + 1]);
  const sg = tests.map(x => Math.sign(g(x))); let n = 0; for (let i = 1; i < sg.length; i++) if (sg[i] !== sg[i - 1]) n++;
  const fpStr = rs.map((r, i) => '(x ' + (r <= 0 ? '+ ' + (-r) : MI + ' ' + r) + ')' + (es[i] === 2 ? '²' : '')).join('').replace(/\(x \+ 0\)/, 'x');
  const naive = es.filter(e => e === 1).length;
  return Q({ topic: 'Cực trị hàm hợp', q: `Cho hàm số f(x) có đạo hàm f′(x) = ${fpStr} với mọi x ∈ ℝ. Số điểm cực trị của hàm số g(x) = f(${poly([[1, 'x²'], [-2 * k, 'x']])}) là`,
    h: 'g′(x) = u′(x)·f′(u(x)). Liệt kê nghiệm của u′ và của từng phương trình u(x) = nghiệm của f′. Chỉ những điểm mà g′ ĐỔI DẤU mới là cực trị — nghiệm bội chẵn và nghiệm trùng nhau cần soi kỹ.',
    s: `g′(x) = (2x ${k === 0 ? '' : MI + ' ' + 2 * k})·f′(${poly([[1, 'x²'], [-2 * k, 'x']])}). Các điểm tới hạn: x ≈ ${cps.map(x => vn(x, 2)).join('; ')}. Xét dấu g′ qua từng điểm, g′ đổi dấu <b>${n}</b> lần.`.replace('(2x )', '2x') },
    rng, n, [cps.length, naive, n + 1, n - 1, n + 2].filter(x => x >= 0));
} });
// II.5 Giới hạn – mô hình lợi nhuận
T.II.push({ id: 'II-gioihan', lv: [2], f(rng) {
  const b = rng.int(-6, 6), d = rng.int(-6, 6), c = rng.int(2, 9), e = rng.int(2, 9); if (b === d) throw 0;
  const L = [b - d, 2]; const ans = fr(...L);
  return Q({ topic: 'Giới hạn hàm số', q: `Lợi nhuận (tỉ đồng) của một công ty theo thời gian ${it('x')} (năm) được mô hình hóa bởi f(x) = √(${poly([[1, 'x²'], [b, 'x'], [c, '']])}) ${MI} √(${poly([[1, 'x²'], [d, 'x'], [e, '']])}). Khi ${it('x')} → +∞, lợi nhuận của công ty tiến về`,
    h: 'Dạng ∞ − ∞: nhân và chia cho biểu thức liên hợp. Sau đó chia cả tử và mẫu cho x (x > 0) — bậc cao nhất của tử và mẫu đều là 1.',
    s: `f(x) = [${poly([[b - d, 'x'], [c - e, '']])}] / [√(…) + √(…)] → ${fr(b - d, 2)} khi chia tử và mẫu cho x. Đáp số: <b>${fr(...L)} tỉ đồng</b>.` },
    rng, ans + ' tỉ đồng', [fr(b - d) + ' tỉ đồng', fr(d - b, 2) + ' tỉ đồng', '0 tỉ đồng', fr(b + d, 2) + ' tỉ đồng']);
} });
// II.6 Tiếp tuyến – diện tích tam giác
T.II.push({ id: 'II-tieptuyen', lv: [3], f(rng) {
  const a = rng.pick([1, -1]), b = rng.int(-3, 3), c = rng.int(-3, 3), x0 = rng.intNZ(-2, 2);
  const f = x => a * x ** 3 + b * x + c, fp = x => 3 * a * x * x + b; const k = fp(x0), y0 = f(x0); if (k === 0) throw 0;
  const bint = y0 - k * x0; if (bint === 0) throw 0; // y = kx + bint
  const [An, Ad] = red(bint * bint, 2 * Math.abs(k));
  return Q({ topic: 'Tiếp tuyến', q: `Tiếp tuyến của đồ thị hàm số y = ${poly([[a, 'x³'], [b, 'x'], [c, '']])} tại điểm có hoành độ x = ${num(x0)} cắt hai trục tọa độ tại A và B. Diện tích tam giác OAB bằng`,
    h: 'Viết phương trình tiếp tuyến y = f′(x₀)(x − x₀) + f(x₀), tìm giao với Ox (cho y = 0) và Oy (cho x = 0). Diện tích tam giác vuông tại O nhớ lấy giá trị tuyệt đối và chia 2.',
    s: `f′(${num(x0)}) = ${num(k)}, f(${num(x0)}) = ${num(y0)} ⇒ tiếp tuyến y = ${poly([[k, 'x'], [bint, '']])}. Giao Oy: (0; ${num(bint)}); giao Ox: (${frT(-bint, k)}; 0). S = ½·|${num(bint)}|·|${frT(-bint, k)}| = <b>${frT(An, Ad)}</b>.` },
    rng, fr(An, Ad), [fr(bint * bint, Math.abs(k)), fr(Math.abs(bint * bint), 4 * Math.abs(k)), fr(Math.abs(bint * y0) || 7, 2), fr(An + Ad, Ad), fr(An, Ad + 1)]);
} });
// II.7 Hộp không nắp
T.II.push({ id: 'II-hop', lv: [2], f(rng) {
  const a = rng.pick([18, 24, 30, 36, 42, 48, 60]); const V = 2 * a ** 3 / 27, V4 = (a / 4) * (a / 2) ** 2, Vb = a ** 3 / 27, V3 = (a / 3) * (a / 3) ** 2;
  const f = v => vn(v, 0) + ' cm³';
  return Q({ topic: 'GTLN – bài toán thực tế', q: `Từ một tấm bìa hình vuông cạnh ${a} cm, người ta cắt bỏ ở bốn góc bốn hình vuông bằng nhau cạnh x cm rồi gấp lại thành một chiếc hộp không nắp. Thể tích lớn nhất của chiếc hộp là`,
    h: 'Lập hàm V(x) với điều kiện 0 < x < a/2. Tìm điểm làm V′ = 0 nằm trong khoảng — có hai nghiệm, chọn nghiệm nào?',
    s: `V(x) = x(${a} − 2x)². V′ = (${a} − 2x)(${a} − 6x) = 0 ⇒ x = ${a / 6} (nhận). V<sub>max</sub> = ${a / 6}·${a - a / 3}² = <b>${f(V)}</b>.` },
    rng, f(V), [f(V4), f(Vb), f(V3), f(V * 2)]);
} });

/* ---- Nhóm III ---- */
T.III.push({ id: 'III-bayes', lv: [3], f(rng) {
  const a = rng.int(6, 12), b = rng.int(2, 5), c = rng.int(8, 15), d = rng.int(2, 6);
  const [n, dd] = red(d * (a + b), b * (c + d) + d * (a + b));
  return Q({ topic: 'Xác suất có điều kiện (Bayes)', stem: `Một nhà máy có hai lô hàng cần kiểm tra. Lô A có ${a + b} sản phẩm, trong đó ${a} sản phẩm tốt và ${b} sản phẩm lỗi. Lô B có ${c + d} sản phẩm, trong đó ${c} sản phẩm tốt và ${d} sản phẩm lỗi.`,
    q: 'Chọn ngẫu nhiên một lô (khả năng như nhau), rồi từ lô đó chọn ngẫu nhiên 1 sản phẩm. Biết sản phẩm được chọn là sản phẩm lỗi. Xác suất để lô được chọn là lô B bằng',
    h: 'Đây là xác suất "ngược" — biết kết quả, hỏi nguyên nhân. Dùng công thức xác suất toàn phần cho mẫu số, công thức Bayes cho cả phân số. Đừng gộp hai lô lại thành một hộp!',
    s: `P(lỗi) = ½·${b}/${a + b} + ½·${d}/${c + d}. P(B | lỗi) = [½·${d}/${c + d}] / P(lỗi) = <b>${frT(n, dd)}</b>.` },
    rng, fr(n, dd), [fr(d, b + d), fr(d, c + d), fr(b * (c + d), b * (c + d) + d * (a + b)), fr(d, 2 * (c + d)), fr(1, 2)]);
} });
T.III.push({ id: 'III-cond', lv: [3], f(rng) {
  const r = rng.int(4, 7), b = rng.int(3, 6), N = r + b; const k = rng.pick([2, 1]);
  const num1 = C(r, k) * C(b, 3 - k), den = C(N, 3) - C(b, 3); const [n, d] = red(num1, den);
  return Q({ topic: 'Xác suất có điều kiện', q: `Một hộp có ${r} viên bi đỏ và ${b} viên bi xanh. Lấy ngẫu nhiên đồng thời 3 viên. Biết rằng trong 3 viên lấy ra có ít nhất một viên đỏ, xác suất để có đúng ${k} viên đỏ là`,
    h: 'Thông tin "biết rằng…" thu hẹp không gian mẫu. Không gian mẫu mới có bao nhiêu phần tử? Cách nhanh nhất đếm "ít nhất một đỏ" là đếm phần bù.',
    s: `Số cách có ít nhất 1 đỏ = C(${N},3) − C(${b},3) = ${den}. Số cách có đúng ${k} đỏ = C(${r},${k})·C(${b},${3 - k}) = ${num1}. Xác suất = <b>${frT(n, d)}</b>.` },
    rng, fr(n, d), [fr(num1, C(N, 3)), fr(num1, C(N, 3) - C(b, 3) + 1), fr(C(r, k), den), fr(num1, C(r, 3) + C(r, 2) * b)]);
} });
T.III.push({ id: 'III-chia3', lv: [2, 3], f(rng, lv) {
  const n = rng.int(10, 20), m = lv === 3 ? 4 : 3; let good = 0, tot = 0;
  const rec = (start, k, s) => { if (k === 0) { tot++; if (s % 3 === 0) good++; return; } for (let x = start; x <= n; x++) rec(x + 1, k - 1, s + x); }; rec(1, m, 0);
  const [a, b] = red(good, tot);
  return Q({ topic: 'Tổ hợp – xác suất', q: `Chọn ngẫu nhiên ${m} số khác nhau từ tập {1; 2; 3; …; ${n}}. Xác suất để tổng các số được chọn chia hết cho 3 là`,
    h: 'Chia các số thành 3 nhóm theo số dư khi chia cho 3 và đếm mỗi nhóm có bao nhiêu số. Tổng chia hết cho 3 khi bộ số dư rơi vào những kiểu nào?',
    s: `Đếm theo bộ số dư (mod 3) được ${good} bộ thỏa mãn trên tổng C(${n},${m}) = ${tot} ⇒ P = <b>${frT(a, b)}</b>.` },
    rng, fr(a, b), [fr(1, 3), fr(good + 1, tot), fr(good, tot + C(n, m - 1)), fr(good - 1, tot), fr(a + 1, b)]);
} });
T.III.push({ id: 'III-xepcho', lv: [3], f(rng) {
  const labels = ['A', 'A', 'A', 'B', 'B', 'C']; const kind = rng.int(0, 2); let good = 0, tot = 0;
  for (const p of perms([0, 1, 2, 3, 4, 5])) { const s = p.map(i => labels[i]); tot++;
    if (kind === 0) { if (s.every((x, i) => i === 0 || !(x === 'A' && s[i - 1] === 'A'))) good++; }
    else if (kind === 1) { const ci = s.indexOf('C'); const nb = [s[ci - 1], s[ci + 1]].filter(Boolean); if (nb.every(x => x === 'B')) good++; }
    else { if ((s[0] === 'A' && s[5] === 'A')) good++; } }
  const [a, b] = red(good, tot); const desc = ['không có hai học sinh lớp A nào ngồi cạnh nhau', 'học sinh lớp C chỉ ngồi cạnh học sinh lớp B', 'hai đầu dãy ghế đều là học sinh lớp A'][kind];
  return Q({ topic: 'Tổ hợp – xác suất', q: `Có 6 ghế xếp thành hàng ngang. Xếp ngẫu nhiên 6 học sinh gồm 3 học sinh lớp A, 2 học sinh lớp B và 1 học sinh lớp C ngồi vào hàng ghế, mỗi ghế đúng một học sinh. Xác suất để ${desc} là`,
    h: ['Kỹ thuật "vách ngăn": xếp các bạn không phải lớp A trước, rồi chèn các bạn lớp A vào các khe trống.', 'Chia trường hợp theo vị trí của bạn lớp C: ở đầu dãy (1 hàng xóm) hay ở giữa (2 hàng xóm).', 'Chọn ai ngồi hai đầu trước (có thứ tự), phần còn lại xếp tự do.'][kind] + ' Không gian mẫu là 6!.',
    s: `Số cách thuận lợi = ${good}, không gian mẫu = 720 ⇒ P = <b>${frT(a, b)}</b>.` },
    rng, fr(a, b), [fr(good, 360), fr(a, b + 1), fr(good + 24, tot), fr(1, 5), fr(1, 4), fr(2, 15)]);
} });

/* ---- Nhóm IV ---- */
T.IV.push({ id: 'IV-tamgiac', lv: [2, 3], f(rng, lv) {
  const b = rng.int(2, 8), c = rng.int(2, 8);
  if (lv === 2) {
    const A = rng.pick([60, 120]); const a2 = b * b + c * c - (A === 60 ? b * c : -b * c); const s = surd(a2, 1);
    const w1 = surd(b * b + c * c + (A === 60 ? b * c : -b * c), 1), w2 = surd(b * b + c * c, 1), w3 = surd(Math.abs(b * b + c * c - 2 * b * c) || 3, 1);
    return Q({ topic: 'Giải tam giác', q: `Cho tam giác ABC có AB = ${c}, AC = ${b} và góc BAC = ${A}°. Độ dài cạnh BC bằng`,
      h: 'Định lí côsin. Cẩn thận dấu của cos 120°.', s: `BC² = ${b}² + ${c}² − 2·${b}·${c}·cos ${A}° = ${a2} ⇒ BC = <b>${fmtSurd(s)}</b>.` },
      rng, fmtSurd(s), [fmtSurd(w1), fmtSurd(w2), fmtSurd(w3), fmtSurd(surd(a2 + 1, 1))]);
  }
  let a; do { a = rng.int(2, 9); } while (!(a < b + c && b < a + c && c < a + b));
  const ma2 = [2 * b * b + 2 * c * c - a * a, 4]; // m_a^2
  const AG = surd(ma2[0], ma2[1], 2, 3), MA = surd(ma2[0], ma2[1]);
  return Q({ topic: 'Hệ thức lượng – trung tuyến', q: `Cho tam giác ABC có BC = ${a}, CA = ${b}, AB = ${c}. Gọi G là trọng tâm tam giác ABC. Độ dài đoạn AG bằng`,
    h: 'AG bằng bao nhiêu phần đường trung tuyến kẻ từ A? Công thức độ dài trung tuyến: m_a² = (2b² + 2c² − a²)/4.',
    s: `m<sub>a</sub>² = (2·${b}² + 2·${c}² − ${a}²)/4 = ${frT(...ma2)} ⇒ AG = ⅔·m<sub>a</sub> = <b>${fmtSurd(AG)}</b>.` },
    rng, fmtSurd(AG), [fmtSurd(MA), fmtSurd(surd(ma2[0], ma2[1], 1, 3)), fmtSurd(surd(2 * a * a + 2 * c * c - b * b > 0 ? 2 * a * a + 2 * c * c - b * b : 7, 4, 2, 3)), fmtSurd(surd(ma2[0] + 4, 4, 2, 3))]);
} });
T.IV.push({ id: 'IV-matphang', lv: [2], f(rng) {
  const [a, b, c, N] = rng.pick([[1, 2, 2, 3], [2, 1, -2, 3], [2, -3, 6, 7], [1, -4, 8, 9], [4, 4, -7, 9], [2, -2, 1, 3]]);
  const d = rng.int(-9, 9), y0 = rng.int(-4, 4), z0 = rng.int(-4, 4), k = rng.int(1, 3);
  const base = b * y0 + c * z0 + d; // |a t + base| = kN ⇒ t = (±kN - base)/a ; sum = -2base/a
  const sum = [-2 * base, a];
  return Q({ topic: 'Oxyz – khoảng cách', q: `Trong không gian Oxyz, cho mặt phẳng (P): ${poly([[a, 'x'], [b, 'y'], [c, 'z'], [d, '']])} = 0 và điểm A(t; ${num(y0)}; ${num(z0)}). Tổng tất cả các giá trị của t để khoảng cách từ A đến (P) bằng ${k} là`,
    h: 'Viết công thức khoảng cách, được phương trình chứa trị tuyệt đối |at + hằng số| = k·√(a² + b² + c²). Phương trình này có mấy nghiệm? Tổng của chúng có thể tính nhanh không cần giải từng cái.',
    s: `d(A,(P)) = |${poly([[a, 't'], [base, '']])}|/${N} = ${k} ⇔ ${poly([[a, 't'], [base, '']])} = ±${k * N}. Tổng hai nghiệm t₁ + t₂ = ${MI}2·(${num(base)})/${num(a)} = <b>${fr(...sum)}</b>.` },
    rng, fr(...sum), [fr(-base, a), fr(2 * base, a), fr(2 * k * N - 2 * base, a), fr(-2 * base + 1, a), fr(k * N - base, a)]);
} });
T.IV.push({ id: 'IV-cheonhau', lv: [3], f(rng) {
  const A = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)], B = [rng.int(-2, 3), rng.int(-2, 3), rng.int(-2, 3)];
  const u = [rng.intNZ(-2, 2), rng.int(-2, 2), rng.int(-2, 2)], v = [rng.int(-2, 2), rng.intNZ(-2, 2), rng.int(-2, 2)];
  const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const w2 = w[0] ** 2 + w[1] ** 2 + w[2] ** 2; if (!w2) throw 0;
  const AB = B.map((x, i) => x - A[i]); const dot = Math.abs(w[0] * AB[0] + w[1] * AB[1] + w[2] * AB[2]); if (!dot) throw 0;
  const D = surd(dot * dot, w2); const u2 = u.reduce((s, x) => s + x * x, 0);
  const ln = (P, dv, t) => `x = ${poly([[P[0], ''], [dv[0], t]])}; y = ${poly([[P[1], ''], [dv[1], t]])}; z = ${poly([[P[2], ''], [dv[2], t]])}`;
  return Q({ topic: 'Oxyz – hai đường chéo nhau', q: `Trong không gian Oxyz, khoảng cách giữa hai đường thẳng d₁: {${ln(A, u, 't')}} và d₂: {${ln(B, v, 's')}} bằng`,
    h: 'Lấy một điểm trên mỗi đường, tính tích có hướng hai vectơ chỉ phương. Khoảng cách = |[u, v]·AB| / |[u, v]|. Nhớ kiểm tra [u, v] ≠ 0.',
    s: `[u, v] = (${w.join('; ')}), AB = (${AB.join('; ')}). d = |[u, v]·AB|/|[u, v]| = ${dot}/√${w2} = <b>${fmtSurd(D)}</b>.` },
    rng, fmtSurd(D), [fmtSurd(surd(dot * dot, u2)), fmtSurd(surd(dot, w2)), fmtSurd(surd(dot * dot, w2, 2, 1)), fmtSurd(surd(AB.reduce((s, x) => s + x * x, 0) || 3, 1)), fmtSurd(surd(dot * dot, w2 + 1))]);
} });
T.IV.push({ id: 'IV-chop', lv: [2, 3], f(rng, lv) {
  const m = rng.pick([1, 2]); const ang = rng.pick([[30, 1, 3], [45, 1, 1], [60, 3, 1]]); // tan^2 = n/d
  const [_, tn, td] = ang; // h^2 = (1+m^2) a^2 tn/td
  const base = m === 1 ? 'ABCD là hình vuông cạnh a' : 'ABCD là hình chữ nhật với AB = a, AD = 2a';
  if (lv === 2) { // thể tích = (1/3)·m a^2 · h ; h = a·sqrt((1+m^2)tn/td)
    const Vs = surd((1 + m * m) * tn, td, m, 3); const s = fmtSurd(Vs, 'a³');
    const w = [fmtSurd(surd((1 + m * m) * tn, td, m, 1), 'a³'), fmtSurd(surd((1 + m * m) * td, tn, m, 3), 'a³'), fmtSurd(surd(tn, td, m, 3), 'a³'), fmtSurd(surd((1 + m * m) * tn, td, m, 6), 'a³')];
    return Q({ topic: 'Thể tích khối chóp', q: `Cho hình chóp S.ABCD có đáy ${base}, SA vuông góc với mặt đáy và góc giữa SC với mặt đáy bằng ${ang[0]}°. Thể tích khối chóp S.ABCD bằng`,
      h: 'Góc giữa SC và đáy là góc giữa SC và hình chiếu của nó — hình chiếu đó là đoạn nào? Từ đó tính SA qua tan của góc.',
      s: `AC = a√${1 + m * m}, SA = AC·tan ${ang[0]}°. V = ⅓·S<sub>đáy</sub>·SA = <b>${s}</b>.` }, rng, s, w);
  }
  const R = [td * m * m + (1 + m * m) * tn * m * m + (1 + m * m) * tn, (1 + m * m) * tn * m * m]; // 1/d^2 * a^2 = 1/h^2+1+1/m^2
  const d = surd(R[1], R[0]); const s = fmtSurd(d, 'a');
  const dBD = surd(m * m, 1 + m * m); const dSC = surd((1 + m * m) * tn, tn + td);
  return Q({ topic: 'Khoảng cách trong không gian', q: `Cho hình chóp S.ABCD có đáy ${base}, SA vuông góc với mặt đáy và góc giữa SC với mặt đáy bằng ${ang[0]}°. Khoảng cách từ A đến mặt phẳng (SBD) bằng`,
    h: 'Tứ diện vuông S.ABD tại A: có công thức đẹp 1/d² = 1/SA² + 1/AB² + 1/AD². Muốn dùng được phải tính SA trước từ góc giữa SC và đáy.',
    s: `SA = AC·tan ${ang[0]}° ⇒ SA² = ${frT((1 + m * m) * tn, td)}a². 1/d² = 1/SA² + 1/AB² + 1/AD² ⇒ d = <b>${s}</b>.` },
    rng, s, [fmtSurd(dBD, 'a'), fmtSurd(dSC, 'a'), fmtSurd(surd(R[1], R[0], 2, 1), 'a'), fmtSurd(surd(R[1] + 1, R[0]), 'a'), fmtSurd(surd(R[0], R[1]), 'a')]);
} });
T.IV.push({ id: 'IV-duongtron', lv: [2, 3], f(rng, lv) {
  const [R, L, dm] = rng.pick([[5, 6, 4], [5, 8, 3], [13, 10, 12], [13, 24, 5], [10, 12, 8], [10, 16, 6]]);
  const [p, q, N] = rng.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10]]); const a = rng.int(-3, 3), b = rng.int(-3, 3), K = lv === 3 ? 40 : 60;
  const al = p * a + q * b; let n = 0, ns = 0, nR = 0; for (let m = -K; m <= K; m++) { const v = Math.abs(al + m); if (v <= N * dm) n++; if (v < N * dm) ns++; if (v < N * R) nR++; }
  return Q({ topic: 'Oxy – đường tròn', q: `Trong mặt phẳng Oxy, cho đường tròn (C): (x ${a <= 0 ? '+ ' + (-a) : MI + ' ' + a})² + (y ${b <= 0 ? '+ ' + (-b) : MI + ' ' + b})² = ${R * R} và đường thẳng Δ: ${p}x + ${q}y + m = 0. Có bao nhiêu số nguyên m ∈ [${MI}${K}; ${K}] để Δ cắt (C) theo một dây cung có độ dài không nhỏ hơn ${L}?`.replace(/\(x \+ 0\)/, 'x').replace(/\(y \+ 0\)/, 'y'),
    h: 'Dây cung dài ≥ L tương đương khoảng cách từ tâm đến Δ nhỏ hơn hoặc bằng bao nhiêu? (Định lí Pytago trong tam giác tạo bởi tâm, trung điểm dây và một đầu dây.)',
    s: `Tâm I(${a}; ${b}), R = ${R}. Dây ≥ ${L} ⇔ d(I, Δ) ≤ √(${R}² − ${L / 2}²) = ${dm} ⇔ |${poly([[1, 'm'], [al, '']])}| ≤ ${N * dm} ⇔ ${num(-N * dm - al)} ≤ m ≤ ${num(N * dm - al)}. Kết hợp m ∈ [${MI}${K}; ${K}]: <b>${n}</b> giá trị.` },
    rng, n, [ns, nR, n + 1, n - 2, 2 * N * dm]);
} });
T.IV.push({ id: 'IV-doixung', lv: [2, 3], f(rng, lv) {
  const A = [rng.int(-4, 1), rng.int(1, 5)], B = [rng.int(2, 7), rng.int(1, 6)];
  if (lv === 2) {
    const s = surd((B[0] - A[0]) ** 2 + (A[1] + B[1]) ** 2, 1);
    return Q({ topic: 'Oxy – cực trị hình học', q: `Trong mặt phẳng Oxy, cho A(${A[0]}; ${A[1]}) và B(${B[0]}; ${B[1]}). Điểm M di động trên trục hoành. Giá trị nhỏ nhất của MA + MB bằng`,
      h: 'A và B cùng phía hay khác phía với trục Ox? Nếu cùng phía, lấy đối xứng một điểm qua Ox để "duỗi thẳng" đường gấp khúc.',
      s: `A, B cùng phía với Ox. Gọi A′(${A[0]}; ${-A[1]}) đối xứng A qua Ox: MA + MB = MA′ + MB ≥ A′B = √(${(B[0] - A[0]) ** 2} + ${(A[1] + B[1]) ** 2}) = <b>${fmtSurd(s)}</b>.` },
      rng, fmtSurd(s), [fmtSurd(surd((B[0] - A[0]) ** 2 + (A[1] - B[1]) ** 2 || 2, 1)), fmtSurd(surd((B[0] - A[0]) ** 2 + (A[1] + B[1]) ** 2 + 4, 1)), fmtSurd(surd((B[0] + A[0]) ** 2 + (A[1] + B[1]) ** 2 || 5, 1)), String(Math.abs(B[0] - A[0]) + A[1] + B[1])]);
  }
  const xm = [A[0] * B[1] + B[0] * A[1], A[1] + B[1]];
  return Q({ topic: 'Oxy – cực trị hình học', q: `Trong mặt phẳng Oxy, cho A(${A[0]}; ${A[1]}) và B(${B[0]}; ${B[1]}). Điểm M(a; 0) trên trục hoành sao cho MA + MB nhỏ nhất. Giá trị của a là`,
    h: 'Đối xứng A qua Ox được A′. M tối ưu là giao của đường thẳng A′B với trục hoành. Có thể dùng tỉ số đồng dạng để tìm a mà không cần viết phương trình.',
    s: `A′(${A[0]}; ${-A[1]}). M = A′B ∩ Ox ⇒ (a − ${A[0]})/(${B[0]} − a) = ${A[1]}/${B[1]} ⇒ a = <b>${frT(...xm)}</b>.` },
    rng, fr(...xm), [fr(A[0] + B[0], 2), fr(A[0] * A[1] + B[0] * B[1], A[1] + B[1]), fr(xm[0] + 1, xm[1]), fr(A[0] * B[1] - B[0] * A[1], B[1] - A[1] || 1)]);
} });

/* ---- lắp phần Toán: 10 câu (I:4, II:2, III:1, IV:3) ---- */
V.mathPart = function (rng, level) {
  const dist = { 1: [2, 2, 2, 3, 2, 2, 2, 3, 2, 3], 2: [2, 3, 2, 3, 3, 2, 3, 2, 3, 2], 3: [3, 3, 2, 3, 3, 3, 3, 2, 3, 3] }[level];
  const plan = [['I', 4], ['II', 2], ['III', 1], ['IV', 3]]; const out = []; let k = 0;
  for (const [g, cnt] of plan) {
    const pool = rng.shuffle(T[g]); let used = 0;
    for (const gen of pool) { if (used >= cnt) break; const want = dist[k]; const lv = gen.lv.includes(want) ? want : gen.lv[gen.lv.length - 1];
      try { const qs = tryGen(gen.f, rng, lv); qs.forEach(q => { q.sec = 'toan'; q.lv = lv; q.gid = gen.id; q.grp = q.stem ? gen.id + '-' + k : null; polish(q); }); out.push(...qs); used++; k++; } catch (e) { /* skip */ } }
  }
  return out;
};
V.MATH = T;
if (typeof module !== 'undefined') module.exports = V;
})(typeof window !== 'undefined' ? window : globalThis);
