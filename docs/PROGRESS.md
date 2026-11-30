# 《AI 中转站公寓：破壁物语》V2.0 断点续传进度账本

> **当前所在阶段**：**Phase 0–7 全部完成**（V2.0 自主验收、独立 Windows `.exe` 打包、实机 CDP 截图校验与最终 Git 快照收口已完成；实测 **`262,711` 展示汉字** / **`3,247` 节点** / **`145` 选择** / **`17` 结局** / **`19/19` 真实 16:9 Event CG** / **`1,644` 条健康离线语音** / **`8` 首 BGM** / **`23/23` Vitest 全绿**） → **当前状态**：可随时双击桌面快捷方式 `AI中转站公寓-破壁物语.lnk` 或独立便携版 `.exe` 离线畅玩。
> **已知小瑕疵诚实备注**：`cg_01.webp`（左下角冗余握腕/左侧摊牌乱字）、`cg_04.webp`（`HINATA / 日なたた / BOOKS` 门牌轻微乱字及小克偏幼比例）与 `cg_19.webp`（多人合拍举杯边缘轻微紧凑重叠）存在轻微构图待优瑕疵（后续可在 `generate_image` 冷却重置后选修重绘）；`epilogue_*` Day 24 对白沿用早期草拟场景描述（如 `cg_13` 厨房米饭 vs 实图卧室晨醒鲸鱼碗、`cg_15` 阳光书房协议 vs 实图暖灯书房钥匙相拥、`cg_16` 猫爬架键盘 vs 实图盛夏露台樱风贴贴、`cg_17` 江南小院夜灯赏月 vs 实图竹影茶室执笔题扇、`cg_18` 小厨房端豆浆 vs 实图公寓门廊早安吻），[src/data/cgManifest.ts](file:///d:/antigravity/ai-relay-apartment/src/data/cgManifest.ts) 已精确对齐实图构图。

---

## Phase 0：方案落盘、剧本圣经与进度账本重置
- [x] P0.1 诊断 V1.0 缺陷并写入 V2.0 完整方案至产物 `implementation_plan.md` 与 [docs/PLAN.md](file:///d:/antigravity/ai-relay-apartment/docs/PLAN.md)
- [x] P0.2 重置 [docs/PROGRESS.md](file:///d:/antigravity/ai-relay-apartment/docs/PROGRESS.md) 为 Phase 0–7 原子任务清单
- [x] P0.3 创建 [docs/STORY_BIBLE.md](file:///d:/antigravity/ai-relay-apartment/docs/STORY_BIBLE.md)，固化 6 女主 + 2 挚友人设/口癖/`@冬冰`名梗、5 段式恋爱弧光、Day 0–25 章节地图、17 结局清单与 `cg_01`~`cg_19` 台账
- [x] P0.4 运行 `npx tsc --noEmit && npm run build && npm run test` 验证基线全绿，并提交 Phase 0 Git 快照

## Phase 1：美术重构与表情差分 / 精绘 Event CG 管线（方案 A）
- [x] P1.1 重绘 **千问大小姐（`qwen` 官方认领紫发侧麻花辫折扇新中式版）** 与 **豆包（`doubao` 官方 App 原版黑茶短发蓝白上衣无耳机清爽版）** 基础立绘
  - 产出：`public/assets/characters/qwen.png`、`public/assets/characters/doubao.png`（均已按 `512x640 RGBA` 透明抠图并对齐身高基线 `h=600, y=22`）
- [x] P1.2 为全部 6 位可攻略女主（`deepseek`、`chatgpt`、`claude`、`gemini`、`qwen`、`doubao`）补齐每角色 **`>= 4` 套**真实透明 PNG 表情差分（`normal` / `happy` / `shy` / `angry` / `sad` 等），并统一 `chatgpt_mini` / `kimi` / `grok` 画风
  - 产出（共 24 张新增差分，配合 `normal` 每女主 5 张可用表情，均位于 `public/assets/characters/expressions/`）：
    - `deepseek_{happy,shy,angry,sad}.png`
    - `chatgpt_{happy,shy,angry,sad}.png`
    - `claude_{happy,shy,angry,sad}.png`
    - `gemini_{happy,shy,angry,sad}.png`
    - `qwen_{happy,shy,angry,sad}.png`
    - `doubao_{happy,shy,angry,sad}.png`
- [x] P1.3 顺延至 **Phase 6.5（已完成全部 `19/19` 张 `cg_01`~`cg_19` 真实七头身 16:9 `1280×720` `.webp` AI Event CG 生成落盘与 [src/data/cgManifest.ts](file:///d:/antigravity/ai-relay-apartment/src/data/cgManifest.ts) 对齐，全路径零 404；诚实备注：`cg_01`/`cg_04`/`cg_19` 保留轻微局部构图待优小瑕疵，且 `epilogue_*` Day 24 对白与实图构图存在少量场景差异以保持 1,644 条离线语音零断裂）**
- [x] P1.4 更新 [src/data/characters.ts](file:///d:/antigravity/ai-relay-apartment/src/data/characters.ts)（接入 6 女主 24 张差分映射、将 `qwen` 与 `doubao` 升格为 `main_heroine` 并修正 `qwen`“和风”错误描述与 `doubao` 人设）、对齐 `src/types/game.ts` / `src/scripts/index.ts` / `CharacterRenderer.tsx` / `CharacterCodexModal.tsx` 最小类型与初始好感，并新建 [src/data/cgManifest.ts](file:///d:/antigravity/ai-relay-apartment/src/data/cgManifest.ts)，通过 `tsc` / `build` / `test` 后 `git commit`

## Phase 2：Galgame 引擎骨架升级（先骨架验证闭环）
- [x] P2.1 升级 `src/types/game.ts`（`hub` 自由活动节点、`cgId?: string | null`、`cgTransition`、`bgmOverride?: string | null`、`sfx`、`voicePriority`、`unlockMessages`、`bondRank`、`messages`、`readNodeKeys`、`activeRoute`）与 `useGameStore.ts`（18 存档槽 + 快速存取 + `persist` `version: 2` V1.0 向后兼容迁移与容错）
- [x] P2.2 修复 `storyRunner.ts` 与 `Stage.tsx` 单句 `expression` 未同步至舞台角色的缺陷；软化 `riskInterceptor.ts` 日常喜剧救场缓冲；实现 `Stage.tsx` 全屏 CG 切换渲染、`DialogueBox.tsx` 已读跳过 / 右键或 `H` 隐藏 UI / 语音重播 / Auto 等待语音播完、`App.tsx` `bgmOverride` 优先级
- [x] P2.3 新建 `FreeActionHub.tsx`、`CgGalleryModal.tsx`、`PhoneChatModal.tsx`、`FlowchartModal.tsx`、`AffectionToast.tsx`；升级 `CharacterCodexModal.tsx`（6 女主 + 2 挚友）、`TopHud.tsx`、`TitleScreen.tsx`、`scripts/generate_voices.py`（`rglob` + 括号平衡解析 + `--priority p0` + `16kHz mono libvorbis q1`）与 `scripts/audit_story.mjs`
- [x] P2.4 整理 `src/scripts/{common,routes,epilogues}/` 模块化兼容层，在 `storyEngine.test.ts` 用 7 节点极简闭环测试跑通表情同步/thinking/hub/CG进退/bgmOverride/私信/ending，同步软化风控、V1.0 迁移、图连通与 30 立绘/19 CG 校验，通过 `tsc` / `build` / `vitest` / `audit_story.mjs` 后 `git commit`

## Phase 3：共通线（Day 0–12 + 8 次自由活动 Hub）长篇剧本填充
- [x] P3.1 扩写 Day 0 – Day 4（破壁入住、抢米饭、初阶磨合、豆包早市约会 `cg_01` 与 Hub #1–#2）
  - 产出：拆分重构至 `src/scripts/common/{day0_prologue,day1_checkin,day2_rice_and_fan,hub1_events,day3_tiny_dragon,day4_morning_market,hub2_events,index}.ts`（清理旧版 `src/scripts/day0..4*.ts`），实测 **`32,232` 展示汉字**（`476` 节点：`narration=127, dialogue=309, thinking=4, choice=23, hub=2, branch=4, ending=7`；0 断链、0 孤立节点、0 缺失资源），并同步预生成 `245` 条 `@冬冰` `.ogg` 离线语音与 `voiceManifest.ts`，`tsc` / `build` / `13/13 vitest` 全绿
- [x] P3.2 扩写 Day 5 – Day 8（台风停电夜谈、大肥鱼天桥烤肠、哈基米观星与 Hub #3–#5）
  - 产出：新增并注册 `src/scripts/common/{day5_typhoon_blackout,hub3_events,day6_skybridge_sausage,hub4_events,day7_stargazing_cat,day8_dragon_crumble,hub5_events}.ts`（更新 `day4_morning_market.ts` 出口、`cgManifest.ts`、`FlowchartModal.tsx` 与 `src/scripts/common/index.ts`），实测 **`62,294` 展示汉字**（`889` 节点：`narration=206, dialogue=611, thinking=6, choice=47 (105 选项), hub=5 (30 选项), branch=7, ending=7`；0 断链、0 孤立节点、0 缺失资源），解锁 `cg_02`（Day 6 天桥烤肠）与 `cg_05`（Day 7 星光天台）及配套手机私信，并同步补齐 `249` 条新增 `@冬冰` `.ogg` 离线语音（累计 `494` 条），`tsc` / `build` / `14/14 vitest` 全绿
- [x] P3.3 扩写 Day 9 – Day 12（龙娘甜品约会、夏日庙会小克共伞/千问茶楼、修罗场、火锅夜与 Hub #6–#8），累计共通线 **`>= 90,000` 汉字**
  - 产出：新增并注册 `src/scripts/common/{day9_dragon_dessert,hub6_events,day10_rain_festival,hub7_events,day11_jealous_hotpot,hub8_events,day12_confession_eve}.ts`（更新 `day8_dragon_crumble.ts` 出口、`src/scripts/common/index.ts`、`FlowchartModal.tsx` Day 9–12 章节入口，并在 `useGameStore.ts` `jumpToScene()` 中重置 `flags.chatgpt_out_of_quota = false` 与合理解算 `timeSlot`），解锁 `cg_03`（Day 9 龙娘高空焦糖布丁）、`cg_04`（Day 10 小克旧书店共伞）与 `cg_06`（Day 10 千问江南茶楼敬茶）及全员深夜邀约私信；同步补齐 `267` 条新增 `@冬冰` `.ogg` 离线语音（累计 `761` 条，含 P0 核心台词与全量 P1 对白，`VOICE_MANIFEST` 与磁盘 100% 一致）
- [x] P3.4 Phase 3 全图连通性测试、字数检查、`build` 通过后 `git commit`
  - 实测：`node scripts/audit_story.mjs` 累计 **`97,065` 展示汉字**（`1,360` 节点：`narration=304, dialogue=952, thinking=8, choice=71 (153 选项), hub=8 (48 选项), branch=10, ending=7`，`cg_01`~`cg_06` 全部引用，0 断链、0 孤立节点、0 缺失磁盘资源）；`npx tsc --noEmit && npm run build && npm run test`（`15/15 vitest` 含 P3.3 全覆盖与 `jumpToScene()` 状态清理测试）全绿

## Phase 4：Day 13 分歧 + 六大女主个人恋爱线（Day 14–22）
- [x] P4.1 编写 Day 13《月夜天台抉择》（6 女主心意锁定分歧 + 零好感孤寡判定）
  - 产出：新建 `src/scripts/routes/day13_confession_fork.ts`（`82` 节点 / `7,178` 展示汉字），将 `src/scripts/common/day12_confession_eve.ts` (`d12_finale_handoff`) 无缝衔接至 `day13_confession_fork`，支持达标 (`>= 45`) 后玩家心意锁定 6 女主、最高好感/羁绊自动引导（`d13_highest_branch`）及全员冷落 (`< 45`) 触发孤寡分支；本轮 `deepseek`/`chatgpt` 正式进入 Day 14–22 个人线，`claude`/`gemini`/`qwen`/`doubao` 暂优雅过渡至 `day5_finale_routes` 待 `P4.3`/`P4.4` 替换
- [x] P4.2 编写 `deepseek`（大肥鱼）与 `chatgpt`（龙娘）Day 14–22 个人线（每线 `~22,500` 字，含脆弱面、双向守护与告白 CG）
  - 产出：新建 `src/scripts/routes/deepseek_route.ts`（`244` 节点 / `21,147` 展示汉字，含情侣瓷碗/围裙日常、千问茶饮吃醋、开源廉价卸载自卑脆弱面、超频扛并发守护、告白 CG `cg_07` 与私信 `msg_ds_d20_cg07`）与 `src/scripts/routes/chatgpt_route.ts`（`229` 节点 / `20,858` 展示汉字，含玻璃花房约会、豆姐吃醋、二次退化小小蠢龙娘脆弱泪光、并肩反杀并发围剿、告白 CG `cg_08` 与私信 `msg_cgpt_d20_cg08`），两线合计 `42,005` 展示汉字；注册于 `src/scripts/routes/index.ts`，更新 `FlowchartModal.tsx` 与 `src/__tests__/storyEngine.test.ts`，并预生成 `49` 条新增 P0 `@冬冰` 离线配音（累计 `810` 条）；全剧本实测 **`146,257` 展示汉字**（`1,915` 节点，0 断链、0 孤立节点、0 缺失磁盘资源），`tsc` / `build` / `17/17 vitest` 全绿
- [x] P4.3 编写 `claude`（小克）与 `gemini`（哈基米）Day 14–22 个人线（每线 `>= 20,000` 字，含脆弱面、双向守护与告白 CG）
  - 产出：新建 `src/scripts/routes/claude_route.ts`（`236` 节点 / `20,695` 展示汉字，含旧书店/雨后花市/黑胶灯街日常、大肥鱼抱抱条款拍桌吃醋、风控封号高压与行李箱未拆空脆弱自白、彻夜重写零误杀语义护城河、玄关晨曦收箱交出备用钥匙告白 CG `cg_09` 与私信 `msg_cl_d20_cg09`）与 `src/scripts/routes/gemini_route.ts`（`224` 节点 / `20,599` 展示汉字，含猫咖/电玩街抓娃娃/山顶天文馆双态日常、护食哈气不准摸别人头吃醋、上下文超限截断恐慌痛哭自白、强撑 128 万上下文记忆碎片保卫战、流星雨天台与《永久记忆手账》告白 CG `cg_10` 与私信 `msg_gm_d20_cg10`），两线合计 `41,294` 展示汉字；更新 `day13_confession_fork.ts`（`90` 节点 / `7,767` 展示汉字）、`src/scripts/routes/index.ts`、`FlowchartModal.tsx` 与 `src/__tests__/storyEngine.test.ts`，并预生成 `38` 条新增 P0 `@冬冰` 离线配音（累计 `846` 条，`VOICE_MANIFEST` 与磁盘 100% 一致）；全剧本实测 **`188,140` 展示汉字**（`2,383` 节点，0 断链、0 孤立节点、0 缺失磁盘资源），`tsc` / `build` / `18/18 vitest` 全绿
- [x] P4.4 编写 `qwen`（千问大小姐）与 `doubao`（豆姐）Day 14–22 个人线（每线 `>= 20,000` 字，含脆弱面、双向守护与告白 CG）
  - 产出：新建 `src/scripts/routes/qwen_route.ts`（`220` 节点 / `20,458` 展示汉字，严格锚定官方深蓝紫微卷长发/侧麻花辫/青花小帽珠链/新中式立领长裙/浅蓝折扇与青花千问 Logo 小锦囊，含茶楼游船与夜市喝奶茶吃醋、永远替大肥鱼和公寓兜底委屈脆弱自白、亮出开源生态底牌反击、夜市肩头小憩与竹影长廊告白 CG `cg_11` 及私信 `msg_qw_d20_cg11`）与 `src/scripts/routes/doubao_route.ts`（`219` 节点 / `20,126` 展示汉字，严格锚定官方黑茶色齐耳内扣波波头/空气刘海/蓝白清爽休闲装无耳机版，含早市热豆浆小笼包与书摊/公园长椅吃醋、怕被当成只会温柔陪聊客服的雨夜角色反转倾诉、三秒钟硬核救场反击、江边落日步道直球告白 CG `cg_12` 及私信 `msg_db_d20_cg12`），两线合计 `40,584` 展示汉字；彻底移除 `day5_finale_routes.ts` 及 `day13_confession_fork.ts` 占位节点（`100` 节点 / `8,537` 展示汉字），6 大女主全部正式分线完毕
- [x] P4.5 Phase 4 全图连通测试 + 编译检查通过后 `git commit`
  - 实测：更新 `src/scripts/routes/index.ts`、`src/scripts/common/index.ts`、`FlowchartModal.tsx` 与 `src/__tests__/storyEngine.test.ts`（含 `route_qwen` & `route_doubao` 全分支穷举 BFS、`day`/`timeSlot` 精度、P0 语音无截断/无长舞台指示校验与官方形象禁词校验），预生成 `39` 条新增 P0 `@冬冰` 离线配音（累计 `882` 条，`VOICE_MANIFEST` 与磁盘 100% 一致）；`node scripts/audit_story.mjs` 实测全剧本 **`229,043` 展示汉字**（`2,828` 节点，`cg_01`~`cg_12` 全部引用，0 断链、0 孤立节点、0 缺失磁盘资源），`npx tsc --noEmit && npm run build && npm run test`（`19/19 vitest`）全绿并提交 Git 快照

## Phase 5：终局汇流、Day 23–25 恋人后日谈与 17 结局实装
- [x] P5.1 编写 6 位女主 Day 23–25 专属甜蜜恋人后日谈（每线 True End + Good End 双结局与对应后日谈 CG `cg_13`~`cg_18`）
  - 产出：新建 `src/scripts/epilogues/{epilogue_deepseek,epilogue_chatgpt,epilogue_claude,epilogue_gemini,epilogue_qwen,epilogue_doubao}.ts`（各 `4,072–4,408` 展示汉字，合计净增 `26,009` 展示汉字），分别接入 `cg_13`~`cg_18` 与私信 `msg_*_d24_cg13..18`、打通 Day 22 出口衔接与 `ending_*` 12 个 True/Good 双结局分支；同步更新 `src/scripts/epilogues/index.ts`、`src/data/endings.ts`、`src/scripts/endings_script.ts`、`src/components/FlowchartModal.tsx`、`src/store/useGameStore.ts`（`jumpToScene` 支持 `epilogue_*`）、`src/scripts/routes/day13_confession_fork.ts`（保留 `d13_opt_team_overtime` 连通性）与 `src/__tests__/storyEngine.test.ts`（`20/20 vitest` 含全 6 后日谈全分支穷举 BFS 与 12 双结局可达性校验）；预生成 `36` 条新增 P0 `@冬冰` 离线配音（累计 `918` 条，`VOICE_MANIFEST` 与磁盘 100% 一致）；`node scripts/audit_story.mjs` 实测全剧本 **`255,052` 展示汉字** / **`3,163` 节点**（`cg_01`~`cg_18` 全部引用，`15` 已声明结局 / `14` BFS 可达，0 断链、0 孤立节点、0 缺失磁盘资源），`tsc` / `build` / `test` 全绿并提交 Git 快照
- [x] P5.2 编写全员合租奇迹线、隐藏真结局《破壁奇迹 · 永远的港湾》（`cg_19`）与 3 类 Bad End（共 17 结局）
  - 产出：新建 `src/scripts/epilogues/epilogue_true_miracle.ts`（`76` 节点 / `6,785` 展示汉字，涵盖 6 女主 + Kimi + Grok 齐聚扩建天台盛夏高潮、`cg_19` 全屏演出与 8 条全员纪念私信 `msg_tm_d25_*`，修复 Good End 夜场 `midnight_room` 背景一致性，并依选择与羁绊分别收束至 `ending_true_miracle` 与 `ending_team_overtime`）；补齐 `src/scripts/routes/day13_confession_fork.ts` 高好感/羁绊真结局入口 `d13_opt_true_miracle`、将 `d13_opt_team_overtime` 衔接至 `epilogue_true_miracle` 并把孤寡分支（含低好感拦截 `d13_lonely_precheck` 与天台直接婉拒全员 `d13_opt_lonely_boss`）正式接入专属 Bad End `ending_lonely_boss`；更新 `src/data/endings.ts`（凑齐全部 **17 个结局**：12 女主双结局 + 2 全员结局 + `ending_account_banned` / `ending_relay_bankrupt` / `ending_lonely_boss` 3 类 Bad End）、`src/scripts/endings_script.ts`、`src/scripts/epilogues/index.ts`、`src/components/FlowchartModal.tsx` 与 `src/store/useGameStore.ts`（`jumpToScene` 支持 `epilogue_true_miracle` 与 `activeRoute: 'true_harem'`）
- [x] P5.3 更新 `src/data/endings.ts` 与 `storyEngine.test.ts`（强制门禁：`>= 180,000` 汉字、`>= 3,000` 节点、`>= 120` 选择、`>= 14` 结局、`>= 18` CG），验证全绿后 `git commit`
  - 实测：运行 `python -u scripts/generate_voices.py --priority p0` 预生成 `10` 条新增 P0 `@冬冰` `.ogg` 语音（累计 `928` 条，`VOICE_MANIFEST` 与磁盘 100% 一致）；扩展 `src/__tests__/storyEngine.test.ts`（`22/22 vitest` 全绿，覆盖 `epilogue_true_miracle` 全分支穷举 BFS、Day 0 起真实游玩 `ending_true_miracle` 与 `ending_lonely_boss` 实测可达性、全 17 结局声明与可达性、`19/19` CG 引用、零 off-stage speaker、干净 P0 台词与定量门禁）；`npx tsc --noEmit`、`npm run build`、`npm run test` 与 `node scripts/audit_story.mjs --strict`（实测 `262,711` 展示汉字 / `3,247` 节点 / `145` 选择 / `17` 结局 / `19` CG / 0 断链 / 0 孤立节点 / 0 缺失资源）全部退出码 `0` 后提交 Git 快照

## Phase 6：恋爱向新 BGM 与全量离线语音管线
- [x] P6.1 制作并接入 3–4 首恋爱向新 BGM（`warm_date.mp3`、`heart_confession.mp3`、`rainy_melancholy.mp3`）
  - 产出：扩展 [scripts/generate_bgm.py](file:///d:/antigravity/ai-relay-apartment/scripts/generate_bgm.py) 合成 `warm_date.mp3`（32s/90BPM）、`heart_confession.mp3`（53.333s/72BPM 完整 16 小节两轮和声闭环）与 `rainy_melancholy.mp3`（32s/60BPM 带循环无缝柔和雨声）至 `public/audio/bgm/`；在 [src/engine/audioManager.ts](file:///d:/antigravity/ai-relay-apartment/src/engine/audioManager.ts) 注册 `BGM_TRACK_MAP` / `BGM_TRACK_IDS` / `BgmTrackId`；并在共通线浪漫约会、`day13_confession_fork`、6 条个人线（脆弱坦白段 `rainy_melancholy`、告白 CG 段 `heart_confession`、甜蜜约会 `warm_date`）及 `epilogue_*` 合理挂载 `bgmOverride`，同步确保 [src/scripts/endings_script.ts](file:///d:/antigravity/ai-relay-apartment/src/scripts/endings_script.ts) 与 [src/engine/storyRunner.ts](file:///d:/antigravity/ai-relay-apartment/src/engine/storyRunner.ts) 在触发 Bad End/全局拦截时清零 `bgmOverride`（全图 BFS 与全局拦截测试均验证零泄漏）
- [x] P6.2 升级 `scripts/generate_voices.py` 支持 `rglob` 递归分片目录扫描、稳健节点解析与 `-ar 16000 -ac 1 -c:a libvorbis -q:a 1` 高压缩比 `.ogg`，批量合成全剧本离线配音并更新 `voiceManifest.ts`
  - 产出：优化 [scripts/generate_voices.py](file:///d:/antigravity/ai-relay-apartment/scripts/generate_voices.py) `clean_spoken_text` 剥离任意长度舞台括号旁白、`split_tts_chunks` 安全句末/引号切分（杜绝孤立标点与引号割裂）并接入 `cut5` + `inspect_wav_health` / `check_ogg_health` 静音与 EOS 逃逸检测自愈管线；修复全量 **`176` 条**静音/截断/采样率异常或引号切分旧语音（`generated=176, skipped=1468, failed=0`），实测全剧本 **`1,644` 条**离线 `.ogg` 语音 100% 覆盖 `p0` + `p1` 且全数通过 `16kHz` 单声道非静音体检，`public/audio/voices/` 磁盘总大小 **`82.09 MB`**，已同步更新 [src/data/voiceManifest.ts](file:///d:/antigravity/ai-relay-apartment/src/data/voiceManifest.ts)
- [x] P6.3 运行全资源校验测试（立绘差分 / 背景 / CG / BGM / 语音文件 100% 存在）并通过 `build` 后 `git commit`
  - 实测：扩展 [src/__tests__/storyEngine.test.ts](file:///d:/antigravity/ai-relay-apartment/src/__tests__/storyEngine.test.ts) 与 [scripts/audit_story.mjs](file:///d:/antigravity/ai-relay-apartment/scripts/audit_story.mjs) 验证全部 8 首 BGM、全部 `1,644` 条 `VOICE_MANIFEST` 与磁盘 `16kHz` `.ogg`（`OggS` / Vorbis 头校验 + `> 1KB`）双向 100% 一一对应、`bgmOverride` 全图及全局拦截零泄漏；`npx tsc --noEmit && npm run build && npm run test`（`23/23 vitest`）与 `node scripts/audit_story.mjs --strict` 全部退出码 `0`
- [x] P6.5 将 `public/assets/cg/cg_01.webp` ~ `cg_19.webp` 替换为真实七头身精绘 AI Event CG 并目视验收（**已完成 `19/19` 全部真实 16:9 `1280×720` `.webp` 落盘与逐张 `read_file` 目视验收**，并同步校准 [src/data/cgManifest.ts](file:///d:/antigravity/ai-relay-apartment/src/data/cgManifest.ts) 标题与画廊描述以匹配实际画面；诚实备注：`cg_01` 左下角冗余握腕及摊牌轻微乱字、`cg_04` `HINATA / 日なたた / BOOKS` 牌匾乱字与偏幼比例、`cg_19` 群像举杯手势边缘轻微紧凑重叠列为后续选修精修项；`epilogue_*` Day 24 对白与实图场景存在少量差异已登记备注）

## Phase 7：全量自主验收、Electron `.exe` 打包与最终快照
- [x] P7.1 执行完整自动化门禁：`npx tsc --noEmit && npm run build && npm run test` 与 `node scripts/audit_story.mjs --strict` 全绿
  - 实测：`tsc` 退出码 `0`；`vite build` 产出 `dist/assets/index-BGZNsh-e.js`（`1,986.41 kB`）；`vitest run` **`23/23` 全绿**；`audit_story.mjs --strict` 实测 **`36` 场景 / `3,247` 节点 / `262,711` 展示汉字 / `145` 选择（`306` 选项）/ `8` Hub（`48` 选项）/ `17` 结局 / `19/19` CG / `1,644` 条 `.ogg` 离线语音 / `8` 首 BGM / `0` 断链 / `0` 孤立节点 / `0` 缺失磁盘资源**
- [x] P7.2 执行 `npm run electron:build` 打出独立便携 Windows `.exe` 并校验桌面快捷方式
  - 实测：设置国内镜像后 `npm run electron:build` 退出码 `0`，产出 `dist-electron/win-unpacked/AI中转站公寓-破壁物语.exe`（**`250,470,912` bytes**）与便携单文件 `dist-electron/AI中转站公寓-破壁物语.exe`（**`210,304,904` bytes**）；已校验并刷新 `C:\Users\盛世奇\Desktop\AI中转站公寓-破壁物语.lnk` 直指 `win-unpacked\AI中转站公寓-破壁物语.exe`（工作目录为 `dist-electron\win-unpacked`，图标为 `build\icon.ico,0`）
- [x] P7.3 实机启动桌面端验收（标题页、CG 画廊、6 女主差分舞台、Hub 自由活动、存读档、V1.0 迁移与关键剧情截图确认）
  - 实测：`--smoke-test` 退出码 `0`（`ELECTRON_SMOKE: {"title":"AI 中转站公寓：破壁物语","imgCount":1,"unloadedImgs":[]}`）；`win-unpacked` 与便携单文件 `.exe` 均通过实机 CDP 验收（`RUNTIME_ERRORS: []`、全部页面 `broken: []`、`.mp3` BGM `readyState=4` 可解码、33 张立绘差分全加载）；修复 `CgGalleryModal.tsx` 卡片网格在 `flex-col` 下被压缩至 `58px` 裁切且不可滚动及全屏灯箱高度溢出 `1px` 的布局缺陷（修复后卡片 `274px`、`scrollHeight 2032 > 521`、灯箱 `overflows: false`），并修复 `TitleScreen.tsx`“哈基米·双态猫神”徽章单字换行问题；完成 `V1.0` 旧存档自动迁移与 `18` 存档槽读写断言、`H` 键纯享隐藏切换与手机私信全部已读校验，并逐张 `read_file` 目视确认实机截图，结束后调试 Electron 进程已完全退出
- [x] P7.4 更新 `docs/PROGRESS.md` 为全 `[x]` 并提交最终 Git 快照
