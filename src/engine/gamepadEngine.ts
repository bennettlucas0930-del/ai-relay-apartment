export type GamepadDirection = 'up' | 'down' | 'left' | 'right';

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

export interface GamepadBindingSpec {
  buttonLabel: string;
  psLabel: string;
  actionLabel: string;
  detail: string;
}

export const GAMEPAD_BINDINGS: GamepadBindingSpec[] = [
  {
    buttonLabel: '十字键 / 左摇杆',
    psLabel: '方向键 / L3 摇杆',
    actionLabel: '移动光标 / 滑块调节',
    detail: '在标题页、分支选项、自由活动、图鉴及音量滑块间切换焦点',
  },
  {
    buttonLabel: 'A 键',
    psLabel: '× 键',
    actionLabel: '确认 / 推进剧情',
    detail: '阅读时快进打字或继续下一句；选中按钮时确认触发；纯享模式恢复界面',
  },
  {
    buttonLabel: 'B 键',
    psLabel: '○ 键',
    actionLabel: '返回 / 关闭弹窗',
    detail: '关闭当前弹窗或大图灯箱；纯享模式恢复界面；阅读时取消按钮焦点',
  },
  {
    buttonLabel: 'X 键',
    psLabel: '□ 键',
    actionLabel: '历史记录 (Log)',
    detail: '快速打开或关闭对话回看记录面板',
  },
  {
    buttonLabel: 'Y 键',
    psLabel: '△ 键',
    actionLabel: '纯享隐藏界面',
    detail: '隐藏或恢复对话框与顶部状态栏，纯享立绘与全屏 Event CG',
  },
  {
    buttonLabel: 'LB 键',
    psLabel: 'L1 键',
    actionLabel: 'Auto 自动 / 上一张 CG',
    detail: '剧情中切换 Auto 自动播放；在 CG 灯箱预览中切换上一张 CG',
  },
  {
    buttonLabel: 'RB 键',
    psLabel: 'R1 键',
    actionLabel: 'Skip 已读 / 下一张 CG',
    detail: '剧情中切换 Skip 仅跳过已读；在 CG 灯箱预览中切换下一张 CG',
  },
  {
    buttonLabel: 'LT 键',
    psLabel: 'L2 键',
    actionLabel: '重播语音',
    detail: '重播当前角色的离线配音台词',
  },
  {
    buttonLabel: 'RT 键',
    psLabel: 'R2 键',
    actionLabel: '快速存档 (Q.Save)',
    detail: '一键写入快速存档槽位',
  },
  {
    buttonLabel: 'View / Back',
    psLabel: 'Share / Touchpad',
    actionLabel: '站长手机私信',
    detail: '快速打开或关闭女主深夜私信气泡窗',
  },
  {
    buttonLabel: 'Menu / Start',
    psLabel: 'Options 键',
    actionLabel: '剧情流程图',
    detail: '打开或关闭 Day 0–25 全路线流程图',
  },
  {
    buttonLabel: '右摇杆上下',
    psLabel: 'R3 摇杆上下',
    actionLabel: '列表平滑滚动',
    detail: '在历史记录、CG 画廊、流程图或私信等长列表窗口内上下滚动',
  },
];

export const BUTTON_INDEX_TO_ACTION: Record<number, GamepadAction> = {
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
