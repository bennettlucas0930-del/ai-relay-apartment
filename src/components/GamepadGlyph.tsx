import React from 'react';
import type { GamepadBrand, GamepadGlyphAction } from '../engine/gamepadEngine';

interface GamepadGlyphProps {
  brand: GamepadBrand;
  action: GamepadGlyphAction;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_HEIGHT_PX: Record<'xs' | 'sm' | 'md', number> = {
  xs: 15,
  sm: 18,
  md: 22,
};

function getTextLabel(brand: GamepadBrand, action: GamepadGlyphAction): string {
  if (action === 'auto_or_prev') {
    return brand === 'playstation' ? 'L1' : brand === 'nintendo' ? 'L' : 'LB';
  }
  if (action === 'skip_or_next') {
    return brand === 'playstation' ? 'R1' : brand === 'nintendo' ? 'R' : 'RB';
  }
  if (action === 'replay_voice') {
    return brand === 'playstation' ? 'L2' : brand === 'nintendo' ? 'ZL' : 'LT';
  }
  if (action === 'quick_save') {
    return brand === 'playstation' ? 'R2' : brand === 'nintendo' ? 'ZR' : 'RT';
  }
  if (action === 'phone') {
    return brand === 'playstation' ? 'Share' : brand === 'nintendo' ? '-' : 'View';
  }
  if (action === 'flowchart') {
    return brand === 'playstation' ? 'Opt' : brand === 'nintendo' ? '+' : 'Menu';
  }
  return '';
}

export const GamepadGlyph: React.FC<GamepadGlyphProps> = ({
  brand,
  action,
  size = 'xs',
  className = '',
}) => {
  const h = SIZE_HEIGHT_PX[size];

  const renderSvg = () => {
    // Face buttons (Confirm / Cancel / Log / Hide UI)
    if (
      action === 'confirm' ||
      action === 'cancel' ||
      action === 'log' ||
      action === 'hide_ui'
    ) {
      if (brand === 'playstation') {
        if (action === 'confirm') {
          return (
            <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
              <path d="M8 8L16 16M16 8L8 16" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          );
        }
        if (action === 'cancel') {
          return (
            <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="#fb7185" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="5" fill="none" stroke="#fda4af" strokeWidth="2.2" />
            </svg>
          );
        }
        if (action === 'log') {
          return (
            <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="#f472b6" strokeWidth="1.8" />
              <rect x="7.5" y="7.5" width="9" height="9" rx="1" fill="none" stroke="#f9a8d4" strokeWidth="2.1" />
            </svg>
          );
        }
        return (
          <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="#34d399" strokeWidth="1.8" />
            <polygon points="12,6.8 17,15.8 7,15.8" fill="none" stroke="#6ee7b7" strokeWidth="2.1" strokeLinejoin="round" />
          </svg>
        );
      }

      if (brand === 'nintendo') {
        const letter =
          action === 'confirm' ? 'A' : action === 'cancel' ? 'B' : action === 'log' ? 'X' : 'Y';
        const stroke =
          action === 'confirm'
            ? '#f87171'
            : action === 'cancel'
              ? '#fbbf24'
              : '#cbd5e1';
        return (
          <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" fill="#111827" stroke={stroke} strokeWidth="1.8" />
            <text
              x="12"
              y="16.2"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="12.5"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              {letter}
            </text>
          </svg>
        );
      }

      // Xbox (default & fallback)
      const letter =
        action === 'confirm' ? 'A' : action === 'cancel' ? 'B' : action === 'log' ? 'X' : 'Y';
      const color =
        action === 'confirm'
          ? '#22c55e'
          : action === 'cancel'
            ? '#ef4444'
            : action === 'log'
              ? '#38bdf8'
              : '#f59e0b';
      return (
        <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke={color} strokeWidth="1.9" />
          <text
            x="12"
            y="16.2"
            textAnchor="middle"
            fill={color}
            fontSize="12.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            {letter}
          </text>
        </svg>
      );
    }

    // D-Pad
    if (action === 'dpad') {
      const stroke =
        brand === 'playstation' ? '#94a3b8' : brand === 'nintendo' ? '#cbd5e1' : '#38bdf8';
      return (
        <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke={stroke} strokeWidth="1.5" />
          {brand === 'playstation' ? (
            <>
              <polygon points="12,5 14.5,9 9.5,9" fill="#e2e8f0" />
              <polygon points="12,19 14.5,15 9.5,15" fill="#e2e8f0" />
              <polygon points="5,12 9,14.5 9,9.5" fill="#e2e8f0" />
              <polygon points="19,12 15,14.5 15,9.5" fill="#e2e8f0" />
            </>
          ) : (
            <path
              d="M9.5 5.5h5v4h4v5h-4v4h-5v-4h-4v-5h4z"
              fill="#1e293b"
              stroke="#e2e8f0"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}
        </svg>
      );
    }

    // Right Stick scroll
    if (action === 'rstick') {
      const tag = brand === 'playstation' ? 'R3' : 'R';
      return (
        <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="6.5" fill="#1e293b" stroke="#7dd3fc" strokeWidth="1.2" />
          <text
            x="12"
            y="15.2"
            textAnchor="middle"
            fill="#e2e8f0"
            fontSize="9"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            {tag}
          </text>
        </svg>
      );
    }

    // View/Share/- and Menu/Opt/+
    if (action === 'phone' || action === 'flowchart') {
      if (brand === 'nintendo') {
        const sym = action === 'phone' ? '−' : '+';
        return (
          <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="#111827" stroke="#94a3b8" strokeWidth="1.6" />
            <text
              x="12"
              y="16.5"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="14"
              fontWeight="900"
              fontFamily="system-ui, sans-serif"
            >
              {sym}
            </text>
          </svg>
        );
      }

      if (brand === 'xbox') {
        return (
          <svg width={h} height={h} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10.2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.6" />
            {action === 'phone' ? (
              <>
                <rect x="6.5" y="9" width="7" height="7" rx="1" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
                <path d="M10.5 9V7.5h7v7H16" fill="none" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
              </>
            ) : (
              <path
                d="M7 8.5h10M7 12h10M7 15.5h10"
                stroke="#e2e8f0"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </svg>
        );
      }
    }

    // Bumpers, Triggers & PS Share/Opt pill SVGs
    const text = getTextLabel(brand, action);
    const isTrigger = action === 'replay_voice' || action === 'quick_save';
    const pillW = Math.round(h * (text.length >= 4 ? 2.15 : 1.58));
    const accent =
      brand === 'playstation'
        ? '#a78bfa'
        : brand === 'nintendo'
          ? '#f87171'
          : '#38bdf8';

    return (
      <svg width={pillW} height={h} viewBox={`0 0 ${pillW * 1.4} 24`} aria-hidden="true">
        {isTrigger ? (
          <path
            d={`M3 6 Q3 2 8 2 H${pillW * 1.4 - 8} Q${pillW * 1.4 - 3} 2 ${pillW * 1.4 - 3} 6 V17 Q${pillW * 1.4 - 3} 22 ${pillW * 1.4 - 9} 22 H9 Q3 22 3 17 Z`}
            fill="#0f172a"
            stroke={accent}
            strokeWidth="1.8"
          />
        ) : (
          <rect
            x="2"
            y="3"
            width={pillW * 1.4 - 4}
            height="18"
            rx="6"
            fill="#0f172a"
            stroke={accent}
            strokeWidth="1.8"
          />
        )}
        <text
          x={(pillW * 1.4) / 2}
          y="16"
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize="11"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          {text}
        </text>
      </svg>
    );
  };

  return (
    <span
      data-testid={`gamepad-glyph-${action}`}
      data-gamepad-brand={brand}
      data-gamepad-action={action}
      className={`inline-flex items-center justify-center shrink-0 align-middle leading-none ${className}`}
    >
      {renderSvg()}
    </span>
  );
};
