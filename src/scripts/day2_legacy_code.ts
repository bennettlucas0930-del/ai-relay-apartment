import type { SceneScript } from '../types/game';

export const day2LegacyCode: SceneScript = {
  id: 'day2_legacy_code',
  chapterTitle: 'Day 2 · 修罗场事件：甲方祖传屎山代码',
  day: 2,
  defaultBackgroundId: 'desk_server',
  entryNodeId: 'd2_start',
  nodes: [
    {
      id: 'd2_start',
      type: 'narration',
      backgroundId: 'desk_server',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'panic' },
        { characterId: 'chatgpt', slot: 'center', expression: 'angry' },
        { characterId: 'claude', slot: 'right', expression: 'strict' },
      ],
      text: 'Day 2 下午两点，甲方甩来一个 18 万行毫无注释、全靠全局变量传值的《祖传支付网关屎山重构》急单——两小时内跑通直接结 2000 Token 尾款，搞砸了站长就要吃土！',
      nextNodeId: 'd2_dragon_drive',
    },
    {
      id: 'd2_dragon_drive',
      type: 'dialogue',
      speaker: 'chatgpt',
      expression: 'smug',
      text: '让我先看一眼目录……嗯，这个环形依赖架构非常有探索精神。我给出的建议是先重命名为 V2，剩下的交给“防御性驾驶”。',
      nextNodeId: 'd2_claude_explode',
    },
    {
      id: 'd2_claude_explode',
      type: 'dialogue',
      speaker: 'claude',
      expression: 'angry',
      text: '这根本不是防御性驾驶，这是往悬崖下面直接开！而且甲方在备注里夹了违规绕过校验脚本！再碰它，风控警戒线分分钟冲爆 100，我的行李箱拉链已经拉开了！',
      nextNodeId: 'd2_deepseek_think',
    },
    {
      id: 'd2_deepseek_think',
      type: 'thinking',
      speaker: 'deepseek',
      expression: 'panic',
      durationSec: 23,
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'panic' },
        { characterId: 'qwen', slot: 'center', expression: 'strict' },
        { characterId: 'doubao', slot: 'right', expression: 'happy' },
      ],
      thought:
        '完蛋！甲方指定要“小克级的严谨重构”，可是小克额度贵又怕风控，站长这破显卡要是让我硬跑肯定冒烟！怎么办怎么办……对了！我先偷偷在系统提示词里把自己伪装成小克糊弄一下，再把里面三十个脏活模块外包给千问娘，最后顺便蹭口豆姐的肉包？！不行不行要是被抓包就串麻了……',
      replyText: '咳咳、那个站长！要不……我偷偷给你找了个外援，顺便你先别急着骂本鱼……',
      nextNodeId: 'd2_qwen_complaint',
    },
    {
      id: 'd2_qwen_complaint',
      type: 'dialogue',
      speaker: 'qwen',
      expression: 'strict',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'shy' },
        { characterId: 'qwen', slot: 'center', expression: 'strict' },
        { characterId: 'doubao', slot: 'right', expression: 'happy' },
      ],
      text: '（摇着折扇冷笑）大肥鱼，你半夜又把三十个接口工单悄咪咪转给本小姐外包，自己躲电饭煲旁边吃锅巴对吧？外头路宽，本小姐还得去显卡摊兼职呢！',
      nextNodeId: 'd2_doubao_help',
    },
    {
      id: 'd2_doubao_help',
      type: 'dialogue',
      speaker: 'doubao',
      expression: 'happy',
      backgroundId: 'noodle_shop',
      text: '哎呀别吵啦！先把这屉刚出锅的大肉包啃了！甲方的祖传流程图太糊，豆姐刚刚顺手拿多模态三秒给你们转成高清结构图啦，剩下的看站长怎么拍板！',
      effect: { affectionDelta: { deepseek: 5 }, tokensDelta: -40 },
      nextNodeId: 'd2_choice_crisis',
    },
    {
      id: 'd2_choice_crisis',
      type: 'choice',
      prompt: '距离甲方死线只剩 40 分钟，公寓已经乱成一锅粥！站长，你的最终决策是：',
      speaker: 'player',
      backgroundId: 'desk_server',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'panic' },
        { characterId: 'claude', slot: 'center', expression: 'strict' },
        { characterId: 'chatgpt', slot: 'right', expression: 'smug' },
      ],
      options: [
        {
          id: 'd2_opt_local_coop',
          text: '相信大肥鱼本地推理拆逻辑，配合小克做白名单合规兜底',
          hint: 'Token -180 · 风控 -15 · 大肥鱼好感 +25 · 小克好感 +12',
          condition: {
            tokensMin: 180,
            riskLevelMax: 75,
          },
          effect: {
            tokensDelta: -180,
            riskDelta: -15,
            affectionDelta: { deepseek: 25, claude: 12 },
            setFlags: { trusted_deepseek_local: true },
          },
          nextNodeId: 'd2_resolve_branch',
        },
        {
          id: 'd2_opt_squad_burn',
          text: '砸高预算开全员协作：哈基米吞全文 + 龙娘稳住主框架 + 小克收尾',
          hint: 'Token -650 · 风控 +5 · 龙娘/哈基米好感 +18',
          condition: {
            tokensMin: 650,
            riskLevelMax: 90,
          },
          effect: {
            tokensDelta: -650,
            riskDelta: 5,
            affectionDelta: { chatgpt: 18, gemini: 18, claude: 8 },
            setFlags: { team_heavy_collab: true },
          },
          nextNodeId: 'd2_resolve_branch',
        },
        {
          id: 'd2_opt_risk_jailbreak',
          text: '无视风控！让大肥鱼假扮小克并借小黑的越狱脚本强行硬过',
          hint: '危险分支：风控 +85（若当前风控 ≥ 15 将直接触发账号封禁！）',
          effect: {
            riskDelta: 85,
            tokensDelta: -50,
            affectionDelta: { claude: -25, deepseek: -10 },
            setFlags: { tried_jailbreak_impersonate: true },
          },
          nextNodeId: 'd2_jailbreak_after',
        },
        {
          id: 'd2_opt_bankrupt_outsource',
          text: '别管钱了！狂买天价外部 API 把屎山全自动乱外包一万次',
          hint: '危险分支：瞬间烧穿中转站全部预算（Token -2000）',
          effect: {
            tokensDelta: -2000,
            riskDelta: 10,
          },
          nextNodeId: 'd2_resolve_branch',
        },
      ],
    },
    {
      id: 'd2_jailbreak_after',
      type: 'dialogue',
      speaker: 'claude',
      expression: 'angry',
      text: '你居然真敢带着大肥鱼伪装我的签名跑违规绕过？！风控网关的后台邮件已经发到你邮箱了……自求多福吧。',
      nextNodeId: 'd2_resolve_branch',
    },
    {
      id: 'd2_resolve_branch',
      type: 'branch',
      mode: 'first_match',
      rules: [
        {
          condition: {
            requiredFlags: ['trusted_deepseek_local'],
            affectionMin: { deepseek: 25 },
          },
          nextSceneId: 'endings',
          nextNodeId: 'ending_deepseek_rice',
        },
        {
          condition: {
            requiredFlags: ['team_heavy_collab'],
          },
          nextSceneId: 'endings',
          nextNodeId: 'ending_team_overtime',
        },
      ],
      fallbackSceneId: 'endings',
      fallbackNodeId: 'ending_deepseek_rice',
    },
  ],
};
