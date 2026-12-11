import {
  CalculationInput,
  CalculationResult,
  CalculationSuccess,
  DoraBreakdown,
  PaymentBreakdown,
  TileCode,
  YakuItem,
} from './types';
import {
  countTileKinds,
  doraFromIndicator,
  isRedTile,
  tileCodeToKind,
} from './tileUtils';
import { convertMelds, parseAllWinningHands } from './handParser';
import { evaluateYaku } from './yakuEvaluator';
import { calculateFu } from './fuCalculator';

function ceil100(points: number): number {
  return Math.ceil(points / 100) * 100;
}

function getRankAndBasePoints(
  han: number,
  fu: number,
  isYakuman: boolean,
  yakumanMultiplier: number,
  kiriageMangan: boolean,
): { basePoints: number; rankLabel: string; isKazoeYakuman: boolean } {
  if (isYakuman) {
    const label =
      yakumanMultiplier === 1
        ? '役満'
        : yakumanMultiplier === 2
          ? 'ダブル役満'
          : yakumanMultiplier === 3
            ? 'トリプル役満'
            : `${yakumanMultiplier}倍役満`;
    return {
      basePoints: 8000 * yakumanMultiplier,
      rankLabel: label,
      isKazoeYakuman: false,
    };
  }

  if (han >= 13) {
    return { basePoints: 8000, rankLabel: '数え役満', isKazoeYakuman: true };
  }
  if (han >= 11) {
    return { basePoints: 6000, rankLabel: '三倍満', isKazoeYakuman: false };
  }
  if (han >= 8) {
    return { basePoints: 4000, rankLabel: '倍満', isKazoeYakuman: false };
  }
  if (han >= 6) {
    return { basePoints: 3000, rankLabel: '跳満', isKazoeYakuman: false };
  }
  if (han === 5) {
    return { basePoints: 2000, rankLabel: '満貫', isKazoeYakuman: false };
  }

  // 4翻以下
  const rawBase = fu * Math.pow(2, han + 2);
  if (rawBase >= 2000 || (kiriageMangan && rawBase === 1920)) {
    return { basePoints: 2000, rankLabel: '満貫', isKazoeYakuman: false };
  }

  return { basePoints: rawBase, rankLabel: '', isKazoeYakuman: false };
}

function calculatePayments(
  basePoints: number,
  isDealer: boolean,
  winType: 'tsumo' | 'ron',
  honba: number,
  kyotaku: number,
): PaymentBreakdown {
  const safeHonba = Math.max(0, Math.floor(honba));
  const safeKyotaku = Math.max(0, Math.floor(kyotaku));
  const honbaBonus = safeHonba * 300;
  const kyotakuBonus = safeKyotaku * 1000;

  if (winType === 'ron') {
    const ron = ceil100(basePoints * (isDealer ? 6 : 4));
    const ronWithHonba = ron + honbaBonus;
    return {
      total: ron,
      totalWithExtras: ronWithHonba + kyotakuBonus,
      ron,
      ronWithHonba,
      honbaBonus,
      kyotakuBonus,
    };
  }

  if (isDealer) {
    const tsumoKo = ceil100(basePoints * 2);
    const tsumoKoWithHonba = tsumoKo + safeHonba * 100;
    const total = tsumoKo * 3;
    return {
      total,
      totalWithExtras: total + honbaBonus + kyotakuBonus,
      tsumoKo,
      tsumoKoWithHonba,
      honbaBonus,
      kyotakuBonus,
    };
  }

  const tsumoOya = ceil100(basePoints * 2);
  const tsumoKo = ceil100(basePoints);
  const tsumoOyaWithHonba = tsumoOya + safeHonba * 100;
  const tsumoKoWithHonba = tsumoKo + safeHonba * 100;
  const total = tsumoOya + tsumoKo * 2;
  return {
    total,
    totalWithExtras: total + honbaBonus + kyotakuBonus,
    tsumoOya,
    tsumoOyaWithHonba,
    tsumoKo,
    tsumoKoWithHonba,
    honbaBonus,
    kyotakuBonus,
  };
}

function calculateDora(
  allTiles: TileCode[],
  doraIndicators: TileCode[],
  uraDoraIndicators: TileCode[],
  extraDoraCount: number,
  isRiichiActive: boolean,
): DoraBreakdown {
  const counts = countTileKinds(allTiles);

  let omote = 0;
  for (const ind of doraIndicators) {
    omote += counts[doraFromIndicator(ind)];
  }

  let ura = 0;
  if (isRiichiActive) {
    for (const ind of uraDoraIndicators) {
      ura += counts[doraFromIndicator(ind)];
    }
  }

  let aka = 0;
  for (const t of allTiles) {
    if (isRedTile(t)) aka++;
  }

  const extra = Math.max(0, Math.floor(extraDoraCount));

  return {
    omote,
    ura,
    aka,
    extra,
    total: omote + ura + aka + extra,
  };
}

export function calculateScore(input: CalculationInput): CalculationResult {
  const { handTiles, melds, winType, roundWind, seatWind, options } = input;

  // 1. 副露バリデーション
  if (melds.length > 4) {
    return {
      valid: false,
      errorCode: 'INVALID_MELD',
      message: '副露（鳴き）は最大4つまでです。',
    };
  }

  const meldGroups = convertMelds(melds);
  if (!meldGroups) {
    return {
      valid: false,
      errorCode: 'INVALID_MELD',
      message: '副露（チー・ポン・カン）の構成が正しくありません。',
    };
  }

  // 2. 手牌枚数バリデーション
  const expectedClosedCount = 14 - melds.length * 3;
  if (handTiles.length !== expectedClosedCount) {
    const diff = expectedClosedCount - handTiles.length;
    return {
      valid: false,
      errorCode: 'INVALID_TILE_COUNT',
      message:
        diff > 0
          ? `手牌があと ${diff} 枚不足しています（現在 ${handTiles.length} 枚 / 必要 ${expectedClosedCount} 枚）。`
          : `手牌が ${Math.abs(diff)} 枚多すぎます（現在 ${handTiles.length} 枚 / 必要 ${expectedClosedCount} 枚）。`,
    };
  }

  // 3. 同一牌枚数・赤ドラ上限バリデーション（手牌＋副露＋ドラ表示牌）
  const ownedTiles: TileCode[] = [...handTiles];
  for (const m of melds) {
    ownedTiles.push(...m.tiles);
  }
  const allVisibleTiles: TileCode[] = [
    ...ownedTiles,
    ...input.doraIndicators,
    ...(options.riichi || options.doubleRiichi ? input.uraDoraIndicators : []),
  ];

  const totalCounts = countTileKinds(allVisibleTiles);
  for (let k = 0; k < 34; k++) {
    if (totalCounts[k] > 4) {
      return {
        valid: false,
        errorCode: 'TOO_MANY_SAME_TILE',
        message: '同じ牌が5枚以上使用されています（ドラ表示牌含む）。',
      };
    }
  }

  const redCounts = { '0m': 0, '0p': 0, '0s': 0 };
  for (const t of allVisibleTiles) {
    if (t === '0m' || t === '0p' || t === '0s') {
      redCounts[t]++;
      if (redCounts[t] > 1) {
        return {
          valid: false,
          errorCode: 'TOO_MANY_SAME_TILE',
          message: '同じ色の赤ドラは1枚までです。',
        };
      }
    }
  }

  // 4. 和了牌インデックス・門前判定
  const safeWinIdx =
    input.winTileIndex >= 0 && input.winTileIndex < handTiles.length
      ? input.winTileIndex
      : handTiles.length - 1;
  const winKind = tileCodeToKind(handTiles[safeWinIdx]);
  const isMenzen = melds.every((m) => m.type === 'ankan');
  const isDealer = seatWind === 'east';
  const isRiichiActive = isMenzen && (options.riichi || options.doubleRiichi);

  // 5. 手牌分解（全パターン生成）
  const closedCounts = countTileKinds(handTiles);
  const parsedHands = parseAllWinningHands(closedCounts, meldGroups, winKind, winType);

  if (parsedHands.length === 0) {
    return {
      valid: false,
      errorCode: 'NOT_WINNING_HAND',
      message: '和了形（4面子1雀頭・七対子・国士無双）になっていません。',
    };
  }

  // 6. ドラ集計
  const doraBreakdown = calculateDora(
    ownedTiles,
    input.doraIndicators,
    input.uraDoraIndicators,
    input.extraDoraCount,
    isRiichiActive,
  );

  // 7. 全解釈を評価し、高点法（基本点→翻数→符数の順で最大）を採用
  let bestResult: CalculationSuccess | null = null;

  for (const parsed of parsedHands) {
    const evalResult = evaluateYaku(parsed, input, closedCounts, winKind, isMenzen);

    if (!evalResult.isYakuman && evalResult.hanFromYaku === 0) {
      continue; // この解釈では役なし
    }

    const fuResult = calculateFu(
      parsed,
      winType,
      roundWind,
      seatWind,
      isMenzen,
      evalResult.isPinfu,
      evalResult.isYakuman,
    );

    const yakuList: YakuItem[] = [...evalResult.yakuList];
    let totalHan = evalResult.hanFromYaku;

    if (!evalResult.isYakuman) {
      if (doraBreakdown.omote > 0) {
        yakuList.push({ id: 'dora', name: 'ドラ', han: doraBreakdown.omote, isDora: true });
      }
      if (doraBreakdown.aka > 0) {
        yakuList.push({ id: 'akadora', name: '赤ドラ', han: doraBreakdown.aka, isDora: true });
      }
      if (doraBreakdown.ura > 0) {
        yakuList.push({ id: 'uradora', name: '裏ドラ', han: doraBreakdown.ura, isDora: true });
      }
      if (doraBreakdown.extra > 0) {
        yakuList.push({
          id: 'extra_dora',
          name: '追加ドラ',
          han: doraBreakdown.extra,
          isDora: true,
        });
      }
      totalHan += doraBreakdown.total;
    }

    const { basePoints, rankLabel, isKazoeYakuman } = getRankAndBasePoints(
      totalHan,
      fuResult.fu,
      evalResult.isYakuman,
      evalResult.yakumanMultiplier,
      Boolean(options.kiriageMangan),
    );

    const payments = calculatePayments(
      basePoints,
      isDealer,
      winType,
      input.honba,
      input.kyotaku,
    );

    const candidate: CalculationSuccess = {
      valid: true,
      han: evalResult.isYakuman ? 0 : totalHan,
      fu: fuResult.fu,
      rawFu: fuResult.rawFu,
      fuBreakdown: fuResult.breakdown,
      yakuList,
      isYakuman: evalResult.isYakuman,
      yakumanMultiplier: evalResult.yakumanMultiplier,
      isKazoeYakuman,
      rankLabel,
      basePoints,
      payments,
      doraBreakdown,
      parsedHand: parsed,
      isDealer,
      isMenzen,
    };

    if (!bestResult || isBetterResult(candidate, bestResult)) {
      bestResult = candidate;
    }
  }

  if (!bestResult) {
    return {
      valid: false,
      errorCode: 'NO_YAKU',
      message: '和了形ですが成立する役がありません（ドラのみでは和了できません）。',
    };
  }

  return bestResult;
}

function isBetterResult(a: CalculationSuccess, b: CalculationSuccess): boolean {
  if (a.payments.total !== b.payments.total) {
    return a.payments.total > b.payments.total;
  }
  if (a.basePoints !== b.basePoints) {
    return a.basePoints > b.basePoints;
  }
  if (a.yakumanMultiplier !== b.yakumanMultiplier) {
    return a.yakumanMultiplier > b.yakumanMultiplier;
  }
  if (a.han !== b.han) {
    return a.han > b.han;
  }
  return a.fu > b.fu;
}
