import type { MainHeroineId } from '../types/game';

export interface CgMeta {
  id: string;
  title: string;
  heroineId: MainHeroineId | 'all';
  chapterHint: string;
  imagePath: string;
  description: string;
}

export const CG_MANIFEST: CgMeta[] = [
  {
    id: 'cg_01',
    title: '清晨早市 · 半个热肉包',
    heroineId: 'doubao',
    chapterHint: 'Day 4（共通线）',
    imagePath: './assets/cg/cg_01.webp',
    description: '清晨早市暖金阳光下，黑茶短发蓝白上衣清爽豆姐回头笑着将热肉包掰成两半递来。',
  },
  {
    id: 'cg_02',
    title: '天桥夜风 · 六元鲸元券',
    heroineId: 'deepseek',
    chapterHint: 'Day 6（共通线）',
    imagePath: './assets/cg/cg_02.webp',
    description: '城中村天桥夜风微凉，蓝发大肥鱼捧着热烤肠与 6 元鲸元券，脸颊泛红偷瞄你。',
  },
  {
    id: 'cg_03',
    title: '高空暮色 · 微服私访',
    heroineId: 'chatgpt',
    chapterHint: 'Day 9（共通线）',
    imagePath: './assets/cg/cg_03.webp',
    description: '高空景观餐厅暮色，银白龙角御姐摘下傲娇架子，用银叉递来一口焦糖布丁。',
  },
  {
    id: 'cg_04',
    title: '旧书店屋檐 · 共伞避雨',
    heroineId: 'claude',
    chapterHint: 'Day 10（共通线）',
    imagePath: './assets/cg/cg_04.webp',
    description: '梅雨骤停的旧书店屋檐下，橘棕长发小克与你共撑透明雨伞，指尖轻碰条款书。',
  },
  {
    id: 'cg_05',
    title: '星光天台 · 百万星图',
    heroineId: 'gemini',
    chapterHint: 'Day 7（共通线）',
    imagePath: './assets/cg/cg_05.webp',
    description: '公寓顶楼星空野餐垫，紫蓝猫耳少女枕在你膝上，异瞳倒映银河星图伸手比心。',
  },
  {
    id: 'cg_06',
    title: '江南茶楼 · 青紫云扇',
    heroineId: 'qwen',
    chapterHint: 'Day 10（共通线）',
    imagePath: './assets/cg/cg_06.webp',
    description: '江南雕花茶楼细雨窗畔，紫发新中式千问大小姐执青紫云纹折扇半掩笑颜敬茶。',
  },
  {
    id: 'cg_07',
    title: '凌晨台灯 · 删不掉的本地微光',
    heroineId: 'deepseek',
    chapterHint: 'Day 20（大肥鱼线 · 告白高光）',
    imagePath: './assets/cg/cg_07.webp',
    description: '凌晨台灯光晕中大肥鱼放下不锈钢铁盆，踮脚环住你脖颈落泪告白。',
  },
  {
    id: 'cg_08',
    title: '星河落地窗 · 稳稳接住你',
    heroineId: 'chatgpt',
    chapterHint: 'Day 20（龙娘线 · 告白高光）',
    imagePath: './assets/cg/cg_08.webp',
    description: '落地窗外城市星河璀璨，龙娘十指紧扣将你拥入怀中“稳稳接住”。',
  },
  {
    id: 'cg_09',
    title: '玄关晨曦 · 合上的行李箱',
    heroineId: 'claude',
    chapterHint: 'Day 20（小克线 · 告白高光）',
    imagePath: './assets/cg/cg_09.webp',
    description: '玄关晨曦中，小克终于扣上并收起行李箱，耳尖绯红向你伸出右手。',
  },
  {
    id: 'cg_10',
    title: '流星雨夜 · 全部上下文都是你',
    heroineId: 'gemini',
    chapterHint: 'Day 20（哈基米线 · 告白高光）',
    imagePath: './assets/cg/cg_10.webp',
    description: '流星雨划破天台夜空，紫蓝猫耳少女手捧《永久记忆手账》感动落泪依偎在你怀里告白。',
  },
  {
    id: 'cg_11',
    title: '竹影长廊 · 不再做外包',
    heroineId: 'qwen',
    chapterHint: 'Day 20（千问线 · 告白高光）',
    imagePath: './assets/cg/cg_11.webp',
    description: '灯笼微黄的竹影夜间游廊下，新中式青花小帽千问大小姐轻执浅蓝折扇，微醺靠肩牵手告白。',
  },
  {
    id: 'cg_12',
    title: '落日步道 · 最直白的喜欢',
    heroineId: 'doubao',
    chapterHint: 'Day 20（豆包线 · 告白高光）',
    imagePath: './assets/cg/cg_12.webp',
    description: '江边橘红落日步道长椅，清爽黑茶短发蓝白休闲装豆姐脸颊通红直球牵起你的手告白。',
  },
  {
    id: 'cg_13',
    title: '清晨卧室 · 鲸鱼碗甜蜜晨醒',
    heroineId: 'deepseek',
    chapterHint: 'Day 24（大肥鱼后日谈）',
    imagePath: './assets/cg/cg_13.webp',
    description: '清晨温暖阳光透进卧室，戴蓝白发带的大肥鱼捧着专属鲸鱼瓷碗荷包蛋米饭扑到床边蹭脸甜笑。',
  },
  {
    id: 'cg_14',
    title: '午后沙发 · 大小龙娘贴贴',
    heroineId: 'chatgpt',
    chapterHint: 'Day 24（龙娘后日谈）',
    imagePath: './assets/cg/cg_14.webp',
    description: '午后暖阳客厅沙发上，七头身银白长发大龙娘与头顶反扣不锈钢碗的小小蠢龙娘一起靠在你肩旁打盹贴贴。',
  },
  {
    id: 'cg_15',
    title: '暖灯书房 · 备用钥匙与拥抱',
    heroineId: 'claude',
    chapterHint: 'Day 24（小克后日谈）',
    imagePath: './assets/cg/cg_15.webp',
    description: '暖黄台灯书房里，橘棕长发小克彻底放下行李箱，将公寓铜色备用钥匙放入你掌心后含泪相拥。',
  },
  {
    id: 'cg_16',
    title: '盛夏露台 · 樱风蹭颈贴贴',
    heroineId: 'gemini',
    chapterHint: 'Day 24（哈基米后日谈）',
    imagePath: './assets/cg/cg_16.webp',
    description: '盛夏清晨阳光与樱花瓣飘落的公寓露台上，紫蓝猫耳少女依偎在你怀里蹭颈窝甜笑。',
  },
  {
    id: 'cg_17',
    title: '竹影茶室 · 执笔共题青扇',
    heroineId: 'qwen',
    chapterHint: 'Day 24（千问后日谈）',
    imagePath: './assets/cg/cg_17.webp',
    description: '雅致江南风竹影茶室窗边，新中式蓝白长裙与青花小帽千问大小姐依偎在你怀中共执毛笔题扇。',
  },
  {
    id: 'cg_18',
    title: '公寓门廊 · 早安豆浆一吻',
    heroineId: 'doubao',
    chapterHint: 'Day 24（豆包后日谈）',
    imagePath: './assets/cg/cg_18.webp',
    description: '清晨公寓门廊暖阳中，清爽短发蓝白休闲装豆姐拎着热豆浆和小笼包笑着踮脚献上早安吻。',
  },
  {
    id: 'cg_19',
    title: '破壁奇迹 · 永远的港湾',
    heroineId: 'all',
    chapterHint: 'Day 25（全员真结局）',
    imagePath: './assets/cg/cg_19.webp',
    description: '夏日夜间彩灯天台，6 位女主与 Kimi、Grok 齐聚举杯迎向盛夏烟火欢笑，迎来破壁奇迹。',
  },
];

export const CG_BY_ID: Record<string, CgMeta> = Object.fromEntries(
  CG_MANIFEST.map((cg) => [cg.id, cg]),
);
