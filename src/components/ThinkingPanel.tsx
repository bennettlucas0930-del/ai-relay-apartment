import React, { useState } from 'react';
import { BrainCircuit, ChevronDown, ChevronRight } from 'lucide-react';

interface ThinkingPanelProps {
  durationSec: number;
  thought: string;
}

export const ThinkingPanel: React.FC<ThinkingPanelProps> = ({ durationSec, thought }) => {
  const [expanded, setExpanded] = useState(true);

  return (
    <div
      data-testid="thinking-panel"
      className="mb-2.5 rounded-xl border border-slate-600/70 bg-slate-900/90 text-slate-300 shadow-lg overflow-hidden"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((v) => !v);
        }}
        className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70 transition"
      >
        <span className="flex items-center gap-2">
          <BrainCircuit className="w-3.5 h-3.5 text-sky-400" />
          <span>已深度思考 {durationSec} 秒（大肥鱼慌张内心 OS）</span>
        </span>
        {expanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
      </button>
      {expanded && (
        <div className="px-3.5 pb-2.5 pt-1 border-t border-slate-700/60 text-xs leading-relaxed text-slate-400 whitespace-pre-wrap">
          {thought}
        </div>
      )}
    </div>
  );
};
