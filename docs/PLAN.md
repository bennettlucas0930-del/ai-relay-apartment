# 《AI 中转站公寓：破壁物语》V2.0 正式版架构与十小时重制方案

## 1. V1.0 现状诊断与 V2.0 重构目标

| 维度 | V1.0 现状（实测） | V2.0 目标（硬性验收门禁） |
| :--- | :--- | :--- |
| **千姐/豆姐形象** | `qwen.png` 为双丸子头幼女；`doubao.png` 为丸子头+红围巾+桃子抱枕+相机 | 严格采用**官方认领版千问大小姐**与**官方 App 原版清爽无耳机豆包** |
| **表情与演出** | 全员仅 `normal` 1 张立绘，无 Event CG，且单句 `expression` 未同步至舞台 | 6 女主各 **`>= 4` 张真实表情差分** + **`>= 18` 张七头身全屏 Event CG**（规划 **19 张** `cg_01`~`cg_19`） |
| **剧本长度** | 7 文件 / `69` 节点 / `6` 选择 / **`4,138` 汉字**（~10 分钟） | Day 0–25 完整长篇：**`>= 180,000` 展示汉字**（规划 `~274,000`） / **`>= 3,000` 节点** / **`>= 120` 有效选择**（**10 小时+**） |
| **核心体验** | 纯“苦命老板接外包修屎山代码”，情感线薄弱，`qwen`/`doubao` 不可攻略 | 纯正 **Galgame 恋爱物语**：6 位女主五段式恋爱弧光（日常升温→约会→脆弱面→吃醋守护→CG 告白与后日谈） |
| **结局规模** | 7 个结局 | **`>= 14` 个结局**（规划实装 **17 个**：6 女主 True+Good 双线结局 + 全员 True/Good End + 3 Bad End） |

---

## 2. 美术重构方案（选定方案 A）

### 2.1 双轨视觉规范
1. **日常对话舞台：2.5 头身 Q 版精致统一样式**
   - 保持现有 `@冬冰` 鱼岛风格 Q 版头身比（[deepseek.png](file:///d:/antigravity/ai-relay-apartment/public/assets/characters/deepseek.png) 等基准）；
   - 重绘 `qwen` 与 `doubao` 主立绘；
   - 为 **6 位可攻略女主**（`deepseek`、`chatgpt`、`claude`、`gemini`、`qwen`、`doubao`）补齐至少 4–6 套真实透明 PNG 表情差分（`normal`、`happy`、`shy`、`angry`、`sad` 及角色专属 `panic` / `smug` / `hissing` / `scholar` / `strict`），写入 `CharacterConfig.assets.pngByExpression`；
   - 保留 `chatgpt_mini`（小小蠢龙娘）与群像挚友 `kimi`、`grok` 的差分立绘与统一画风。
2. **高光时刻演出：16:9 七头身精绘全屏 Event CG**
   - 在约会、脆弱倾诉、告白瞬间、恋人后日谈与全员破壁奇迹节点，隐藏普通立绘舞台并平滑切入 **16:9 七头身日系精绘全屏 Event CG**（`public/assets/cg/cg_01.webp` ~ `cg_19.webp`）；
   - 其中 `cg_01` ~ `cg_18` 为 6 位女主每人 3 张（初遇约会 + 告白高光 + 恋人后日谈），`cg_19` 为全员真结局大合照；
   - CG 支持自动解锁并收录至游戏内「CG 回想画廊」。

### 2.2 千问 & 豆包官方视觉锚点（严禁偏离）
- **千问（`qwen` · 千问大小姐 / 通义千问官方认领版）**：
  - 蓝紫色（紫藤蓝/星芒紫）长卷发配精致侧编麻花辫、蓝紫双眸；
  - 紫白/青紫新中式改良汉服/旗袍套裙（江南世家大小姐气质，配传统发簪与青紫云纹折扇）；
  - 彻底弃用旧版幼女双丸子头旗袍造型，并同步修正 `characters.ts` 中的“和风”错误描述与 `role: 'main_heroine'`。
- **豆包（`doubao` · 豆姐 / 官方 App 原版清爽无耳机风格）**：
  - 黑/深黑茶色齐耳内扣波波头短发 + 自然轻薄空气刘海 + 温暖亲和微笑；
  - 清爽蓝白/纯白现代休闲上衣，现代邻家亲切大姐姐气质，并同步升级 `characters.ts` 为 `role: 'main_heroine'`；
  - **彻底去除**：红围巾、桃子抱枕、斜挎相机、酒红百褶裙、丸子头及一切耳机饰品。

---

## 3. 系统架构与核心模块演进（[ai-relay-apartment](file:///d:/antigravity/ai-relay-apartment)）

- **类型与数据结构升级**（[src/types/game.ts](file:///d:/antigravity/ai-relay-apartment/src/types/game.ts)）：
  - `MainHeroineId` 扩展为 `'deepseek' | 'chatgpt' | 'claude' | 'gemini' | 'qwen' | 'doubao'`；
  - `ExpressionId` 补全 `'sad'` 等常用恋爱情绪；
  - `StoryNode`（`narration` / `dialogue` / `thinking` / `choice` / `ending`）新增可选 `cgId?: string | null`（`string` 切入并解锁 CG，`null` 退出 CG，`undefined` 沿用当前画面）、`cgTransition?: 'fade' | 'flash'` 与 `bgmOverride?: string | null`；
  - `GameState` 新增 `activeCgId?: string | null`、`activeBgmOverride?: string | null`，持久化状态新增 `unlockedCgs: string[]` 与 `unlockedScenes: string[]`；
  - `EndingMeta` 新增 `heroineId?: MainHeroineId` 与 `cgId?: string`。
- **引擎修复与存档向后兼容**（[src/engine/storyRunner.ts](file:///d:/antigravity/ai-relay-apartment/src/engine/storyRunner.ts)、[src/store/useGameStore.ts](file:///d:/antigravity/ai-relay-apartment/src/store/useGameStore.ts)）：
  - **舞台表情自动同步**：修复 V1.0 `dialogue`/`thinking` 节点的 `expression` 未覆盖 `stageActors` 表情的缺陷，在 `resolveVisualUpdate` 与 [Stage.tsx](file:///d:/antigravity/ai-relay-apartment/src/components/Stage.tsx) 中自动同步当前发言角色表情；
  - **BGM 覆盖优先级**：[src/App.tsx](file:///d:/antigravity/ai-relay-apartment/src/App.tsx) 优先响应 `gameState.activeBgmOverride`，回退至 `BACKGROUNDS[backgroundId].bgmId`；
  - **V1.0 存档迁移**：Zustand `persist` 水合时为旧存档自动补齐 `qwen: 5`、`doubao: 5`、`unlockedCgs: []`、`activeCgId: null`。
- **舞台与新增 UI 组件**：
  - [src/components/Stage.tsx](file:///d:/antigravity/ai-relay-apartment/src/components/Stage.tsx)：支持 `activeCgId` 全屏七头身 CG 渲染层（带入场动画与隐藏 UI 纯享按钮）；
  - `src/components/FreeActionHub.tsx`：共通线 8 次自由活动选人卡片界面（显示 6 女主好感度、事件预览与剩余行动次数）；
  - `src/components/CgGalleryModal.tsx`：19 张精绘 Event CG 回想画廊（缩略图解锁状态 + 高清大图预览）；
  - [src/components/CharacterCodexModal.tsx](file:///d:/antigravity/ai-relay-apartment/src/components/CharacterCodexModal.tsx) 与 [TitleScreen.tsx](file:///d:/antigravity/ai-relay-apartment/src/components/TitleScreen.tsx)：升级为 6 女主档案与图鉴入口。
- **剧本与语音管线扩展**：
  - `src/scripts/` 按阶段分目录管理：`common/`（Day 0–12 + 8 Hubs）、`routes/`（Day 13 + 6 条个人线）、`epilogues/`（Day 23–25 + 17 结局）；
  - [scripts/generate_voices.py](file:///d:/antigravity/ai-relay-apartment/scripts/generate_voices.py) 升级为 `rglob("*.ts")` 递归扫描、稳健解析器（替换脆性缩进正则）、增量哈希跳过，以及 `-ar 16000 -ac 1 -c:a libvorbis -q:a 1` 高压缩比编码（将 3,000+ 句离线语音压控在合理体积内，确保便携 `.exe` 轻快稳定）。

---

## 4. 分阶段开发里程碑与推进纪律（Phase 0–7）

严格遵循 **“先骨架、后血肉，逐阶段验证 + 快照提交”**：

1. **Phase 0：方案落盘、剧本圣经与进度账本重置**
   - 产出并更新 `docs/PLAN.md`、`docs/PROGRESS.md`、`docs/STORY_BIBLE.md` 与产物 `implementation_plan.md`，跑通基线编译测试后提交 Git 快照。
2. **Phase 1：美术重构（官方千姐/豆姐、6 女主 4+ 表情差分、19 张七头身 CG）**
   - 补齐全部立绘差分至 `public/assets/characters/` 与 CG 至 `public/assets/cg/`，更新 `characters.ts`（含 `qwen`/`doubao` 升格与人设修正）与 `cgManifest.ts`，验证无失真且与官方锚点一致。
3. **Phase 2：Galgame 引擎骨架升级（5–10 句极简测试闭环）**
   - 升级 6 女主类型、表情同步修复、CG 舞台层、CG 画廊、Free Action Hub、存档迁移与剧本字数/节点自动化审计器；用极简测试剧情验证全流程无报错。
4. **Phase 3：共通线（Day 0–12 + 8 次自由活动 Hub）长篇剧本填充**
   - 达成共通线 `>= 90,000` 展示汉字、6 位女主日常升温与初阶约会全部落盘。
5. **Phase 4：Day 13 分歧 + 六大女主个人恋爱线（Day 14–22）**
   - 完成 6 条完整个人线（每线 `~22,500` 字，含脆弱面、吃醋守护、双向救赎、专属告白 CG 演出）。
6. **Phase 5：终局汇流（Day 23–25 恋人后日谈、全员真结局与 17 结局全通）**
   - 完成全部后日谈（每线 True + Good 双收束）、隐藏全员真结局与 3 类 Bad End，保证全图连通。
7. **Phase 6：恋爱向 BGM 扩充与全量离线语音预生成**
   - 新增浪漫约会/深夜倾诉/感动告白 BGM，运行语音脚本完成预生成并校验包体与播放。
8. **Phase 7：全量量化验收与 Electron 独立桌面 `.exe` 打包**
   - 跑通自动化指标门禁、构建便携 `.exe` 并启动实机截图验收。

---

## 5. 量化验收标准（Acceptance Criteria）

1. **体量指标**：自动化脚本审计 `SCRIPT_REGISTRY` 实测：`展示汉字 >= 180,000`、`节点数 >= 3,000`、`Choice 节点 >= 120`、`可到达结局 >= 14`（实装 **17 个**）、`CG 总数 >= 18`（实装 **19 张** `cg_01` ~ `cg_19`）。
2. **图连通性与状态机**：Vitest 遍历确认 `day0_prologue:d0_start` 可到达全部非拦截结局，`riskLevel >= 100` 与 `tokens <= 0` 全局拦截正确，且无死循环/孤立节点。
3. **美术与音频完整性**：磁盘存在性校验 100% 通过（6 女主各 `>= 4` 表情 PNG、6 张背景 `.webp`、19 张 CG `.webp`、全部 BGM `.mp3` 与 `VOICE_MANIFEST` 对应 `.ogg`）。
4. **构建与实机运行**：`npx tsc --noEmit`、`npm run build`、`npm run test`、`npm run electron:build` 全部 exit code 0，实机打开无白屏、无 404 资源、存读档与 CG 画廊正常。
