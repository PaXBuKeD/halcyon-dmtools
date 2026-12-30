// เนื้อหา DM Screen: กฎด่วน (ส่วนที่ดึงจากข้อมูลโหลดตอนใช้งาน) + กฎแคมเปญ Halcyon Chronicles
import { esc, BUDGET, CR_XP } from './render.js?v=28';

const NOTION = id => `https://app.notion.com/p/${id}`;
export const TIERS = [
  { tier: 'Tier 1', title: 'Fledgling (ลูกนก)', lv: '1–4', min: 100, max: 500, rarity: 'Uncommon', badge: 'ป้ายฟ้า', uncommon: 1, common: 5, charm: 2, blessing: 1, boon: 0 },
  { tier: 'Tier 2', title: 'Plume (ขนปีก)', lv: '5–10', min: 1000, max: 5000, rarity: 'Rare', badge: 'ป้ายเงิน', uncommon: 3, common: 5, charm: 5, blessing: 1, boon: 0 },
  { tier: 'Tier 3', title: 'Talon (กรงเล็บ)', lv: '11–16', min: 10000, max: 50000, rarity: 'Very Rare', badge: 'ป้ายทอง', uncommon: 6, common: 5, charm: 5, blessing: 1, boon: 0 },
  { tier: 'Tier 4', title: 'Halcyon (ฮาลซีออน)', lv: '17–20', min: 50000, max: 100000, rarity: 'Legendary', badge: 'ป้ายดำ', uncommon: 10, common: 5, charm: 5, blessing: 1, boon: 1 }
];
const n = x => x.toLocaleString('en-US');
const tbl = (head, rows) => `<div class="scroll"><table class="tb"><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const link = (id, t) => `<a href="${id.includes('/') ? id : NOTION(id)}"${id.includes('/') ? '' : ' target="_blank" rel="noopener"'}>${t}${id.includes('/') ? '' : ' ↗'}</a>`;

/* ---------- ตารางตัวเลขในหน้ากฎด่วน ---------- */
export const TABLES = [
  { name: 'Difficulty Class', tile: ['dice-six-faces-five', 'ง่าย 10 / กลาง 15 / ยาก 20'], words: 'dc ยาก ง่าย', html: tbl(['ความยาก', 'DC'], [['ง่ายมาก', 5], ['ง่าย', 10], ['ปานกลาง', 15], ['ยาก', 20], ['ยากมาก', 25], ['แทบเป็นไปไม่ได้', 30]]) },
  { name: 'Damage ที่คิดเอง (Improvised Damage)', tile: ['mine-explosion', 'กับดัก ไฟ ลาวา ตาม Level'], words: 'กับดัก ลาวา ไฟ ฟ้าผ่า', html: tbl(['Level', 'พอเจ็บ', 'ถึงตายได้'], [['1–4', '1d10', '2d10'], ['5–10', '2d10', '4d10'], ['11–16', '4d10', '10d10'], ['17–20', '10d10', '18d10']]) + '<ul><li>1d10 ถ่านไฟลวก ชั้นหนังสือหล่นทับ</li><li>2d10 ฟ้าผ่า ตกหลุมไฟ</li><li>4d10 อุโมงค์ถล่ม ตกบ่อกรด</li><li>10d10 กำแพงบีบ ลุยลาวา</li><li>18d10 จมลาวา</li></ul>' },
  { name: 'พังสิ่งของ (Breaking Objects)', tile: ['hammer-drop', 'AC และ HP ของประตู กำแพง หีบ'], words: 'ประตู กำแพง ทำลาย ac hp', html: tbl(['วัสดุ', 'AC'], [['ผ้า กระดาษ เชือก', 11], ['แก้ว คริสตัล น้ำแข็ง', 13], ['ไม้', 15], ['หิน', 17], ['เหล็ก', 19], ['Mithral', 21], ['Adamantite', 23]]) + tbl(['ขนาด', 'HP เปราะ', 'HP ทนทาน'], [['Tiny (ขวด แม่กุญแจ)', '2 (1d4)', '5 (2d4)'], ['Small (หีบ)', '3 (1d6)', '10 (3d6)'], ['Medium (ถัง)', '4 (1d8)', '18 (4d8)'], ['Large (เกวียน)', '5 (1d10)', '27 (5d10)']]) + '<p>สิ่งของไม่โดน Poison กับ Psychic และ Save ไม่ผ่านเสมอ</p>' },
  { name: 'เดินทาง (Travel Pace)', tile: ['walking-boot', 'ปกติวันละ 24 ไมล์'], words: 'ไมล์ ความเร็ว เดินเท้า', html: tbl(['จังหวะ', 'ต่อวัน', 'ต่อชั่วโมง', 'ผล'], [['เร็ว', '30 ไมล์', '4 ไมล์', 'Perception, Survival, Stealth: Disadvantage'], ['ปกติ', '24 ไมล์', '3 ไมล์', 'Stealth: Disadvantage'], ['ช้า', '18 ไมล์', '2 ไมล์', 'Perception, Survival: Advantage']]) },
  { name: 'งบ XP ต่อ Character', tile: ['two-coins', 'Low, Moderate, High ตาม Level'], words: 'encounter ความยาก', html: tbl(['Level', 'Low', 'Moderate', 'High'], BUDGET.slice(1).map((b, i) => [i + 1, ...b.map(n)])) },
  { name: 'XP ตาม CR', tile: ['spiked-dragon-head', 'CR 0 ถึง 30'], words: 'มอน', html: tbl(['CR', 'XP', 'CR', 'XP'], (l => l.slice(0, Math.ceil(l.length / 2)).map((x, i) => [...x, ...(l[i + Math.ceil(l.length / 2)] || ['', ''])]))(Object.entries(CR_XP).map(([c, x]) => [c, x]).sort((a, b) => a[1] - b[1]).map(([c, x]) => [c, n(x)]))) },
];

/* ---------- กฎแคมเปญ: { name, cat, words, th: [ข้อ], html, link } แก้ใน Notion เมื่อไหร่ แก้ที่นี่ด้วย ---------- */
export const SUMMARY_TEMPLATE = `📜 สรุปภารกิจ: [ชื่อภารกิจ] — [วันที่เล่น]
ผล: [สำเร็จ / ล้มเหลว]
Player และ Character: [ชื่อ Player — ชื่อ Character]
รางวัลทุกคน: 10 DT และเงินคนละ [จำนวน] GP
Magic Item: [ชื่อของ — Character ที่ได้ หรือ ขายเข้าคลังกลาง]
อื่น ๆ: [Charm, Blessing, ข้อมูลที่ได้, ศัตรูใหม่]
Character ที่ตาย: [Retire / รอชุบชีวิต]`;

export const CAMP_CATS = [['reward', 'รางวัลและของ', ''], ['after', 'จบ Session', ''], ['r08', 'กฎที่ปรับจากหนังสือ', 'R08'], ['link', 'หน้าใน Notion', 'เปิดแท็บใหม่']];
const D02 = link('429924cae7f881f08f62f6b9a82248d9', 'เปิด D02');
export const CAMP = [
  { cat: 'reward', name: 'เงินรางวัลและเพดาน Rarity', tile: ['coins', 'ยอดรวมของ Party ตาม Tier'], words: 'tier gp ทอง ป้าย', html: tbl(['Tier', 'Level', 'เงินรวมทั้ง Party', 'Rarity สูงสุด', 'ป้าย'], TIERS.map(t => [`${t.tier}<br><small>${t.title}</small>`, t.lv, `${n(t.min)}–${n(t.max)} GP`, t.rarity, t.badge])), th: ['ยอดนี้คือหลังสมาคมหัก 10% แล้ว รวมค่าจ้างและของมีค่า', 'แบ่งเท่ากันทุกคน', 'เงินที่ได้จากขายของเข้าคลังกลาง ไม่นับในยอดนี้'] },
  { cat: 'reward', name: 'แจก Magic Item', tile: ['open-treasure-chest', 'ระดับเพดานไม่เกิน 1 ชิ้น'], words: 'rarity artifact consumable', th: ['Rarity ไม่เกินเพดานของ Tier', 'ของระดับเพดาน (เช่น Rare ใน Tier 2) ไม่เกิน 1 ชิ้นต่อ Session', 'Consumable แจกกี่ชิ้นก็ได้ แต่ Rarity ไม่เกินเพดาน', '<b>ห้ามแจก:</b> Artifact, Item ที่มีจิตใจของตัวเอง และ Item ที่เพิ่ม Ability Score ถาวร (Manual, Tome)', '<b>เลือกจาก:</b> Dungeon Master\'s Guide (2024), Tasha\'s Cauldron of Everything, Fizban\'s Treasury of Dragons หรือของที่เคยแจกใน Mission และเป็นประเภทที่มีใน Telluria', '<b>ไม่มีใครเอา:</b> ขายให้สมาคมครึ่งราคา แล้ว DM ลงรายการคลังกลางใน forum ของ DM'], link: D02 },
  { cat: 'reward', name: 'จำนวนของที่พกไปภารกิจได้', tile: ['backpack', 'Uncommon ขึ้นไป 1 / 3 / 6 / 10'], words: 'charm blessing boon พก', html: tbl(['Tier', 'Common', 'Uncommon ขึ้นไป', 'Charm', 'Blessing', 'Boon'], TIERS.map(t => [t.tier, t.common, t.uncommon, t.charm, t.blessing, t.boon])), th: ['<b>ไม่จำกัด:</b> Consumable', '<b>นับด้วย:</b> ของที่ยืมจากคลังกลาง และ Charm จาก Bastion', '<b>ยังไม่นับ:</b> ของที่ได้ระหว่าง Session (ใช้ได้เลย เริ่มนับเมื่อจบ)', 'Legendary ใช้ได้เฉพาะ Tier 4'] },
  { cat: 'after', name: 'Player ได้อะไร', tile: ['rank-3', '10 DT และเลือกขึ้น 1 Level'], words: 'dt downtime level รางวัล จบ', th: ['10 DT ทุกคน ไม่ว่าภารกิจสำเร็จหรือล้มเหลว', 'เลือกขึ้น 1 Level หรือไม่ขึ้นก็ได้', 'Interlude ไม่มีรางวัล'] },
  { cat: 'after', name: 'DM ได้อะไร', tile: ['crown', '5 DM Point หรือรางวัลแบบ Player'], words: 'dm point รางวัล', th: ['5 DM Point ต่อ Session (Mission หรือ Request)', 'หรือรับรางวัลแบบ Player ให้ Character ของตัวเอง 1 ตัวแทน เดือนละไม่เกิน 5 ครั้ง (Character ต้องอยู่ Tier เดียวกับภารกิจ ได้ GP เท่า Player 1 คน และไม่ได้ Magic Item)', 'ตรวจ Sheet ใหม่หรือ Sheet ที่ Rebuild จนผ่าน ได้ 1 DM Point ต่อ Sheet', 'จดใน DM log ของตัวเอง', 'Interlude ไม่ได้ DM Point'], link: link('429924cae7f8810ebc25fea52a556670', 'เปิด D04') },
  { cat: 'after', name: 'โพสต์สรุปภารกิจ', tile: ['scroll-unfurled', 'แม่แบบให้คัดลอก'], words: 'แม่แบบ template discord', wide: true, th: ['โพสต์ใน thread ของภารกิจ'], html: `<div class="cmd"><button data-copy="tpl">คัดลอก</button><pre id="tpl">${esc(SUMMARY_TEMPLATE)}</pre></div>` },
  { cat: 'r08', name: 'Spell ที่ต้องใช้เวลาเป็นวัน', tile: ['calendar', '1 DT ต่อวัน'], words: 'dt downtime', th: ['ใช้ 1 DT ต่อทุกวันที่ Spell ระบุ'] },
  { cat: 'r08', name: 'Spell ที่ผู้ร่ายต้องทอย Save เอง', tile: ['dice-shield', 'ร่ายใน Session ต่อหน้า DM'], words: 'contact other plane', th: ['ร่ายได้เฉพาะใน Session ต่อหน้า DM', 'เช่น Contact Other Plane'] },
  { cat: 'r08', name: 'Clone', tile: ['person', '120 DT'], words: '', th: ['ร่างโคลนโตเต็มที่ใช้ 120 DT', 'ร่ายซ้ำใส่ภาชนะที่ร่างโคลนยังไม่ถูกใช้ไม่ได้'] },
  { cat: 'r08', name: 'Find Familiar', tile: ['owl', 'เลือกร่างได้จำกัด'], words: '', th: ['เลือกร่างได้เฉพาะที่ Spell หรือ Feature ให้', 'หรือร่างที่ได้เป็นรางวัลและจดไว้'] },
  { cat: 'r08', name: 'Simulacrum', tile: ['snowman', 'ร่างจำลองร่ายซ้ำไม่ได้'], words: '', th: ['ร่างจำลองร่าย Simulacrum ไม่ได้', 'ใช้ Spell อื่นให้ได้ผลเดียวกันก็ไม่ได้ เช่น Wish'] },
  { cat: 'r08', name: 'Teleportation Circle', tile: ['magic-portal', 'ตั้งวงเวทถาวรได้ 3 ที่'], words: 'วงเวท พิกัด', th: ['<b>ตั้งวงเวทถาวรได้ 3 ที่:</b> ที่ที่ Character เป็นเจ้าของ, วิหารของศาสนาตัวเองที่ตั้งเป็นหลักแหล่ง หรือสำนักงานใหญ่ถาวรขององค์กรที่เป็นสมาชิก', '<b>หอ Halcyon Spire:</b> มีวงเวทของสมาคมอยู่แล้ว สร้างเพิ่มไม่ได้', '<b>พิกัดของหอ:</b> Tier 3 ขึ้นไปขอได้'] },
  { cat: 'r08', name: 'Wish', tile: ['star-swirl', 'ร่ายต่อหน้า DM เท่านั้น'], words: '', th: ['ร่ายใน Session ต่อหน้า DM มีผลเฉพาะ Character ในโต๊ะนั้น', '<b>พักฟื้น:</b> ใช้ DT ร่นเวลาไม่ได้', '<b>ร่าย Wish ไม่ได้อีก:</b> แก้ได้ทางเดียว คือผู้ใช้ Wish ย้อนเหตุการณ์ล่าสุดให้ทอยครั้งนั้นใหม่', '<b>ขอนอกรายการ:</b> DM ตัดสินตามคำอธิบายของ Spell', '<b>ร่างจำลองร่าย:</b> ผลเสียตกที่ตัวจริง ถ้าทำให้ร่าย Wish ไม่ได้อีก นับรวมร่างจำลองที่สร้างทีหลัง และ Wish จาก Divine Intervention ด้วย'] },
  { cat: 'r08', name: 'Wizardly Quill', tile: ['quill-ink', '1 DT ต่อ 10 หรือ 5 บท'], words: 'order of scribes คัดลอก spellbook', th: ['ใช้ 1 DT คัดลอก Spell Level 1–4 ได้ 10 บท หรือ Level 5–9 ได้ 5 บท', 'ค่าหมึกและวัสดุยังจ่าย 50 GP × Spell Level'] },
  { cat: 'r08', name: 'Fair and Foul', tile: ['angel-wings', 'Cantrip ไม่ลง Spellbook'], words: 'wizard daemonologist toll the dead word of radiance', th: ['ของ Wizard สาย Daemonologist', '<b>Cantrip:</b> Toll the Dead (Arch Daemon) และ Word of Radiance (Arch Seraph) ไม่ลง Spellbook', 'เลือกฝ่ายไหนตอนจบ Long Rest ได้เตรียม Cantrip ของฝ่ายนั้น ไม่นับในจำนวน Cantrip', '<b>Spell Level 1 ขึ้นไป:</b> ของทั้งสองฝ่ายลง Spellbook ฟรี แต่เตรียมได้เฉพาะฝ่ายที่เลือก'] },
  { cat: 'r08', name: 'Wraps of Unarmed Power', tile: ['hand-bandage', 'ใช้กับ natural weapon ได้'], words: 'natural weapon homebrew', th: ['ใช้กับ natural weapon ได้ (Homebrew)'] },
  ...[['D01 รันภารกิจ', '429924cae7f881c5bfebdf992b00c358'], ['D02 รางวัลและของจากภารกิจ', '429924cae7f881f08f62f6b9a82248d9'], ['D03 ตรวจ Sheet', '429924cae7f881a99acef210f9908815'], ['D04 DM Reward', '429924cae7f8810ebc25fea52a556670'], ['R08 กฎที่ปรับ', '42a924cae7f881c7a183d5042e846409'], ['หน้าแรก Compendium', '416924cae7f8801c993cf5ab55f96d26']].map(([name, id]) => ({ cat: 'link', name, words: '', th: [], tile: ['white-book', ''], href: NOTION(id) })),
];

/* ---------- สุ่มชื่อ NPC (พยางค์ที่แต่งเอง) ---------- */
const SYL = {
  west: [['Al', 'Ber', 'Cor', 'Ed', 'Gar', 'Hal', 'Is', 'Mar', 'Ro', 'Wil', 'Ev', 'Lu', 'Os', 'Thea', 'Ver'], ['an', 'ric', 'wyn', 'mond', 'ett', 'ard', 'ina', 'elle', 'win', 'ford', 'ora', 'is'], ['Ashby', 'Brennick', 'Coldwell', 'Dunmore', 'Fairholt', 'Greaves', 'Harrow', 'Lockwood', 'Pemberly', 'Thorne', 'Vale', 'Whitlock']],
  east: [['Ka', 'Ren', 'Shi', 'Tao', 'Mei', 'Ryu', 'Hana', 'Jin', 'Sora', 'Yun', 'Lan', 'Kai'], ['ro', 'ji', 'ko', 'mi', 'en', 'shin', 'ya', 'lin', 'ma', 'to'], ['Asaka', 'Fengwu', 'Hoshida', 'Kurogane', 'Lianhua', 'Mizuno', 'Seiran', 'Takeru', 'Yanagi', 'Zhulan']],
  south: [['Am', 'Bash', 'Dar', 'Far', 'Kha', 'Nas', 'Sa', 'Tar', 'Za', 'Yas', 'Ra', 'Ilh'], ['ir', 'ad', 'ima', 'eem', 'ul', 'ara', 'en', 'ifa', 'oud', 'ani'], ['al-Sahir', 'ibn Qadar', 'Dunewalker', 'Saffari', 'Merrouj', 'Hazrani', 'Oasimir', 'Tazeen']],
  dwarf: [['Bal', 'Dur', 'Grim', 'Hal', 'Kor', 'Thra', 'Brun', 'Ing', 'Sig', 'Ulf', 'Hel', 'Ast'], ['in', 'grim', 'dra', 'rik', 'hild', 'na', 'mund', 'ra', 'bek', 'dis'], ['Ironvein', 'Stonebrow', 'Frosthammer', 'Deepdelve', 'Runeforge', 'Coalbeard', 'Skaldsson', 'Granitehold']],
  elf: [['Ae', 'Cael', 'Ela', 'Fae', 'Ith', 'Lae', 'Myr', 'Syl', 'Tha', 'Vae', 'Ili', 'Nym'], ['rith', 'wen', 'lian', 'dril', 'nora', 'thas', 'riel', 'sae', 'lis', 'van'], ['Moonwhisper', 'Silverbough', 'Dawnpetal', 'Starbloom', 'Willowmere', 'Leafsong', 'Nightbreeze', 'Ambervale']]
};
const pick = a => a[Math.floor(Math.random() * a.length)];
export function npcNames(style, k = 6) {
  const [a, b, c] = SYL[style] || SYL.west;
  const l = new Set(); while (l.size < k) l.add(`${pick(a)}${pick(b)} ${pick(c)}`);
  return [...l];
}
