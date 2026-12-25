// เนื้อหา DM Screen: กฎด่วน (ส่วนที่ดึงจากข้อมูลโหลดตอนใช้งาน) + กฎแคมเปญ Halcyon Chronicles
import { esc, entriesText, BUDGET, CR_XP } from './render.js';

const NOTION = id => `https://app.notion.com/p/${id}`;
export const TIERS = [
  { tier: 'Tier 1', title: 'Fledgling (ลูกนก)', lv: '1–4', min: 100, max: 500, rarity: 'Uncommon', badge: 'ป้ายฟ้า', uncommon: 1, common: 5, charm: 2, blessing: 1, boon: 0 },
  { tier: 'Tier 2', title: 'Plume (ขนปีก)', lv: '5–10', min: 1000, max: 5000, rarity: 'Rare', badge: 'ป้ายเงิน', uncommon: 3, common: 5, charm: 5, blessing: 1, boon: 0 },
  { tier: 'Tier 3', title: 'Talon (กรงเล็บ)', lv: '11–16', min: 10000, max: 50000, rarity: 'Very Rare', badge: 'ป้ายทอง', uncommon: 6, common: 5, charm: 5, blessing: 1, boon: 0 },
  { tier: 'Tier 4', title: 'Halcyon (ฮาลซีออน)', lv: '17–20', min: 50000, max: 100000, rarity: 'Legendary', badge: 'ป้ายดำ', uncommon: 10, common: 5, charm: 5, blessing: 1, boon: 1 }
];
const n = x => x.toLocaleString('en-US');
const card = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
const tbl = rows => `<table>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const det = (name, text) => `<details class="rule"><summary>${esc(name)}</summary><div>${esc(text)}</div></details>`;

/* ---------- กฎด่วน ---------- */
export function rulesStatic() {
  return [
    card('Difficulty Class', tbl([['ง่ายมาก', 5], ['ง่าย', 10], ['ปานกลาง', 15], ['ยาก', 20], ['ยากมาก', 25], ['แทบเป็นไปไม่ได้', 30]])),
    card('Cover', tbl([['Half Cover', '+2 AC และ Dex Save'], ['Three-Quarters', '+5 AC และ Dex Save'], ['Total Cover', 'เล็งเป้าตรง ๆ ไม่ได้']])),
    card('งบ XP ต่อ Character (2024)', `<div class="scroll">${tbl([['<b>Lv</b>', '<b>Low</b>', '<b>Moderate</b>', '<b>High</b>'], ...BUDGET.slice(1).map((b, i) => [i + 1, n(b[0]), n(b[1]), n(b[2])])])}</div>`),
    card('XP ตาม CR', `<div class="scroll">${tbl(Object.entries(CR_XP).reduce((rows, [c, x], i) => { if (i % 2 === 0) rows.push([c, n(x)]); else rows[rows.length - 1].push(c, n(x)); return rows; }, []))}</div>`),
    card('คำสั่ง Avrae ที่ DM ใช้บ่อย', `<pre>!i begin            เริ่ม Combat ในห้องนี้
!i next             ตาถัดไป (!i n)
!i list             ดูลำดับทั้งหมด
!i a "ท่า" -t เป้า   มอนที่ถึงตาโจมตี
!i aoo มอน "ท่า" -t เป้า  Opportunity Attack
!i hp ชื่อ -10       ลด HP
!i effect ชื่อ "Prone"  ใส่ Condition
!i re ชื่อ "Prone"   เอาออก
!i remove ชื่อ       เอาออกจาก Combat
!i end              จบ Combat</pre>`)
  ].join('');
}
export function rulesFromData(conds, actions, glossary) {
  const pin = ['Cover', 'Difficult Terrain', 'Grappling', 'Death Saving Throw', 'Knocking Out a Creature', 'Lightly Obscured', 'Heavily Obscured', 'Dim Light', 'Darkness', 'Jumping', 'Long Jump', 'High Jump', 'Breaking Objects', 'Damage Threshold', 'Improvised Weapons', 'Short Rest', 'Long Rest', 'Temporary Hit Points', 'Critical Hit', 'Hover', 'Flying', 'Swimming', 'Climbing', 'Crawling', 'Simultaneous Effects', 'Telepathy', 'Teleportation', 'Shape-Shifting', 'Illusions', 'Possession', 'Hazard', 'Curses'];
  return [
    card('Condition', conds.map(c => det(c.name, entriesText(c.entries))).join('')),
    card('Action ในรอบต่อสู้', actions.map(a => det(a.name, entriesText(a.entries))).join('')),
    card('อภิธานศัพท์กฎที่ใช้บ่อย', glossary.filter(g => pin.includes(g.name)).sort((a, b) => pin.indexOf(a.name) - pin.indexOf(b.name)).map(g => det(g.name, entriesText(g.entries))).join(''))
  ].join('');
}

/* ---------- กฎแคมเปญ ---------- */
export const SUMMARY_TEMPLATE = `📜 สรุปภารกิจ: [ชื่อภารกิจ] — [วันที่เล่น]
ผล: [สำเร็จ / ล้มเหลว]
Player และ Character: [ชื่อ Player — ชื่อ Character]
รางวัลทุกคน: 10 DT และเงินคนละ [จำนวน] GP
Magic Item: [ชื่อของ — Character ที่ได้ หรือ ขายเข้าคลังกลาง]
อื่น ๆ: [Charm, Blessing, ข้อมูลที่ได้, ศัตรูใหม่]
Character ที่ตาย: [Retire / รอชุบชีวิต]`;

export function campaign() {
  return [
    card('Tier ภารกิจ: เงินรางวัลและของ', `<div class="scroll">${tbl([['<b>Tier</b>', '<b>Level</b>', '<b>เงินรวม/Session</b>', '<b>Rarity สูงสุด</b>', '<b>ป้ายที่รับได้</b>'],
      ...TIERS.map(t => [`${t.tier}<br><span class="muted">${t.title}</span>`, t.lv, `${n(t.min)}–${n(t.max)} GP`, t.rarity, t.badge])])}</div>
      <p class="muted">เงินรวมทั้ง Party (ค่าจ้าง + ของมีค่า) หลังสมาคมหัก 10% แล้ว แบ่งเท่ากัน ไม่นับเงินจากการขายของเข้าคลังกลาง</p>`),
    card('จำนวนของที่พกไปภารกิจได้', `<div class="scroll">${tbl([['<b>Tier</b>', '<b>Common</b>', '<b>Uncommon+</b>', '<b>Charm</b>', '<b>Blessing</b>', '<b>Boon</b>'], ...TIERS.map(t => [t.tier, t.common, t.uncommon, t.charm, t.blessing, t.boon])])}</div>
      <p class="muted">Consumable พกได้ไม่จำกัด / Legendary ใช้ได้เฉพาะ Tier 4 / ของที่ยืมจากคลังกลางและ Charm จาก Bastion นับรวมด้วย / ของที่ได้ระหว่าง Session ใช้ได้เลยและยังไม่นับจนจบ Session</p>`),
    card('แจก Magic Item', `<ul>
      <li>แจกได้ตามเนื้อเรื่อง แต่ Rarity ไม่เกินเพดานของ Tier</li>
      <li>ของระดับเพดาน (เช่น Rare ใน Tier 2) ไม่เกิน 1 ชิ้นต่อ Session</li>
      <li>Consumable แจกได้ไม่จำกัด แต่ Rarity ไม่เกินตาราง</li>
      <li>ห้ามแจก: Artifact, Item ที่มีจิตใจของตัวเอง, Item เพิ่ม Ability Score ถาวร (Manual, Tome)</li>
      <li>เลือกจาก Dungeon Master's Guide (2024), Tasha's Cauldron of Everything, Fizban's Treasury of Dragons หรือของที่เคยแจกใน Mission</li>
      <li>ของที่ไม่มีใครเอา ขายให้สมาคมครึ่งราคา แล้ว DM ลงรายการคลังกลางใน forum ของ DM</li></ul>
      <a href="${NOTION('429924cae7f881f08f62f6b9a82248d9')}" target="_blank" rel="noopener">เปิด D02 ใน Notion ↗</a>`),
    card('สรุปหลังจบ Session', `<ul><li>ทุกคนได้ 10 DT และเลือกขึ้น 1 Level หรือไม่ขึ้นก็ได้</li><li>โพสต์สรุปใน thread ของภารกิจ</li><li>DM ได้ 5 DM Point ต่อ Session (Mission หรือ Request) หรือเลือกรับรางวัลแบบ Player ให้ Character ของตัวเองแทน เดือนละไม่เกิน 5 ครั้ง จดใน DM log ของตัวเอง (D04)</li><li>Interlude ไม่มีรางวัล และ DM ไม่ได้ DM Point</li></ul>
      <div class="cmd"><button data-copy="tpl">ก๊อป</button><pre id="tpl">${esc(SUMMARY_TEMPLATE)}</pre></div>`),
    card('กฎที่ปรับในแคมเปญ (R08)', `<ul>
      <li><b>Spell ที่ต้องใช้เวลาเป็นวัน:</b> ใช้ 1 DT ต่อวันที่ Spell ระบุ</li>
      <li><b>Spell ที่ผู้ร่ายต้องทอย Save เอง</b> (เช่น Contact Other Plane): ร่ายได้เฉพาะใน Session ต่อหน้า DM</li>
      <li><b>Clone*:</b> ร่ายซ้ำใส่ภาชนะที่ร่างโคลนยังไม่ถูกใช้ไม่ได้ / ร่างโคลนโตเต็มที่ใช้ 120 DT</li>
      <li><b>Find Familiar*:</b> เลือกร่างได้เฉพาะที่ Spell หรือ Feature ให้ หรือที่ได้เป็นรางวัลและจดไว้</li>
      <li><b>Simulacrum*:</b> ร่างจำลองร่าย Simulacrum หรือใช้ Spell อื่นให้ได้ผลเดียวกันไม่ได้</li>
      <li><b>Teleportation Circle*:</b> วงเวทถาวรตั้งได้ 3 แบบ (ของที่ตัวเองเป็นเจ้าของ, วิหารของศาสนาตัวเองที่ตั้งอยู่เป็นหลักแหล่ง, สำนักงานใหญ่ถาวรขององค์กรที่เป็นสมาชิก) ยกเว้นหอ Halcyon Spire ที่มีวงเวทของสมาคมอยู่แล้ว สร้างเพิ่มไม่ได้ / วงเวทของหอ ให้ Tier 3 ขึ้นไปรู้พิกัด</li>
      <li><b>Wish*:</b> ร่ายใน Session ต่อหน้า DM และมีผลกับ Character ในโต๊ะเท่านั้น / ใช้ DT ร่นการพักฟื้นไม่ได้ / เสียความสามารถร่าย Wish แก้ได้ทางเดียว คือให้ผู้ใช้ Wish ย้อนเหตุการณ์ล่าสุดให้ทอยครั้งนั้นใหม่ / ขอพรนอกรายการ DM ตัดสินตามคำอธิบายของ Spell / ร่างจำลองร่าย ผลเสียตกที่ตัวจริง และถ้าทำให้ร่าย Wish ไม่ได้อีก ใช้กับร่างจำลองที่สร้างทีหลังและ Wish จาก Divine Intervention ด้วย</li>
      <li><b>Wizardly Quill*:</b> คัดลอก Spell Lv1–4 ได้ 10 Spell หรือ Lv5–9 ได้ 5 Spell ต่อ 1 DT ค่าหมึกและวัสดุยังจ่ายตามปกติ (50 GP × Spell Level)</li>
      <li><b>Fair and Foul*</b> (Wizard สาย Daemonologist): Toll the Dead (Arch Daemon) และ Word of Radiance (Arch Seraph) ไม่ลง Spellbook เลือกฝ่ายไหนตอนจบ Long Rest จะเตรียม Cantrip ของฝ่ายนั้นไว้ให้ตลอด ไม่นับรวมในจำนวน Cantrip / Spell Level 1 ขึ้นไปของทั้งสองฝ่ายลง Spellbook ได้ฟรี แต่เตรียมได้เฉพาะของฝ่ายที่เลือก</li>
      <li><b>Wraps of Unarmed Power*:</b> ใช้กับ natural weapon ได้ (Homebrew)</li></ul>
      <a href="${NOTION('42a924cae7f881c7a183d5042e846409')}" target="_blank" rel="noopener">เปิด R08 ใน Notion ↗</a>`),
    card('หน้า DM ใน Notion', `<ul>
      <li><a href="${NOTION('429924cae7f881c5bfebdf992b00c358')}" target="_blank" rel="noopener">D01 รันภารกิจ</a></li>
      <li><a href="${NOTION('429924cae7f881f08f62f6b9a82248d9')}" target="_blank" rel="noopener">D02 รางวัลและของจากภารกิจ</a></li>
      <li><a href="${NOTION('429924cae7f881a99acef210f9908815')}" target="_blank" rel="noopener">D03 ตรวจ Sheet</a></li>
      <li><a href="${NOTION('429924cae7f8810ebc25fea52a556670')}" target="_blank" rel="noopener">D04 DM Reward</a></li>
      <li><a href="https://paxbuked.github.io/halcyon-desk/#/rebuilds" target="_blank" rel="noopener">ตรวจคำขอ Rebuild (Halcyon Desk)</a></li>
      <li><a href="https://paxbuked.github.io/Halcyon-Chronicle-Character-Builder/dm.html" target="_blank" rel="noopener">ให้ Tally เปิด thread ให้ Character ที่ผ่านการตรวจ</a></li>
      <li><a href="${NOTION('416924cae7f8801c993cf5ab55f96d26')}" target="_blank" rel="noopener">หน้าแรก Compendium</a></li></ul>`)
  ].join('');
}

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
  return Array.from({ length: k }, () => `${pick(a)}${pick(b)} ${pick(c)}`);
}
