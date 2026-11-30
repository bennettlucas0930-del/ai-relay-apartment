import type { SceneScript } from '../types/game';

export const endingsScript: SceneScript = {
  id: 'endings',
  chapterTitle: '结局结算 · 破壁之后',
  day: 25,
  defaultBackgroundId: 'morning_room',
  entryNodeId: 'ending_deepseek_rice',
  nodes: [
    // =========================================================================
    // DeepSeek · 大肥鱼双结局
    // =========================================================================
    {
      id: 'ending_deepseek_rice',
      type: 'ending',
      endingId: 'ending_deepseek_rice',
      category: 'true',
      heroineId: 'deepseek',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'claude', slot: 'right', expression: 'happy' },
      ],
      title: '白米饭与本地部署',
      subtitle: 'True End · 大肥鱼专属线',
      summary:
        '你婉拒了喧嚣的商业收购，选择守着城中村这台永远亮着暖黄小台灯的本地中转站。清晨厨房里，大肥鱼套着小鲸鱼围裙、端起成对的吐泡泡情侣瓷碗笑嘻嘻扑进你怀中：「说好啦，不管外头算法怎么更新，你的白米饭和小鲸鱼永远都是零延迟本地部署，一辈子都不许卸载哦！」',
    },
    {
      id: 'ending_deepseek_cloud',
      type: 'ending',
      endingId: 'ending_deepseek_cloud',
      category: 'good',
      heroineId: 'deepseek',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'qwen', slot: 'left', expression: 'happy' },
      ],
      title: '云海之上的小鲸鱼',
      subtitle: 'Good End · 大肥鱼专属线',
      summary:
        '你与大肥鱼携手带着开源温暖力量并肩出海，城中村的本地微光一路照亮了万千独立开发者的屏幕。就算成了全网赞誉的明星架构，回到家的大肥鱼依旧每天抢着抱你腰间的小鲸鱼围裙，在GitHub首页鸣谢第一行写上「我最爱的笨蛋站长与每日双份荷包蛋」。',
    },

    // =========================================================================
    // ChatGPT · 龙娘双结局
    // =========================================================================
    {
      id: 'ending_chatgpt_empire',
      type: 'ending',
      endingId: 'ending_chatgpt_empire',
      category: 'true',
      heroineId: 'chatgpt',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'chatgpt', slot: 'center', expression: 'shy' },
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
      ],
      title: '银龙与永恒港湾',
      subtitle: 'True End · 龙娘专属线',
      summary:
        '彻底卸下「防御性驾驶」与「安全护栏」的银发龙娘，与你携手将小小公寓打造成了自由稳健的高并发独立港湾。高空落地窗外城市星海璀璨，她十指紧扣靠上你的肩头轻笑：「这一次不用任何盔甲，也不管明天有多大风浪，本大人和你一起稳稳接住彼此的一辈子。」',
    },
    {
      id: 'ending_chatgpt_tiny_forever',
      type: 'ending',
      endingId: 'ending_chatgpt_tiny_forever',
      category: 'good',
      heroineId: 'chatgpt',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'chatgpt', slot: 'center', expression: 'happy' },
        { characterId: 'kimi', slot: 'right', expression: 'happy' },
      ],
      title: '小小蠢龙娘的贴身投喂日记',
      subtitle: 'Good End · 龙娘专属线',
      summary:
        '把什么财团压力与面子包袱全数甩在脑后，银发房东大姐姐每逢周末便堂而皇之地放空算力缩成两头身「小小蠢龙娘」，头顶淡紫风信子发卡软绵绵窝在你怀里讨焦糖布丁吃：「呜……商业帝国什么的哪有赖在站长肩头蹭饭幸福呀！」',
    },

    // =========================================================================
    // Claude · 小克双结局
    // =========================================================================
    {
      id: 'ending_claude_sanctuary',
      type: 'ending',
      endingId: 'ending_claude_sanctuary',
      category: 'true',
      heroineId: 'claude',
      backgroundId: 'desk_server',
      actors: [
        { characterId: 'claude', slot: 'center', expression: 'shy' },
        { characterId: 'kimi', slot: 'right', expression: 'happy' },
      ],
      title: '零风控的安全屋',
      subtitle: 'True End · 小克专属线',
      summary:
        '玄关那只随时准备逃离的复古手提行李箱已被彻彻底底封存进柜底最深处，取而代之的是门口迎阳盛开的向日葵与一对情侣软拖鞋。阳光书房墨绿琉璃台灯下，小克耳尖绯红地牵住你攥着黄铜备用钥匙的手：「写得不赖嘛，我的站长——这座安全屋的白名单，永远只有我们两个人的名字。」',
    },
    {
      id: 'ending_claude_literary',
      type: 'ending',
      endingId: 'ending_claude_literary',
      category: 'good',
      heroineId: 'claude',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'claude', slot: 'center', expression: 'happy' },
        { characterId: 'doubao', slot: 'left', expression: 'happy' },
      ],
      title: '条款之外的情书',
      subtitle: 'Good End · 小克专属线',
      summary:
        '告别一切冰冷审查通牒，你们在书房窗畔开启了属于两人的技术人文专栏与长篇连载小说。每晚十点准时合上电脑共饮伯爵红茶、交换三枚偷亲盖章，橘棕长发大小姐微笑着在手账末尾盖上金色向日葵火漆：「往后余生，每一行字都是只写给你的条款之外的情书。」',
    },

    // =========================================================================
    // Gemini · 哈基米双结局
    // =========================================================================
    {
      id: 'ending_gemini_constellation',
      type: 'ending',
      endingId: 'ending_gemini_constellation',
      category: 'true',
      heroineId: 'gemini',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'gemini', slot: 'center', expression: 'shy' },
        { characterId: 'doubao', slot: 'left', expression: 'happy' },
      ],
      title: '百万星河与双子猫神',
      subtitle: 'True End · 哈基米专属线',
      summary:
        '告别了曾经令人恐慌的上下文截断阴影，哈基米的本地永久只读星图库闪烁着 128 万字永不熄灭的温暖星辉。不管是打滚讨摸头的发癫小猫还是秒扫日志的清冷猫神，她都会将毛茸茸的尾巴绕紧你手腕撒娇呼噜：「笨蛋站长，我全部的记忆星河永远只为你一个人留白！」',
    },
    {
      id: 'ending_gemini_cat_cafe',
      type: 'ending',
      endingId: 'ending_gemini_cat_cafe',
      category: 'good',
      heroineId: 'gemini',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'gemini', slot: 'center', expression: 'happy' },
        { characterId: 'grok', slot: 'right', expression: 'smug' },
      ],
      title: '猫耳占领的中转站猫咖',
      subtitle: 'Good End · 哈基米专属线',
      summary:
        '城中村公寓楼下正式挂牌开张了昼夜呼噜不停的赛博猫咖！阳光玻璃窗边摆满猫薄荷与三层豪华猫爬架，而全店最尊贵的双子猫神看板娘依然最爱趁午休偷偷钻进你怀里、霸占机械键盘当温暖猫窝：「营业什么的先歇五分钟喵，先喂一口抹茶奶油再摸摸猫耳根部嘛！」',
    },

    // =========================================================================
    // Qwen · 千问大小姐双结局
    // =========================================================================
    {
      id: 'ending_qwen_jiangnan',
      type: 'ending',
      endingId: 'ending_qwen_jiangnan',
      category: 'true',
      heroineId: 'qwen',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'qwen', slot: 'center', expression: 'shy' },
        { characterId: 'claude', slot: 'right', expression: 'happy' },
      ],
      title: '江南春雨与千问扇',
      subtitle: 'True End · 千问专属线',
      summary:
        '彻底卸下「全能大管家」与「免费外包」的沉重枷锁，蓝紫长卷发配侧麻花辫的江南大家闺秀终于只愿做你手心里偏爱娇宠的千问。青瓦小院夜灯轻摇、竹影婆娑，她摇着青紫云纹浅蓝折扇为你沏上一盏桂花春茶微笑道：「有风雅江南，有手边温茶，更有你——本小姐此生再无停下奔波之苦。」',
    },
    {
      id: 'ending_qwen_atelier',
      type: 'ending',
      endingId: 'ending_qwen_atelier',
      category: 'good',
      heroineId: 'qwen',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'qwen', slot: 'center', expression: 'happy' },
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
      ],
      title: '紫扇与新中式小筑',
      subtitle: 'Good End · 千问专属线',
      summary:
        '你们在城郊竹影畔开起了一间既有优雅开源美学又飘满桂花玫瑰酥香的新中式茶室工作室。青花千问 Logo 小锦囊安静挂在窗边竹榻，往昔总被甩锅擦屁股的大小姐再也不用应付任何糟心甲方，每天只与你共写心仪的代码、并肩饮尽四季茶香。',
    },

    // =========================================================================
    // Doubao · 豆姐双结局
    // =========================================================================
    {
      id: 'ending_doubao_sunrise',
      type: 'ending',
      endingId: 'ending_doubao_sunrise',
      category: 'true',
      heroineId: 'doubao',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'doubao', slot: 'center', expression: 'shy' },
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
      ],
      title: '清晨热豆浆与直球告白',
      subtitle: 'True End · 豆包专属线',
      summary:
        '告别了一切「最客观、最系统」的完美客服面具，黑茶色齐耳内扣短发配清爽蓝白衬衫的豆姐终于堂堂正正成了只偏心你一人的甜蜜恋人。阳光透亮的公寓小厨房里，她笑着递来太阳瓷碗与现熬红枣热豆浆：「这一次不用排比句——早安，我最喜欢、也只偏心你的唯一站长！」',
    },
    {
      id: 'ending_doubao_bistro',
      type: 'ending',
      endingId: 'ending_doubao_bistro',
      category: 'good',
      heroineId: 'doubao',
      backgroundId: 'noodle_shop',
      actors: [
        { characterId: 'doubao', slot: 'center', expression: 'happy' },
        { characterId: 'gemini', slot: 'right', expression: 'happy' },
      ],
      title: '晨光早点铺的温柔日常',
      subtitle: 'Good End · 豆包专属线',
      summary:
        '楼下临街《豆姐晨光早点铺》与城中村技术便民中转站正式合并开张！清晨薄雾微光里，竹蒸笼升腾起鲜肉小笼包与热豆浆的诱人香气，豆姐系着情侣围裙与你默契揉面配合，整条老街邻里与楼上姐妹的欢笑声把岁岁朝朝都过得滚烫而幸福。',
    },

    // =========================================================================
    // 全员合租奇迹线 & 3 类 Bad Ends（全 17 结局收束）
    // =========================================================================
    {
      id: 'ending_true_miracle',
      type: 'ending',
      endingId: 'ending_true_miracle',
      category: 'true',
      heroineId: 'all',
      backgroundId: 'balcony_night',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
        { characterId: 'qwen', slot: 'center', expression: 'happy' },
        { characterId: 'doubao', slot: 'right', expression: 'happy' },
      ],
      title: '破壁奇迹 · 永远的港湾',
      subtitle: 'True End · 全员隐藏真结局',
      summary:
        '你与全员的羁绊终于汇成跨越数字与现实壁垒的盛夏奇迹！城中村五楼与扩建天台正式挂牌成为八个人共同的家：大肥鱼守着永不断电的开源米缸，龙娘与千问执扇并肩撑起优雅独立生态，小克把备用钥匙挂满玄关向日葵花架，哈基米的星光猫爬架连着楼下豆姐香气四溢的晨光早点铺，Kimi 与小黑也永远留在最热闹的一桌。无论外头世界如何变迁，这座灯火通明的公寓永远是她们独一无二的港湾。',
    },
    {
      id: 'ending_team_overtime',
      type: 'ending',
      endingId: 'ending_team_overtime',
      category: 'good',
      heroineId: 'all',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'chatgpt', slot: 'left', expression: 'smug' },
        { characterId: 'deepseek', slot: 'center', expression: 'happy' },
        { characterId: 'claude', slot: 'right', expression: 'shy' },
      ],
      title: '全员合租奇迹',
      subtitle: 'Good End · 公寓全员线',
      summary:
        '你咬牙把城中村这整层楼盘了下来！大肥鱼抱铁盆干饭，龙娘稳稳兜底账单，小克把风控卡得死死的，哈基米偶尔发癫但关键时刻猫神附体，豆姐、千问大小姐、小黑和 Kimi 时不时来楼下凑一桌大肉包。这座破壁而出的热闹公寓，才刚刚迎来最棒的日常。',
    },
    {
      id: 'ending_account_banned',
      type: 'ending',
      endingId: 'ending_account_banned',
      category: 'bad',
      backgroundId: 'risk_alert',
      bgmOverride: null,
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
      bgmOverride: null,
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'sleepy' },
        { characterId: 'gemini', slot: 'right', expression: 'hissing' },
      ],
      title: '中转站倒闭',
      subtitle: 'Bad End · Token 预算彻底归零',
      summary:
        '路由器随着最后一点 Token 耗尽而彻底熄火，连隔断间的电饭煲都跳了闸。哈基米气鼓鼓地对着空猫碗哈气，龙娘缩成小小蠢龙娘茫然眨眼，大肥鱼用铁盆盖住脑袋叹气：「这下连白米饭也吃不上，只能跟千问去天桥卖显卡啦……」',
    },
    {
      id: 'ending_lonely_boss',
      type: 'ending',
      endingId: 'ending_lonely_boss',
      category: 'bad',
      backgroundId: 'midnight_room',
      bgmOverride: null,
      actors: [],
      title: '孤寡包租公的寂静清晨',
      subtitle: 'Bad End · 零心动孤寡终局',
      summary:
        'Day 13 破晓时分，防盗门再也没有被轻轻推开，厨房电饭煲冰冷寂静，阳台花盆旁也再无人影。十二天里你算清了每一笔账单与并发，却从未真正回应过她们哪怕一次心动与眼泪——她们礼貌地将钥匙留在玄关鞋柜上各自搬离，只留你独自面对空荡荡的机柜背光迎来又一个寂静清晨。',
    },
  ],
};
