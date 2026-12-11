import { Suit, TileCode, TileKind, Wind } from './types';

export interface TileMeta {
  code: TileCode;
  kind: TileKind;
  suit: Suit;
  number: number; // 1..9 (z: 1..7)
  isRed: boolean;
  label: string;
  imageFile: string;
}

const HONOR_LABELS = ['東', '南', '西', '北', '白', '發', '中'] as const;
const HONOR_FILES = ['ton.png', 'nan.png', 'shaa.png', 'pei.png', 'haku.png', 'hatsu.png', 'chun.png'] as const;
const KANJI_NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;

export const ALL_TILE_CODES: TileCode[] = [
  '1m', '2m', '3m', '4m', '5m', '0m', '6m', '7m', '8m', '9m',
  '1p', '2p', '3p', '4p', '5p', '0p', '6p', '7p', '8p', '9p',
  '1s', '2s', '3s', '4s', '5s', '0s', '6s', '7s', '8s', '9s',
  '1z', '2z', '3z', '4z', '5z', '6z', '7z',
];

export const PALETTE_GROUPS: { title: string; suit: Suit; tiles: TileCode[] }[] = [
  { title: '萬子', suit: 'm', tiles: ['1m', '2m', '3m', '4m', '5m', '0m', '6m', '7m', '8m', '9m'] },
  { title: '筒子', suit: 'p', tiles: ['1p', '2p', '3p', '4p', '5p', '0p', '6p', '7p', '8p', '9p'] },
  { title: '索子', suit: 's', tiles: ['1s', '2s', '3s', '4s', '5s', '0s', '6s', '7s', '8s', '9s'] },
  { title: '字牌', suit: 'z', tiles: ['1z', '2z', '3z', '4z', '5z', '6z', '7z'] },
];

export const WIND_TO_KIND: Record<Wind, TileKind> = {
  east: 27,
  south: 28,
  west: 29,
  north: 30,
};

export const WIND_LABELS: Record<Wind, string> = {
  east: '東',
  south: '南',
  west: '西',
  north: '北',
};

export function tileCodeToKind(code: TileCode): TileKind {
  const numChar = code[0];
  const suit = code[1] as Suit;
  const num = numChar === '0' ? 5 : Number(numChar);
  if (suit === 'm') return num - 1;
  if (suit === 'p') return 9 + (num - 1);
  if (suit === 's') return 18 + (num - 1);
  return 27 + (num - 1);
}

export function tileKindToCode(kind: TileKind, isRed = false): TileCode {
  if (kind < 9) {
    return (isRed && kind === 4 ? '0m' : `${kind + 1}m`) as TileCode;
  }
  if (kind < 18) {
    return (isRed && kind === 13 ? '0p' : `${kind - 8}p`) as TileCode;
  }
  if (kind < 27) {
    return (isRed && kind === 22 ? '0s' : `${kind - 17}s`) as TileCode;
  }
  return `${kind - 26}z` as TileCode;
}

export function isRedTile(code: TileCode): boolean {
  return code === '0m' || code === '0p' || code === '0s';
}

export function getTileMeta(code: TileCode): TileMeta {
  const kind = tileCodeToKind(code);
  const suit = code[1] as Suit;
  const isRed = isRedTile(code);
  const number = isRed ? 5 : Number(code[0]);

  if (suit === 'z') {
    const idx = number - 1;
    return {
      code,
      kind,
      suit,
      number,
      isRed: false,
      label: HONOR_LABELS[idx],
      imageFile: HONOR_FILES[idx],
    };
  }

  const suitName = suit === 'm' ? '萬' : suit === 'p' ? '筒' : '索';
  let imageFile: string;
  if (isRed) {
    imageFile =
      suit === 'm'
        ? 'aka1-66-90-l.png'
        : suit === 'p'
          ? 'aka2-66-90-l.png'
          : 'aka3-66-90-l.png';
  } else {
    imageFile = `${number}${suit}.png`;
  }

  return {
    code,
    kind,
    suit,
    number,
    isRed,
    label: `${isRed ? '赤' : ''}${KANJI_NUMS[number - 1]}${suitName}`,
    imageFile,
  };
}

export function getTileImageUrl(code: TileCode): string {
  const meta = getTileMeta(code);
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base}tiles/${meta.imageFile}`;
}

export function getTileKindLabel(kind: TileKind): string {
  return getTileMeta(tileKindToCode(kind)).label;
}

export function getSuitOfKind(kind: TileKind): Suit {
  if (kind < 9) return 'm';
  if (kind < 18) return 'p';
  if (kind < 27) return 's';
  return 'z';
}

export function getNumberOfKind(kind: TileKind): number {
  if (kind < 27) return (kind % 9) + 1;
  return kind - 27 + 1;
}

export function isHonor(kind: TileKind): boolean {
  return kind >= 27;
}

export function isWind(kind: TileKind): boolean {
  return kind >= 27 && kind <= 30;
}

export function isDragon(kind: TileKind): boolean {
  return kind >= 31 && kind <= 33;
}

export function isTerminal(kind: TileKind): boolean {
  if (kind >= 27) return false;
  const n = (kind % 9) + 1;
  return n === 1 || n === 9;
}

export function isTerminalOrHonor(kind: TileKind): boolean {
  return isHonor(kind) || isTerminal(kind);
}

export function isSimple(kind: TileKind): boolean {
  return !isTerminalOrHonor(kind);
}

export function isGreenTile(kind: TileKind): boolean {
  // 2s(19), 3s(20), 4s(21), 6s(23), 8s(25), 發(32)
  return kind === 19 || kind === 20 || kind === 21 || kind === 23 || kind === 25 || kind === 32;
}

/** ドラ表示牌から実際のドラ牌種を返す */
export function doraFromIndicator(indicator: TileCode): TileKind {
  const kind = tileCodeToKind(indicator);
  if (kind < 27) {
    const suitBase = Math.floor(kind / 9) * 9;
    const nextNum = ((kind % 9) + 1) % 9;
    return suitBase + nextNum;
  }
  // 風牌: 東(27) -> 南(28) -> 西(29) -> 北(30) -> 東(27)
  if (kind <= 30) {
    return 27 + ((kind - 27 + 1) % 4);
  }
  // 三元牌: 白(31) -> 發(32) -> 中(33) -> 白(31)
  return 31 + ((kind - 31 + 1) % 3);
}

/** 理牌ソート用比較関数（同牌種なら通常5を先に、赤5を後にするか赤を後ろ） */
export function compareTileCodes(a: TileCode, b: TileCode): number {
  const ka = tileCodeToKind(a);
  const kb = tileCodeToKind(b);
  if (ka !== kb) return ka - kb;
  if (isRedTile(a) === isRedTile(b)) return 0;
  return isRedTile(a) ? 1 : -1;
}

export function sortTileCodes(tiles: TileCode[]): TileCode[] {
  return [...tiles].sort(compareTileCodes);
}

/** 牌配列から34種カウント配列を生成 */
export function countTileKinds(tiles: TileCode[]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const t of tiles) {
    counts[tileCodeToKind(t)]++;
  }
  return counts;
}
