# 《AI 中转站公寓：破壁物语》断点续传进度账本

## Phase 0：进度账本与版本底座
- [x] P0.1 创建 `.gitignore` 与 `docs/PLAN.md`
- [x] P0.2 初始化 Git 仓库、验证基线 `tsc` / `build` / `vitest` 并完成 Phase 0 提交（`chore: phase 0 init git and persistent plan/progress ledger`）

## Phase 1：@冬冰 美术立绘、全屏背景与小小蠢龙娘机制
- [x] P1.1 复用并补齐 9 套 `@冬冰` 风格透明立绘（含 `chatgpt_mini` 小小蠢龙娘与 `grok` 小黑）至 `public/assets/characters/`
- [x] P1.2 生成并转换 6 张 16:9 二次元合租公寓背景（`.webp`）至 `public/assets/backgrounds/`
- [x] P1.3 升级 `types/game.ts`、`data/characters.ts`、`data/backgrounds.ts`、`Stage.tsx`、`CharacterRenderer.tsx`、`TitleScreen.tsx`（含 `./` 相对路径与额度耗尽自动切换小小蠢龙娘）
- [x] P1.4 Phase 1 编译 + 单测验证与 `git commit`

## Phase 2：剧情 BGM、多通道音量调节与离线语音管线
- [x] P2.1 制作 5 首本地循环剧情 BGM（`.mp3`）至 `public/audio/bgm/`
- [x] P2.2 实现 `AudioManager`、`AudioSettingsModal`（Master/BGM/Voice/SFX 独立调节、BGM 淡入淡出与说话闪避）并接入 `App.tsx`/`TopHud.tsx`/`TitleScreen.tsx`
- [x] P2.3 编写 `scripts/generate_voices.py`（对接 GPT-SoVITS `:9880` + `dongbing_manifest.json`）并在 `day0_prologue` 试跑 4 句 `.ogg` 预生成（0 失败）+ `voiceManifest.ts`
- [x] P2.4 Phase 2 编译 + 单测验证与 `git commit`

## Phase 3：全章节完结（Day 0–Day 5 + 7 结局）与全量离线语音
- [x] P3.1 扩写 `day3_tiny_dragon.ts`、`day4_antarctica_crisis.ts`、`day5_finale_routes.ts` 与 7 结局剧本并串联全图
- [x] P3.2 运行 `scripts/generate_voices.py` 为全部章节 39 句台词/思考链预生成离线 `.ogg` 语音与完整 `voiceManifest.ts`（0 失败）
- [x] P3.3 升级 `storyEngine.test.ts` 验证全图连通、7 结局可达、小小蠢龙娘变身与语音清单全覆盖，通过后 `git commit`

## Phase 4：Electron 本地桌面 EXE 打包与全量自主验收
- [ ] P4.1 配置 `vite.config.ts` (`base: './'`)、安装 Electron / electron-builder 并编写 `electron/main.cjs` 与 `preload.cjs`
- [ ] P4.2 执行 `npm run electron:build` 产出独立 Windows `.exe`，并更新桌面快捷方式直连 `.exe`
- [ ] P4.3 实机启动桌面窗口验收 + 截图检查美术/UI/音频/存档，更新 `docs/PROGRESS.md` 与 `walkthrough.md` 后最终提交
