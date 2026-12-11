import { HandGroup, Meld, ParsedHand, TileKind, WaitType, WinType } from './types';
import { getNumberOfKind, isHonor, tileCodeToKind } from './tileUtils';

const KOKUSHI_KINDS: TileKind[] = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

function meldToHandGroup(meld: Meld): HandGroup | null {
  const kinds = meld.tiles.map(tileCodeToKind).sort((a, b) => a - b);

  if (meld.type === 'chi') {
    if (kinds.length !== 3) return null;
    if (isHonor(kinds[0]) || isHonor(kinds[1]) || isHonor(kinds[2])) return null;
    if (
      Math.floor(kinds[0] / 9) !== Math.floor(kinds[2] / 9) ||
      kinds[1] !== kinds[0] + 1 ||
      kinds[2] !== kinds[0] + 2
    ) {
      return null;
    }
    return {
      type: 'shuntsu',
      tiles: kinds,
      isOpen: true,
      fromMeld: true,
      meldType: 'chi',
    };
  }

  if (meld.type === 'pon') {
    if (kinds.length !== 3 || kinds[0] !== kinds[1] || kinds[1] !== kinds[2]) return null;
    return {
      type: 'koutsu',
      tiles: kinds,
      isOpen: true,
      fromMeld: true,
      meldType: 'pon',
    };
  }

  if (meld.type === 'minkan' || meld.type === 'ankan') {
    if (
      kinds.length !== 4 ||
      kinds[0] !== kinds[1] ||
      kinds[1] !== kinds[2] ||
      kinds[2] !== kinds[3]
    ) {
      return null;
    }
    return {
      type: 'kantsu',
      tiles: kinds,
      isOpen: meld.type === 'minkan',
      fromMeld: true,
      meldType: meld.type,
    };
  }

  return null;
}

export function convertMelds(melds: Meld[]): HandGroup[] | null {
  const groups: HandGroup[] = [];
  for (const m of melds) {
    const g = meldToHandGroup(m);
    if (!g) return null;
    groups.push(g);
  }
  return groups;
}

/** 順子 `[a, a+1, a+2]` を `winKind` で和了したときの待ち形 */
function getShuntsuWaitType(tiles: TileKind[], winKind: TileKind): WaitType {
  const [a, b, c] = tiles;
  if (winKind === b) return 'kanchan';
  const numA = getNumberOfKind(a);
  const numC = getNumberOfKind(c);
  if (winKind === a && numA === 7) return 'penchan'; // 789 の 7 待ち
  if (winKind === c && numC === 3) return 'penchan'; // 123 の 3 待ち
  return 'ryanmen';
}

interface RawClosedDecomposition {
  head: TileKind;
  closedGroups: HandGroup[];
}

/**
 * 残りの門前手牌カウント配列から `neededGroups` 個の面子をすべて再帰分解する
 */
function decomposeGroups(
  counts: number[],
  neededGroups: number,
  startKind: number,
  current: HandGroup[],
  results: HandGroup[][],
): void {
  if (neededGroups === 0) {
    results.push([...current]);
    return;
  }

  // 最初の残り枚数 > 0 の牌種を探す
  let first = startKind;
  while (first < 34 && counts[first] === 0) {
    first++;
  }
  if (first >= 34) return;

  // 1) 刻子として取り出す
  if (counts[first] >= 3) {
    counts[first] -= 3;
    current.push({
      type: 'koutsu',
      tiles: [first, first, first],
      isOpen: false,
      fromMeld: false,
    });
    decomposeGroups(counts, neededGroups - 1, first, current, results);
    current.pop();
    counts[first] += 3;
  }

  // 2) 順子として取り出す（数牌かつ数字 1..7 のみ）
  if (first < 27 && first % 9 <= 6 && counts[first + 1] > 0 && counts[first + 2] > 0) {
    counts[first]--;
    counts[first + 1]--;
    counts[first + 2]--;
    current.push({
      type: 'shuntsu',
      tiles: [first, first + 1, first + 2],
      isOpen: false,
      fromMeld: false,
    });
    decomposeGroups(counts, neededGroups - 1, first, current, results);
    current.pop();
    counts[first]++;
    counts[first + 1]++;
    counts[first + 2]++;
  }
}

function getStandardDecompositions(
  closedCounts: number[],
  neededGroups: number,
): RawClosedDecomposition[] {
  const decompositions: RawClosedDecomposition[] = [];
  const counts = [...closedCounts];

  for (let head = 0; head < 34; head++) {
    if (counts[head] < 2) continue;
    counts[head] -= 2;
    const groupCombos: HandGroup[][] = [];
    decomposeGroups(counts, neededGroups, 0, [], groupCombos);
    for (const closedGroups of groupCombos) {
      decompositions.push({ head, closedGroups });
    }
    counts[head] += 2;
  }

  return decompositions;
}

/**
 * 門前手牌＋副露から、考えられる全ての和了形分解パターン（標準形・七対子・国士無双）を生成する
 */
export function parseAllWinningHands(
  closedCounts: number[],
  meldGroups: HandGroup[],
  winKind: TileKind,
  winType: WinType,
): ParsedHand[] {
  const results: ParsedHand[] = [];
  const seenKeys = new Set<string>();

  const neededClosedGroups = 4 - meldGroups.length;

  // 1. 通常形（4面子1雀頭）
  const standardDecomps = getStandardDecompositions(closedCounts, neededClosedGroups);
  for (const decomp of standardDecomps) {
    const baseGroups = [...decomp.closedGroups, ...meldGroups];

    // 和了牌が雀頭を完成させたケース（単騎待ち）
    if (decomp.head === winKind) {
      const candidate: ParsedHand = {
        form: 'standard',
        head: decomp.head,
        groups: baseGroups.map((g) => ({ ...g })),
        waitType: 'tanki',
        winningPart: 'head',
      };
      const key = serializeParsedHand(candidate);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push(candidate);
      }
    }

    // 和了牌が門前の各面子（index 0..closedGroups.length-1）を完成させたケース
    for (let idx = 0; idx < decomp.closedGroups.length; idx++) {
      const target = decomp.closedGroups[idx];
      if (!target.tiles.includes(winKind)) continue;

      const waitType: WaitType =
        target.type === 'shuntsu' ? getShuntsuWaitType(target.tiles, winKind) : 'shanpon';

      const groups = baseGroups.map((g, gi) => {
        // シャンポン待ちのロンで完成した刻子は明刻扱い（符・暗刻判定ともに）
        if (gi === idx && g.type === 'koutsu' && winType === 'ron') {
          return { ...g, isOpen: true };
        }
        return { ...g };
      });

      const candidate: ParsedHand = {
        form: 'standard',
        head: decomp.head,
        groups,
        waitType,
        winningPart: idx,
      };
      const key = serializeParsedHand(candidate);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push(candidate);
      }
    }
  }

  // 2. 七対子（副露なし、異なる7種の対子のみ）
  if (meldGroups.length === 0) {
    const pairs: TileKind[] = [];
    let validChitoi = true;
    for (let k = 0; k < 34; k++) {
      if (closedCounts[k] === 2) {
        pairs.push(k);
      } else if (closedCounts[k] !== 0) {
        validChitoi = false;
        break;
      }
    }
    if (validChitoi && pairs.length === 7) {
      results.push({ form: 'chitoitsu', pairs });
    }
  }

  // 3. 国士無双（副露なし、么九牌13種すべて1枚以上＋いずれか1種が2枚）
  if (meldGroups.length === 0) {
    let pair: TileKind | null = null;
    let validKokushi = true;
    for (let k = 0; k < 34; k++) {
      const isYaochu = KOKUSHI_KINDS.includes(k);
      if (!isYaochu && closedCounts[k] > 0) {
        validKokushi = false;
        break;
      }
      if (isYaochu) {
        if (closedCounts[k] === 0 || closedCounts[k] > 2) {
          validKokushi = false;
          break;
        }
        if (closedCounts[k] === 2) {
          if (pair !== null) {
            validKokushi = false;
            break;
          }
          pair = k;
        }
      }
    }
    if (validKokushi && pair !== null) {
      results.push({
        form: 'kokushi',
        pair,
        isThirteenWait: winKind === pair,
      });
    }
  }

  return results;
}

function serializeParsedHand(hand: ParsedHand): string {
  if (hand.form === 'chitoitsu') return `chi:${hand.pairs.join(',')}`;
  if (hand.form === 'kokushi') return `kok:${hand.pair}:${hand.isThirteenWait}`;
  const groupsKey = hand.groups
    .map((g) => `${g.type[0]}${g.isOpen ? 'o' : 'c'}${g.fromMeld ? 'm' : 'h'}:${g.tiles.join('-')}`)
    .join('|');
  return `std:${hand.head}:${hand.waitType}:${hand.winningPart}:${groupsKey}`;
}
