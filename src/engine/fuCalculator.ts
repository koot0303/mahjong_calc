import { FuItem, ParsedHand, Wind, WinType } from './types';
import {
  getTileKindLabel,
  isDragon,
  isTerminalOrHonor,
  WIND_TO_KIND,
} from './tileUtils';

export interface FuCalculation {
  fu: number;
  rawFu: number;
  breakdown: FuItem[];
}

export function calculateFu(
  parsed: ParsedHand,
  winType: WinType,
  roundWind: Wind,
  seatWind: Wind,
  isMenzen: boolean,
  isPinfu: boolean,
  isYakuman: boolean,
): FuCalculation {
  if (isYakuman || parsed.form === 'kokushi') {
    return { fu: 0, rawFu: 0, breakdown: [] };
  }

  if (parsed.form === 'chitoitsu') {
    return {
      fu: 25,
      rawFu: 25,
      breakdown: [{ label: '七対子（固定）', fu: 25 }],
    };
  }

  if (isPinfu && winType === 'tsumo') {
    return {
      fu: 20,
      rawFu: 20,
      breakdown: [{ label: '平和ツモ（固定）', fu: 20 }],
    };
  }

  const breakdown: FuItem[] = [{ label: '基本符（副底）', fu: 20 }];

  // 和了方法
  if (winType === 'ron' && isMenzen) {
    breakdown.push({ label: '門前ロン', fu: 10 });
  } else if (winType === 'tsumo') {
    breakdown.push({ label: 'ツモ', fu: 2 });
  }

  // 面子符
  for (const g of parsed.groups) {
    if (g.type === 'shuntsu') continue;
    const k = g.tiles[0];
    const yaochu = isTerminalOrHonor(k);
    const tileLabel = getTileKindLabel(k);

    if (g.type === 'koutsu') {
      if (g.isOpen) {
        breakdown.push({
          label: `明刻（${tileLabel}）`,
          fu: yaochu ? 4 : 2,
        });
      } else {
        breakdown.push({
          label: `暗刻（${tileLabel}）`,
          fu: yaochu ? 8 : 4,
        });
      }
    } else if (g.type === 'kantsu') {
      if (g.isOpen) {
        breakdown.push({
          label: `明槓（${tileLabel}）`,
          fu: yaochu ? 16 : 8,
        });
      } else {
        breakdown.push({
          label: `暗槓（${tileLabel}）`,
          fu: yaochu ? 32 : 16,
        });
      }
    }
  }

  // 雀頭符（雀魂ルール: 連風牌は 4 符）
  const roundWindKind = WIND_TO_KIND[roundWind];
  const seatWindKind = WIND_TO_KIND[seatWind];
  const head = parsed.head;
  const headLabel = getTileKindLabel(head);

  if (isDragon(head)) {
    breakdown.push({ label: `雀頭（三元牌 ${headLabel}）`, fu: 2 });
  } else if (head === roundWindKind && head === seatWindKind) {
    breakdown.push({ label: `雀頭（連風牌 ${headLabel}・雀魂ルール）`, fu: 4 });
  } else if (head === roundWindKind) {
    breakdown.push({ label: `雀頭（場風 ${headLabel}）`, fu: 2 });
  } else if (head === seatWindKind) {
    breakdown.push({ label: `雀頭（自風 ${headLabel}）`, fu: 2 });
  }

  // 待ち符
  if (parsed.waitType === 'kanchan') {
    breakdown.push({ label: '嵌張待ち', fu: 2 });
  } else if (parsed.waitType === 'penchan') {
    breakdown.push({ label: '辺張待ち', fu: 2 });
  } else if (parsed.waitType === 'tanki') {
    breakdown.push({ label: '単騎待ち', fu: 2 });
  }

  const rawFu = breakdown.reduce((sum, item) => sum + item.fu, 0);

  // 喰い平和形ロンの特例（20符のまま加算がない場合 30符固定）
  if (!isMenzen && winType === 'ron' && rawFu === 20) {
    breakdown.push({ label: '喰い平和形ロン補正', fu: 10 });
    return {
      fu: 30,
      rawFu: 20,
      breakdown,
    };
  }

  const fu = Math.ceil(rawFu / 10) * 10;
  return {
    fu,
    rawFu,
    breakdown,
  };
}
