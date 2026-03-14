import type { World, MapNode, Character, Story, WikiEntry, WorldEvent } from '../types';

const eventsMap: Record<string, WorldEvent[]> = {
  node_001: [
    { id: 'event_001', type: 'story', title: '陌生人的委託', trigger_condition: '', content_id: 'story_001' },
    { id: 'event_002', type: 'chat', title: '與酒保閒聊', trigger_condition: '', content_id: 'char_001' },
  ],
  node_002: [
    { id: 'event_003', type: 'story', title: '接到神秘電話', trigger_condition: '', content_id: 'story_002' },
    { id: 'event_004', type: 'puzzle', title: '破解通訊密碼', trigger_condition: '', content_id: 'puzzle_001' },
  ],
  node_003: [
    { id: 'event_005', type: 'story', title: '記憶碎片拍賣', trigger_condition: '', content_id: 'story_003' },
  ],
  node_004: [
    { id: 'event_006', type: 'story', title: '潛入計畫', trigger_condition: '完成記憶市場事件', content_id: 'story_004' },
  ],
  node_005: [
    { id: 'event_007', type: 'puzzle', title: '密道機關', trigger_condition: '', content_id: 'puzzle_002' },
  ],
  node_006: [
    { id: 'event_008', type: 'chat', title: '與小林對話', trigger_condition: '', content_id: 'char_002' },
  ],
  node_007: [
    { id: 'event_009', type: 'story', title: '街頭騷動', trigger_condition: '', content_id: 'story_005' },
  ],
};

export const sampleWorld: World = {
  id: 'world_demo',
  world_name: '霓虹深淵',
  tagline: '每個人都有不能說的秘密',
  premise: '2087年，城市被巨型企業控制。在霓虹燈閃爍的地下世界中，一場神秘的數據洩露事件正在改變所有人的命運。你是一個記憶修復師，能夠進入他人的記憶碎片中，拼湊出被隱藏的真相。但每次進入記憶，你自己的記憶也在慢慢消失⋯⋯',
  genre: '賽博朋克',
  tone: '黑暗',
  cover_image_url: '',
  map_background_url: '',
  core_rules: [
    '記憶是可以被編輯和交易的商品',
    '每次進入他人記憶，自己會失去一段記憶',
    '地下世界不受企業法律約束',
    '只有記憶修復師能看到「記憶裂痕」',
  ],
};

export const sampleNodes: MapNode[] = [
  {
    id: 'node_001', name: '鏽跡酒吧', node_type: 'location',
    description: '地下世界最熱門的情報交易點。這裡的老闆據說曾是企業的高階主管，卻選擇了遺忘一切。',
    image_url: '', icon_url: '',
    map_position: { x: 350, y: 400 }, state: 'discovered',
    triggers: ['event_001', 'event_002'], events: eventsMap.node_001,
  },
  {
    id: 'node_002', name: '廢棄電話亭', node_type: 'object',
    description: '一個還在運作的古老通訊設備。有時候會自己響起，電話那頭是另一個時間線的聲音。',
    image_url: '', icon_url: '',
    map_position: { x: 620, y: 220 }, state: 'discovered',
    triggers: ['event_003', 'event_004'], events: eventsMap.node_002,
  },
  {
    id: 'node_003', name: '記憶市場', node_type: 'location',
    description: '黑市交易記憶碎片的地方。每一段記憶都有價格，而最珍貴的，是那些被企業封鎖的記憶。',
    image_url: '', icon_url: '',
    map_position: { x: 180, y: 200 }, state: 'discovered',
    triggers: [], events: eventsMap.node_003,
  },
  {
    id: 'node_004', name: '企業塔', node_type: 'location',
    description: '矗立在城市中心的巨塔，「永恆記憶」公司的總部。塔頂的燈光永遠不會熄滅。',
    image_url: '', icon_url: '',
    map_position: { x: 500, y: 80 }, state: 'locked',
    triggers: [], events: eventsMap.node_004,
  },
  {
    id: 'node_005', name: '下水道入口', node_type: 'location',
    description: '通往城市地下網絡的秘密入口。據說連接著所有你不該知道的地方。',
    image_url: '', icon_url: '',
    map_position: { x: 130, y: 520 }, state: 'discovered',
    triggers: [], events: eventsMap.node_005,
  },
  {
    id: 'node_006', name: '小林的工作室', node_type: 'character',
    description: '地下世界最厲害的改裝技師小林的據點。她能修好任何東西，除了人心。',
    image_url: '', icon_url: '',
    map_position: { x: 750, y: 450 }, state: 'discovered',
    triggers: [], events: eventsMap.node_006,
  },
  {
    id: 'node_007', name: '霓虹廣場', node_type: 'location',
    description: '城市最繁華的商業區。巨大的全息投影播放著永恆記憶公司的廣告，但有人在暗處塗鴉著反抗的標語。',
    image_url: '', icon_url: '',
    map_position: { x: 450, y: 300 }, state: 'discovered',
    triggers: [], events: eventsMap.node_007,
  },
];

export const sampleCharacters: Character[] = [
  {
    id: 'char_001', name: '阿鬼', role: '酒保 / 情報販子',
    description: '鏽跡酒吧的老闆。看似漫不經心，卻知道地下世界所有的秘密。他的記憶被自願刪除了大半，沒人知道他在忘記什麼。',
    avatar_url: '', portrait_url: '',
    current_node_id: 'node_001', chat_enabled: true,
  },
  {
    id: 'char_002', name: '小林', role: '改裝技師',
    description: '天才級的機械改裝師。她能把任何破爛變成武器，但她最想修好的是自己那段破碎的記憶——關於她失蹤的姐姐。',
    avatar_url: '', portrait_url: '',
    current_node_id: 'node_006', chat_enabled: true,
  },
  {
    id: 'char_003', name: '白先生', role: '記憶商人',
    description: '記憶市場最大的交易商。總是穿著白色西裝，面帶微笑。他說每一段記憶都有公平的價格，但公平是由他來定義的。',
    avatar_url: '', portrait_url: '',
    current_node_id: 'node_003', chat_enabled: true,
  },
];

export const sampleStories: Story[] = [
  {
    id: 'story_001', story_title: '陌生人的委託', current_node_id: 'node_001',
    story_type: ['科幻'], script_scene_tags: ['懸疑', '冒險'],
    story_tag: ['高智商犯罪', '懸疑推理'], gameplay_type: '主叙事',
    story_rules: '玩家選擇會影響後續可進入的記憶',
    story_opening: '夜幕低垂，霓虹燈在潮濕的街道上投射出斑斕的光影。你推開鏽跡酒吧的門，一股混合了廉價酒精和電子煙的氣味撲面而來。阿鬼正在吧台後面擦著杯子，看到你進來，微微點了點頭。\n「有人在找你，」他壓低聲音說，「角落那位，已經等了三個小時。」\n你順著他的目光看過去——角落裡坐著一個穿著破舊大衣的女人，她的眼神空洞，像是已經失去了什麼重要的東西。',
    story_content: '一位失去記憶的女人找到了你，希望你能幫她找回被刪除的關鍵記憶。她說那段記憶裡藏著一個可以推翻永恆記憶公司的秘密。但你很快發現，這段記憶被加密了三層，每解開一層，都有新的危險浮現。',
    roles: [
      { role_name: '你', role_identity: ['記憶修復師'], role_background: '擁有進入他人記憶能力的特殊人類，在地下世界以此為生', role_secret: '正在失去自己的記憶', role_goal: '找到真相' },
    ],
    npcs: [
      { npc_name: '失憶女人', npc_identity: ['委託人'], npc_background: '自稱是前企業研究員，但記憶被強制刪除', npc_secret: '她其實是臥底' },
    ],
  },
];

export const sampleWiki: WikiEntry[] = [
  { id: 'wiki_001', category: 'core_rules', title: '記憶交易', content: '在2087年，記憶是可以被提取、存儲和交易的。永恆記憶公司壟斷了這項技術，但地下市場有更原始、更危險的方式。', likes: 12, dislikes: 0 },
  { id: 'wiki_002', category: 'core_rules', title: '記憶修復師', content: '極少數人天生擁有進入他人記憶碎片的能力。他們被稱為記憶修復師，在地下世界備受追捧，也備受追殺。', likes: 8, dislikes: 1 },
  { id: 'wiki_003', category: 'locations', title: '地下世界', content: '城市地表之下的巨大空間，不受企業法律約束。這裡有自己的規則、自己的秩序，以及自己的正義。', likes: 15, dislikes: 2 },
  { id: 'wiki_004', category: 'characters', title: '阿鬼', content: '鏽跡酒吧的老闆。他主動刪除了自己大部分的記憶。有人說他曾經是企業的高層，也有人說他是第一代記憶修復師。沒人知道真相，也許連他自己也不知道了。', likes: 20, dislikes: 0 },
  { id: 'wiki_005', category: 'timeline', title: '2087年：大記憶事件', content: '永恆記憶公司的數據庫遭到不明攻擊，數百萬人的記憶備份被洩露到地下網絡。這是一切的開端。', likes: 6, dislikes: 0 },
  { id: 'wiki_006', category: 'characters', title: '小林', content: '天才級的機械改裝師，地下世界的傳奇人物。她能修好任何機械，卻修不好自己那段關於姐姐的破碎記憶。', likes: 14, dislikes: 0 },
  { id: 'wiki_007', category: 'characters', title: '白先生', content: '記憶市場的掌控者。沒人見過他的真面目——他的臉每天都不一樣，因為他隨時在更換記憶中的自己。', likes: 11, dislikes: 3 },
  { id: 'wiki_008', category: 'locations', title: '鏽跡酒吧', content: '地下世界最知名的情報交易所。在這裡，一杯酒的價格取決於你想知道什麼。', likes: 9, dislikes: 0 },
  { id: 'wiki_009', category: 'locations', title: '記憶市場', content: '位於地下世界深處的黑市。這裡交易一切與記憶有關的東西：記憶碎片、記憶編輯器、甚至完整的人生記憶。', likes: 7, dislikes: 1 },
];

export const sampleWorlds: World[] = [
  sampleWorld,
  {
    id: 'world_002', world_name: '浮空島編年史', tagline: '在雲層之上，文明重新開始',
    premise: '大洪水後，人類遷居至浮空島嶼。每座島都是一個獨立的國度，靠空艇和風橋相連。但支撐島嶼浮空的古代遺跡正在崩潰⋯⋯',
    genre: '奇幻', tone: '史詩',
    cover_image_url: '', map_background_url: '', core_rules: ['浮空島靠遺跡能量維持', '每座島有獨立的法律和文化'],
  },
  {
    id: 'world_003', world_name: '最後的書店', tagline: '每本書都是一個入口',
    premise: '在一個閱讀被禁止的世界裡，最後一家書店隱藏在城市的夾縫中。每本書都能帶你進入書中的世界，但一旦進去，你可能就回不來了。',
    genre: '奇幻', tone: '治癒',
    cover_image_url: '', map_background_url: '', core_rules: ['書中世界遵循書中規則', '帶出書中的物品會改變現實'],
  },
  {
    id: 'world_004', world_name: '鬼市', tagline: '活人與死者共存的黃昏之城',
    premise: '每到黃昏，城市的另一面就會浮現。那些已經離開的人會回到他們生前最常去的地方。在鬼市中，你可以與逝者交易、對話，甚至改變他們的遺憾。',
    genre: '恐怖', tone: '黑暗',
    cover_image_url: '', map_background_url: '', core_rules: ['只有在黃昏時刻才能進入鬼市', '與逝者交易需要用記憶支付'],
  },
  {
    id: 'world_005', world_name: '星際旅館', tagline: '每間房間通往不同的星球',
    premise: '銀河系邊緣有一座永遠客滿的旅館。每間房間的門後是一個不同的星球。旅客們在這裡停留、交換故事、尋找回家的路——或者決定不再回去。',
    genre: '科幻', tone: '浪漫',
    cover_image_url: '', map_background_url: '', core_rules: ['每間房間的星球都是真實存在的', '旅館老闆知道所有人的秘密'],
  },
  {
    id: 'world_006', world_name: '倒敘之城', tagline: '時間在這裡反著走',
    premise: '一座時間倒流的城市。居民們從死亡開始生活，逐漸變得年輕，最終在出生那天消失。一個外來者意外進入了這座城市，他是唯一一個正常衰老的人。',
    genre: '科幻', tone: '荒誕',
    cover_image_url: '', map_background_url: '', core_rules: ['城中居民時間倒流', '外來者不受影響但會被城市排斥'],
  },
];
