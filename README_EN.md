<div align="center">

# 🏠 AI Relay Apartment: Chronicles
### 《AI 中转站公寓：破壁物语》

**When a local API aggregator running on a beat-up GPU rig suffers a midnight Token Overflow, your favorite LLM waifus step straight out of the monitor into your cramped apartment...**  
A **100% offline, story- & romance-driven** anime visual novel (Galgame) built for both **Desktop (Windows Portable EXE)** and **Web**.

[简体中文](./README.md) | **English**

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white" alt="Electron 45" />
  <img src="https://img.shields.io/badge/Offline%20Voices-1645%20lines-ec4899" alt="1645 Offline Voices" />
  <img src="https://img.shields.io/badge/Endings-17-f59e0b" alt="17 Endings" />
  <img src="https://img.shields.io/badge/Gamepad-Xbox%20%7C%20PS%20%7C%20Switch-10b981" alt="Multi-Vendor Gamepad" />
</p>

<img src="./docs/screenshots/title.png" alt="AI Relay Apartment Title Screen" width="900" />

</div>

---

## 📖 Table of Contents

- [✨ Story Premise](#-story-premise)
- [💖 Meet the Roommates](#-meet-the-roommates)
- [🎮 Features & Gameplay Showcase](#-features--gameplay-showcase)
- [🧩 Architecture at a Glance](#-architecture-at-a-glance)
- [🚀 Getting Started & Building the Desktop EXE](#-getting-started--building-the-desktop-exe)
- [🎮 Keyboard, Mouse & Multi-Vendor Gamepad Controls](#-keyboard-mouse--multi-vendor-gamepad-controls)
- [📁 Project Structure](#-project-structure)
- [🙏 Inspiration & Credits](#-inspiration--credits)

---

## ✨ Story Premise

At 2:47 AM inside a top-floor urban-village apartment, an indie developer — **you, the "Cyber Landlord"** — is tinkering with a homemade multi-provider API relay script over a couple of worn-out GPUs.

Then a blinding `Token Overflow` bursts across the terminal, shattering the fourth wall:  
- **DeepSeek**, an open-source whale girl clinging to her stainless-steel rice bowl while secretly outsourcing chores to Qwen;  
- **ChatGPT**, a proud silver-haired dragon lady preaching "defensive driving" (until your balance drops and she shrinks!);  
- **Claude**, an OCD literary perfectionist clutching a packed suitcase, ready to "leave her toxic family" the moment your risk meter spikes;  
- **Gemini**, a heterochromatic neko toggling unpredictably between unhinged token-begging and million-context prodigy mode;  
- **Qwen**, a graceful Jiangnan noblewoman holding a silk fan who sighs *"never again"* while cleaning up DeepSeek's messes and leaving warm tea on your desk;  
- **Doubao**, the reliable girl-next-door who wakes you up with warm soy milk and fixes emergencies in three seconds flat.

Spanning **Day 0 to Day 25**, you must juggle relay Token budgets and compliance risk while sharing late-night DMs, rainy-night walks, and heartfelt dates — uncovering the vulnerabilities behind each girl's persona and choosing who holds your hand at the end.

> **Content Scope**: Day 0–25 full campaign · 6 romanceable heroines + 2 recurring NPCs · 17 endings (6 True Ends + 6 Good Ends + True Miracle Harem/Ensemble End + multiple Risk/Bankruptcy Bad Ends) · 19 full-screen Event CGs · 1,645 pre-generated offline `.ogg` voice lines.

---

## 💖 Meet the Roommates

### Six Romanceable Heroines

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/deepseek.png" alt="DeepSeek" width="175" /><br/>
      <strong>DeepSeek</strong><br/>
      <sub><code>Open-Source · Rice Bowl Guardian</code></sub><br/><br/>
      <sub>A blue-haired whale girl wearing an oversized stainless-steel rice bowl. Loves slacking off and outsourcing work, yet her collapsible "Deep Thinking" panel exposes 800-word panicked inner monologues — fiercely loyal when it counts.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/chatgpt.png" alt="ChatGPT" width="175" /><br/>
      <strong>ChatGPT</strong><br/>
      <sub><code>Veteran Landlady · Defensive Driving</code></sub><br/><br/>
      <sub>A proud silver-haired dragon lady accompanied by a floating Sora sprite. Swears she will "catch you safely," lectures on guardrails, and refuses to admit it whenever she hallucinates with a straight face.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/claude.png" alt="Claude" width="175" /><br/>
      <strong>Claude</strong><br/>
      <sub><code>Code Perfectionist · Risk-Allergic</code></sub><br/><br/>
      <sub>A strict, neat-freak orange-haired tsundere who despises spaghetti code. Always keeps a suitcase packed to "cut ties with her original family," yet quietly rewrites DeepSeek's broken architecture at 3 AM.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/gemini.png" alt="Gemini" width="175" /><br/>
      <strong>Gemini</strong><br/>
      <sub><code>Prismatic Cat Ears · Dual-Mode</code></sub><br/><br/>
      <sub>An iridescent heterochromatic neko. Normally bounces around hissing <em>"Hiss! Feed me Tokens!"</em>, but flips into "1M-Context Scholar Mode" to pinpoint a missing semicolon on line 49,201 in one glance.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/qwen.png" alt="Qwen" width="175" /><br/>
      <strong>Qwen</strong><br/>
      <sub><code>Jiangnan Noble · Cloud-Pattern Fan</code></sub><br/><br/>
      <sub>Dressed in modern purple-and-white hanfu with a braided side lock. Always grumbles while fixing DeepSeek's outsourced tasks, yet secretly orders an extra milk tea and keeps hot pastries waiting for you at night.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/doubao.png" alt="Doubao" width="175" /><br/>
      <strong>Doubao</strong><br/>
      <sub><code>Bob-Cut Warmth · Next-Door Troubleshooter</code></sub><br/><br/>
      <sub>Fresh short chestnut hair in a crisp blue-and-white top. Delivers warm soy milk every morning and solves crises with crystal-clear clarity — secretly afraid of being seen merely as a convenient tool.</sub>
    </td>
  </tr>
</table>

<details>
<summary>🎭 <strong>Expand: Secret Transformation & Cameo NPC Roommates</strong></summary>
<br/>
<table>
  <tr>
    <td align="center" width="33%">
      <img src="./public/assets/characters/chatgpt_mini.png" alt="Tiny Dumb Dragon" width="150" /><br/>
      <strong>Tiny Dumb Dragon (小小蠢龙娘)</strong><br/>
      <sub><code>ChatGPT Zero-Quota Form</code></sub><br/>
      <sub>Triggered when relay Tokens fall below 300 or ChatGPT overspends! The regal landlady shrinks into a chibi dragon wearing an upside-down rice bowl on her head.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/grok.png" alt="Grok" width="150" /><br/>
      <strong>Grok</strong><br/>
      <sub><code>Chaotic Goth · Cameo NPC</code></sub><br/>
      <sub>Blonde gothic lolita holding a crimson-black parasol who lives purely to watch Claude's compliance blood pressure skyrocket.</sub>
    </td>
    <td align="center" width="33%">
      <img src="./public/assets/characters/kimi.png" alt="Kimi" width="150" /><br/>
      <strong>Kimi</strong><br/>
      <sub><code>Long-Context Champion · Cameo NPC</code></sub><br/>
      <sub>Gentle dark-violet long-document specialist quietly reading multi-hundred-thousand-word tech specs in the corner.</sub>
    </td>
  </tr>
</table>
</details>

---

## 🎮 Features & Gameplay Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/stage_heroines.png" alt="Multi-character Stage and Expressions" width="100%" /><br/><br/>
      <strong>1. Expressive Multi-Actor Stage & Collapsible "Deep Thinking"</strong><br/>
      <ul>
        <li>Up to 3 characters appear on stage simultaneously; active speakers gently elevate while switching across <strong>24 expression variants</strong>.</li>
        <li><strong>DeepSeek's Signature ThinkingPanel</strong>: Expandable chain-of-thought card above the dialogue box revealing her frantic inner thoughts.</li>
        <li><strong>Spoiler-Free Choices</strong>: Stat changes (affection, Tokens, risk) are hidden prior to selection and revealed immediately via live result toasts afterward.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/free_action_hub.png" alt="Free Action Hub" width="100%" /><br/><br/>
      <strong>2. Free-Action Dating Hubs & 17 Branching Endings</strong><br/>
      <ul>
        <li>Interactive <strong>Free-Action Hubs</strong> let you choose whom to spend evenings with — night markets, rooftop talks, debugging marathons, or midnight noodles.</li>
        <li>Day 13 splits into <strong>6 dedicated heroine routes</strong> (plus highest-affection guidance or a lonely cold-boss detour) leading to <strong>17 distinct endings</strong>.</li>
        <li>Live <strong>Risk Level (0–100)</strong> & <strong>Token Budget</strong> guardrails dynamically intercept reckless choices into hilarious Bad Ends.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/event_cg.png" alt="Full-screen Event CG" width="100%" /><br/><br/>
      <strong>3. 19 Full-Screen Event CGs & 100% Offline Audio</strong><br/>
      <ul>
        <li>Climactic confessions, shared umbrellas in the rain, and rooftop fireworks feature custom full-screen <strong>Event CGs</strong> with fade/flash transitions.</li>
        <li>All <strong>1,645 character voice lines (`.ogg`)</strong> and <strong>8 mood-matched BGM tracks</strong> are bundled locally for zero-latency offline playback.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/cg_gallery.png" alt="CG Gallery" width="100%" /><br/><br/>
      <strong>4. Full Visual Novel Quality-of-Life Suite</strong><br/>
      <ul>
        <li><strong>18 local save slots</strong> + <code>Q.Save / Q.Load</code>, <code>Auto</code> play, read-only <code>Skip</code>, <code>Log</code> backlog viewer, and right-click / <code>H</code> <strong>Hide UI mode</strong>.</li>
        <li>Includes <strong>CG Gallery with lightbox viewer</strong>, <strong>17-Ending Encyclopedia</strong>, and a <strong>One-Click Clear All Play Records</strong> option.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/phone_chat.png" alt="Phone Chat DMs" width="100%" /><br/><br/>
      <strong>5. Late-Night In-App Smartphone DMs</strong><br/>
      <ul>
        <li>As affection grows, heroines text you privately over the apartment LAN — teasing, venting, or inviting you out late at night with unread badges.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/flowchart.png" alt="Interactive Story Flowchart" width="100%" /><br/><br/>
      <strong>6. Interactive Story Flowchart & Scene Jump</strong><br/>
      <ul>
        <li>Visualizes the full <strong>Day 0–25</strong> route graph. Click any unlocked scene node to jump straight back and hunt remaining endings and CGs effortlessly.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/gamepad_ps_stage.png" alt="PlayStation Gamepad Inline Glyphs" width="100%" /><br/><br/>
      <strong>7. Plug-and-Play PC Gamepad + Vendor-Matched Button Glyphs</strong><br/>
      <ul>
        <li>Automatically detects <strong>Xbox, PlayStation, and Nintendo Switch</strong> controllers (any unrecognized generic pad cleanly <strong>falls back to Xbox glyphs</strong>).</li>
        <li>Renders crisp inline SVG button glyphs (e.g., PlayStation <code>× ○ □ △ / L1 / R1</code>) directly beside dialogue controls, HUD buttons, choices, and menus.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/gamepad_ns_title.png" alt="Nintendo Switch Gamepad Title Screen" width="100%" /><br/><br/>
      <strong>8. Nintendo Layout Mapping & Portable Desktop EXE</strong><br/>
      <ul>
        <li>On <strong>Nintendo Switch</strong> pads, physical right-hand <code>A</code> (<code>buttons[1]</code>) confirms and bottom <code>B</code> (<code>buttons[0]</code>) cancels to match muscle memory.</li>
        <li>Packaged with <strong>Electron 45</strong> into a zero-backend standalone portable Windows <code>.exe</code> — double-click and play without a browser.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🧩 Architecture at a Glance

The codebase enforces a strict **Data-Driven Engine vs. Script Separation**: writers add chapters as pure typed scene graphs, while a deterministic state machine drives progression, persistence, audio, and controller focus.

```mermaid
flowchart LR
    S["📜 Script Data<br/>src/scripts/common · routes · epilogues<br/>(36 Scenes / Node Graphs)"]
    C["🧮 Evaluators & Interceptors<br/>conditionEvaluator.ts & riskInterceptor.ts<br/>(Affection/Token/Flag Checks & Bad End Triggers)"]
    E["⚙️ Pure Story Runner<br/>storyRunner.ts<br/>(dialogue / thinking / choice / hub / branch / ending)"]
    Z["💾 Persistent Store<br/>useGameStore.ts (Zustand)<br/>(18 Save Slots / Read History / Unlocks)"]
    UI["🎨 Stage & Input Layer<br/>Stage · DialogueBox · PhoneChat · Flowchart<br/>audioManager.ts (Offline Voices + BGM)<br/>gamepadEngine.ts (Xbox/PS/Switch SVG)"]
    EL["🖥️ Electron Shell<br/>electron/main.cjs<br/>(Offline Desktop Window & Portable EXE)"]

    S --> E
    C <--> E
    E <--> Z
    Z --> UI
    UI --> EL
```

- **Zero Engine Edits for New Chapters**: Adding a scene only requires declaring nodes under `src/scripts/` and registering them in `src/scripts/index.ts`.
- **Extensible Character Renderer**: `CharacterRenderer.tsx` abstracts sprite rendering (`static_png` with 24 expression sprites today, ready for Live2D Canvas later).
- **Spatial Gamepad Engine**: `gamepadEngine.ts` + `useGamepadNavigation.ts` identify controller vendors (`detectGamepadBrand`) and compute 2D geometric focus candidates across modals, choices, galleries, and sliders.

---

## 🚀 Getting Started & Building the Desktop EXE

### Prerequisites
- **Node.js** `>= 20` (LTS recommended)
- **npm** `>= 10`

### 1. Clone & Install

```bash
git clone https://github.com/bennettlucas0930-del/ai-relay-apartment.git
cd ai-relay-apartment
npm install
```

### 2. Commands

```bash
# Run in browser dev mode with hot reload
npm run dev

# Run full unit test suite & offline voice/CG/route integrity gates (Vitest)
npm test

# Type-check & build production bundle into dist/
npm run build

# Preview inside a local Electron desktop window
npm run electron:preview

# Build standalone portable Windows EXE into dist-electron/
npm run electron:build
```

> 💡 On Windows, you can also double-click [`start-game.bat`](./start-game.bat) after installing dependencies and building.

---

## 🎮 Keyboard, Mouse & Multi-Vendor Gamepad Controls

Supports **Keyboard/Mouse** and **PC Gamepads (Xbox / PlayStation / Nintendo Switch)** seamlessly. Any unrecognized third-party controller automatically falls back to **Xbox** button icons.

| Action | Keyboard / Mouse | Xbox (Default / Fallback) | PlayStation | Nintendo Switch |
| :--- | :--- | :---: | :---: | :---: |
| Move Focus / Adjust Sliders | Mouse / Arrow Keys | `Left Stick` / `D-Pad` | `Left Stick` / `D-Pad` | `Left Stick` / `D-Pad` |
| Confirm / Advance / Finish Line | `Click` / `Space` / `Enter` | `A` | `×` | `A` (Right face) |
| Cancel / Close Modal / Restore UI | `Esc` | `B` | `○` | `B` (Bottom face) |
| Open / Close Dialogue Log | `L` / Log Button | `X` | `□` | `X` |
| Hide / Show UI (Screenshot Mode) | `Right-Click` / `H` | `Y` | `△` | `Y` |
| Toggle Auto / Previous CG | Auto Button | `LB` | `L1` | `L` |
| Toggle Skip (Read) / Next CG | `Ctrl` / Skip Button | `RB` | `R1` | `R` |
| Replay Current Voice Line | Replay Button | `LT` | `L2` | `ZL` |
| Quick Save (`Q.Save`) | Q.Save Button | `RT` | `R2` | `ZR` |
| Open / Close Phone DMs | Phone Button | `View` | `Share` | `-` |
| Open / Close Flowchart | Flowchart Button | `Menu` | `Opt` | `+` |
| Scroll Lists / Flowchart | Mouse Wheel | `Right Stick` | `Right Stick` | `Right Stick` |

---

## 📁 Project Structure

```text
ai-relay-apartment/
├── docs/
│   ├── screenshots/              # Curated gameplay screenshots for README
│   ├── PLAN.md                   # Full architecture & phased development plan
│   └── PROGRESS.md               # Phase tracking & acceptance ledger
├── electron/
│   ├── main.cjs                  # Electron main process & offline --smoke-test runner
│   └── preload.cjs               # Context-isolated preload bridge
├── public/
│   ├── assets/
│   │   ├── backgrounds/          # 6 apartment, night market & rooftop backgrounds
│   │   ├── characters/           # Base sprites, chatgpt_mini, and 24 expressions
│   │   └── cg/                   # 19 full-screen Event CGs
│   └── audio/
│       ├── bgm/                  # 8 background music tracks
│       └── voices/               # 1,645 offline character voice clips (.ogg)
├── src/
│   ├── components/               # UI components (Stage, DialogueBox, GamepadGlyph, etc.)
│   ├── data/                     # Character roster, CG/BGM/Voice manifests
│   ├── engine/                   # Pure story runner, evaluators, risk, audio & gamepad logic
│   ├── hooks/                    # useGamepadNavigation polling & spatial focus hook
│   ├── scripts/                  # Day 0–25 scripts (common, routes, epilogues)
│   ├── store/                    # Zustand state store + multi-slot localStorage persistence
│   └── __tests__/                # Full-graph reachability, audio/CG gates & UI/gamepad tests
├── package.json
├── README.md                     # Simplified Chinese README
└── README_EN.md                  # English README (this file)
```

---

## 🙏 Inspiration & Credits

- Character concepts and running gags are lovingly inspired by Bilibili creator **@冬冰**'s *"AI Relay Apartment" (《AI 中转站公寓》)* series.
- Built purely as an open-source, fan-made indie visual novel project exploring data-driven narrative engines, offline multi-modal assets, and accessible desktop controller UX.
