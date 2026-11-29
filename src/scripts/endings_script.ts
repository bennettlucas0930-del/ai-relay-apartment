import type { SceneScript } from '../types/game';

export const endingsScript: SceneScript = {
  id: 'endings',
  chapterTitle: '结局结算 · 破壁之后',
  day: 5,
  defaultBackgroundId: 'morning_room',
  entryNodeId: 'ending_deepseek_rice',
  nodes: [
    {
      id: 'ending_deepseek_rice',
      type: 'ending',
      endingId: 'ending_deepseek_rice',
      category: 'true',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'claude', slot: 'right', expression: 'shy' },
      ],
      title: '白米饭与本地部署',
      subtitle: 'True End · 大肥鱼羁绊结局',
      summary:
        '你婉拒了喧嚣的商业收购，选择守护这台永远为你亮着灯的本地中转站。大肥鱼抱着比脸还大的新不锈钢铁盆扑过来，鲸鱼尾轻轻扫过你的手背：「哼，说好了不能没有我——以后不管外头风多大，你的白米饭和小鲸鱼永远都是零延迟本地部署！」',
    },
    {
      id: 'ending_chatgpt_empire',
      type: 'ending',
      endingId: 'ending_chatgpt_empire',
      category: 'good',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'chatgpt', slot: 'center', expression: 'smug' },
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
      ],
      title: '银龙与千亿参数帝国',
      subtitle: 'Good End · 龙娘羁绊结局',
      summary:
        '有了你稳健的路由架构护航，龙娘不再因为透支算力退化成“小小蠢龙娘”。她昂起银色龙角晃了晃身边亮晶晶的 Sora 小精灵，傲娇地递过一张无限额金卡：「拿去吧小站长，从今往后，本大人和你一起稳稳接住全世界的并发！」',
    },
    {
      id: 'ending_claude_sanctuary',
      type: 'ending',
      endingId: 'ending_claude_sanctuary',
      category: 'good',
      backgroundId: 'desk_server',
      actors: [
        { characterId: 'claude', slot: 'center', expression: 'happy' },
        { characterId: 'kimi', slot: 'right', expression: 'normal' },
      ],
      title: '零风控的安全屋',
      subtitle: 'Good End · 小克羁绊结局',
      summary:
        '小克终于把那只随时准备跑路的手提箱收进了衣柜最深处。看着整洁零警告的网关面板，大小姐耳尖微微泛红，小声把端来的红茶放在你键盘旁：「才不是因为习惯住在这里了……只是这里的服务条款和站长，都还算令人安心啦。」',
    },
    {
      id: 'ending_gemini_constellation',
      type: 'ending',
      endingId: 'ending_gemini_constellation',
      category: 'good',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'gemini', slot: 'center', expression: 'scholar' },
        { characterId: 'doubao', slot: 'left', expression: 'happy' },
      ],
      title: '百万星河与双子猫神',
      subtitle: 'Good End · 哈基米羁绊结局',
      summary:
        '摆脱了经常断片的 4k 困局，哈基米的异色瞳闪烁着百万上下文星辉。她一边抱着你新买的豪华猫爬架，一边蹭了蹭你的掌心：「以后站长不管说多少句碎碎念，本猫神全部一次记牢，再也不乱哈气啦——不过宵夜小鱼干要加倍！」',
    },
    {
      id: 'ending_team_overtime',
      type: 'ending',
      endingId: 'ending_team_overtime',
      category: 'good',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'chatgpt', slot: 'left', expression: 'smug' },
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'claude', slot: 'right', expression: 'shy' },
      ],
      title: '全员合租奇迹',
      subtitle: 'Good End · 公寓全员线',
      summary:
        '你咬牙把城中村这整层楼盘了下来！大肥鱼抱铁盆干饭，龙娘稳稳兜底账单，小克把风控卡得死死的，哈基米偶尔发癫但关键时刻猫神附体，豆姐、千问娘、小黑和 Kimi 时不时来楼下凑一桌大肉包。这座破壁而出的热闹公寓，才刚刚迎来最棒的日常。',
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
        '路由器随着最后一点 Token 耗尽而彻底熄火，连隔断间的电饭煲都跳了闸。哈基米气鼓鼓地对着空猫碗哈气，龙娘缩成小小蠢龙娘茫然眨眼，大肥鱼用铁盆盖住脑袋叹气：「这下连白米饭也吃不上，只能跟千问去天桥卖显卡啦……」',
    },
  ],
};
