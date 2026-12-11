export type TileKind = number; // 0..8: 1m-9m, 9..17: 1p-9p, 18..26: 1s-9s, 27..33: 東南西北白發中

export type Suit = 'm' | 'p' | 's' | 'z';

export type TileCode =
  | '1m' | '2m' | '3m' | '4m' | '5m' | '0m' | '6m' | '7m' | '8m' | '9m'
  | '1p' | '2p' | '3p' | '4p' | '5p' | '0p' | '6p' | '7p' | '8p' | '9p'
  | '1s' | '2s' | '3s' | '4s' | '5s' | '0s' | '6s' | '7s' | '8s' | '9s'
  | '1z' | '2z' | '3z' | '4z' | '5z' | '6z' | '7z';

export type Wind = 'east' | 'south' | 'west' | 'north';

export type WinType = 'tsumo' | 'ron';

export type MeldType = 'chi' | 'pon' | 'minkan' | 'ankan';

export interface Meld {
  id: string;
  type: MeldType;
  tiles: TileCode[];
}

export interface HandOptions {
  riichi: boolean;
  doubleRiichi: boolean;
  ippatsu: boolean;
  haitei: boolean; // ツモ時: 海底摸月 / ロン時: 河底撈魚
  rinshan: boolean;
  chankan: boolean;
  tenhou: boolean;
  chiihou: boolean;
  kiriageMangan?: boolean; // デフォルト false（雀魂段位戦ルール）
}

export interface CalculationInput {
  handTiles: TileCode[]; // 和了牌を含む門前手牌（14 - melds.length * 3 枚）
  winTileIndex: number; // handTiles 内の和了牌インデックス
  melds: Meld[];
  winType: WinType;
  roundWind: Wind;
  seatWind: Wind;
  doraIndicators: TileCode[];
  uraDoraIndicators: TileCode[];
  extraDoraCount: number;
  honba: number;
  kyotaku: number;
  options: HandOptions;
}

export type WaitType = 'ryanmen' | 'kanchan' | 'penchan' | 'shanpon' | 'tanki';

export interface HandGroup {
  type: 'shuntsu' | 'koutsu' | 'kantsu';
  tiles: TileKind[];
  isOpen: boolean; // 明副露、またはロン和了で完成した刻子
  fromMeld: boolean;
  meldType?: MeldType;
}

export type ParsedHand =
  | {
      form: 'standard';
      head: TileKind;
      groups: HandGroup[]; // 4面子
      waitType: WaitType;
      winningPart: 'head' | number; // 'head' または groups のインデックス
    }
  | {
      form: 'chitoitsu';
      pairs: TileKind[]; // 7種
    }
  | {
      form: 'kokushi';
      pair: TileKind;
      isThirteenWait: boolean;
    };

export interface FuItem {
  label: string;
  fu: number;
}

export interface YakuItem {
  id: string;
  name: string;
  han: number;
  isYakuman?: boolean;
  yakumanMultiplier?: number;
  isDora?: boolean;
}

export interface DoraBreakdown {
  omote: number;
  ura: number;
  aka: number;
  extra: number;
  total: number;
}

export interface PaymentBreakdown {
  total: number; // 本場・供託除く基本和了点
  totalWithExtras: number; // 本場・供託込みの和了者収入
  ron?: number;
  ronWithHonba?: number;
  tsumoOya?: number;
  tsumoOyaWithHonba?: number;
  tsumoKo?: number; // 子ツモ時は子の支払い、親ツモ時は各子のオール支払い
  tsumoKoWithHonba?: number;
  honbaBonus: number;
  kyotakuBonus: number;
}

export interface CalculationSuccess {
  valid: true;
  han: number;
  fu: number;
  rawFu: number;
  fuBreakdown: FuItem[];
  yakuList: YakuItem[];
  isYakuman: boolean;
  yakumanMultiplier: number;
  isKazoeYakuman: boolean;
  rankLabel: string;
  basePoints: number;
  payments: PaymentBreakdown;
  doraBreakdown: DoraBreakdown;
  parsedHand: ParsedHand;
  isDealer: boolean;
  isMenzen: boolean;
}

export type CalculationErrorCode =
  | 'INVALID_TILE_COUNT'
  | 'TOO_MANY_SAME_TILE'
  | 'INVALID_MELD'
  | 'NOT_WINNING_HAND'
  | 'NO_YAKU';

export interface CalculationError {
  valid: false;
  errorCode: CalculationErrorCode;
  message: string;
}

export type CalculationResult = CalculationSuccess | CalculationError;
