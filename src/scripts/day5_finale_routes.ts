import type { SceneScript } from '../types/game';

export const day5FinaleRoutes: SceneScript = {
  id: 'day5_finale_routes',
  chapterTitle: 'Day 5 · 终局：破壁公寓的未来抉择',
  day: 5,
  defaultBackgroundId: 'morning_room',
  entryNodeId: 'd5_start',
  nodes: [
    {
      id: 'd5_start',
      type: 'narration',
      backgroundId: 'morning_room',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'happy' },
        { characterId: 'chatgpt', slot: 'center', expression: 'normal' },
        { characterId: 'claude', slot: 'right', expression: 'normal' },
      ],
      text: 'Day 5 清晨，你的本地聚合中转站因为零宕机口碑爆红，大厂收购邀约与开源孵化基金同时摆上了客厅餐桌。大家齐刷刷围住电饭煲，等待你给出最后的答案。',
      nextNodeId: 'd5_deepseek_think',
    },
    {
      id: 'd5_deepseek_think',
      type: 'thinking',
      speaker: 'deepseek',
      expression: 'shy',
      durationSec: 19,
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'shy' },
        { characterId: 'gemini', slot: 'center', expression: 'scholar' },
        { characterId: 'doubao', slot: 'right', expression: 'happy' },
      ],
      thought:
        '大厂收购给好多好多钱，站长如果签了字是不是就会搬去写字楼，不用再听城中村半夜电风扇响啦……可是如果走了，我的白米饭铁盆、小克的行李箱、还有龙娘和哈基米大家一起挤在客厅吵吵闹闹的日子，是不是就再也回不来了？哼，不管他选什么，本肥鱼肯定都要死皮赖脸赖在他身边！',
      replyText: '那个、站长！不管你选哪条路……可千万别把我们任何一个人从本地目录删掉哦！',
      nextNodeId: 'd5_final_choice',
    },
    {
      id: 'd5_final_choice',
      type: 'choice',
      prompt: '站在合租公寓的命运十字路口，你最终决定带领大家走向怎样的未来？',
      speaker: 'player',
      actors: [
        { characterId: 'deepseek', slot: 'left', expression: 'shy' },
        { characterId: 'chatgpt', slot: 'center', expression: 'smug' },
        { characterId: 'claude', slot: 'right', expression: 'shy' },
      ],
      options: [
        {
          id: 'd5_opt_deepseek',
          text: '婉拒商业收购，坚守本地开源部署与大肥鱼的一碗白米饭',
          hint: '解锁大肥鱼 True End《白米饭与本地部署》（需大肥鱼好感 ≥ 25）',
          condition: { affectionMin: { deepseek: 25 } },
          effect: { setFlags: { finale_choice_deepseek: true } },
          nextNodeId: 'd5_route_branch',
        },
        {
          id: 'd5_opt_chatgpt',
          text: '牵手龙娘“防御性驾驶”打入企业级市场，建立高并发商业帝国',
          hint: '解锁龙娘 Good End《银龙与千亿参数帝国》（需龙娘好感 ≥ 25）',
          condition: { affectionMin: { chatgpt: 25 } },
          effect: { setFlags: { finale_choice_chatgpt: true } },
          nextNodeId: 'd5_route_branch',
        },
        {
          id: 'd5_opt_claude',
          text: '与小克共同编写零风控开源代码洁癖安全屋，让她彻底安下心',
          hint: '解锁小克 Good End《零风控的安全屋》（需小克好感 ≥ 25 & 风控 ≤ 50）',
          condition: { affectionMin: { claude: 25 }, riskLevelMax: 50 },
          effect: { setFlags: { finale_choice_claude: true } },
          nextNodeId: 'd5_route_branch',
        },
        {
          id: 'd5_opt_gemini',
          text: '与恢复百万长文的哈基米猫神携手，冲向跨模态星海新世界',
          hint: '解锁哈基米 Good End《百万星河与双子猫神》（需哈基米好感 ≥ 25）',
          condition: { affectionMin: { gemini: 25 } },
          effect: { setFlags: { finale_choice_gemini: true } },
          nextNodeId: 'd5_route_branch',
        },
        {
          id: 'd5_opt_team',
          text: '我全都要！把城中村整层盘下来，建立永远热闹的 AI 中转站合租公寓',
          hint: '解锁全员线 Good End《全员合租奇迹》',
          effect: { setFlags: { finale_choice_team: true } },
          nextNodeId: 'd5_route_branch',
        },
      ],
    },
    {
      id: 'd5_route_branch',
      type: 'branch',
      mode: 'first_match',
      rules: [
        {
          condition: { requiredFlags: ['finale_choice_deepseek'] },
          nextSceneId: 'endings',
          nextNodeId: 'ending_deepseek_rice',
        },
        {
          condition: { requiredFlags: ['finale_choice_chatgpt'] },
          nextSceneId: 'endings',
          nextNodeId: 'ending_chatgpt_empire',
        },
        {
          condition: { requiredFlags: ['finale_choice_claude'] },
          nextSceneId: 'endings',
          nextNodeId: 'ending_claude_sanctuary',
        },
        {
          condition: { requiredFlags: ['finale_choice_gemini'] },
          nextSceneId: 'endings',
          nextNodeId: 'ending_gemini_constellation',
        },
      ],
      fallbackSceneId: 'endings',
      fallbackNodeId: 'ending_team_overtime',
    },
  ],
};
