# Halcyon DM Tools

เว็บเครื่องมือ DM ของแคมเปญ The Halcyon Chronicles: Encounter Builder + DM Screen
ข้อมูลกฎโหลดสดจาก GitHub ตอนเปิดเว็บ แล้วเก็บไว้ในเบราว์เซอร์ 7 วัน (ไม่มีข้อมูลจากหนังสือฝังอยู่ใน repo นี้)

## เว็บ DM รวมทุกอย่าง
เมนูบนสุดของทุกหน้ามาจาก `js/shell.js` (สไตล์ `css/shell.css`)

| หน้า | ทำอะไร | ใครเปิดได้ |
|---|---|---|
| `/` | Encounter Builder, คุมมอน, กฎ, ค้นหาและสุ่ม | ทุกคน |
| `calendar/` | ปฏิทินวันว่าง DM | ทุกคนดูได้ ลงวันว่างต้องมี role Halcyon DM |
| `rebuild/` | คิวคำขอ Rebuild จากเว็บ หน้าตรวจ และ `#/new` บันทึก Rebuild ที่ตรวจใน Ticket แล้ว | role Halcyon DM |
| `post/` | ให้ Tally เปิดโพสต์ให้ตัวละครที่ตรวจผ่าน | role Halcyon DM |
| `notes/` | สมุดบันทึก DM: โพสต์ NPC, Faction, สถานที่ ฯลฯ พร้อมรูปและ Tag (หลังบ้าน `worker/codex.js` ของ halcyon-desk) ห้ามใส่เนื้อหาโพสต์ใน repo | role Halcyon DM |
| `system/` | ตรวจระบบและทดสอบเขียน Sheet | role Halcyon DM |

- ล็อกอิน Discord ใช้ Worker ของ `halcyon-desk` (`?to=dm` กลับมาที่ `DM_URL` ใน wrangler.toml) ล็อกอินร่วมกับ Halcyon Desk, Character Builder และ Halcyon Atlas
- `rebuild/`, `system/` และ `post/` โหลดโมดูลจาก `/halcyon-desk/js/` จึงไม่มีสำเนากฎให้ซิงก์ แต่ห้ามเปลี่ยนชื่อไฟล์หรือ export ที่ใช้โดยไม่แก้ที่นี่ด้วย
- ลองในเครื่อง: วาง repo นี้กับ halcyon-desk ไว้ในโฟลเดอร์เดียวกัน แล้วเปิดเว็บเซิร์ฟเวอร์ที่โฟลเดอร์แม่

## มีอะไรบ้าง
- **Encounter Builder** ใส่ปาร์ตี้ (จำนวนคน × Level) เลือกมอน ดูงบ XP แบบ Dungeon Master's Guide (2024) Low / Moderate / High
- **แปลงมอนเป็นคำสั่ง Avrae** ครบชุด:
  - `!i add` ใส่ Init, HP, AC, ค่า Ability, PB, Save, Skill, Resist/Immune/Vuln, CR, ประเภท และโน้ต (Speed, Condition Immunity)
  - `!i effect ... -attack` ทีละท่า ทำให้ใช้ `!i a "ชื่อท่า" -t เป้า` ได้จริง
  - หลายตัวใช้ `-n` + `-group` แล้วใส่ effect ให้ทั้งกลุ่มในคำสั่งเดียว
  - ทอย HP แยกตัว, ซ่อน HP/AC, รวมเป็น `!multiline` (คำสั่งในตัวของ Avrae ครั้งละไม่เกิน 20 คำสั่ง)
- **สุ่ม Encounter ตามถิ่น** เลือกดินแดนใน Telluria (Novia, Ruunkai, Hesperia, Orientia, Calidora) แล้วสุ่มมอนให้ XP อยู่ในช่วง Low / Moderate / High ของปาร์ตี้ กรองประเภทมอนได้ (เอาเฉพาะ / ไม่เอา) พร้อมสุ่มสถานการณ์ตั้งต้น เวลา และอากาศ กดส่งต่อเป็นคำสั่ง Avrae ได้ทันที
  - มอนที่ไม่ได้ระบุถิ่นไว้ และตัวละครเฉพาะชื่อ จะไม่ถูกสุ่ม
  - การจับคู่ดินแดน ↔ ภูมิประเทศอยู่ใน js/regions.js และปรับในหน้าเว็บได้ (ตั้งค่าถิ่น)
- **เปิดหา** (`js/lookup.js`) ค้นหารวม, กฎด่วน 2024 (สรุปไทยอยู่ใน `js/rules.js`), กฎแคมเปญ (`js/screen.js`) แสดงเป็นไอคอน + บรรทัดเดียวในหน้าเดียว กดแล้วเปิดรายละเอียด ไอคอนอยู่ใน `js/icons.js` มาจาก game-icons.net (CC BY 3.0) ข้อความในหนังสือแปลงเป็นย่อหน้าและตารางใน `js/rich.js` / กด `/` เพื่อไปช่องค้นหา
- **คุมมอน** (`js/run.js`) Stat ของมอนแต่ละตัว ปุ่มคัดลอกคำสั่งใช้ท่าที่ใส่เป้าให้แล้ว และช่องนับ Reaction, Recharge, Legendary, N/Day (Init และ HP อยู่ใน Avrae)
- **กฎด่วน 2024** DC, Cover, งบ XP, XP ตาม CR, Condition, Action, อภิธานศัพท์ที่ใช้บ่อย, คำสั่ง Avrae
- **กฎแคมเปญ** Tier, เงินรางวัล, การแจก Magic Item, กฎ R08, แม่แบบโพสต์สรุป
- **ค้นหา & สุ่ม** ค้น Spell / Item / มอน / Condition, สุ่มรางวัลตาม Tier, สุ่มชื่อ NPC, ทอยเต๋า
- **แหล่งข้อมูล** เปิด/ปิดเล่มทางการยุค 2024 และ Homebrew ฉบับ 2024 ทั้ง 48 ชุดได้

## ปฏิทินวันว่าง DM (`calendar/`)
หน้าแยก `https://paxbuked.github.io/halcyon-dmtools/calendar/` ให้ DM ลงช่วงว่าง (เช้า / บ่าย / ค่ำ) ตามวันที่จริงทีละสัปดาห์ ทุกคนเปิดดูได้โดยไม่ต้องมีบัญชี เห็นว่าแต่ละช่วงมี DM ว่างกี่คน และกดคัดลอกข้อความสรุปไปโพสต์ Discord ได้
- ทุกคนดูได้โดยไม่ต้องล็อกอิน คนที่มี role Halcyon DM เข้าสู่ระบบด้วย Discord แล้วลงวันว่าง เพิ่ม แก้ และลบชื่อ DM ได้ (ไม่มีรหัสผ่านแล้ว)
- ข้อมูลเก็บใน Google Sheet "Halcyon DM Calendar" อ่านและเขียนผ่าน Worker ของ `halcyon-desk` (`worker/calendar.js`, `CALENDAR_SHEET` ใน wrangler.toml) ต้องแชร์ Sheet ให้บัญชีบอทเป็น Editor / เปิดชีตแก้ตรง ๆ ได้ แต่ห้ามเปลี่ยนชื่อแท็บและลำดับคอลัมน์
- หน้าเว็บดึงข้อมูลใหม่ทุก 1 นาที

## ขึ้น GitHub Pages (ทำครั้งเดียว)
1. สร้าง repo ใหม่บน GitHub เช่น `halcyon-dmtools` (Public)
2. อัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้ไว้ที่ราก repo (index.html ต้องอยู่ชั้นนอกสุด)
3. ไปที่ Settings → Pages → Source เลือก **Deploy from a branch** → Branch `main` / `(root)` → Save
4. รอ 1–2 นาที ลิงก์จะเป็น `https://<ชื่อผู้ใช้>.github.io/halcyon-dmtools/`

## เวลาข้อมูลไม่อัปเดต
หน้า "แหล่งข้อมูล" → กด "ล้างแคชแล้วโหลดใหม่"

## ข้อจำกัดที่ควรรู้
- ท่าที่ให้เป้าทอย Save: Avrae ลง Damage เต็ม DM ต้องลดครึ่งเองถ้าเป้าผ่าน (`!i hp ชื่อ +จำนวน`)
- Damage ที่มีเงื่อนไข (เช่น "+1d4 ถ้าโจมตีมี Advantage") ไม่ได้บวกให้อัตโนมัติ เขียนไว้ในคำอธิบายท่าแทน
- Spellcasting ของมอนไม่ได้แปลงเป็นคำสั่ง (ชื่อ Spell แสดงในหน้า Stat)
- มอน Homebrew บางตัวมี CR เกิน 30 จะไม่มีค่า XP

## ทดสอบตัวแปลง (สำหรับคนแก้โค้ด)
`node tests/run.mjs` (ใส่ `--allbrew` เพื่อลองครบทุก Homebrew)
`node tests/random.mjs` ทดสอบสุ่ม Encounter ทุกถิ่น
