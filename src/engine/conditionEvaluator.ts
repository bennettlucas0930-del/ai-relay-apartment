import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import type { ConditionSpec, GameState, MainHeroineId } from '../types/game';

export interface ConditionEvalResult {
  ok: boolean;
  reason?: string;
}

export function evaluateCondition(
  state: GameState,
  condition?: ConditionSpec,
): ConditionEvalResult {
  if (!condition) {
    return { ok: true };
  }

  if (condition.tokensMin !== undefined && state.tokens < condition.tokensMin) {
    return {
      ok: false,
      reason: `Token 余额不足（需要 ≥ ${condition.tokensMin}，当前 ${state.tokens}）`,
    };
  }

  if (condition.tokensMax !== undefined && state.tokens > condition.tokensMax) {
    return {
      ok: false,
      reason: `预算超出上限（需要 ≤ ${condition.tokensMax}）`,
    };
  }

  if (condition.riskLevelMin !== undefined && state.riskLevel < condition.riskLevelMin) {
    return {
      ok: false,
      reason: `风控警戒值未达到 ${condition.riskLevelMin}`,
    };
  }

  if (condition.riskLevelMax !== undefined && state.riskLevel > condition.riskLevelMax) {
    return {
      ok: false,
      reason: `小克风控警告：风控值过高（需 ≤ ${condition.riskLevelMax}，当前 ${state.riskLevel}）`,
    };
  }

  if (condition.affectionMin) {
    for (const [heroineId, minVal] of Object.entries(condition.affectionMin) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (minVal !== undefined && (state.affection[heroineId] ?? 0) < minVal) {
        const charName = CHARACTERS[heroineId]?.alias.split(' / ')[0] ?? heroineId;
        return {
          ok: false,
          reason: `${charName} 好感度不足（需要 ≥ ${minVal}，当前 ${state.affection[heroineId] ?? 0}）`,
        };
      }
    }
  }

  if (condition.bondMin) {
    for (const [heroineId, minVal] of Object.entries(condition.bondMin) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      const currentBond = state.bondRank?.[heroineId] ?? 0;
      if (minVal !== undefined && currentBond < minVal) {
        const charName = CHARACTERS[heroineId]?.alias.split(' / ')[0] ?? heroineId;
        return {
          ok: false,
          reason: `${charName} 羁绊等级不足（需要 ≥ ${minVal}，当前 ${currentBond}）`,
        };
      }
    }
  }

  if (condition.highestAffection) {
    const score = (hid: MainHeroineId): [number, number, number] => {
      const aff = state.affection[hid] ?? 0;
      const bond = state.bondRank?.[hid] ?? 0;
      const hub8Bonus = state.flags[`hub8_dated_${hid}`] ? 5 : 0;
      return [aff + bond * 10 + hub8Bonus, aff, bond];
    };
    let bestHeroine: MainHeroineId = HEROINE_IDS[0];
    let bestScore = score(bestHeroine);
    for (const hid of HEROINE_IDS.slice(1)) {
      const cur = score(hid);
      if (
        cur[0] > bestScore[0] ||
        (cur[0] === bestScore[0] && cur[1] > bestScore[1]) ||
        (cur[0] === bestScore[0] && cur[1] === bestScore[1] && cur[2] > bestScore[2])
      ) {
        bestHeroine = hid;
        bestScore = cur;
      }
    }
    if (bestHeroine !== condition.highestAffection) {
      return {
        ok: false,
        reason: '非当前最高好感与羁绊女主',
      };
    }
  }

  if (condition.requiredFlags) {
    for (const flag of condition.requiredFlags) {
      if (!state.flags[flag]) {
        return {
          ok: false,
          reason: `缺少前置剧情条件（${flag}）`,
        };
      }
    }
  }

  if (condition.forbiddenFlags) {
    for (const flag of condition.forbiddenFlags) {
      if (state.flags[flag]) {
        return {
          ok: false,
          reason: `与已选择路线冲突（${flag}）`,
        };
      }
    }
  }

  return { ok: true };
}
