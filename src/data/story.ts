import type { Portrait } from '../art/scenes.ts'

export interface ActStory { title: string; frames: [string, string] }

export interface Story {
  title: string
  synopsis: string
  /** Three intro cutscene frames. */
  intro: [string, string, string]
  /** One name and one note per area, in order: five to an act. */
  areas: string[]
  areaNotes: string[]
  /** The two-frame cutscene that opens Act 2. */
  act2: ActStory
  giants: { id: Portrait; name: string; note: string }[]
  king: { name: string; note: string }
}

export const SPRING_PIECES = 5
export const ACT_SEALS = 5

/** What each act gives back. Acts 3 and 4 have their save slots ready; they appear once they have levels. */
export const ACTS = [
  { act: 1, reward: 'spring' },
  { act: 2, reward: 'seal', save: 'act2' },
  { act: 3, reward: 'seal', save: 'act3' },
  { act: 4, reward: 'seal', save: 'act4' },
] as const

export const STORY_VI: Story = {
  title: 'Xưởng Đồ Chơi Mùa Thu',
  synopsis:
    'Trong Xưởng Đồ Chơi Mùa Thu, Hộp Nhạc năm dây cót giữ cho mọi món đồ gỗ biết cười, biết chạy. Một đêm gió lạnh, Vua Cánh Cứng Đen kéo quân tới cướp nhịp. Hộp Nhạc vỡ tung thành 5 Mảnh Dây Cót, rơi khắp năm khu vực. Sóc Nâu, cậu thợ học việc, đẩy khẩu Đại Bác Hạt Dẻ ra khỏi kho và lên đường nhặt lại từng mảnh.',
  intro: [
    'Ở Xưởng Đồ Chơi Mùa Thu, Hộp Nhạc năm dây cót ngân nga, và mọi món đồ gỗ đều biết vui.',
    'Vua Cánh Cứng Đen ập tới! Hộp Nhạc vỡ thành 5 Mảnh Dây Cót, bay đi khắp nơi.',
    'Sóc Nâu châm lửa Đại Bác Hạt Dẻ. Đến lúc giành lại xưởng rồi!',
  ],
  areas: ['Bàn Thợ Mộc', 'Kệ Chậu Cây', 'Máng Nước Sân Vườn', 'Lò Rèn Đồng', 'Gác Mái Vương Thành', 'Nhà Kính', 'Thư Viện Cũ', 'Hồ Cá Koi', 'Rừng Nấm', 'Tháp Cối Xay'],
  areaNotes: [
    'Mùn cưa còn ấm. Bọ lính đầu tiên bò lên từ chân bàn.',
    'Đất ẩm và rễ cây che chở lũ bọ đào hầm.',
    'Dòng nước cuốn mọi thứ, phải canh góc bắn.',
    'Đồng nung đỏ, nơi Vua đúc giáp cho quân mình.',
    'Ngai gỗ mục trên đỉnh xưởng, nơi mảnh cuối cùng đang chờ.',
    'Nhà kính thủy tinh lộng gió. Lá bay báo trước hướng thổi.',
    'Sách cũ chất cao; bệ sách sáng vạch rồi mới nhô lên.',
    'Đèn lồng soi hồ, cầu lá sen đưa quân qua nước.',
    'Nấm phát sáng nảy tưng, hất lính sang lối khác.',
    'Cối xay quay đều, cổng gỗ đổi chỗ theo nhịp gió.',
  ],
  act2: {
    title: 'Hồi 2: Khu Vườn Mùa Gió',
    frames: [
      'Hộp Nhạc ngân trở lại, và gió mở cánh cửa ra Khu Vườn Mùa Gió.',
      'Nhưng phía sau Vua Cánh Cứng còn một kẻ giật dây: Chúa Tể Dây Cót! Giành lại 5 Ấn Mùa Gió nào.',
    ],
  },
  giants: [
    { id: 'beetle', name: 'Bọ Hung Gỗ', note: 'Húc bay cả cụm địch và phá thành rất nhanh.' },
    { id: 'turtle', name: 'Rùa Khiên Sồi', note: 'Đi chậm, mở khiên che cho đội quân gỗ đi sát sau lưng.' },
    { id: 'dragonfly', name: 'Chuồn Chuồn Bom', note: 'Bay qua tường gai, thả hạt nổ xuống pháo địch và thành.' },
  ],
  king: { name: 'Vua Cánh Cứng Đen', note: 'Giáp thép lạnh. Muốn cả thế giới đồ chơi nín lặng.' },
}

export const STORY_EN: Story = {
  title: 'The Autumn Toy Workshop',
  synopsis:
    'In the Autumn Toy Workshop, a five-spring Music Box keeps every wooden toy laughing and running. One cold night the Black Beetle King marches in to steal the tune. The box bursts into 5 Spring Pieces, scattered across five areas. Hazel the squirrel, the young apprentice, rolls the Chestnut Cannon out of the shed to win back every piece.',
  intro: [
    'In the Autumn Toy Workshop a five-spring Music Box hums, and every wooden toy is happy.',
    'The Black Beetle King attacks! The Music Box shatters into 5 Spring Pieces.',
    'Hazel lights the Chestnut Cannon. Time to take the workshop back!',
  ],
  areas: ['Carpenter’s Bench', 'Flowerpot Shelf', 'Garden Gutter', 'Brass Forge', 'Royal Attic', 'Glasshouse', 'Old Library', 'Koi Pond', 'Mushroom Wood', 'Windmill Tower'],
  areaNotes: [
    'The sawdust is still warm. The first beetle scouts climb the table legs.',
    'Damp soil and roots shelter the burrowing bugs.',
    'Running water sweeps everything along, so aim with care.',
    'Red-hot brass, where the King forges his army’s armour.',
    'A rotten throne at the top of the workshop guards the last piece.',
    'A breezy glass greenhouse. Flying leaves show which way it will blow.',
    'Old books piled high; a shelf lights up before it pops.',
    'Lanterns over the pond, and a lily-pad bridge across the water.',
    'Glowing mushrooms bounce soldiers onto another path.',
    'The sails turn, and the wooden gates trade places to their beat.',
  ],
  act2: {
    title: 'Act 2: The Windy Garden',
    frames: [
      'The Music Box sings again, and a breeze opens the door to the Windy Garden.',
      'But someone was pulling the Beetle King’s strings: the Wind-Up Overlord! Win back the 5 Wind Seals.',
    ],
  },
  giants: [
    { id: 'beetle', name: 'Timber Scarab', note: 'Flings whole packs aside and cracks the fortress fast.' },
    { id: 'turtle', name: 'Oakshield Turtle', note: 'Slow, and shields the wooden army marching behind it.' },
    { id: 'dragonfly', name: 'Bomb Dragonfly', note: 'Flies over walls and bombs enemy cannons and the fortress.' },
  ],
  king: { name: 'Black Beetle King', note: 'Cold steel armour. Wants the whole toy world silent.' },
}
