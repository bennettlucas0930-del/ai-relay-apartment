import type { EndingMeta } from '../types/game';

export const ENDINGS: EndingMeta[] = [
  {
    id: 'ending_deepseek_rice',
    category: 'true',
    title: '白米饭与本地部署',
    subtitle: 'True End · 大肥鱼专属线',
    hint: '拒绝违规擦边与高价外包，相信本地部署的大肥鱼并与小克、豆姐合力稳住城中村中转站。',
  },
  {
    id: 'ending_team_overtime',
    category: 'good',
    title: '全员合租奇迹',
    subtitle: 'Good End · 四女主协作线',
    hint: '善用哈基米超长上下文与龙娘的防御性架构，在预算充足、低风控状态下带领全公寓通关甲方大单。',
  },
  {
    id: 'ending_account_banned',
    category: 'bad',
    title: '账号已被永久停用',
    subtitle: 'Bad End · 风控拉满强制拦截',
    hint: '小克风控值达到 100 时触发全局熔断，全员号被扬、行李箱连夜打包跑路。',
  },
  {
    id: 'ending_relay_bankrupt',
    category: 'bad',
    title: '中转站倒闭',
    subtitle: 'Bad End · 预算耗尽全员摸鱼',
    hint: 'Token 预算归零导致路由欠费停机，连大肥鱼的电饭煲都断电了。',
  },
];
