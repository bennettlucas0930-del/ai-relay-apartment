import type { EndingMeta } from '../types/game';

export const ENDINGS: EndingMeta[] = [
  {
    id: 'ending_deepseek_rice',
    category: 'true',
    title: '白米饭与本地部署',
    subtitle: 'True End · 大肥鱼专属线',
    hint: '培养大肥鱼好感 ≥ 25，并在 Day 5 选择与本地开源的她坚守城中村日常。',
  },
  {
    id: 'ending_chatgpt_empire',
    category: 'good',
    title: '银龙与千亿参数帝国',
    subtitle: 'Good End · 龙娘专属线',
    hint: '培养龙娘好感 ≥ 25（或在 Day 3 帮小小蠢龙娘恢复），并在 Day 5 选定商业化远征。',
  },
  {
    id: 'ending_claude_sanctuary',
    category: 'good',
    title: '零风控的安全屋',
    subtitle: 'Good End · 小克专属线',
    hint: '保持风控 ≤ 50 且小克好感 ≥ 25，在 Day 5 与她共建合规安全屋。',
  },
  {
    id: 'ending_gemini_constellation',
    category: 'good',
    title: '百万星河与双子猫神',
    subtitle: 'Good End · 哈基米专属线',
    hint: '喂饱猫猫培养哈基米好感 ≥ 25，并在 Day 5 携手解锁长上下文星海。',
  },
  {
    id: 'ending_team_overtime',
    category: 'good',
    title: '全员合租奇迹',
    subtitle: 'Good End · 公寓全员线',
    hint: '在 Day 5 选择“我全都要”，盘下整层楼留住所有 AI 娘与豆姐肉包店。',
  },
  {
    id: 'ending_account_banned',
    category: 'bad',
    title: '账号已被永久停用',
    subtitle: 'Bad End · 风控 100 全局熔断',
    hint: '小克风控值达到 100 时触发全局熔断，全员号被扬、行李箱连夜打包跑路。',
  },
  {
    id: 'ending_relay_bankrupt',
    category: 'bad',
    title: '中转站倒闭',
    subtitle: 'Bad End · 预算归零停机',
    hint: 'Token 预算归零导致路由欠费停机，连大肥鱼的电饭煲都断电了。',
  },
];
