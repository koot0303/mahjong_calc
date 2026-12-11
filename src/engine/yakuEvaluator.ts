import {
  CalculationInput,
  ParsedHand,
  TileKind,
  YakuItem,
} from './types';
import {
  getNumberOfKind,
  getSuitOfKind,
  isDragon,
  isGreenTile,
  isHonor,
  isSimple,
  isTerminal,
  isTerminalOrHonor,
  isWind,
  WIND_LABELS,
  WIND_TO_KIND,
} from './tileUtils';

export interface YakuEvaluation {
  yakuList: YakuItem[];
  isYakuman: boolean;
  yakumanMultiplier: number;
  hanFromYaku: number;
  isPinfu: boolean;
}

/** 分解された手牌から全構成牌種（面子・雀頭・対子すべて）を集める */
function collectAllKinds(parsed: ParsedHand): TileKind[] {
  if (parsed.form === 'chitoitsu') {
    const all: TileKind[] = [];
    for (const p of parsed.pairs) {
      all.push(p, p);
    }
    return all;
  }
  if (parsed.form === 'kokushi') {
    const yaochu: TileKind[] = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
    return [...yaochu, parsed.pair];
  }
  const all: TileKind[] = [parsed.head, parsed.head];
  for (const g of parsed.groups) {
    all.push(...g.tiles);
  }
  return all;
}

/** 九蓮宝燈判定（純正含む） */
function checkChuuren(
  closedCounts: number[],
  winKind: TileKind,
  meldCount: number,
): 'junsei' | 'normal' | null {
  if (meldCount > 0) return null;
  if (isHonor(winKind)) return null;

  let suitIndex = -1;
  for (let k = 0; k < 34; k++) {
    if (closedCounts[k] === 0) continue;
    if (k >= 27) return null;
    const s = Math.floor(k / 9);
    if (suitIndex === -1) suitIndex = s;
    else if (suitIndex !== s) return null;
  }
  if (suitIndex === -1) return null;

  const base = suitIndex * 9;
  const required = [3, 1, 1, 1, 1, 1, 1, 1, 3];
  for (let i = 0; i < 9; i++) {
    if (closedCounts[base + i] < required[i]) return null;
  }

  // 和了牌を1枚抜いてちょうど [3,1,1,1,1,1,1,1,3] なら純正九蓮宝燈
  const winOffset = winKind - base;
  if (closedCounts[winKind] - 1 === required[winOffset]) {
    return 'junsei';
  }
  return 'normal';
}

export function evaluateYaku(
  parsed: ParsedHand,
  input: CalculationInput,
  closedCounts: number[],
  winKind: TileKind,
  isMenzen: boolean,
): YakuEvaluation {
  const { options, winType, roundWind, seatWind, melds } = input;
  const isDealer = seatWind === 'east';
  const roundWindKind = WIND_TO_KIND[roundWind];
  const seatWindKind = WIND_TO_KIND[seatWind];
  const hasAnyMeld = melds.length > 0; // 暗槓含む

  // --- 1. 役満判定 ---
  const yakumanList: YakuItem[] = [];

  // 天和・地和（完全門前・副露/暗槓なし・ツモ）
  if (!hasAnyMeld && winType === 'tsumo') {
    if (options.tenhou && isDealer) {
      yakumanList.push({
        id: 'tenhou',
        name: '天和',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    } else if (options.chiihou && !isDealer) {
      yakumanList.push({
        id: 'chiihou',
        name: '地和',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }
  }

  // 国士無双 / 国士無双十三面待ち
  if (parsed.form === 'kokushi') {
    if (parsed.isThirteenWait) {
      yakumanList.push({
        id: 'kokushi_13',
        name: '国士無双十三面待ち',
        han: 26,
        isYakuman: true,
        yakumanMultiplier: 2,
      });
    } else {
      yakumanList.push({
        id: 'kokushi',
        name: '国士無双',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }
  }

  const allKinds = collectAllKinds(parsed);

  // 字一色（七対子でも成立）
  if (parsed.form !== 'kokushi' && allKinds.every(isHonor)) {
    yakumanList.push({
      id: 'tsuuiisou',
      name: '字一色',
      han: 13,
      isYakuman: true,
      yakumanMultiplier: 1,
    });
  }

  // 通常形限定の役満
  if (parsed.form === 'standard') {
    const koutsuOrKantsu = parsed.groups.filter(
      (g) => g.type === 'koutsu' || g.type === 'kantsu',
    );
    const closedTriplets = koutsuOrKantsu.filter((g) => !g.isOpen);
    const kantsuCount = parsed.groups.filter((g) => g.type === 'kantsu').length;

    // 四暗刻 / 四暗刻単騎
    if (isMenzen && closedTriplets.length === 4) {
      if (parsed.waitType === 'tanki') {
        yakumanList.push({
          id: 'suuankou_tanki',
          name: '四暗刻単騎',
          han: 26,
          isYakuman: true,
          yakumanMultiplier: 2,
        });
      } else {
        yakumanList.push({
          id: 'suuankou',
          name: '四暗刻',
          han: 13,
          isYakuman: true,
          yakumanMultiplier: 1,
        });
      }
    }

    // 大三元
    const dragonTriplets = koutsuOrKantsu.filter((g) => isDragon(g.tiles[0]));
    if (dragonTriplets.length === 3) {
      yakumanList.push({
        id: 'daisangen',
        name: '大三元',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }

    // 大四喜 / 小四喜
    const windTriplets = koutsuOrKantsu.filter((g) => isWind(g.tiles[0]));
    if (windTriplets.length === 4) {
      yakumanList.push({
        id: 'daisuushii',
        name: '大四喜',
        han: 26,
        isYakuman: true,
        yakumanMultiplier: 2,
      });
    } else if (windTriplets.length === 3 && isWind(parsed.head)) {
      yakumanList.push({
        id: 'shousuushii',
        name: '小四喜',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }

    // 緑一色（雀魂では發なしも認める）
    if (allKinds.every(isGreenTile)) {
      yakumanList.push({
        id: 'ryuuiisou',
        name: '緑一色',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }

    // 清老頭
    if (allKinds.every(isTerminal)) {
      yakumanList.push({
        id: 'chinroutou',
        name: '清老頭',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }

    // 四槓子
    if (kantsuCount === 4) {
      yakumanList.push({
        id: 'suukantsu',
        name: '四槓子',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }

    // 九蓮宝燈 / 純正九蓮宝燈
    const chuuren = checkChuuren(closedCounts, winKind, melds.length);
    if (chuuren === 'junsei') {
      yakumanList.push({
        id: 'junsei_chuuren',
        name: '純正九蓮宝燈',
        han: 26,
        isYakuman: true,
        yakumanMultiplier: 2,
      });
    } else if (chuuren === 'normal') {
      yakumanList.push({
        id: 'chuuren',
        name: '九蓮宝燈',
        han: 13,
        isYakuman: true,
        yakumanMultiplier: 1,
      });
    }
  }

  if (yakumanList.length > 0) {
    const yakumanMultiplier = yakumanList.reduce(
      (sum, y) => sum + (y.yakumanMultiplier ?? 1),
      0,
    );
    return {
      yakuList: yakumanList,
      isYakuman: true,
      yakumanMultiplier,
      hanFromYaku: 0,
      isPinfu: false,
    };
  }

  // --- 2. 通常役判定 ---
  const yakuList: YakuItem[] = [];
  let isPinfu = false;

  // 状況役
  const hasRiichi = isMenzen && (options.riichi || options.doubleRiichi);
  if (isMenzen && options.doubleRiichi) {
    yakuList.push({ id: 'double_riichi', name: 'ダブル立直', han: 2 });
  } else if (isMenzen && options.riichi) {
    yakuList.push({ id: 'riichi', name: '立直', han: 1 });
  }

  if (hasRiichi && options.ippatsu) {
    yakuList.push({ id: 'ippatsu', name: '一発', han: 1 });
  }

  if (isMenzen && winType === 'tsumo') {
    yakuList.push({ id: 'menzen_tsumo', name: '門前清自摸和', han: 1 });
  }

  const hasKan = melds.some((m) => m.type === 'minkan' || m.type === 'ankan');
  if (winType === 'tsumo' && options.rinshan && hasKan) {
    yakuList.push({ id: 'rinshan', name: '嶺上開花', han: 1 });
  } else if (winType === 'tsumo' && options.haitei) {
    yakuList.push({ id: 'haitei', name: '海底摸月', han: 1 });
  }

  if (winType === 'ron' && options.chankan) {
    yakuList.push({ id: 'chankan', name: '槍槓', han: 1 });
  } else if (winType === 'ron' && options.haitei) {
    yakuList.push({ id: 'houtei', name: '河底撈魚', han: 1 });
  }

  // 断幺九（喰いタンあり）
  if (allKinds.every(isSimple)) {
    yakuList.push({ id: 'tanyao', name: '断幺九', han: 1 });
  }

  // 七対子
  if (parsed.form === 'chitoitsu') {
    yakuList.push({ id: 'chitoitsu', name: '七対子', han: 2 });
  }

  // 混老頭（全牌が么九牌、かつ字牌・数牌1/9の両方を含む。七対子でも成立）
  const hasHonors = allKinds.some(isHonor);
  const hasTerminals = allKinds.some(isTerminal);
  if (allKinds.every(isTerminalOrHonor) && hasHonors && hasTerminals) {
    yakuList.push({ id: 'honroutou', name: '混老頭', han: 2 });
  }

  // 染手（清一色 / 混一色）
  const numberSuits = new Set(allKinds.filter((k) => !isHonor(k)).map(getSuitOfKind));
  if (numberSuits.size === 1) {
    if (!hasHonors) {
      yakuList.push({ id: 'chinitsu', name: '清一色', han: isMenzen ? 6 : 5 });
    } else {
      yakuList.push({ id: 'honitsu', name: '混一色', han: isMenzen ? 3 : 2 });
    }
  }

  // 通常形（4面子1雀頭）専用の役
  if (parsed.form === 'standard') {
    const shuntsuList = parsed.groups.filter((g) => g.type === 'shuntsu');
    const koutsuOrKantsu = parsed.groups.filter(
      (g) => g.type === 'koutsu' || g.type === 'kantsu',
    );
    const closedTriplets = koutsuOrKantsu.filter((g) => !g.isOpen);
    const kantsuCount = parsed.groups.filter((g) => g.type === 'kantsu').length;

    // 平和
    const isHeadYakuhai =
      isDragon(parsed.head) ||
      parsed.head === roundWindKind ||
      parsed.head === seatWindKind;
    if (
      isMenzen &&
      shuntsuList.length === 4 &&
      !isHeadYakuhai &&
      parsed.waitType === 'ryanmen'
    ) {
      isPinfu = true;
      yakuList.push({ id: 'pinfu', name: '平和', han: 1 });
    }

    // 二盃口 / 一盃口（門前限定）
    if (isMenzen && shuntsuList.length >= 2) {
      const shuntsuCounts = new Map<number, number>();
      for (const s of shuntsuList) {
        const key = s.tiles[0];
        shuntsuCounts.set(key, (shuntsuCounts.get(key) ?? 0) + 1);
      }
      let pairCount = 0;
      for (const cnt of shuntsuCounts.values()) {
        pairCount += Math.floor(cnt / 2);
      }
      if (pairCount === 2) {
        yakuList.push({ id: 'ryanpeikou', name: '二盃口', han: 3 });
      } else if (pairCount === 1) {
        yakuList.push({ id: 'iipeikou', name: '一盃口', han: 1 });
      }
    }

    // 役牌（場風・自風・三元牌）
    for (const g of koutsuOrKantsu) {
      const k = g.tiles[0];
      if (k === roundWindKind) {
        yakuList.push({
          id: 'bakaze',
          name: `場風 ${WIND_LABELS[roundWind]}`,
          han: 1,
        });
      }
      if (k === seatWindKind) {
        yakuList.push({
          id: 'jikaze',
          name: `自風 ${WIND_LABELS[seatWind]}`,
          han: 1,
        });
      }
      if (k === 31) yakuList.push({ id: 'haku', name: '役牌 白', han: 1 });
      if (k === 32) yakuList.push({ id: 'hatsu', name: '役牌 發', han: 1 });
      if (k === 33) yakuList.push({ id: 'chun', name: '役牌 中', han: 1 });
    }

    // 対々和
    if (koutsuOrKantsu.length === 4) {
      yakuList.push({ id: 'toitoi', name: '対々和', han: 2 });
    }

    // 三暗刻
    if (closedTriplets.length === 3) {
      yakuList.push({ id: 'sanankou', name: '三暗刻', han: 2 });
    }

    // 三槓子
    if (kantsuCount === 3) {
      yakuList.push({ id: 'sankantsu', name: '三槓子', han: 2 });
    }

    // 小三元
    const dragonTripletCount = koutsuOrKantsu.filter((g) => isDragon(g.tiles[0])).length;
    if (dragonTripletCount === 2 && isDragon(parsed.head)) {
      yakuList.push({ id: 'shousangen', name: '小三元', han: 2 });
    }

    // 三色同順
    if (shuntsuList.length >= 3) {
      const byStartNum = new Map<number, Set<string>>();
      for (const s of shuntsuList) {
        const suit = getSuitOfKind(s.tiles[0]);
        const num = getNumberOfKind(s.tiles[0]);
        if (!byStartNum.has(num)) byStartNum.set(num, new Set());
        byStartNum.get(num)!.add(suit);
      }
      const hasSanshoku = Array.from(byStartNum.values()).some((suits) => suits.size === 3);
      if (hasSanshoku) {
        yakuList.push({
          id: 'sanshoku_doujun',
          name: '三色同順',
          han: isMenzen ? 2 : 1,
        });
      }
    }

    // 三色同刻
    if (koutsuOrKantsu.length >= 3) {
      const byNum = new Map<number, Set<string>>();
      for (const g of koutsuOrKantsu) {
        const k = g.tiles[0];
        if (isHonor(k)) continue;
        const suit = getSuitOfKind(k);
        const num = getNumberOfKind(k);
        if (!byNum.has(num)) byNum.set(num, new Set());
        byNum.get(num)!.add(suit);
      }
      const hasSanshokuDoukou = Array.from(byNum.values()).some((suits) => suits.size === 3);
      if (hasSanshokuDoukou) {
        yakuList.push({ id: 'sanshoku_doukou', name: '三色同刻', han: 2 });
      }
    }

    // 一気通貫
    if (shuntsuList.length >= 3) {
      const suitStarts = new Map<string, Set<number>>();
      for (const s of shuntsuList) {
        const suit = getSuitOfKind(s.tiles[0]);
        const num = getNumberOfKind(s.tiles[0]);
        if (!suitStarts.has(suit)) suitStarts.set(suit, new Set());
        suitStarts.get(suit)!.add(num);
      }
      const hasIttsu = Array.from(suitStarts.values()).some(
        (nums) => nums.has(1) && nums.has(4) && nums.has(7),
      );
      if (hasIttsu) {
        yakuList.push({
          id: 'ittsu',
          name: '一気通貫',
          han: isMenzen ? 2 : 1,
        });
      }
    }

    // 純全帯幺九 / 混全帯幺九（順子が1つ以上必要。順子なしは混老頭/清老頭）
    if (shuntsuList.length > 0) {
      const allPartsHaveYaochu =
        isTerminalOrHonor(parsed.head) &&
        parsed.groups.every((g) => g.tiles.some(isTerminalOrHonor));

      if (allPartsHaveYaochu) {
        if (!hasHonors) {
          yakuList.push({
            id: 'junchan',
            name: '純全帯幺九',
            han: isMenzen ? 3 : 2,
          });
        } else {
          yakuList.push({
            id: 'chanta',
            name: '混全帯幺九',
            han: isMenzen ? 2 : 1,
          });
        }
      }
    }
  }

  const hanFromYaku = yakuList.reduce((sum, y) => sum + y.han, 0);
  return {
    yakuList,
    isYakuman: false,
    yakumanMultiplier: 0,
    hanFromYaku,
    isPinfu,
  };
}
