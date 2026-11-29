import type { SceneScript } from '../types/game';

export const endingsScript: SceneScript = {
  id: 'endings',
  chapterTitle: '结局结算 · 破壁之后',
  day: 2,
  defaultBackgroundId: 'morning_room',
  entryNodeId: 'ending_deepseek_rice',
  nodes: [
    {
      id: 'ending_deepseek_rice',
      type: 'ending',
      endingId: 'ending_deepseek_rice',
      category: 'true',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'claude', slot: 'right', expression: 'shy' },
      ],
      title: '白米饭与本地部署',
      subtitle: 'True End · 大肥鱼羁绊结局',
      summary:
        '靠着本地部署大肥鱼的穷举推理与小克的合规兜底，你们硬是在死线前零封号啃下了甲方祖传屎山！甲方痛快打款后，大肥鱼抱着比她脸还大的新不锈钢铁盆扑过来：「哼，说好了不能没有我——今晚的白米饭和明天的小鱼干，可都归本肥鱼独享啦！」',
    },
    {
      id: 'ending_team_overtime',
      type: 'ending',
      endingId: 'ending_team_overtime',
      category: 'good',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'chatgpt', slot: 'left', expression: 'smug' },
        { characterId: 'gemini', slot: 'center', expression: 'scholar' },
        { characterId: 'deepseek', slot: 'right', expression: 'happy' },
      ],
      title: '全员合租奇迹',
      subtitle: 'Good End · 公寓协作结局',
      summary:
        '哈基米百万上下文扫平文档，龙娘“稳稳接住”主架构，小克锁死风控线，大肥鱼负责最后给全屋打饭。虽然本月 Token 差点见底，但城中村这间小小中转站公寓，迎来了最热闹温暖的一顿全员宵夜。',
    },
    {
      id: 'ending_account_banned',
      type: 'ending',
      endingId: 'ending_account_banned',
      category: 'bad',
      backgroundId: 'risk_alert',
      actors: [{ characterId: 'claude', slot: 'center', expression: 'angry' }],
      title: '账号已被永久停用',
      subtitle: 'Bad End · 风控 100 全局熔断',
      summary:
        '红灯刺耳长鸣！随着小克风控值突破 100 临界点，上游聚合密钥集体返回 403 Account Suspended。小克拎起早就打包好的手提箱头也不回地离开，只剩大肥鱼扣着空铁盆在机柜前眼泪汪汪：「早知道就不带你踩线乱冲了啦……」',
    },
    {
      id: 'ending_relay_bankrupt',
      type: 'ending',
      endingId: 'ending_relay_bankrupt',
      category: 'bad',
      backgroundId: 'midnight_room',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'sleepy' },
        { characterId: 'gemini', slot: 'right', expression: 'hissing' },
      ],
      title: '中转站倒闭',
      subtitle: 'Bad End · Token 预算彻底归零',
      summary:
        '路由器随着最后一点 Token 耗尽而彻底熄火，连隔断间的电饭煲都跳了闸。哈基米气鼓鼓地对着空猫碗哈气，龙娘摇着头合上 Sora 账本，大肥鱼用铁盆盖住脑袋叹气：「这下连白米饭也吃不上，只能跟千问去天桥卖显卡啦……」',
    },
  ],
};
