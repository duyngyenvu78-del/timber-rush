/**
 * UI strings. `vi` is the source of truth: every other locale is typed as `Dict`,
 * so a missing or extra key fails `tsc`. To add a language, add it to LANGS and DICTS
 * (and its block in data/story.ts).
 */
export const LANGS = ['vi', 'en'] as const
export type Lang = (typeof LANGS)[number]

const vi = {
  appTitle: 'Đại Bác Hạt Dẻ', gameName: 'ĐẠI BÁC HẠT DẺ', subName: 'Timber Rush',
  loading: 'Đang lên dây cót…',
  tagline: 'Bắn hạt dẻ nhân đội quân gỗ · Giành lại Hộp Nhạc',
  featGates: 'Cổng Nhân Nguyên Tố', featGiants: '3 Khổng Lồ', featAreas: '5 Khu Vực',
  enter: 'VÀO XƯỞNG GỖ', watchIntro: 'Xem Mở Đầu',
  sound: 'Âm thanh', soundOn: 'Bật', soundOff: 'Tắt', language: 'Ngôn ngữ',
  settings: 'Cài đặt', replayIntro: 'Xem lại mở đầu', close: 'Đóng',
  skip: 'Bỏ qua', tapNext: 'Chạm để tiếp tục', tapStart: 'Chạm để vào xưởng',
  gears: 'Bánh Răng Vàng', amber: 'Đá Hổ Phách', musicBox: 'Hộp Nhạc',
  area: 'Khu {n}', chest: 'Ô rương trống', fight: 'ĐÁNH · MÀN {n}',
  levelShort: 'MÀN {n}', fireGate: 'LỬA', iceGate: 'BĂNG', brassGate: 'GIÁP', lootTime: 'GIỜ VÀNG',
  scarab: 'BỌ HUNG', turtle: 'RÙA KHIÊN', dragonfly: 'CHUỒN CHUỒN',
  boss_pincer: 'Càng Kẹp Sắt', boss_cactus: 'Bọ Gai Xương Rồng', boss_crab: 'Cua Thiếc Khổng Lồ',
  boss_furnace: 'Lò Nung Bọ Thép', boss_king: 'Vua Cánh Cứng Đen',
  springWon: '+1 Mảnh Dây Cót · Hộp Nhạc {n}/5', shake: 'Rung màn hình',
  dragHint: 'Giữ và kéo để bắn', pause: 'Tạm dừng', resume: 'TIẾP TỤC', retry: 'CHƠI LẠI', next: 'MÀN TIẾP THEO',
  toLobby: 'Về sảnh', winTitle: 'THẮNG TRẬN!', loseTitle: 'THUA MẤT RỒI', fortLeft: 'Thành địch còn {n}% máu',
  reward: '+{n} Bánh Răng', demo: 'Trận mẫu phía sau',
  tabShop: 'Cửa Hàng', tabCards: 'Thẻ Bài', tabArena: 'Đấu Trường', tabWorkshop: 'Xưởng Gỗ', tabBook: 'Sổ Tay',
  shopLead: 'Quầy hàng của xưởng: đổi Bánh Răng và Hổ Phách lấy đồ nghề cho chuyến đi.',
  shop1: 'Rương Gỗ Sồi', shop1d: 'Chứa thẻ cổng và bánh răng, mở ngay trên bàn thợ.',
  shop2: 'Túi Hổ Phách', shop2d: 'Nhựa cây mùa thu đông lại, dùng để lên dây những món quý.',
  shop3: 'Nước Sơn Đại Bác', shop3d: 'Khoác lớp sơn mài mới cho khẩu pháo của Sóc Nâu.',
  cardsLead: 'Thẻ cổng quyết định đạn hạt dẻ nhân lên thế nào khi bay qua.',
  card1: 'Cổng Lửa', card1d: 'Hạt dẻ nhân đôi và bén lửa, đốt khiên gỗ.',
  card2: 'Cổng Sương', card2d: 'Làm chậm cả đàn bọ đang tràn tới.',
  card3: 'Cổng Sét Đồng', card3d: 'Tia điện nhảy giữa các con bọ đứng gần nhau.',
  card4: 'Cổng Lá Thu', card4d: 'Cơn lốc lá nhân ba đội quân gỗ.',
  workLead: 'Bàn chế tác: gắn lại từng bộ phận để khẩu pháo mạnh hơn.',
  work1: 'Nòng Đại Bác', work1d: 'Hạt dẻ bay nhanh và đập mạnh hơn.',
  work2: 'Lò Xo Dây Cót', work2d: 'Rút ngắn thời gian giữa hai lần bắn.',
  work3: 'Kho Hạt Dẻ', work3d: 'Mang được nhiều đạn hơn vào mỗi trận.',
  bookLead: 'Những trang ghi chép của người thợ già.',
  bookStory: 'Câu chuyện', bookAreas: '5 Khu Vực', bookFoes: 'Đối thủ', bookHere: 'Đang ở đây', bookLocked: 'Chưa tới',
  lv: 'Cấp {n}',
}
export type Dict = typeof vi
export type Key = keyof Dict

const en: Dict = {
  appTitle: 'Timber Rush: Cannon Wars', gameName: 'TIMBER RUSH', subName: 'Cannon Wars',
  loading: 'Winding up…',
  tagline: 'Fire chestnuts, multiply your wooden army · Win back the Music Box',
  featGates: 'Elemental Gates', featGiants: '3 Giants', featAreas: '5 Areas',
  enter: 'ENTER THE WORKSHOP', watchIntro: 'Watch the intro',
  sound: 'Sound', soundOn: 'On', soundOff: 'Off', language: 'Language',
  settings: 'Settings', replayIntro: 'Replay the intro', close: 'Close',
  skip: 'Skip', tapNext: 'Tap to continue', tapStart: 'Tap to enter the workshop',
  gears: 'Gold Gears', amber: 'Amber', musicBox: 'Music Box',
  area: 'Area {n}', chest: 'Empty chest slot', fight: 'FIGHT · LEVEL {n}',
  levelShort: 'LEVEL {n}', fireGate: 'FIRE', iceGate: 'ICE', brassGate: 'BRASS', lootTime: 'LOOT TIME',
  scarab: 'SCARAB', turtle: 'TURTLE', dragonfly: 'DRAGONFLY',
  boss_pincer: 'Iron Pincer', boss_cactus: 'Cactus Spine Beetle', boss_crab: 'Giant Tin Crab',
  boss_furnace: 'Steel Furnace Beetle', boss_king: 'Black Beetle King',
  springWon: '+1 Spring Piece · Music Box {n}/5', shake: 'Screen shake',
  dragHint: 'Hold and drag to fire', pause: 'Pause', resume: 'RESUME', retry: 'PLAY AGAIN', next: 'NEXT LEVEL',
  toLobby: 'Back to lobby', winTitle: 'VICTORY!', loseTitle: 'OVERRUN', fortLeft: 'Enemy fortress at {n}% health',
  reward: '+{n} Gears', demo: 'Live battle backdrop',
  tabShop: 'Shop', tabCards: 'Cards', tabArena: 'Arena', tabWorkshop: 'Workshop', tabBook: 'Journal',
  shopLead: 'The workshop counter: trade Gears and Amber for supplies.',
  shop1: 'Oak Chest', shop1d: 'Holds gate cards and gears, opened right on the workbench.',
  shop2: 'Amber Pouch', shop2d: 'Hardened autumn sap, used to wind the rarest pieces.',
  shop3: 'Cannon Lacquer', shop3d: 'A fresh coat of paint for Hazel’s cannon.',
  cardsLead: 'Gate cards decide how your chestnuts multiply as they fly through.',
  card1: 'Ember Gate', card1d: 'Chestnuts double and catch fire, burning wooden shields.',
  card2: 'Mist Gate', card2d: 'Slows the whole incoming swarm.',
  card3: 'Brass Spark Gate', card3d: 'Lightning jumps between beetles standing close.',
  card4: 'Autumn Leaf Gate', card4d: 'A leaf whirlwind triples your wooden army.',
  workLead: 'The crafting bench: refit each part to strengthen the cannon.',
  work1: 'Cannon Barrel', work1d: 'Chestnuts fly faster and hit harder.',
  work2: 'Wind-up Spring', work2d: 'Less waiting between two shots.',
  work3: 'Chestnut Store', work3d: 'Carry more ammo into every battle.',
  bookLead: 'Pages from the old toymaker’s notes.',
  bookStory: 'The story', bookAreas: '5 Areas', bookFoes: 'Foes', bookHere: 'You are here', bookLocked: 'Not reached',
  lv: 'Lv. {n}',
}

export const DICTS: Record<Lang, Dict> = { vi, en }

export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang)

export function translate(lang: Lang, key: Key, n?: number) {
  const s = DICTS[lang][key]
  return n === undefined ? s : s.replace('{n}', String(n))
}
