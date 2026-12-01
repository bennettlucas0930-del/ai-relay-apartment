export type GamepadDirection = 'up' | 'down' | 'left' | 'right';

export type GamepadBrand = 'xbox' | 'playstation' | 'nintendo';

export type GamepadAction =
  | 'confirm'
  | 'cancel'
  | 'log'
  | 'hide_ui'
  | 'auto_or_prev'
  | 'skip_or_next'
  | 'replay_voice'
  | 'quick_save'
  | 'phone'
  | 'flowchart';

export type GamepadGlyphAction = GamepadAction | 'dpad' | 'rstick';

export interface GamepadBindingSpec {
  action: GamepadGlyphAction;
  actionLabel: string;
  detail: string;
}

export const GAMEPAD_BINDINGS: GamepadBindingSpec[] = [
  {
    action: 'dpad',
    actionLabel: '移动光标 / 滑块调节',
    detail: '在标题页、分支选项、自由活动、图鉴及音量滑块间切换焦点',
  },
  {
    action: 'confirm',
    actionLabel: '确认 / 推进剧情',
    detail: '阅读时快进打字或继续下一句；选中按钮时确认触发；纯享模式恢复界面',
  },
  {
    action: 'cancel',
    actionLabel: '返回 / 关闭弹窗',
    detail: '关闭当前弹窗或大图灯箱；纯享模式恢复界面；阅读时取消按钮焦点',
  },
  {
    action: 'log',
    actionLabel: '历史记录 (Log)',
    detail: '快速打开或关闭对话回看记录面板',
  },
  {
    action: 'hide_ui',
    actionLabel: '纯享隐藏界面',
    detail: '隐藏或恢复对话框与顶部状态栏，纯享立绘与全屏 Event CG',
  },
  {
    action: 'auto_or_prev',
    actionLabel: 'Auto 自动 / 上一张 CG',
    detail: '剧情中切换 Auto 自动播放；在 CG 灯箱预览中切换上一张 CG',
  },
  {
    action: 'skip_or_next',
    actionLabel: 'Skip 已读 / 下一张 CG',
    detail: '剧情中切换 Skip 仅跳过已读；在 CG 灯箱预览中切换下一张 CG',
  },
  {
    action: 'replay_voice',
    actionLabel: '重播语音',
    detail: '重播当前角色的离线配音台词',
  },
  {
    action: 'quick_save',
    actionLabel: '快速存档 (Q.Save)',
    detail: '一键写入快速存档槽位',
  },
  {
    action: 'phone',
    actionLabel: '站长手机私信',
    detail: '快速打开或关闭女主深夜私信气泡窗',
  },
  {
    action: 'flowchart',
    actionLabel: '剧情流程图',
    detail: '打开或关闭 Day 0–25 全路线流程图',
  },
  {
    action: 'rstick',
    actionLabel: '列表平滑滚动',
    detail: '在历史记录、CG 画廊、流程图或私信等长列表窗口内上下滚动',
  },
];

/**
 * 依据浏览器 Gamepad.id 识别手柄厂商；无法识别的第三方或通用手柄一律回退至 'xbox'。
 */
export function detectGamepadBrand(padId: string | null | undefined): GamepadBrand {
  if (!padId || typeof padId !== 'string') return 'xbox';
  const id = padId.trim();
  if (!id) return 'xbox';

  if (/(xbox|xinput|microsoft|vendor:\s*045e|\b045e\b)/i.test(id)) {
    return 'xbox';
  }
  if (/(dualsense|dualshock|playstation|\bps[345]\b|sony|wireless controller|vendor:\s*054c|\b054c\b)/i.test(id)) {
    return 'playstation';
  }
  if (/(nintendo|switch|joy-con|pro controller|vendor:\s*057e|\b057e\b)/i.test(id)) {
    return 'nintendo';
  }
  return 'xbox';
}

export function getGamepadBrandLabel(brand: GamepadBrand): string {
  if (brand === 'playstation') return 'PlayStation';
  if (brand === 'nintendo') return 'Nintendo Switch';
  return 'Xbox';
}

export function getGamepadBrandShortTag(brand: GamepadBrand): string {
  if (brand === 'playstation') return 'PS';
  if (brand === 'nintendo') return 'NS';
  return 'Xbox';
}

/**
 * 提炼简洁可读的手柄设备名称，过滤掉浏览器附带的 "(STANDARD GAMEPAD Vendor: ... Product: ...)" 冗长后缀。
 */
export function formatGamepadShortName(
  padId: string | null | undefined,
  brand: GamepadBrand,
): string {
  if (!padId || !padId.trim()) return getGamepadBrandLabel(brand);
  const cleaned = padId
    .replace(/\((?:STANDARD\s+GAMEPAD\s*)?Vendor:\s*[0-9a-f]+\s+Product:\s*[0-9a-f]+\)/gi, '')
    .replace(/\s*\(STANDARD GAMEPAD\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || getGamepadBrandLabel(brand);
}

const DEFAULT_BUTTON_MAP: Record<number, GamepadAction> = {
  0: 'confirm',
  1: 'cancel',
  2: 'log',
  3: 'hide_ui',
  4: 'auto_or_prev',
  5: 'skip_or_next',
  6: 'replay_voice',
  7: 'quick_save',
  8: 'phone',
  9: 'flowchart',
};

const NINTENDO_BUTTON_MAP: Record<number, GamepadAction> = {
  1: 'confirm', // Right face button = A
  0: 'cancel', // Bottom face button = B
  3: 'log', // Top face button = X
  2: 'hide_ui', // Left face button = Y
  4: 'auto_or_prev', // L
  5: 'skip_or_next', // R
  6: 'replay_voice', // ZL
  7: 'quick_save', // ZR
  8: 'phone', // Minus (-)
  9: 'flowchart', // Plus (+)
};

export function getButtonIndexToAction(brand: GamepadBrand): Record<number, GamepadAction> {
  return brand === 'nintendo' ? NINTENDO_BUTTON_MAP : DEFAULT_BUTTON_MAP;
}

export const BUTTON_INDEX_TO_ACTION: Record<number, GamepadAction> = DEFAULT_BUTTON_MAP;

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SpatialCandidate {
  id: string;
  rect: RectLike;
}

/**
 * 从标准手柄的十字键 (12..15) 与左摇杆 (axes[0], axes[1]) 读取四向导航输入。
 */
export function getGamepadDirection(
  axes: readonly number[],
  buttons: readonly { pressed: boolean; value?: number }[],
  deadzone = 0.45,
): GamepadDirection | null {
  const upPressed = Boolean(buttons[12]?.pressed);
  const downPressed = Boolean(buttons[13]?.pressed);
  const leftPressed = Boolean(buttons[14]?.pressed);
  const rightPressed = Boolean(buttons[15]?.pressed);

  if (upPressed && !downPressed) return 'up';
  if (downPressed && !upPressed) return 'down';
  if (leftPressed && !rightPressed) return 'left';
  if (rightPressed && !leftPressed) return 'right';

  const ax = axes[0] ?? 0;
  const ay = axes[1] ?? 0;
  if (Math.abs(ax) < deadzone && Math.abs(ay) < deadzone) {
    return null;
  }
  if (Math.abs(ax) >= Math.abs(ay)) {
    return ax < 0 ? 'left' : 'right';
  }
  return ay < 0 ? 'up' : 'down';
}

/**
 * 对比上一帧与当前帧按键状态，返回新按下的按键索引（上升沿触发）。
 */
export function diffPressedButtons(
  prev: readonly boolean[],
  curr: readonly boolean[],
): number[] {
  const newlyPressed: number[] = [];
  for (let i = 0; i < curr.length; i += 1) {
    if (curr[i] && !prev[i]) {
      newlyPressed.push(i);
    }
  }
  return newlyPressed;
}

/**
 * 根据矩形中心点与主/副轴距离加权，选出目标方向上的最佳下一个焦点元素。
 */
export function findBestDirectionalCandidate(
  currentRect: RectLike,
  candidates: readonly SpatialCandidate[],
  direction: GamepadDirection,
): SpatialCandidate | null {
  const curCx = currentRect.left + currentRect.width / 2;
  const curCy = currentRect.top + currentRect.height / 2;

  let best: SpatialCandidate | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    const cx = cand.rect.left + cand.rect.width / 2;
    const cy = cand.rect.top + cand.rect.height / 2;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let perp = 0;

    if (direction === 'right') {
      if (dx <= 4) continue;
      primary = dx;
      perp = Math.abs(dy);
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      primary = -dx;
      perp = Math.abs(dy);
    } else if (direction === 'down') {
      if (dy <= 4) continue;
      primary = dy;
      perp = Math.abs(dx);
    } else {
      if (dy >= -4) continue;
      primary = -dy;
      perp = Math.abs(dx);
    }

    // 优先同排/同列对齐元素，避免跨列斜跳
    const score = primary + perp * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}

/**
 * 调控获得焦点的滑块 (<input type="range">) 数值并触发 React 受控更新。
 */
export function adjustRangeInputValue(input: HTMLInputElement, deltaSteps: number): number {
  const min = input.min !== '' ? Number(input.min) : 0;
  const max = input.max !== '' ? Number(input.max) : 1;
  const parsedStep = input.step && input.step !== 'any' ? Number(input.step) : 0.05;
  const step = Number.isFinite(parsedStep) && parsedStep > 0 ? parsedStep : 0.05;
  const current = Number(input.value || 0);
  const nextRaw = Math.min(max, Math.max(min, current + step * deltaSteps));
  const decimals = (step.toString().split('.')[1] ?? '').length;
  const nextVal = Number(nextRaw.toFixed(Math.max(2, decimals)));

  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  )?.set;
  if (nativeSetter) {
    nativeSetter.call(input, String(nextVal));
  } else {
    input.value = String(nextVal);
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return nextVal;
}
