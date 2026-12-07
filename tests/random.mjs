// ทดสอบสุ่ม Encounter ทุกถิ่น: node tests/random.mjs
import { Bestiary, officialSources, brewSources } from '../js/data.js';
import { REGIONS } from '../js/regions.js';
import { regionPool, generate } from '../js/random.js';
import { BUDGET } from '../js/render.js';
const { list, allIndex } = await officialSources();
const b = new Bestiary(); b.allIndex = allIndex;
await b.add([...list, ...(await brewSources())]);
for (const [lv, n] of [[1, 4], [5, 4], [12, 5]]) {
  const bud = BUDGET[lv].map(x => x * n);
  let bad = 0;
  for (const r of REGIONS) {
    const pool = regionPool(b.list, r);
    for (const d of [0, 1, 2]) {
      const res = generate(pool, r, { budget: bud, diff: d, chars: n, maxLv: lv });
      if (!res || !res.inRange) { bad++; console.log(`Lv${lv} ${r.id} diff${d} pool=${pool.length}`, res ? `total ${res.total}/${bud[d]}` : 'NONE'); }
    }
    if (lv === 5) console.log(r.id.padEnd(14), String(pool.length).padStart(4), generate(pool, r, { budget: bud, diff: 1, chars: n, maxLv: lv }).groups.map(g => `${g.count}x ${g.m.name}`).join(', '));
  }
  console.log(`Lv${lv}×${n}: ผลที่ไม่ลงช่วง ${bad}/${REGIONS.length * 3}`);
}
