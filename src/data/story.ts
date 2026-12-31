import type { Lang } from '../i18n.ts'
import type { Portrait } from '../art/scenes.ts'

export interface Story {
  title: string
  synopsis: string
  /** Three intro cutscene frames. */
  intro: [string, string, string]
  areas: [string, string, string, string, string]
  areaNotes: [string, string, string, string, string]
  giants: { id: Portrait; name: string; note: string }[]
  king: { name: string; note: string }
}

export const SPRING_PIECES = 5

export const STORY: Record<Lang, Story> = {
  vi: {
    title: 'Xưởng Đồ Chơi Mùa Thu',
    synopsis:
      'Trong Xưởng Đồ Chơi Mùa Thu, Hộp Nhạc năm dây cót giữ cho mọi món đồ gỗ biết cười, biết chạy. Một đêm gió lạnh, Vua Cánh Cứng Đen kéo quân tới cướp nhịp. Hộp Nhạc vỡ tung thành 5 Mảnh Dây Cót, rơi khắp năm khu vực. Sóc Nâu, cậu thợ học việc, đẩy khẩu Đại Bác Hạt Dẻ ra khỏi kho và lên đường nhặt lại từng mảnh.',
    intro: [
      'Ở Xưởng Đồ Chơi Mùa Thu, Hộp Nhạc năm dây cót ngân nga, và mọi món đồ gỗ đều biết vui.',
      'Vua Cánh Cứng Đen ập tới! Hộp Nhạc vỡ thành 5 Mảnh Dây Cót, bay đi khắp nơi.',
      'Sóc Nâu châm lửa Đại Bác Hạt Dẻ. Đến lúc giành lại xưởng rồi!',
    ],
    areas: ['Bàn Thợ Mộc', 'Kệ Chậu Cây', 'Máng Nước Sân Vườn', 'Lò Rèn Đồng', 'Gác Mái Vương Thành'],
    areaNotes: [
      'Mùn cưa còn ấm. Bọ lính đầu tiên bò lên từ chân bàn.',
      'Đất ẩm và rễ cây che chở lũ bọ đào hầm.',
      'Dòng nước cuốn mọi thứ, phải canh góc bắn.',
      'Đồng nung đỏ, nơi Vua đúc giáp cho quân mình.',
      'Ngai gỗ mục trên đỉnh xưởng, nơi mảnh cuối cùng đang chờ.',
    ],
    giants: [
      { id: 'beetle', name: 'Bọ Hung Gỗ', note: 'Húc bay cả cụm địch và phá thành rất nhanh.' },
      { id: 'turtle', name: 'Rùa Khiên Sồi', note: 'Đi chậm, mở khiên che cho đội quân gỗ đi sát sau lưng.' },
      { id: 'dragonfly', name: 'Chuồn Chuồn Bom', note: 'Bay qua tường gai, thả hạt nổ xuống pháo địch và thành.' },
    ],
    king: { name: 'Vua Cánh Cứng Đen', note: 'Giáp thép lạnh. Muốn cả thế giới đồ chơi nín lặng.' },
  },
  en: {
    title: 'The Autumn Toy Workshop',
    synopsis:
      'In the Autumn Toy Workshop, a five-spring Music Box keeps every wooden toy laughing and running. One cold night the Black Beetle King marches in to steal the tune. The box bursts into 5 Spring Pieces, scattered across five areas. Hazel the squirrel, the young apprentice, rolls the Chestnut Cannon out of the shed to win back every piece.',
    intro: [
      'In the Autumn Toy Workshop a five-spring Music Box hums, and every wooden toy is happy.',
      'The Black Beetle King attacks! The Music Box shatters into 5 Spring Pieces.',
      'Hazel lights the Chestnut Cannon. Time to take the workshop back!',
    ],
    areas: ['Carpenter’s Bench', 'Flowerpot Shelf', 'Garden Gutter', 'Brass Forge', 'Royal Attic'],
    areaNotes: [
      'The sawdust is still warm. The first beetle scouts climb the table legs.',
      'Damp soil and roots shelter the burrowing bugs.',
      'Running water sweeps everything along, so aim with care.',
      'Red-hot brass, where the King forges his army’s armour.',
      'A rotten throne at the top of the workshop guards the last piece.',
    ],
    giants: [
      { id: 'beetle', name: 'Timber Scarab', note: 'Flings whole packs aside and cracks the fortress fast.' },
      { id: 'turtle', name: 'Oakshield Turtle', note: 'Slow, and shields the wooden army marching behind it.' },
      { id: 'dragonfly', name: 'Bomb Dragonfly', note: 'Flies over walls and bombs enemy cannons and the fortress.' },
    ],
    king: { name: 'Black Beetle King', note: 'Cold steel armour. Wants the whole toy world silent.' },
  },
}
