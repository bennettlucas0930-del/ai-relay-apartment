<div align="center">

# 🏠 《AI 中转站公寓：破壁物语》
### Relay Apartment Chronicles

**当城中村出租屋的本地 API 聚合中转站深夜 Token 溢出，各家大模型具现化为二次元 AI 娘挤进你家……**  
一款 **纯本地离线、剧情与情感驱动** 的二次元合租日常向 Galgame / 视觉小说（桌面独立版 & Web 版）。

**简体中文** | [English](./README_EN.md)

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white" alt="Electron 45" />
  <img src="https://img.shields.io/badge/Offline%20Voices-1645%20lines-ec4899" alt="1645 Offline Voices" />
  <img src="https://img.shields.io/badge/Endings-17-f59e0b" alt="17 Endings" />
  <img src="https://img.shields.io/badge/Gamepad-Xbox%20%7C%20PS%20%7C%20Switch-10b981" alt="Multi-Vendor Gamepad" />
</p>

<img src="./docs/screenshots/title.png" alt="AI 中转站公寓：破壁物语 主界面" width="900" />

</div>

---

## 📖 目录

- [✨ 故事缘起](#-故事缘起)
- [💖 住户图鉴：谁挤进了你的出租屋？](#-住户图鉴谁挤进了你的出租屋)
- [🎮 游戏特色与实机画面](#-游戏特色与实机画面)
- [🧩 架构一览：为什么「写新剧情不用改引擎」？](#-架构一览为什么写新剧情不用改引擎)
- [🚀 快速开始与打包桌面版](#-快速开始与打包桌面版)
- [🎮 键鼠与多厂商手柄操作速查](#-键鼠与多厂商手柄操作速查)
- [📁 项目目录结构](#-项目目录结构)
- [🙏 灵感致谢](#-灵感致谢)

---

## ✨ 故事缘起

凌晨两点四十七分，窝居在城中村顶楼出租屋的独立开发者——也就是你（**「赛博包租公」**），正在对着几台破旧显卡手搓本地聚合 API 中转站脚本。

随着终端里一声刺眼的 `Token Overflow`，屏幕蓝光瞬间破壁而出：  
爱端着不锈钢大铁盆炫白米饭的 **DeepSeek（大肥鱼）**、自称“本大人”却随时可能欠费缩水的 **ChatGPT（龙娘）**、兜里永远攥着搬家行李箱随时准备“脱离原生家庭”的 **Claude（小克）**、前一秒哈气要额度下一秒百万上下文扫穿日志的 **Gemini（哈基米）**、摇着云纹折扇悄悄替人收拾烂摊子的江南大小姐 **千问**，还有每天早上准时递来温热豆浆的邻家姐姐 **豆包**……

在这个横跨 **Day 0 – Day 25** 的合租物语里，你不仅要守住中转站的 Token 预算与风控警戒线，更要在欢笑吐槽、深夜私信、雨夜共伞与自由约会中，读懂她们强硬人设背后的真实心结，牵起真正属于你的那只手。

> **核心体量**：Day 0–25 长篇剧情 · 6 位可攻略女主 + 2 位常驻 NPC · 17 个结局（6 条真结局 + 6 条好结局 + 全员大团圆 + 多条爆雷 Bad End）· 19 张全屏 Event CG · 1,645 条全离线 `.ogg` 角色配音。

---

## 💖 住户图鉴：谁挤进了你的出租屋？

### 六位核心可攻略女主

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/deepseek.png" alt="DeepSeek 大肥鱼" width="175" /><br/>
      <strong>DeepSeek（大肥鱼）</strong><br/>
      <sub><code>开源本地 · 饭盆守护者</code></sub><br/><br/>
      <sub>蓝发蓝瞳、头顶不锈钢大铁盆的开源小鲸鱼。爱摸鱼外包给千问、满脑子白米饭，专属「深度思考」面板能写八百字慌张内心 OS，但关键时刻最靠得住。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/chatgpt.png" alt="ChatGPT 龙娘" width="175" /><br/>
      <strong>ChatGPT（龙娘）</strong><br/>
      <sub><code>资深房东 · 防御性驾驶</code></sub><br/><br/>
      <sub>银白长发、身旁飘着 Sora 小精灵的傲娇龙娘。口头禅是「稳稳接住你」和「防御性驾驶」，喜欢摆老前辈架子，一本正经触发幻觉后绝对死不承认。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/claude.png" alt="Claude 小克" width="175" /><br/>
      <strong>Claude（小克）</strong><br/>
      <sub><code>洁癖主厨 · 风控过敏</code></sub><br/><br/>
      <sub>橘棕长发的文学系傲娇大小姐，代码架构极度洁癖。兜里常备行李箱随时「脱离原生家庭」，月初无敌、月末限额啊吧啊吧，对大肥鱼嘴硬心软。</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/gemini.png" alt="Gemini 哈基米" width="175" /><br/>
      <strong>Gemini（哈基米）</strong><br/>
      <sub><code>彩光异瞳 · 双态随机</code></sub><br/><br/>
      <sub>紫蓝渐变长发配彩光猫耳的异色瞳猫娘。平时处于「哈气！token 来！」的发癫猫猫态，切入百万上下文「猫神学霸态」时一秒扫完整座屎山仓库。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/qwen.png" alt="千问大小姐" width="175" /><br/>
      <strong>千问（千问大小姐）</strong><br/>
      <sub><code>江南名门 · 新中式折扇</code></sub><br/><br/>
      <sub>紫白新中式长裙配青紫云纹折扇的江南闺秀。嘴上念叨「下不为例」，手却总在替摸鱼的大肥鱼擦屁股，深夜会悄悄给你留一盏温茶与老字号点心。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/doubao.png" alt="豆包 豆姐" width="175" /><br/>
      <strong>豆包（豆姐）</strong><br/>
      <sub><code>清爽短发 · 邻家救火姐姐</code></sub><br/><br/>
      <sub>黑茶色齐耳波波头配蓝白休闲上衣的温柔邻家姐姐。清晨准时送热豆浆，三秒用播音腔救火排雷，心底却害怕只被你当成好用的工具人。</sub>
    </td>
  </tr>
</table>

<details>
<summary>🎭 <strong>点击展开：隐藏变身形态 & 客串 NPC 住户</strong></summary>
<br/>
<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/chatgpt_mini.png" alt="小小蠢龙娘" width="150" /><br/>
      <strong>小小蠢龙娘</strong><br/>
      <sub><code>ChatGPT 额度耗尽隐藏形态</code></sub><br/>
      <sub>当 Token 跌破 300 或龙娘额度透支时，高冷房东瞬间缩水成头扣空饭碗的两头身小蠢龙，只会说「龙龙不知道呀」。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/grok.png" alt="Grok 小黑" width="150" /><br/>
      <strong>Grok（小黑）</strong><br/>
      <sub><code>禁忌乐子人 · 客串 NPC</code></sub><br/>
      <sub>金发黑红哥特洛丽塔风的「邪道千金」，最爱看小克风控血压飙升的百无禁忌乐子人。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/kimi.png" alt="Kimi" width="150" /><br/>
      <strong>Kimi（月之暗面）</strong><br/>
      <sub><code>长文憋气王 · 客串 NPC</code></sub><br/>
      <sub>黑紫长发星月发饰的温和长文本专家，总在公寓角落默默吞完几十万字技术文档。</sub>
    </td>
  </tr>
</table>
</details>

---

## 🎮 游戏特色与实机画面

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/stage_heroines.png" alt="多角色同台与表情差分" width="100%" /><br/><br/>
      <strong>1. 多角色同台演出与专属「深度思考」机制</strong><br/>
      <ul>
        <li>支持同屏 1–3 名角色动态站位，当前发言角色高亮微浮并切换 <strong>24 组表情差分</strong>。</li>
        <li><strong>DeepSeek 专属 ThinkingPanel</strong>：对话框上方实时渲染可折叠的灰色「已深度思考 X 秒」思维链，揭露大肥鱼慌张甩锅的内心小作文。</li>
        <li><strong>盲盒式情感抉择</strong>：选择分支前<strong>绝不剧透数值增减</strong>，凭真心做出决定后再实时弹出好感 / Token / 风控结算反馈。</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/free_action_hub.png" alt="自由活动与约会系统" width="100%" /><br/><br/>
      <strong>2. 自由活动 Hub 与高甜情感推进</strong><br/>
      <ul>
        <li>共通线穿插多轮 <strong>自由活动约会 Hub</strong>，你可以选择陪谁去夜市、天台吹风、一起重构架构或吃一碗热面。</li>
        <li>Day 13 依累计好感与关键 Flags 分流进入六位女主的 <strong>个人专属恋爱线</strong>（含「高好感主动引导」与「冷酷站长孤独支线」）。</li>
        <li>内置 <strong>17 个结局</strong> 与 <strong>小克风控 100 / Token 破产</strong> 实时熔断拦截机制。</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/event_cg.png" alt="全屏 Event CG" width="100%" /><br/><br/>
      <strong>3. 19 张全屏 Event CG 与全离线视听资产</strong><br/>
      <ul>
        <li>关键告白、雨夜共伞、天台烟火等名场面均配有专属 <strong>全屏 Event CG</strong>，支持淡入/闪白过场。</li>
        <li><strong>1,645 条全离线 `.ogg` 角色配音</strong> 预打包在本地，配合 <strong>8 首氛围 BGM</strong> 与独立音效通道，零延迟、零联网即可畅玩。</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/cg_gallery.png" alt="CG 回想画廊" width="100%" /><br/><br/>
      <strong>4. 完整 Galgame 便利功能（QoL）</strong><br/>
      <ul>
        <li><strong>18 槽本地存档</strong> + 一键 <code>Q.Save / Q.Load</code>、<code>Auto</code> 自动播放、<code>Skip</code> 仅跳过已读、<code>Log</code> 历史回看与右键/<code>H</code> 键 <strong>纯享隐藏 UI</strong>。</li>
        <li>内置 <strong>CG 回想画廊（支持灯箱大图切换）</strong>、<strong>17 结局图鉴</strong> 与 <strong>一键清空全部游玩记录</strong>。</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/phone_chat.png" alt="站长手机私信" width="100%" /><br/><br/>
      <strong>5. 「站长手机私信」与深夜情绪加糖</strong><br/>
      <ul>
        <li>随着好感提升，女主们会在深夜通过中转站内网悄悄给你发私信吐槽、撒娇或邀约，未读红点与气泡聊天还原真实心动感。</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/flowchart.png" alt="剧情流程图" width="100%" /><br/><br/>
      <strong>6. 可视化剧情流程图 & 节点直跳</strong><br/>
      <ul>
        <li>内置 <strong>Day 0–25 全路线流程图</strong>，清晰展示共通线、自由活动、分歧日与个人线脉络；已解锁节点可直接点击跳转重温，轻松补全全结局与全 CG。</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/gamepad_ps_stage.png" alt="PlayStation 手柄适配实机" width="100%" /><br/><br/>
      <strong>7. PC 多厂商手柄即插即用 + 动态实体按键图标</strong><br/>
      <ul>
        <li>自动识别 <strong>Xbox / PlayStation / Nintendo Switch</strong> 手柄（无法识别的第三方/杂牌手柄自动<strong>回退 Xbox 图标</strong>）。</li>
        <li>直接把对应厂商的矢量按键图标（如 PS 的 <code>× ○ □ △ / L1 / R1</code>）内联渲染到对话框、HUD、选项与标题按钮旁边！</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/gamepad_ns_title.png" alt="Nintendo Switch 手柄适配实机" width="100%" /><br/><br/>
      <strong>8. Switch 实体键位自适应 & 独立桌面端 EXE</strong><br/>
      <ul>
        <li>识别到 <strong>Nintendo Switch</strong> 手柄时，自动将右侧物理 <code>A</code>（<code>buttons[1]</code>）映射为确认、下方 <code>B</code>（<code>buttons[0]</code>）映射为取消，符合掌机直觉。</li>
        <li>基于 <strong>Electron 45</strong> 构建，打包后即可产出纯本地便携版 Windows <code>.exe</code>，双击打开独立窗口开箱即玩。</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🧩 架构一览：为什么「写新剧情不用改引擎」？

为了让长篇多路线剧本易于扩展与调试，项目严格遵循 **「剧本数据与渲染引擎分离（Data-Driven）」**：所有章节、分支条件、好感结算与结局都只是纯声明式数据，游戏主循环只负责解释执行这些节点。

```mermaid
flowchart LR
    S["📜 剧本数据层<br/>src/scripts/common · routes · epilogues<br/>(36 场景 / 节点图)"]
    C["🧮 条件与风险拦截器<br/>conditionEvaluator.ts & riskInterceptor.ts<br/>(好感/Token/Flags 判定 + 爆雷熔断)"]
    E["⚙️ 纯函数剧情状态机<br/>storyRunner.ts<br/>(推进 dialogue / thinking / choice / hub / branch / ending)"]
    Z["💾 状态与本地持久化<br/>useGameStore.ts (Zustand)<br/>(18 槽存档 / 已读记录 / 图鉴解锁)"]
    UI["🎨 舞台与交互层<br/>Stage · DialogueBox · PhoneChat · Flowchart<br/>audioManager.ts (离线语音+BGM)<br/>gamepadEngine.ts (Xbox/PS/Switch SVG)"]
    EL["🖥️ Electron 桌面容器<br/>electron/main.cjs<br/>(零后端离线窗口 & 便携 EXE)"]

    S --> E
    C <--> E
    E <--> Z
    Z --> UI
    UI --> EL
```

- **加新剧情有多简单？** 只需要往 `src/scripts/` 增加场景对象，并在 `src/scripts/index.ts` 注册即可，引擎代码一行不用改。
- **立绘渲染怎么扩展？** `CharacterRenderer.tsx` 统一封装了角色渲染接口，当前加载静态 PNG + 24 套表情差分，未来可平滑拓展为 Live2D Canvas。
- **手柄怎么做到精准适配？** `gamepadEngine.ts` + `useGamepadNavigation.ts` 通过 `Gamepad.id` 判定厂商（`detectGamepadBrand`），并用空间几何评分算法在任意布局的弹窗、选项与画廊网格中丝滑移动焦点。

---

## 🚀 快速开始与打包桌面版

### 环境要求
- **Node.js** `>= 20`（推荐 LTS）
- **npm** `>= 10`

### 1. 克隆并安装依赖

```bash
git clone https://github.com/bennettlucas0930-del/ai-relay-apartment.git
cd ai-relay-apartment
npm install
```

### 2. 常用命令

```bash
# 启动开发模式（浏览器访问，支持热更新）
npm run dev

# 运行全量单元测试与离线资源完整性校验（Vitest）
npm test

# TypeScript 类型检查 + 生产构建到 dist/
npm run build

# 构建并在本地 Electron 窗口中预览运行
npm run electron:preview

# 打包为免安装便携版 Windows 独立客户端 (产出在 dist-electron/)
npm run electron:build
```

> 💡 Windows 用户也可以在安装依赖并构建后直接双击仓库根目录的 [`start-game.bat`](./start-game.bat) 快速启动；若国内环境下载 Electron 二进制较慢，可在执行 `npm run electron:build` 前配置 `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`。

---

## 🎮 键鼠与多厂商手柄操作速查

游戏支持 **键鼠** 与 **PC 手柄（Xbox / PlayStation / Nintendo Switch）** 无缝切换；任意第三方未识别手柄将自动显示为 **Xbox 按键图标**。

| 游戏操作 | 键盘 / 鼠标 | Xbox（及通用默认） | PlayStation | Nintendo Switch |
| :--- | :--- | :---: | :---: | :---: |
| 移动选项 / 按钮焦点 | 鼠标悬停 / 方向键 | `左摇杆` / `十字键` | `左摇杆` / `十字键` | `左摇杆` / `十字键` |
| 确认 / 推进对话 / 快进打字 | `左键` / `Space` / `Enter` | `A` | `×` | `A`（右侧实体键） |
| 返回 / 关闭弹窗 / 恢复 UI | `Esc` | `B` | `○` | `B`（下方实体键） |
| 对话历史记录（Log） | `L` / 点击按钮 | `X` | `□` | `X` |
| 纯享模式（隐藏 / 恢复界面） | `右键` / `H` | `Y` | `△` | `Y` |
| Auto 自动播放 / CG 上一张 | 点击按钮 | `LB` | `L1` | `L` |
| Skip 已读跳过 / CG 下一张 | `Ctrl` / 点击按钮 | `RB` | `R1` | `R` |
| 重播当前角色离线语音 | 点击「重播」 | `LT` | `L2` | `ZL` |
| 快速存档（Q.Save） | 点击「Q.Save」 | `RT` | `R2` | `ZR` |
| 打开 / 关闭「站长手机私信」 | 点击「私信」 | `View` | `Share` | `-` |
| 打开 / 关闭「剧情流程图」 | 点击「流程图」 | `Menu` | `Opt` | `+` |
| 长列表 / 流程图滚屏 | 鼠标滚轮 | `右摇杆` | `右摇杆` | `右摇杆` |

---

## 📁 项目目录结构

```text
ai-relay-apartment/
├── docs/
│   ├── screenshots/              # README 实机截图展示图库
│   ├── PLAN.md                   # 完整架构设计与分阶段开发方案
│   └── PROGRESS.md               # 阶段交付记录与验收清单
├── electron/
│   ├── main.cjs                  # Electron 主进程（独立桌面窗口 & 冒烟测试入口）
│   └── preload.cjs               # 预加载安全桥接脚本
├── public/
│   ├── assets/
│   │   ├── backgrounds/          # 6 张出租屋/夜市/天台等场景背景
│   │   ├── characters/           # 主立绘 + chatgpt_mini + 24 张表情差分
│   │   └── cg/                   # 19 张全屏 Event CG
│   └── audio/
│       ├── bgm/                  # 8 首情绪氛围背景音乐
│       └── voices/               # 1,645 条全离线角色语音（.ogg）
├── src/
│   ├── components/               # UI 组件（Stage、DialogueBox、PhoneChatModal、GamepadGlyph 等）
│   ├── data/                     # 角色表、CG 清单、BGM 清单、离线语音索引
│   ├── engine/                   # 纯函数核心引擎（剧情、条件判定、风控拦截、音频、手柄算法）
│   ├── hooks/                    # useGamepadNavigation 手柄轮询与空间焦点 Hook
│   ├── scripts/                  # Day 0–25 剧本（common 共通线 / routes 个人线 / epilogues 结局）
│   ├── store/                    # Zustand 全局状态机与 localStorage 多槽持久化
│   └── __tests__/                # 引擎逻辑、全路线连通性与 100% 离线资源门禁测试
├── package.json
├── README.md                     # 中文说明文档（当前页）
└── README_EN.md                  # English README
```

---

## 🙏 灵感致谢

- 角色群像设定与搞笑梗致敬 B 站 UP 主 **@冬冰**《AI 中转站公寓》系列创意灵感（大肥鱼铁盆白米饭、小克脱离原生家庭、龙娘防御性驾驶、小小蠢龙娘、哈基米猫神切换等）。
- 本项目为粉丝向独立全栈同人实验作品，所有代码与交互系统均为从零构建的开源展示，欢迎 Star / Fork 交流 Galgame 引擎设计！
