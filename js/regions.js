// ดินแดนใน Telluria (จากฐานข้อมูล "ดินแดนและอารยธรรม" ใน Notion) จับคู่กับภูมิประเทศในข้อมูลมอน
// ค่าเริ่มต้นนี้เป็นร่าง DM ปรับได้ในหน้าเว็บ (แท็บสุ่ม Encounter → ตั้งค่าถิ่น) ค่าที่ปรับจะเก็บในเบราว์เซอร์
// env: ภูมิประเทศตามข้อมูลมอน / bias: ประเภทมอนที่เจอบ่อยกว่าปกติ / climate: ใช้สุ่มสภาพอากาศ / hook: ภารกิจที่พบบ่อยจาก Notion

export const ENVS = ['arctic', 'coastal', 'desert', 'forest', 'grassland', 'hill', 'mountain', 'swamp', 'underdark', 'underwater', 'urban',
  'planar, feywild', 'planar, shadowfell', 'planar, elemental', 'planar, fire', 'planar, water', 'planar, air', 'planar, earth', 'planar, abyss', 'planar, nine hells'];
export const ENV_TH = { arctic: 'หิมะ/ขั้วโลก', coastal: 'ชายฝั่ง', desert: 'ทะเลทราย', forest: 'ป่า', grassland: 'ทุ่งราบ', hill: 'เนินเขา', mountain: 'ภูเขา', swamp: 'หนองบึง',
  underdark: 'ใต้ดิน/ถ้ำ/เหมือง', underwater: 'ใต้น้ำ', urban: 'เมือง', 'planar, feywild': 'Feywild', 'planar, shadowfell': 'Shadowfell', 'planar, elemental': 'Elemental',
  'planar, fire': 'ธาตุไฟ', 'planar, water': 'ธาตุน้ำ', 'planar, air': 'ธาตุลม', 'planar, earth': 'ธาตุดิน', 'planar, abyss': 'Abyss', 'planar, nine hells': 'Nine Hells' };

export const REGIONS = [
  // ---- Novia ----
  { id: 'automarath', name: 'Automarath (ออโตมาราธ)', group: 'Novia', env: ['urban', 'underdark'], bias: ['construct', 'humanoid'], climate: 'urban', hook: 'เมืองหลวง Magitech ท่อใต้เมือง โรงงาน ตรอกมืด' },
  { id: 'thundermere', name: 'The Thundermere Reach (เดอะ ธันเดอร์เมียร์ รีช)', group: 'Novia', env: ['grassland', 'hill', 'forest', 'swamp'], bias: ['beast'], climate: 'temperate', hook: 'พื้นที่ภารกิจหลักรอบ Automarath ในรัศมีราว 50 ไมล์ ทุ่งหญ้า ไร่ สถานีรถไฟ ป่าริมน้ำ บึง และซากจากสงครามรอยแยก' },
  { id: 'carrowmark', name: 'Carrowmark (แคร์โรว์มาร์ก)', group: 'Novia', env: ['grassland', 'hill'], bias: ['beast', 'monstrosity'], climate: 'temperate', hook: 'คุ้มกันฝูงสัตว์ ล่าสัตว์ร้ายในทุ่ง เจรจากับชาว Kethari' },
  { id: 'highreach', name: 'Highreach', group: 'Novia', env: ['mountain', 'hill', 'underdark'], bias: ['elemental', 'aberration', 'fiend'], climate: 'mountain', hook: 'งานในเหมือง ปีศาจใต้ดิน ข้อพิพาทกับชาว Tal-Oru' },
  { id: 'thornwald', name: 'Thornwald (ธอร์นวัลด์)', group: 'Novia', env: ['forest', 'swamp', 'planar, feywild'], bias: ['fey', 'plant', 'beast'], climate: 'forest', hook: 'ภูติจากประตูป่า คนหาย คนตัดไม้กับชาว Vesh\'aru' },
  { id: 'portmeridian', name: 'Port Meridian (พอร์ตเมอริเดียน)', group: 'Novia', env: ['urban', 'coastal'], bias: ['humanoid'], climate: 'coastal', hook: 'แก๊งท่าเรือ ผู้อพยพ ลัทธิที่ลักลอบเข้าเมือง' },
  { id: 'lanternbay', name: 'Lanternbay (แลนเทิร์นเบย์)', group: 'Novia', env: ['coastal', 'urban', 'underwater'], bias: ['humanoid', 'beast'], climate: 'coastal', hook: 'ลักลอบขนของ ทูตต่างทวีป เรือเหาะและโจรสลัด' },
  { id: 'greywater', name: 'Greywater Territory (เขตเกรย์วอเตอร์)', group: 'Novia', env: ['swamp', 'hill', 'grassland', 'planar, shadowfell'], bias: ['undead'], climate: 'grim', hook: 'อันเดธ ด่านกักกัน ของต้องห้ามจาก The Scarlands' },
  { id: 'kethari', name: 'Kethari (เคธารี)', group: 'Ruunkai', env: ['grassland', 'hill'], bias: ['beast'], climate: 'temperate', hook: 'ชนเผ่าเร่ร่อนตามฝูงสัตว์ข้ามที่ราบ' },
  { id: 'taloru', name: 'Tal-Oru (ทาล-โอรุ)', group: 'Ruunkai', env: ['mountain', 'coastal'], bias: ['beast', 'giant'], climate: 'mountain', hook: 'ปีนเขา ล่าปลา ค้าขายกับเรือสินค้าที่ชายฝั่ง' },
  { id: 'vesharu', name: 'Vesh\'aru (เวชอารุ)', group: 'Ruunkai', env: ['forest', 'planar, feywild'], bias: ['fey', 'plant'], climate: 'forest', hook: 'ผู้เฝ้าประตูป่า สมุนไพร ขนสัตว์' },
  { id: 'oshwen', name: 'Oshwen (ออชเวน)', group: 'Ruunkai', env: ['coastal', 'underwater', 'swamp'], bias: ['beast'], climate: 'coastal', hook: 'ประมง พ่อค้าคนกลางกับเมืองท่า' },
  { id: 'gharruun', name: 'Ghar-Ruun (การ์-รูน)', group: 'Ruunkai', env: ['hill', 'grassland', 'planar, shadowfell'], bias: ['undead'], climate: 'grim', hook: 'เผ่านักรบที่เฝ้าแนวเขตอันเดธ' },
  // ---- Hesperia ----
  { id: 'valdoris', name: 'Valdoris (วัลโดริส)', group: 'Hesperia', env: ['grassland', 'hill', 'forest', 'urban'], bias: [], climate: 'temperate', hook: 'ข้าวสาลี ม้าศึก ไวน์ อาวุธและชุดเกราะ' },
  { id: 'pelagoria', name: 'Pelagoria (เพลาโกเรีย)', group: 'Hesperia', env: ['coastal', 'underwater', 'urban'], bias: [], climate: 'coastal', hook: 'อู่ต่อเรือ กองเรือพาณิชย์ แผนที่เดินเรือ' },
  { id: 'skardheim', name: 'Skardheim (สการ์ดไฮม์)', group: 'Hesperia', env: ['arctic', 'mountain', 'coastal', 'forest'], bias: ['giant', 'beast'], climate: 'arctic', hook: 'ไม้ซุงสน ขนสัตว์ เหล็กเย็น คุ้มกันเรือ' },
  // ---- Orientia ----
  { id: 'zhongtian', name: 'Zhongtian (จงเทียน)', group: 'Orientia', env: ['mountain', 'forest', 'hill', 'urban'], bias: ['celestial', 'dragon'], climate: 'temperate', hook: 'ผ้าไหมหยก ใบชา ยาสมุนไพร หินผลึกค่ายกล' },
  { id: 'hinode', name: 'Hinode (ฮิโนะเดะ)', group: 'Orientia', env: ['coastal', 'forest', 'mountain'], bias: ['fiend', 'fey'], climate: 'temperate', hook: 'ดาบลงอาคม เหล็กทามาฮากาเนะ กำมะถัน' },
  { id: 'hanseol', name: 'Hanseol (ฮันซอล)', group: 'Orientia', env: ['mountain', 'arctic', 'forest'], bias: ['beast'], climate: 'arctic', hook: 'โสมภูเขาหิมะ ธนูคอมโพสิต แร่เงิน' },
  { id: 'hemadvipa', name: 'Hemadvipa (เหมทวีป)', group: 'Orientia', env: ['forest', 'swamp', 'coastal'], bias: ['beast', 'monstrosity'], climate: 'tropical', hook: 'เครื่องเทศ ไม้กฤษณา ข้าวหอมมะลิ เครื่องราง' },
  { id: 'medhavarsha', name: 'Medhavarsha (เมธวรรษา)', group: 'Orientia', env: ['grassland', 'hill', 'forest'], bias: ['celestial', 'fiend'], climate: 'tropical', hook: 'อัญมณี สมุนไพร ธูปหอม ตำราปรัชญา' },
  // ---- Calidora ----
  { id: 'khemhet', name: 'Khem-Het (เคม-เฮต)', group: 'Calidora', env: ['desert', 'underdark', 'coastal'], bias: ['undead', 'construct'], climate: 'desert', hook: 'ทองคำ สุสาน สารรักษาสภาพศพ' },
  { id: 'alzulmar', name: 'Al-Zulmar (อัล-ซุลมาร์)', group: 'Calidora', env: ['desert', 'planar, elemental', 'planar, fire', 'planar, air'], bias: ['elemental'], climate: 'desert', hook: 'พรมวิเศษ น้ำมันแปรธาตุ สัญญาแรงงานธาตุ' },
  { id: 'wayrasuyo', name: 'Wayrasuyo (ไวราซูโย)', group: 'Calidora', env: ['mountain', 'hill'], bias: ['beast', 'elemental'], climate: 'mountain', hook: 'ที่ราบสูงหนาว ขนอัลปากา ทองคำ บรอนซ์' },
  { id: 'xiuhcoatlan', name: 'Xiuhcoatlan (ซิวโกอัตลาน)', group: 'Calidora', env: ['forest', 'swamp'], bias: ['beast', 'monstrosity'], climate: 'tropical', hook: 'ป่าดิบชื้น หยก ออบซิเดียน สมุนไพรพิษ' }
];

// สถานการณ์ตั้งต้น (เขียนเอง)
export const SITUATIONS = [
  'ซุ่มโจมตี: มอนเห็นปาร์ตี้ก่อน ให้ปาร์ตี้ทอย Wisdom (Perception) กับ Stealth ของมอน',
  'เจอกันซึ่ง ๆ หน้า: ทั้งสองฝ่ายเห็นกันพร้อมกันในระยะ 2d6 × 10 ft.',
  'มอนกำลังพักหรือกินเหยื่อ ปาร์ตี้มีโอกาสแอบเข้าใกล้ก่อน',
  'มอนกำลังสู้กับกลุ่มอื่นอยู่ (พ่อค้า ทหาร หรือสัตว์อีกฝูง) ปาร์ตี้เลือกได้ว่าจะช่วยใคร',
  'มอนเฝ้ารังหรือของบางอย่าง จะสู้ถ้าปาร์ตี้เข้าใกล้เกินไป',
  'มอนบาดเจ็บหรือหิวโหย เริ่มที่ HP ครึ่งหนึ่งแต่ดุร้ายกว่าปกติ',
  'มอนอยากเจรจาหรือขอผ่านทาง ยังไม่ต้องสู้ถ้าปาร์ตี้ตอบดี',
  'มอนกำลังหนีบางอย่างที่น่ากลัวกว่า และอาจพุ่งชนปาร์ตี้',
  'มอนไล่ตามคนคนหนึ่งที่วิ่งมาหาปาร์ตี้เพื่อขอความช่วยเหลือ',
  'มอนตั้งด่านหรือดักทางบนเส้นทางที่ปาร์ตี้ต้องผ่าน',
  'มอนถูกใครบางคนควบคุมหรือส่งมา มีร่องรอยของผู้สั่งการอยู่ใกล้ ๆ',
  'เจอร่องรอยก่อน (รอยเท้า ซากเหยื่อ เสียง) ปาร์ตี้เลือกได้ว่าจะตามหรือเลี่ยง'
];
export const TIMES = ['รุ่งเช้า', 'กลางวัน', 'บ่าย', 'พลบค่ำ', 'กลางคืน', 'ดึกสงัด'];
// สภาพอากาศตามภูมิอากาศ (ข้อเสนอให้ DM เลือกใช้ ไม่ใช่กฎบังคับ)
export const WEATHER = {
  temperate: ['ฟ้าใส', 'เมฆครึ้ม', 'ฝนปรอย', 'ฝนหนัก: พื้นที่ Lightly Obscured', 'หมอกเช้า: Lightly Obscured', 'ลมแรง'],
  forest: ['แดดลอดใบไม้', 'ฝนปรอย', 'หมอกในป่า: Lightly Obscured', 'ฝนหนัก: Lightly Obscured', 'ใบไม้หนาทึบ: แสงสลัว (Dim Light) แม้กลางวัน'],
  coastal: ['ฟ้าใส ลมทะเล', 'หมอกทะเล: Heavily Obscured เกิน 60 ft.', 'พายุฝน: Lightly Obscured', 'คลื่นลมแรง'],
  mountain: ['ฟ้าใส อากาศเบาบาง', 'ลมแรงตามสันเขา', 'หมอกยอดเขา: Lightly Obscured', 'หิมะตกปรอย', 'หินถล่มเล็กน้อย: Difficult Terrain บางจุด'],
  arctic: ['หนาวจัดฟ้าใส', 'หิมะตก: Lightly Obscured', 'พายุหิมะ: Heavily Obscured', 'พื้นน้ำแข็ง: Difficult Terrain', 'ลมเย็นกัดผิว'],
  desert: ['แดดจ้าร้อนจัด', 'ลมร้อน', 'พายุทราย: Heavily Obscured', 'คืนหนาวเย็น', 'ภาพลวงตาที่ขอบฟ้า'],
  tropical: ['ร้อนชื้น', 'ฝนห่าใหญ่: Lightly Obscured', 'หมอกไอน้ำ: Lightly Obscured', 'ฟ้าใสหลังฝน', 'โคลนลื่น: Difficult Terrain'],
  urban: ['ควันจากโรงงาน Magitech: Lightly Obscured', 'ฝนปรอยบนถนนหิน', 'คืนแสงตะเกียงไฟ', 'ฝูงชนแน่น: Difficult Terrain', 'ฟ้าใส'],
  grim: ['ฟ้าหม่นไร้แดด', 'หมอกเทา: Lightly Obscured', 'ลมเย็นเงียบผิดปกติ', 'ฝนสีหมอง', 'ความมืดมาเร็วกว่าปกติ']
};
