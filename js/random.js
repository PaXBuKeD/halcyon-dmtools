// สุ่ม Encounter ตามถิ่นให้พอดีงบ XP (Dungeon Master's Guide 2024)
import { xpOf, crNum, baseType } from './render.js?v=25';

const rnd = n => Math.floor(Math.random() * n);
const pickW = (arr, w) => { const t = arr.reduce((s, x) => s + w(x), 0); let r = Math.random() * t; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; };

// pool ของมอนที่อยู่ในถิ่นนั้น
export function regionPool(list, region, opt = {}) {
  const env = new Set(region.env);
  const inc = new Set(opt.include || []), exc = new Set(opt.exclude || []);
  return list.filter(m => {
    const e = m.environment; if (!e || !e.length) return false; // ไม่ระบุถิ่น = ไม่เอามาสุ่ม
    if (!e.some(x => env.has(x))) return false;
    const t = baseType(m);
    if (inc.size && !inc.has(t)) return false;
    if (exc.has(t)) return false;
    if (opt.officialOnly && m._kind !== 'official') return false;
    if (m.isNamedCreature || m.isNpc) return false; // ตัวละครเฉพาะชื่อ ไม่เอามาสุ่ม
    return xpOf(m) > 0;
  });
}

// ช่วง XP และ CR ที่ใช้ได้ของความยากนั้น
const limits = (pool, { budget, diff, chars, maxLv }) => { const hi = budget[diff], capCR = diff === 2 ? maxLv + 2 : maxLv; return { hi, lo: diff === 0 ? Math.round(hi * 0.6) : budget[diff - 1] + 1, maxCount: Math.max(2, chars * 2), usable: pool.filter(m => xpOf(m) <= hi && crNum(m) <= capCR) }; };
/** เปลี่ยนมอนกลุ่มที่ i เป็นตัวอื่น กลุ่มอื่นคงเดิม และ XP รวมยังอยู่ในช่วงความยาก / ไม่มีตัวที่ลงพอดี = null */
export function swap(groups, i, pool, region, opt) {
  const { hi, lo, maxCount, usable } = limits(pool, opt), rest = groups.filter((_, k) => k !== i), used = rest.reduce((s, g) => s + xpOf(g.m) * g.count, 0), room = maxCount - rest.reduce((s, g) => s + g.count, 0);
  const bias = new Set(region.bias || []), was = groups[i], cand = [];
  for (const m of usable) { if (groups.some(g => g.m === m)) continue; let best = 0; for (let c = 1; c <= room && used + xpOf(m) * c <= hi; c++) if (used + xpOf(m) * c >= lo && (!best || Math.abs(c - was.count) < Math.abs(best - was.count))) best = c; if (best) cand.push({ m, count: best }); }
  if (!cand.length) return null;
  const now = groups.slice(); now[i] = pickW(cand, g => (bias.has(baseType(g.m)) ? 3 : 1) * (baseType(g.m) === baseType(was.m) ? 3 : 1)); const total = used + xpOf(now[i].m) * now[i].count;
  return { groups: now, total, inRange: true };
}
// budget: [low, mod, high] ของทั้งปาร์ตี้ / diff: 0,1,2 / chars: จำนวน Character / maxLv
export function generate(pool, region, { budget, diff, chars, maxLv }) {
  const { hi, lo, maxCount, usable } = limits(pool, { budget, diff, chars, maxLv }); // CR เกิน Level ปาร์ตี้ใช้ได้เฉพาะ High
  const bias = new Set(region.bias || []);
  const w = m => bias.has(baseType(m)) ? 3 : 1;
  if (!usable.length) return null;
  let best = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    // ตัวหลัก: XP 25–100% ของงบ (ถ้ามี) ไม่อย่างนั้นใช้ตัวไหนก็ได้
    const big = usable.filter(m => xpOf(m) >= hi * 0.25);
    const lead = pickW(big.length && Math.random() < 0.8 ? big : usable, w);
    const groups = [{ m: lead, count: 1 }];
    let total = xpOf(lead), n = 1;
    // เพิ่มตัวหลักซ้ำบางครั้ง (ฝูงเดียวกัน)
    while (n < maxCount && total + xpOf(lead) <= hi && Math.random() < 0.55) { groups[0].count++; total += xpOf(lead); n++; }
    // ลูกน้อง/สัตว์ร่วมถิ่น: ชอบประเภทเดียวกับตัวหลัก
    for (let k = 0; k < 2 && n < maxCount; k++) {
      const left = hi - total; if (left < 10) break;
      const cand = usable.filter(m => xpOf(m) <= left && !groups.some(g => g.m === m));
      if (!cand.length || Math.random() < 0.3) break;
      const same = cand.filter(m => baseType(m) === baseType(lead));
      const m = pickW(same.length && Math.random() < 0.85 ? same : cand, w);
      const room = Math.min(maxCount - n, Math.floor(left / xpOf(m)));
      const c = 1 + rnd(Math.max(1, room));
      groups.push({ m, count: c }); total += xpOf(m) * c; n += c;
    }
    const score = total >= lo && total <= hi ? hi - total : 1e9 + Math.abs(total - hi);
    if (!best || score < best.score) best = { groups, total, score };
    if (best.score <= hi * 0.08) break;
  }
  best.inRange = best.total >= lo && best.total <= hi;
  return best;
}
