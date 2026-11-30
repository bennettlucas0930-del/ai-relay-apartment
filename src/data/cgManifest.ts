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
    description: '流星雨划破天台夜空，猫耳垂落的哈基米含泪扑进你怀里。',
  },
  {
    id: 'cg_11',
    title: '竹影长廊 · 不再做外包',
    heroineId: 'qwen',
    chapterHint: 'Day 20（千问线 · 告白高光）',
    imagePath: './assets/cg/cg_11.webp',
    description: '灯笼微黄的竹影长廊，千问收起折扇轻挽你衣袖，眼波温柔如春水。',
  },
  {
    id: 'cg_12',
    title: '落日步道 · 最直白的喜欢',
    heroineId: 'doubao',
    chapterHint: 'Day 20（豆包线 · 告白高光）',
    imagePath: './assets/cg/cg_12.webp',
    description: '江边金黄落日步道长椅，清爽短发豆姐脸颊通红直球牵起你的手。',
  },
  {
    id: 'cg_13',
    title: '周末清晨 · 双份白米饭',
    heroineId: 'deepseek',
    chapterHint: 'Day 24（大肥鱼后日谈）',
    imagePath: './assets/cg/cg_13.webp',
    description: '周末清晨穿你宽大白衬衫煮双份白米饭的大肥鱼回头甜笑。',
  },
  {
    id: 'cg_14',
    title: '午后沙发 · 大小龙娘贴贴',
    heroineId: 'chatgpt',
    chapterHint: 'Day 24（龙娘后日谈）',
    imagePath: './assets/cg/cg_14.webp',
    description: '沙发懒洋洋午睡，小蠢龙与大龙娘切换撒娇枕在你肩头。',
  },
  {
    id: 'cg_15',
    title: '阳光书房 · 私密安全协议',
    heroineId: 'claude',
    chapterHint: 'Day 24（小克后日谈）',
    imagePath: './assets/cg/cg_15.webp',
    description: '阳光书房里小克靠在你肩头一起审阅只写给两人的“私密安全协议”。',
  },
  {
    id: 'cg_16',
    title: '客厅猫窝 · 霸占键盘的呼噜',
    heroineId: 'gemini',
    chapterHint: 'Day 24（哈基米后日谈）',
    imagePath: './assets/cg/cg_16.webp',
    description: '客厅大猫爬架与懒人沙发上，哈基米把你的电脑键盘当猫窝霸占撒娇。',
  },
  {
    id: 'cg_17',
    title: '江南小院 · 沏茶并肩赏月',
    heroineId: 'qwen',
    chapterHint: 'Day 24（千问后日谈）',
    imagePath: './assets/cg/cg_17.webp',
    description: '江南水乡小院夜灯下，千问亲手为你沏茶并肩赏月。',
  },
  {
    id: 'cg_18',
    title: '小厨房晨光 · 热豆浆与早餐',
    heroineId: 'doubao',
    chapterHint: 'Day 24（豆包后日谈）',
    imagePath: './assets/cg/cg_18.webp',
    description: '周末阳光明媚的公寓小厨房，黑茶短发蓝白衬衫豆姐笑着递来刚熬好的热豆浆与双人早餐。',
  },
  {
    id: 'cg_19',
    title: '破壁奇迹 · 永远的港湾',
    heroineId: 'all',
    chapterHint: 'Day 25（全员真结局）',
    imagePath: './assets/cg/cg_19.webp',
    description: '6 位女主与 Kimi、Grok 齐聚扩建后的公寓天台举杯欢笑，盛夏微风与破壁奇迹。',
  },
];

export const CG_BY_ID: Record<string, CgMeta> = Object.fromEntries(
  CG_MANIFEST.map((cg) => [cg.id, cg]),
);
