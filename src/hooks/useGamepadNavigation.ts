import { useEffect, useRef, useState } from 'react';
import {
  adjustRangeInputValue,
  detectGamepadBrand,
  diffPressedButtons,
  findBestDirectionalCandidate,
  getButtonIndexToAction,
  getGamepadDirection,
  type GamepadAction,
  type GamepadBrand,
  type GamepadDirection,
  type SpatialCandidate,
} from '../engine/gamepadEngine';

export interface UseGamepadNavigationOptions {
  view: 'title' | 'game';
  anyModalOpen: boolean;
  uiHidden: boolean;
  isReadingNode: boolean;
  onRestoreUi: () => void;
  onToggleHideUi: () => void;
  onAdvanceDialogue: () => void;
  onCloseTopModal: () => void;
  onToggleLog: () => void;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
  onReplayVoice: () => void;
  onQuickSave: () => void;
  onTogglePhone: () => void;
  onToggleFlowchart: () => void;
  onPadConnected?: (padName: string, brand: GamepadBrand) => void;
}

const FOCUSABLE_SELECTOR = [
  'button:not(:disabled)',
  'input[type="range"]:not(:disabled)',
  '[data-gamepad-focusable="true"]:not([aria-disabled="true"])',
  'a[href]',
].join(',');

function resolveActiveScope(): HTMLElement {
  const lightbox = document.querySelector<HTMLElement>('[data-testid="cg-lightbox"]');
  if (lightbox) return lightbox;

  const clearConfirm = document.querySelector<HTMLElement>(
    '[data-testid="clear-records-confirm-modal"]',
  );
  if (clearConfirm) return clearConfirm;

  const fixedModals = [...document.querySelectorAll<HTMLElement>('.fixed.inset-0')].filter(
    (el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0,
  );
  if (fixedModals.length > 0) {
    return fixedModals[fixedModals.length - 1];
  }

  const hub = document.querySelector<HTMLElement>('[data-testid="free-action-hub"]');
  if (hub) return hub;

  const choice = document.querySelector<HTMLElement>('[data-testid="choice-overlay"]');
  if (choice) return choice;

  const ending = document.querySelector<HTMLElement>('[data-testid="ending-card"]');
  if (ending) return ending;

  const title = document.querySelector<HTMLElement>('[data-testid="title-screen"]');
  if (title) return title;

  return document.body;
}

function getFocusableElements(scope: HTMLElement): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter((el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function moveSpatialFocus(direction: GamepadDirection) {
  const scope = resolveActiveScope();
  const focusables = getFocusableElements(scope);
  if (focusables.length === 0) return;

  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    active.tagName === 'INPUT' &&
    (active as HTMLInputElement).type === 'range' &&
    (direction === 'left' || direction === 'right')
  ) {
    adjustRangeInputValue(active as HTMLInputElement, direction === 'right' ? 1 : -1);
    return;
  }

  const currentIdx = active ? focusables.indexOf(active) : -1;
  if (currentIdx === -1) {
    const firstOrLast =
      direction === 'up' || direction === 'left'
        ? focusables[focusables.length - 1]
        : focusables[0];
    firstOrLast.focus();
    firstOrLast.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }

  const candidates: SpatialCandidate[] = [];
  for (let i = 0; i < focusables.length; i += 1) {
    if (i === currentIdx) continue;
    const rect = focusables[i].getBoundingClientRect();
    candidates.push({
      id: String(i),
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    });
  }

  const curRect = focusables[currentIdx].getBoundingClientRect();
  const best = findBestDirectionalCandidate(
    { left: curRect.left, top: curRect.top, width: curRect.width, height: curRect.height },
    candidates,
    direction,
  );
  if (best) {
    const target = focusables[Number(best.id)];
    target.focus();
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function scrollActiveModalByStick(axisY: number) {
  if (Math.abs(axisY) < 0.28) return;
  const scope = resolveActiveScope();
  const scrollContainer =
    scope.querySelector<HTMLElement>('.overflow-y-auto') ??
    (scope.scrollHeight > scope.clientHeight ? scope : null);
  if (scrollContainer) {
    scrollContainer.scrollTop += axisY * 16;
  }
}

export function useGamepadNavigation(options: UseGamepadNavigationOptions) {
  const [connectedPadName, setConnectedPadName] = useState<string | null>(null);
  const [gamepadBrand, setGamepadBrand] = useState<GamepadBrand | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    if (typeof navigator.getGamepads !== 'function') return;

    let rafId = 0;
    const prevButtonsMap = new Map<number, boolean[]>();
    let lastDir: GamepadDirection | null = null;
    let nextRepeatAt = 0;
    let lastPadLabel: string | null = null;

    const markGamepadActive = () => {
      document.documentElement.classList.add('gamepad-active');
    };
    const clearGamepadActive = () => {
      document.documentElement.classList.remove('gamepad-active');
    };

    const handleAction = (action: GamepadAction) => {
      const opts = optionsRef.current;

      if (action === 'confirm') {
        if (opts.uiHidden) {
          opts.onRestoreUi();
          return;
        }
        const scope = resolveActiveScope();
        const active = document.activeElement as HTMLElement | null;
        if (active && active !== document.body && scope.contains(active)) {
          active.click();
          return;
        }
        if (opts.view === 'game' && !opts.anyModalOpen && opts.isReadingNode) {
          const dlg = document.querySelector<HTMLElement>('[data-testid="dialogue-box"]');
          if (dlg) {
            dlg.click();
          } else {
            opts.onAdvanceDialogue();
          }
          return;
        }
        const firstFocus = getFocusableElements(scope)[0];
        if (firstFocus) {
          firstFocus.focus();
          firstFocus.click();
        }
        return;
      }

      if (action === 'cancel') {
        if (opts.uiHidden) {
          opts.onRestoreUi();
          return;
        }
        const lightboxClose = document.querySelector<HTMLElement>(
          '[data-testid="cg-lightbox-close"]',
        );
        if (lightboxClose) {
          lightboxClose.click();
          return;
        }
        const clearConfirmCancel = document.querySelector<HTMLElement>(
          '[data-testid="clear-records-confirm-modal"] button:not([data-testid="confirm-clear-records-btn"])',
        );
        if (clearConfirmCancel) {
          clearConfirmCancel.click();
          return;
        }
        if (opts.anyModalOpen) {
          opts.onCloseTopModal();
          return;
        }
        const active = document.activeElement as HTMLElement | null;
        if (active && active !== document.body) {
          active.blur();
        }
        return;
      }

      if (action === 'auto_or_prev') {
        const prevBtn = document.querySelector<HTMLElement>('[data-testid="cg-lightbox-prev"]');
        if (prevBtn) {
          prevBtn.click();
          return;
        }
        if (opts.view === 'game' && !opts.anyModalOpen && !opts.uiHidden && opts.isReadingNode) {
          opts.onToggleAuto();
        }
        return;
      }

      if (action === 'skip_or_next') {
        const nextBtn = document.querySelector<HTMLElement>('[data-testid="cg-lightbox-next"]');
        if (nextBtn) {
          nextBtn.click();
          return;
        }
        if (opts.view === 'game' && !opts.anyModalOpen && !opts.uiHidden && opts.isReadingNode) {
          opts.onToggleSkip();
        }
        return;
      }

      if (action === 'hide_ui') {
        if (opts.view === 'game' && !opts.anyModalOpen && opts.isReadingNode) {
          opts.onToggleHideUi();
        }
        return;
      }

      if (action === 'log') {
        if (opts.view === 'game' && !opts.uiHidden) {
          opts.onToggleLog();
        }
        return;
      }

      if (action === 'replay_voice') {
        if (opts.view === 'game' && !opts.anyModalOpen && !opts.uiHidden && opts.isReadingNode) {
          opts.onReplayVoice();
        }
        return;
      }

      if (action === 'quick_save') {
        if (opts.view === 'game' && !opts.anyModalOpen && !opts.uiHidden && opts.isReadingNode) {
          opts.onQuickSave();
        }
        return;
      }

      if (action === 'phone') {
        if (opts.view === 'game' && !opts.uiHidden) {
          opts.onTogglePhone();
        }
        return;
      }

      if (action === 'flowchart') {
        if (!opts.uiHidden) {
          opts.onToggleFlowchart();
        }
      }
    };

    const syncPadLabel = () => {
      const pads = navigator.getGamepads?.() ?? [];
      const first = [...pads].find((p): p is Gamepad => Boolean(p && p.connected));
      const label = first ? first.id : null;
      if (label !== lastPadLabel) {
        lastPadLabel = label;
        setConnectedPadName(label);
        if (label) {
          const brand = detectGamepadBrand(label);
          setGamepadBrand(brand);
          optionsRef.current.onPadConnected?.(label, brand);
        } else {
          setGamepadBrand(null);
        }
      }
    };

    const onConnected = () => syncPadLabel();
    const onDisconnected = () => syncPadLabel();

    window.addEventListener('gamepadconnected', onConnected);
    window.addEventListener('gamepaddisconnected', onDisconnected);
    window.addEventListener('pointerdown', clearGamepadActive);

    const tick = (now: number) => {
      if (!document.hidden && document.hasFocus()) {
        const pads = navigator.getGamepads?.() ?? [];
        const activePads = [...pads].filter((p): p is Gamepad => Boolean(p && p.connected));

        if ((activePads[0]?.id ?? null) !== lastPadLabel) {
          syncPadLabel();
        }

        let dirThisFrame: GamepadDirection | null = null;
        let maxStickY = 0;

        for (const pad of activePads) {
          const padBrand = detectGamepadBrand(pad.id);
          const btnMap = getButtonIndexToAction(padBrand);
          const prev = prevButtonsMap.get(pad.index) ?? [];
          const curr = pad.buttons.map((b) => Boolean(b.pressed));
          const pressedIndices = diffPressedButtons(prev, curr);
          prevButtonsMap.set(pad.index, curr);

          for (const idx of pressedIndices) {
            markGamepadActive();
            const action = btnMap[idx];
            if (action) {
              handleAction(action);
            }
          }

          if (!dirThisFrame) {
            dirThisFrame = getGamepadDirection(pad.axes, pad.buttons);
          }
          const ry = pad.axes[3] ?? 0;
          if (Math.abs(ry) > Math.abs(maxStickY)) {
            maxStickY = ry;
          }
        }

        if (dirThisFrame) {
          markGamepadActive();
          if (dirThisFrame !== lastDir) {
            moveSpatialFocus(dirThisFrame);
            lastDir = dirThisFrame;
            nextRepeatAt = now + 360;
          } else if (now >= nextRepeatAt) {
            moveSpatialFocus(dirThisFrame);
            nextRepeatAt = now + 135;
          }
        } else {
          lastDir = null;
        }

        if (Math.abs(maxStickY) >= 0.28) {
          markGamepadActive();
          scrollActiveModalByStick(maxStickY);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    syncPadLabel();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', onConnected);
      window.removeEventListener('gamepaddisconnected', onDisconnected);
      window.removeEventListener('pointerdown', clearGamepadActive);
      clearGamepadActive();
    };
  }, []);

  return { connectedPadName, gamepadBrand };
}
