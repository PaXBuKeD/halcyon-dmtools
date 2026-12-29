// คำค้นที่คนพิมพ์จริง: มือถือพิมพ์ ’ ไม่ใส่ ' พหูพจน์ เว้นวรรคต่างจากชื่อ
import { nameHit } from '../js/render.js'; import { score } from '../js/lookup.js';
for (const [n, q, ok] of [["Hunter's Mark", 'hunters mark', 1], ["Hunter's Mark", 'hunter’s mark', 1], ['Mage Hand', 'magehand', 1], ['Goblin Boss', 'goblins', 1], ['Dire Wolf', 'wolves', 1], ['Adult Red Dragon', 'dragon red', 1], ['Lich', 'orc', 0]]) {
  if (nameHit(n, q) !== !!ok) throw new Error(`nameHit ${n} ${q}`);
}
if (score({ name: 'Fair and Foul', words: 'word of radiance', hay: '' }, '+1 sword')) throw new Error('sword เจอ word'); if (score({ name: 'Fireball', words: '', hay: 'fireball' }, 'fire ball') < 8) throw new Error('fire ball');
console.log('ค้นหา ผ่าน');
