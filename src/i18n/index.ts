/**
 * UI strings. `vi` is the source of truth: every other locale is typed as `Dict`, so a missing or extra
 * key fails `tsc`. `vi` and `en` ship in the main bundle; the rest are fetched when picked (src/i18n/locales).
 * To add a language: a file in src/i18n/locales, then LANGS, LANG_NAMES and LOADERS here.
 */
import { STORY_EN, STORY_VI, type Story } from '../data/story.ts'

export const LANGS = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'fr', 'de', 'es', 'pt'] as const
export type Lang = (typeof LANGS)[number]
/** Each language in its own words, for the picker. */
export const LANG_NAMES: Record<Lang, string> = {
  vi: 'Tiếng Việt', en: 'English', ja: '日本語', ko: '한국어', 'zh-CN': '简体中文', 'zh-TW': '繁體中文',
  th: 'ไทย', id: 'Indonesia', fr: 'Français', de: 'Deutsch', es: 'Español', pt: 'Português',
}

const vi = {
  appTitle: 'Đại Bác Hạt Dẻ', gameName: 'ĐẠI BÁC HẠT DẺ', subName: 'Timber Rush',
  loading: 'Đang lên dây cót...',
  tipCharge: 'Mẹo: Bắn vào Cổng\u00a0Nạp\u00a0Số để quân tăng gấp bội!', tipFire: 'Mẹo: Cổng Lửa giúp quân phá thành mạnh hơn.', tipTurtle: 'Mẹo: Rùa Khiên che cho lính đi sát phía sau.',
  version: 'Phiên bản {n}', sideDaily: '7 Ngày', sideQuests: 'Nhiệm vụ', sideTrial: 'Khổng Lồ',
  tagline: 'Kéo pháo nhân đội quân gỗ · Giành lại Hộp Nhạc',
  featGates: 'Cổng Nhân', featGiants: '3 Khổng Lồ', featAreas: '{n} Khu Vực',
  enter: 'CHƠI NGAY', 
  sound: 'Âm thanh', soundOn: 'Bật', soundOff: 'Tắt', language: 'Ngôn ngữ',
  settings: 'Cài đặt', replayIntro: 'Xem lại mở đầu', close: 'Đóng',
  skip: 'Bỏ qua', tapNext: 'Chạm để tiếp tục', tapStart: 'Chạm để vào xưởng',
  gears: 'Bánh Răng Vàng', amber: 'Đá Hổ Phách', musicBox: 'Hộp Nhạc',
  chapterMapTitle: 'Bản Đồ Chương', chapterProgress: 'Màn đã qua', chapterLockedToast: 'Hoàn thành màn trước để mở!', bossLabel: 'Boss: {n}', playStage: 'ĐÁNH · MÀN {n}', replayStage: 'Chơi lại màn đã qua', zoneUnlocked: 'Đã mở khóa', actLabel: 'Hồi {n}',
  area: 'Khu {n}', fight: 'ĐÁNH · MÀN {n}',
  chestTrayTitle: 'KHO RƯƠNG', chestSlotHint: 'Thắng màn', chestSlotToast: 'Thắng trận để rơi rương vào ô này!', chestTierWood: 'Gỗ', chestTierBronze: 'Đồng', chestTierRoyal: 'Hoàng Gia', chestHelp: 'Về kho rương', chestHelpDesc: 'Chạm rương để đếm giờ, đủ giờ thì mở.', chestMin: '{n}p', chestHour: '{n}g',
  levelShort: 'MÀN {n}', fireGate: 'LỬA', iceGate: 'BĂNG', brassGate: 'GIÁP', lootTime: 'GIỜ VÀNG',
  scarab: 'BỌ HUNG', turtle: 'RÙA KHIÊN', dragonfly: 'CHUỒN CHUỒN',
  boss_pincer: 'Càng Kẹp Sắt', boss_cactus: 'Bọ Gai Xương Rồng', boss_crab: 'Cua Thiếc Khổng Lồ',
  boss_furnace: 'Lò Nung Bọ Thép', boss_king: 'Vua Cánh Cứng Đen',
  shake: 'Rung màn hình',
  dragHint: 'Giữ và kéo để bắn', pause: 'Tạm dừng', resume: 'TIẾP TỤC', retry: 'CHƠI LẠI', next: 'MÀN TIẾP THEO',
  enemyHpLeft: 'Thành địch {n}%', waveSurge: 'ĐỢT PHẢN CÔNG!',
  toLobby: 'Về sảnh', winTitle: 'THẮNG TRẬN!', loseTitle: 'THUA MẤT RỒI', 
  tabShop: 'Cửa Hàng', tabCards: 'Thẻ Bài', tabArena: 'Đấu Trường', tabWorkshop: 'Xưởng Gỗ', tabBook: 'Sổ Tay',
  cardsLead: 'Mở khóa và nâng cấp bằng Mảnh Thẻ + Bánh Răng, rồi trang bị cho trận sau.',
  workLead: 'Sửa từng món để xưởng tự đẻ Bánh Răng nhanh hơn.',
  bookLead: 'Những trang ghi chép của người thợ già.',
  bookStory: 'Câu chuyện', bookAreas: '{n} Khu Vực', bookFoes: 'Đối thủ', bookHere: 'Đang ở đây', bookLocked: 'Chưa tới',
  lv: 'Cấp {n}',
  card_chestnut: 'Pháo Hạt Dẻ', card_twin: 'Pháo Đôi Kép', card_ember: 'Pháo Lửa Nung',
  card_wood: 'Lính Gỗ', card_pine: 'Lính Hạt Thông Tầm Xa', card_bronze: 'Lính Giáp Đồng',
  card_scarab: 'Bọ Hung', card_turtle: 'Rùa Khiên Sồi', card_dragonfly: 'Chuồn Chuồn Bom',
  note_chestnut: 'Hai viên mỗi loạt, đều tay.', note_twin: 'Hai nòng bắn hai làn cách xa.', note_ember: 'Quả thông rực lửa bay thẳng.',
  note_wood: 'Chạy nhanh, lấy đông làm mạnh.', note_pine: 'Ném hạt từ xa, chỉ chịu nửa đòn.', note_bronze: 'Giáp đồng đỡ đòn đầu, bước chậm.',
  note_scarab: 'Húc bay cả cụm địch, phá thành.', note_turtle: 'Che cho lính đi sát phía sau.', note_dragonfly: 'Bay qua tường, thả bom.',
  groupCannon: 'Đại Bác', groupSoldier: 'Lính', groupChamp: 'Khổng Lồ',
  equip: 'Trang bị', equipped: '✓ Đang dùng', unlock: 'Mở khóa', upgrade: 'Nâng cấp', maxed: 'TỐI ĐA', locked: 'Chưa mở khóa',
  statFire: 'Nhịp bắn +{n}%', statHp: 'Máu & sát thương +{n}%', statPower: 'Sức mạnh +{n}%', statRage: 'Nạp Nộ +{n}%', shards: 'Mảnh Thẻ',
  chest_wood: 'Rương Gỗ', chest_bronze: 'Rương Đồng', chest_royal: 'Rương Hoàng Gia',
  unlockChest: 'Mở khóa', openChest: 'MỞ', rush: 'Mở ngay bằng {n} Hổ Phách', 
  gotTitle: 'Phần thưởng', ok: 'NHẬN', gotCard: 'Thẻ mới: {n}',
  harvest: 'THU HOẠCH', afkTitle: 'Xưởng làm việc treo máy', perHour: '{n}/giờ', harvested: 'Thu hoạch treo máy',
  part_saw: 'Bàn Cưa', part_mill: 'Cối Xay Gió', part_lantern: 'Đèn Lồng Dầu', part_box: 'Hộp Nhạc Trung Tâm',
  daily: 'Đăng Nhập 7 Ngày', day: 'Ngày {n}', claim: 'NHẬN QUÀ', claimed: 'Hôm nay đã nhận, mai ghé lại nhé.',
  quests: 'Nhiệm Vụ Ngày', quest_win1: 'Thắng 1 trận', quest_win3: 'Thắng 3 trận', quest_chest: 'Mở 1 rương', quest_upgrade: 'Nâng cấp 1 lần', quest_summon: 'Gọi 1 Khổng Lồ',
  take: 'Nhận', done: 'Xong',
  need_gears: 'Thiếu Bánh Răng', need_amber: 'Thiếu Hổ Phách', need_max: 'Đã tối đa',
  bookPieces: 'Bộ sưu tập Dây Cót {n}/5', bookBosses: '{n} Boss', unmet: 'Chưa gặp', fromLevel: 'Gặp ở màn {n}',
  foe_enemy: 'Bọ Lính', foe_armored: 'Bọ Giáp', foe_bomber: 'Bọ Cảm Tử',
  foe_enemyd: 'Đi thành đàn, một lính gỗ đổi một bọ.', foe_armoredd: 'Lớn và chậm, cần nhiều lính mới hạ.', foe_bomberd: 'Lao rất nhanh theo làn được báo trước.',
  boss_pincerd: 'Khiên xoay chặn hạt dẻ: canh khe hở.', boss_cactusd: 'Liên tục thả bọ cảm tử.', boss_crabd: 'Phun tơ khóa cổng một bên.',
  boss_furnaced: 'Vừa khóa cổng vừa thả cảm tử.', boss_kingd: 'Có đủ mọi chiêu của bốn tướng.',
  secMarket: 'Chợ Ngày',
  p_first_purchase: 'Gói Nạp Đầu', p_first_purchased: 'Pháo Lửa Nung + 300 Hổ Phách + 1 Rương Hoàng Gia',
  p_no_ads_vip: 'Bỏ Quảng Cáo & Tốc ×2', p_no_ads_vipd: 'Nhận thưởng ngay không cần xem, mở vĩnh viễn nút ×2',
  p_timber_pass: 'Vé Mùa Hộp Nhạc', p_timber_passd: '20 mốc Hoàng Gia, mốc cuối tặng Pháo Vàng',
  firstDouble: '×2 lần đầu', owned: '✓ Đã sở hữu',
  freeGift: 'Quà Miễn Phí Hôm Nay', freeGiftDone: 'Mai có quà mới',
  restore: 'Khôi phục gói mua', restored: 'Đã khôi phục {n} gói', restoreNone: 'Không có gói nào để khôi phục',
  sandboxNote: 'Bản thử nghiệm nội bộ — chưa trừ tiền thật', cancel: 'Hủy',
  adTitle: 'Quảng cáo mô phỏng', adNote: 'Bản thử trên web: phần thưởng đến sau {n} giây',
  x3Gears: '×3 Bánh Răng', speedup: 'Cắt nhanh 2 giờ chờ',
  chestAddedToSlot: 'Đã vào ô',
  chestTrayFull: 'Kho đầy {n}',
  claimedX3: 'ĐÃ NHẬN ×3',
  nearMissTag: 'SUÝT THẮNG!',
  statsSurvivors: 'Quân sống sót',
  statsTime: 'Thời gian',
  statsCannon: 'Pháo',
  upgradeCards: 'NÂNG THẺ',
  loseTip: 'Nâng cấp Thẻ Bài và nhắm Cổng ×2',
  enemyFort: 'Thành Địch',
  springPiece: 'Mảnh Dây Cót',
  trial: 'Dùng thử Khổng Lồ', trialLead: 'Miễn phí 1 trận, cấp {n}, Nộ đầy sẵn.', trialGo: 'Thử',
  revive: 'HỒI SINH', reviveNote: 'Suýt thắng! Đẩy lùi toàn bộ quân địch',
  quickAfk: 'Nhận nhanh 2 giờ', quickLeft: 'Còn {n} lượt hôm nay', speed: 'Tốc độ trận',
  passLead: 'Mốc {n}/20 · Thắng trận +10, nhiệm vụ +5 điểm', passFree: 'Miễn phí', passRoyal: 'Hoàng Gia', passOpen: 'Xem mốc',
  autoByLocation: 'Tự động theo vị trí', autoShort: 'Tự động', manualShort: 'Chọn tay', fromDevice: 'Theo thiết bị', fromZone: 'Múi giờ', refreshLocation: 'Cập nhật lại vị trí',
  refreshing: 'Đang cập nhật…', locationUpdated: 'Đã cập nhật vị trí', locationFailed: 'Chưa lấy được vị trí, thử lại sau', locationNote: 'Chỉ dùng mã quốc gia ẩn danh, không dùng GPS.', langChoice: 'Tùy chọn ngôn ngữ',
  skinGold: 'Pháo Hạt Dẻ Vàng Hoàng Kim', privacy: 'Quyền riêng tư',
  bestValue: '×{n} GIÁ TRỊ', resetIn: 'Làm mới sau {n}', vipTitle: 'Bỏ QC & ×2', vipShort: 'Nhận ngay QC · Mở ×2 tốc', passShort: '20 mốc · Pháo Vàng', giftReady: 'Có quà', getMore: 'Mua thêm {n}',
  subDeals: 'Ưu Đãi', subChests: 'Rương', subMarket: 'Chợ', subCurrency: 'Tiền Tệ',
  subSkins: 'Skin', free: 'MIỄN PHÍ', claimToday: 'Nhận hôm nay', vipDaily: '+{n} Hổ Phách mỗi ngày',
  claimAll: 'Nhận Hết', zonePack: 'Gói {n}', endsIn: 'Còn {n}', popular: 'Phổ Biến',
  saver: 'Tiết Kiệm', gearBags: 'Túi Bánh Răng', reroll: 'Làm mới', rerollDone: 'Hết lượt làm mới hôm nay',
  stacks: 'Cụm mảnh', stacksOf: 'Mảnh thẻ {n}', oddsRare: 'Mảnh hiếm (mỗi cụm)', oddsCommon: 'Mảnh thường (mỗi cụm)',
  odds: 'Tỷ lệ rương', oddsNote: 'Một rương không lặp thẻ. Thẻ đã tối đa được loại ra, tỷ lệ chia lại cho thẻ còn lại.', pityRule: 'Rương Hoàng Gia: cứ {n} rương liên tiếp chắc chắn có ít nhất 1 cụm mảnh hiếm.', pityLeft: 'Chắc chắn có mảnh hiếm trong {n} rương tới',
  contents: 'Bên trong gồm', chestSlotNote: 'Rương kèm gói vào ô rương ở Đấu Trường; hết ô thì mở ngay.', p_amber: '{n} Đá Hổ Phách', skinCannons: 'Skin Pháo',
  skinHats: 'Skin Mũ Lính', skinNote: 'Skin chỉ đổi ngoại hình, không tăng sức mạnh.', buy: 'Mua', fromPass: 'Mốc 20 Vé Mùa',
  skin_oak_default: 'Gỗ Sồi Cổ Điển', skin_cannon_red: 'Sơn Mài Đỏ', skin_cannon_snow: 'Băng Tuyết', skin_cannon_gold: 'Vàng Hoàng Kim',
  skin_leaf_default: 'Mũ Lá Xanh', skin_hat_autumn: 'Mũ Lá Thu', skin_hat_bronze: 'Nón Đồng Cổ',
  windSeal: 'Ấn Mùa Gió',
  boss_mantis: 'Bọ Ngựa Kính', boss_mantisd: 'Vừa đánh vừa thả bọ cảm tử.',
  boss_termite: 'Mối Sắt Mọt Sách', boss_termited: 'Khiên xoay, lại phun tơ khóa cổng.',
  boss_koi: 'Cá Chép Thiết Giáp', boss_koid: 'Khiên xoay và lao cảm tử.',
  boss_spore: 'Nấm Chúa Bào Tử', boss_spored: 'Khóa cổng và thả cảm tử cùng lúc.',
  boss_miller: 'Đại Tướng Cối Xay', boss_millerd: 'Đủ cả khiên, tơ và cảm tử.',
}
export type Dict = typeof vi
export type Key = keyof Dict

const en: Dict = {
  appTitle: 'Timber Rush: Cannon Wars', gameName: 'TIMBER RUSH', subName: 'Cannon Wars',
  loading: 'Winding up…',
  tipCharge: 'Tip: Shoot a Charge Gate to multiply your army!', tipFire: 'Tip: Fire Gates make soldiers hit forts harder.', tipTurtle: 'Tip: The Turtle covers soldiers close behind.',
  version: 'Version {n}', sideDaily: '7 Days', sideQuests: 'Quests', sideTrial: 'Giant',
  tagline: 'Multiply your wooden army · Save the Music Box',
  featGates: '× Gates', featGiants: '3 Giants', featAreas: '{n} Areas',
  enter: 'PLAY NOW', 
  sound: 'Sound', soundOn: 'On', soundOff: 'Off', language: 'Language',
  settings: 'Settings', replayIntro: 'Replay the intro', close: 'Close',
  skip: 'Skip', tapNext: 'Tap to continue', tapStart: 'Tap to enter the workshop',
  gears: 'Gold Gears', amber: 'Amber', musicBox: 'Music Box',
  chapterMapTitle: 'Chapter Map', chapterProgress: 'Levels cleared', chapterLockedToast: 'Clear the previous level first!', bossLabel: 'Boss: {n}', playStage: 'FIGHT · LEVEL {n}', replayStage: 'Replay a cleared level', zoneUnlocked: 'Unlocked', actLabel: 'Act {n}',
  area: 'Area {n}', fight: 'FIGHT · LEVEL {n}',
  chestTrayTitle: 'CHESTS', chestSlotHint: 'Win a level', chestSlotToast: 'Win a battle to drop a chest here!', chestTierWood: 'Wood', chestTierBronze: 'Bronze', chestTierRoyal: 'Royal', chestHelp: 'About chests', chestHelpDesc: 'Tap a chest to start its timer, then open it.', chestMin: '{n}m', chestHour: '{n}h',
  levelShort: 'LEVEL {n}', fireGate: 'FIRE', iceGate: 'ICE', brassGate: 'BRASS', lootTime: 'LOOT TIME',
  scarab: 'SCARAB', turtle: 'TURTLE', dragonfly: 'DRAGONFLY',
  boss_pincer: 'Iron Pincer', boss_cactus: 'Cactus Spine Beetle', boss_crab: 'Giant Tin Crab',
  boss_furnace: 'Steel Furnace Beetle', boss_king: 'Black Beetle King',
  shake: 'Screen shake',
  dragHint: 'Hold and drag to fire', pause: 'Pause', resume: 'RESUME', retry: 'PLAY AGAIN', next: 'NEXT LEVEL',
  enemyHpLeft: 'Enemy fort {n}%', waveSurge: 'COUNTER-ATTACK!',
  toLobby: 'Back to lobby', winTitle: 'VICTORY!', loseTitle: 'OVERRUN', 
  tabShop: 'Shop', tabCards: 'Cards', tabArena: 'Arena', tabWorkshop: 'Workshop', tabBook: 'Journal',
  cardsLead: 'Unlock and upgrade with Card Shards + Gears, then equip for the next battle.',
  workLead: 'Repair each piece so the workshop earns Gears faster.',
  bookLead: 'Pages from the old toymaker’s notes.',
  bookStory: 'The story', bookAreas: '{n} Areas', bookFoes: 'Foes', bookHere: 'You are here', bookLocked: 'Not reached',
  lv: 'Lv. {n}',
  card_chestnut: 'Chestnut Cannon', card_twin: 'Twin Cannon', card_ember: 'Ember Cannon',
  card_wood: 'Wood Soldier', card_pine: 'Pine-nut Ranger', card_bronze: 'Bronze Guard',
  card_scarab: 'Timber Scarab', card_turtle: 'Oakshield Turtle', card_dragonfly: 'Bomb Dragonfly',
  note_chestnut: 'Two nuts a volley, steady.', note_twin: 'Two barrels, two wide lanes.', note_ember: 'Burning cones fly straight.',
  note_wood: 'Quick, and strong in numbers.', note_pine: 'Throws from range, takes half a blow.', note_bronze: 'Brass stops the first hit; slow.',
  note_scarab: 'Flings packs aside, cracks forts.', note_turtle: 'Covers soldiers close behind.', note_dragonfly: 'Flies over walls and bombs.',
  groupCannon: 'Cannons', groupSoldier: 'Soldiers', groupChamp: 'Giants',
  equip: 'Equip', equipped: '✓ Equipped', unlock: 'Unlock', upgrade: 'Upgrade', maxed: 'MAX', locked: 'Locked',
  statFire: 'Fire rate +{n}%', statHp: 'Health & damage +{n}%', statPower: 'Power +{n}%', statRage: 'Rage gain +{n}%', shards: 'Card Shards',
  chest_wood: 'Wood Chest', chest_bronze: 'Bronze Chest', chest_royal: 'Royal Chest',
  unlockChest: 'Unlock', openChest: 'OPEN', rush: 'Open now for {n} Amber', 
  gotTitle: 'Rewards', ok: 'COLLECT', gotCard: 'New card: {n}',
  harvest: 'HARVEST', afkTitle: 'The workshop works while you are away', perHour: '{n}/h', harvested: 'Idle harvest',
  part_saw: 'Saw Table', part_mill: 'Windmill', part_lantern: 'Oil Lantern', part_box: 'Grand Music Box',
  daily: '7-Day Gift', day: 'Day {n}', claim: 'CLAIM', claimed: 'Claimed today. See you tomorrow.',
  quests: 'Daily Quests', quest_win1: 'Win 1 battle', quest_win3: 'Win 3 battles', quest_chest: 'Open 1 chest', quest_upgrade: 'Upgrade once', quest_summon: 'Call 1 giant',
  take: 'Claim', done: 'Done',
  need_gears: 'Not enough Gears', need_amber: 'Not enough Amber', need_max: 'Already maxed',
  bookPieces: 'Spring Piece collection {n}/5', bookBosses: '{n} Bosses', unmet: 'Not met', fromLevel: 'Appears at level {n}',
  foe_enemy: 'Beetle Scout', foe_armored: 'Armoured Beetle', foe_bomber: 'Kamikaze Beetle',
  foe_enemyd: 'Comes in packs: one soldier for one beetle.', foe_armoredd: 'Big and slow, takes many soldiers.', foe_bomberd: 'Charges fast down a marked lane.',
  boss_pincerd: 'A turning shield blocks nuts: find the gap.', boss_cactusd: 'Keeps sending kamikazes.', boss_crabd: 'Webs lock one side’s gates.',
  boss_furnaced: 'Webs and kamikazes together.', boss_kingd: 'Every trick of the other four.',
  secMarket: 'Daily Market',
  p_first_purchase: 'Starter Pack', p_first_purchased: 'Ember Cannon + 300 Amber + 1 Royal Chest',
  p_no_ads_vip: 'No Ads & ×2 Speed', p_no_ads_vipd: 'Rewards without watching, plus ×2 battles for good',
  p_timber_pass: 'Music Box Pass', p_timber_passd: '20 Royal tiers, the last gives the Golden Cannon',
  firstDouble: '×2 first time', owned: '✓ Owned',
  freeGift: 'Free Daily Gift', freeGiftDone: 'A new one tomorrow',
  restore: 'Restore Purchases', restored: 'Purchases restored: {n}', restoreNone: 'Nothing to restore',
  sandboxNote: 'Internal test build — no real money is charged', cancel: 'Cancel',
  adTitle: 'Simulated ad', adNote: 'Web test build: your reward arrives in {n} seconds',
  x3Gears: '×3 Gears', speedup: 'Skip 2 hours of waiting',
  chestAddedToSlot: 'In your tray',
  chestTrayFull: 'Tray full {n}',
  claimedX3: 'CLAIMED ×3',
  nearMissTag: 'SO CLOSE!',
  statsSurvivors: 'Survivors',
  statsTime: 'Time',
  statsCannon: 'Cannon',
  upgradeCards: 'UPGRADE',
  loseTip: 'Upgrade your cards and aim for ×2 gates',
  enemyFort: 'Enemy Fort',
  springPiece: 'Spring Piece',
  trial: 'Try a Giant', trialLead: 'One free battle at Lv. {n}, Rage already full.', trialGo: 'Try',
  revive: 'REVIVE', reviveNote: 'So close! Throw every enemy back',
  quickAfk: 'Collect 2 hours now', quickLeft: '{n} left today', speed: 'Battle speed',
  passLead: 'Tier {n}/20 · Win +10, daily quest +5 points', passFree: 'Free', passRoyal: 'Royal', passOpen: 'View tiers',
  autoByLocation: 'Automatic by location', autoShort: 'Auto', manualShort: 'Manual', fromDevice: 'Device', fromZone: 'Time zone', refreshLocation: 'Refresh location',
  refreshing: 'Refreshing…', locationUpdated: 'Location updated', locationFailed: 'Could not get location, try later', locationNote: 'Uses only an anonymous country code, never GPS.', langChoice: 'Language choice',
  skinGold: 'Golden Chestnut Cannon', privacy: 'Privacy',
  bestValue: '×{n} VALUE', resetIn: 'Resets in {n}', vipTitle: 'No Ads & ×2', vipShort: 'Instant ad rewards · ×2 speed', passShort: '20 tiers · Gold Cannon', giftReady: 'Gift ready', getMore: 'Get more {n}',
  subDeals: 'Deals', subChests: 'Chests', subMarket: 'Market', subCurrency: 'Currency',
  subSkins: 'Skins', free: 'FREE', claimToday: 'Claim today', vipDaily: '+{n} Amber every day',
  claimAll: 'Claim All', zonePack: '{n} Pack', endsIn: 'Ends in {n}', popular: 'Popular',
  saver: 'Best Saver', gearBags: 'Gear Bags', reroll: 'Refresh', rerollDone: 'No refreshes left today',
  stacks: 'Shard stacks', stacksOf: 'Shards {n}', oddsRare: 'Rare (per stack)', oddsCommon: 'Common (per stack)',
  odds: 'Chest odds', oddsNote: 'No card repeats within a chest. Maxed cards are left out and their odds are shared by the rest.', pityRule: 'Royal Chest: at least one rare stack is guaranteed within every {n} chests.', pityLeft: 'Rare guaranteed within {n} chests',
  contents: 'What you get', chestSlotNote: 'The included chest goes to an Arena slot, or opens at once if all are full.', p_amber: '{n} Amber', skinCannons: 'Cannon Skins',
  skinHats: 'Soldier Hats', skinNote: 'Skins change looks only, never strength.', buy: 'Buy', fromPass: 'Pass tier 20',
  skin_oak_default: 'Classic Oak', skin_cannon_red: 'Red Lacquer', skin_cannon_snow: 'Frost and Snow', skin_cannon_gold: 'Royal Gold',
  skin_leaf_default: 'Green Leaf Hat', skin_hat_autumn: 'Autumn Leaf Hat', skin_hat_bronze: 'Old Bronze Hat',
  windSeal: 'Wind Seal',
  boss_mantis: 'Glass Mantis', boss_mantisd: 'Fights while sending kamikazes.',
  boss_termite: 'Bookworm Iron Termite', boss_termited: 'A turning shield, and webs on your gates.',
  boss_koi: 'Armoured Koi', boss_koid: 'A turning shield and kamikaze charges.',
  boss_spore: 'Spore Mushroom Lord', boss_spored: 'Webs and kamikazes together.',
  boss_miller: 'Windmill General', boss_millerd: 'Shield, webs and kamikazes all at once.',
}

export interface Locale { dict: Dict; story: Story }

const loaded: Partial<Record<Lang, Locale>> = { vi: { dict: vi, story: STORY_VI }, en: { dict: en, story: STORY_EN } }
const LOADERS: Record<Exclude<Lang, 'vi' | 'en'>, () => Promise<{ default: Locale }>> = {
  ja: () => import('./locales/ja.ts'),
  ko: () => import('./locales/ko.ts'),
  'zh-CN': () => import('./locales/zh-CN.ts'),
  'zh-TW': () => import('./locales/zh-TW.ts'),
  th: () => import('./locales/th.ts'),
  id: () => import('./locales/id.ts'),
  fr: () => import('./locales/fr.ts'),
  de: () => import('./locales/de.ts'),
  es: () => import('./locales/es.ts'),
  pt: () => import('./locales/pt.ts'),
}

export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang)

/** The supported language closest to a browser tag such as "pt-BR" or "zh-Hant-HK", or null. */
export function matchTag(tag: string): Lang | null {
  const [base, ...rest] = tag.toLowerCase().split(/[-_]/)
  if (base === 'zh') return rest.some((p) => p === 'hant' || p === 'tw' || p === 'hk' || p === 'mo') ? 'zh-TW' : 'zh-CN'
  // Indonesian still arrives as the old code "in" on some Android webviews.
  const code = base === 'in' ? 'id' : base
  return isLang(code) ? code : null
}

export const detectLang = (tag: string): Lang => matchTag(tag) ?? 'en'

/** Resolves true once `lang` can be used. False (offline, say) leaves the current language in place. */
export async function loadLang(lang: Lang): Promise<boolean> {
  if (loaded[lang]) return true
  try {
    loaded[lang] = (await LOADERS[lang as keyof typeof LOADERS]()).default
    return true
  } catch {
    return false
  }
}

const locale = (lang: Lang) => loaded[lang] ?? loaded.en!
export const storyFor = (lang: Lang) => locale(lang).story

export function translate(lang: Lang, key: Key, n?: number | string) {
  const s = locale(lang).dict[key]
  return n === undefined ? s : s.replace('{n}', String(n))
}
