# 《AI 中转站公寓：破壁物语》V2.0 断点续传进度账本

> **当前所在阶段**：Phase 0 已完成 → **下一步精确入口**：进入 **Phase 1（P1.1 重绘官方千问大小姐 & 官方原版清爽无耳机豆包立绘）**
> **当前阻塞点**：无

---

## Phase 0：方案落盘、剧本圣经与进度账本重置
- [x] P0.1 诊断 V1.0 缺陷并写入 V2.0 完整方案至产物 `implementation_plan.md` 与 [docs/PLAN.md](file:///d:/antigravity/ai-relay-apartment/docs/PLAN.md)
- [x] P0.2 重置 [docs/PROGRESS.md](file:///d:/antigravity/ai-relay-apartment/docs/PROGRESS.md) 为 Phase 0–7 原子任务清单
- [x] P0.3 创建 [docs/STORY_BIBLE.md](file:///d:/antigravity/ai-relay-apartment/docs/STORY_BIBLE.md)，固化 6 女主 + 2 挚友人设/口癖/`@冬冰`名梗、5 段式恋爱弧光、Day 0–25 章节地图、17 结局清单与 `cg_01`~`cg_19` 台账
- [x] P0.4 运行 `npx tsc --noEmit && npm run build && npm run test` 验证基线全绿，并提交 Phase 0 Git 快照

## Phase 1：美术重构与表情差分 / 精绘 Event CG 管线（方案 A）
- [ ] P1.1 重绘 **千问大小姐（`qwen` 官方认领紫发侧麻花辫折扇新中式版）** 与 **豆包（`doubao` 官方 App 原版黑茶短发蓝白上衣无耳机清爽版）** 基础立绘
- [ ] P1.2 为全部 6 位可攻略女主（`deepseek`、`chatgpt`、`claude`、`gemini`、`qwen`、`doubao`）补齐每角色 **`>= 4` 套**真实透明 PNG 表情差分（`normal` / `happy` / `shy` / `angry` / `sad` 等），并统一 `chatgpt_mini` / `kimi` / `grok` 画风
- [ ] P1.3 生成全部 **19 张 16:9 七头身精绘全屏 Event CG**（`cg_01` ~ `cg_19`，`.webp` 格式至 `public/assets/cg/`）并目视验收
- [ ] P1.4 更新 `src/data/characters.ts`（接入全部差分映射、将 `qwen` 与 `doubao` 升格为 `main_heroine` 并修正 `qwen`“和风”错误描述与 `doubao` 人设）与新建 `src/data/cgManifest.ts`，通过 `tsc` / `build` 后 `git commit`

## Phase 2：Galgame 引擎骨架升级（先骨架验证闭环）
- [ ] P2.1 升级 `src/types/game.ts`（6 女主 `MainHeroineId`、`sad` 表情、`cgId?: string | null`、`bgmOverride?: string | null`、画廊/Hub 支持）与 `useGameStore.ts`（V1.0 存档向后兼容迁移 + `unlockedCgs`）
- [ ] P2.2 修复 `storyRunner.ts` 与 `Stage.tsx` 单句 `expression` 未同步至舞台角色的缺陷；实现 `Stage.tsx` 全屏 CG 切换渲染、纯享隐藏文本框按钮、`App.tsx` 的 `bgmOverride` 优先级，新建 `CgGalleryModal.tsx` 与 `FreeActionHub.tsx`
- [ ] P2.3 升级 `CharacterCodexModal.tsx`、`TitleScreen.tsx` 与 `scripts/` 目录分片结构；编写剧本指标审计工具（汉字数 / 节点数 / 选择数 / 结局数）
- [ ] P2.4 用 5–10 句极简测试脚本跑通 CG、6 人好感、表情切换与 Hub 跳转闭环，通过 `tsc` / `build` / `vitest` 后 `git commit`

## Phase 3：共通线（Day 0–12 + 8 次自由活动 Hub）长篇剧本填充
- [ ] P3.1 扩写 Day 0 – Day 4（破壁入住、抢米饭、初阶磨合、豆包早市约会与 Hub #1–#2）
- [ ] P3.2 扩写 Day 5 – Day 8（台风停电夜谈、大肥鱼天桥烤肠、哈基米观星与 Hub #3–#5）
- [ ] P3.3 扩写 Day 9 – Day 12（龙娘甜品约会、夏日庙会小克共伞/千问茶楼、修罗场、火锅夜与 Hub #6–#8），累计共通线 **`>= 90,000` 汉字**
- [ ] P3.4 Phase 3 全图连通性测试、字数检查、`build` 通过后 `git commit`

## Phase 4：Day 13 分歧 + 六大女主个人恋爱线（Day 14–22）
- [ ] P4.1 编写 Day 13《月夜天台抉择》（6 女主心意锁定分歧 + 零好感孤寡判定）
- [ ] P4.2 编写 `deepseek`（大肥鱼）与 `chatgpt`（龙娘）Day 14–22 个人线（每线 `~22,500` 字，含脆弱面、双向守护与告白 CG）
- [ ] P4.3 编写 `claude`（小克）与 `gemini`（哈基米）Day 14–22 个人线（每线 `~22,500` 字，含脆弱面、双向守护与告白 CG）
- [ ] P4.4 编写 `qwen`（千问大小姐）与 `doubao`（豆姐）Day 14–22 个人线（每线 `~22,500` 字，含脆弱面、双向守护与告白 CG）
- [ ] P4.5 Phase 4 全图连通测试 + 编译检查通过后 `git commit`

## Phase 5：终局汇流、Day 23–25 恋人后日谈与 17 结局实装
- [ ] P5.1 编写 6 位女主 Day 23–25 专属甜蜜恋人后日谈（每线 True End + Good End 双结局与对应后日谈 CG `cg_13`~`cg_18`）
- [ ] P5.2 编写全员合租奇迹线、隐藏真结局《破壁奇迹 · 永远的港湾》（`cg_19`）与 3 类 Bad End（共 17 结局）
- [ ] P5.3 更新 `src/data/endings.ts` 与 `storyEngine.test.ts`（强制门禁：`>= 180,000` 汉字、`>= 3,000` 节点、`>= 120` 选择、`>= 14` 结局、`>= 18` CG），验证全绿后 `git commit`

## Phase 6：恋爱向新 BGM 与全量离线语音管线
- [ ] P6.1 制作并接入 3–4 首恋爱向新 BGM（`warm_date.mp3`、`heart_confession.mp3`、`rainy_melancholy.mp3`）
- [ ] P6.2 升级 `scripts/generate_voices.py` 支持 `rglob` 递归分片目录扫描、稳健节点解析与 `-ar 16000 -ac 1 -c:a libvorbis -q:a 1` 高压缩比 `.ogg`，批量合成全剧本离线配音并更新 `voiceManifest.ts`
- [ ] P6.3 运行全资源校验测试（立绘差分 / 背景 / CG / BGM / 语音文件 100% 存在）并通过 `build` 后 `git commit`

## Phase 7：全量自主验收、Electron `.exe` 打包与最终快照
- [ ] P7.1 执行完整自动化门禁：`npx tsc --noEmit && npm run build && npm run test` 全绿
- [ ] P7.2 执行 `npm run electron:build` 打出独立便携 Windows `.exe`
- [ ] P7.3 实机启动桌面端验收（标题页、CG 画廊、6 女主差分舞台、Hub 自由活动、存读档、音频与关键剧情截图确认）
- [ ] P7.4 更新 `docs/PROGRESS.md` 为全 `[x]` 并提交最终 Git 快照
