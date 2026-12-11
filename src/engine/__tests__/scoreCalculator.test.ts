import { describe, expect, it } from 'vitest';
import {
  calculateScore,
  CalculationInput,
  doraFromIndicator,
  HandOptions,
  Meld,
  TileCode,
  tileCodeToKind,
} from '../index';

const DEFAULT_OPTIONS: HandOptions = {
  riichi: false,
  doubleRiichi: false,
  ippatsu: false,
  haitei: false,
  rinshan: false,
  chankan: false,
  tenhou: false,
  chiihou: false,
  kiriageMangan: false,
};

function makeInput(
  tiles: TileCode[],
  overrides: Partial<CalculationInput> = {},
): CalculationInput {
  return {
    handTiles: tiles,
    winTileIndex: tiles.length - 1,
    melds: [],
    winType: 'ron',
    roundWind: 'east',
    seatWind: 'south', // デフォルト子
    doraIndicators: [],
    uraDoraIndicators: [],
    extraDoraCount: 0,
    honba: 0,
    kyotaku: 0,
    options: { ...DEFAULT_OPTIONS, ...(overrides.options ?? {}) },
    ...overrides,
    ...(overrides.options
      ? { options: { ...DEFAULT_OPTIONS, ...overrides.options } }
      : {}),
  };
}

describe('tileUtils - ドラ表示牌変換', () => {
  it('数牌・風牌・三元牌のドラ表示牌を正しく次の牌に変換する', () => {
    expect(doraFromIndicator('1m')).toBe(tileCodeToKind('2m'));
    expect(doraFromIndicator('9m')).toBe(tileCodeToKind('1m'));
    expect(doraFromIndicator('0p')).toBe(tileCodeToKind('6p')); // 赤5p表示 -> 6p
    expect(doraFromIndicator('1z')).toBe(tileCodeToKind('2z')); // 東 -> 南
    expect(doraFromIndicator('4z')).toBe(tileCodeToKind('1z')); // 北 -> 東
    expect(doraFromIndicator('5z')).toBe(tileCodeToKind('6z')); // 白 -> 發
    expect(doraFromIndicator('7z')).toBe(tileCodeToKind('5z')); // 中 -> 白
  });
});

describe('雀魂ルール得点計算 - 基本役・符計算', () => {
  it('平和ツモ（子）: 20符2翻 = 親700 / 子400', () => {
    // 234m 567m 234p 678s 99s (和了牌 8s 両面待ち)
    const result = calculateScore(
      makeInput(
        ['2m', '3m', '4m', '5m', '6m', '7m', '2p', '3p', '4p', '9s', '9s', '6s', '7s', '8s'],
        { winType: 'tsumo' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.han).toBe(2); // 門前清自摸和 + 平和
    expect(result.fu).toBe(20);
    expect(result.payments.tsumoOya).toBe(700);
    expect(result.payments.tsumoKo).toBe(400);
    expect(result.payments.total).toBe(1500);
  });

  it('平和ロン（子）: 30符1翻 = 1000点', () => {
    const result = calculateScore(
      makeInput(
        ['2m', '3m', '4m', '5m', '6m', '7m', '2p', '3p', '4p', '9s', '9s', '6s', '7s', '8s'],
        { winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.han).toBe(1);
    expect(result.fu).toBe(30);
    expect(result.payments.ron).toBe(1000);
  });

  it('雀魂ルール: 切り上げ満貫なし（30符4翻 = 子7700 / 親11600）', () => {
    // リーチ + 平和 + タンヤオ + 赤ドラ1 = 4翻 30符ロン
    const tiles: TileCode[] = [
      '2m', '3m', '4m', '4m', '0m', '6m', '2p', '3p', '4p', '5s', '5s', '6s', '7s', '8s',
    ];
    const koResult = calculateScore(
      makeInput(tiles, {
        winType: 'ron',
        seatWind: 'south',
        options: { ...DEFAULT_OPTIONS, riichi: true },
      }),
    );
    expect(koResult.valid).toBe(true);
    if (!koResult.valid) return;
    expect(koResult.han).toBe(4);
    expect(koResult.fu).toBe(30);
    expect(koResult.rankLabel).toBe('');
    expect(koResult.payments.ron).toBe(7700);

    const oyaResult = calculateScore(
      makeInput(tiles, {
        winType: 'ron',
        seatWind: 'east',
        options: { ...DEFAULT_OPTIONS, riichi: true },
      }),
    );
    expect(oyaResult.valid).toBe(true);
    if (!oyaResult.valid) return;
    expect(oyaResult.payments.ron).toBe(11600);
  });

  it('雀魂ルール: 連風牌の雀頭は4符（東場東家で東雀頭）', () => {
    // 234m 567m 234p 678s 東東 (和了牌 8s、リーチロン -> 基本20 + 門前ロン10 + 連風雀頭4 = 34 -> 40符)
    const result = calculateScore(
      makeInput(
        ['2m', '3m', '4m', '5m', '6m', '7m', '2p', '3p', '4p', '1z', '1z', '6s', '7s', '8s'],
        {
          winType: 'ron',
          roundWind: 'east',
          seatWind: 'east',
          options: { ...DEFAULT_OPTIONS, riichi: true },
        },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.rawFu).toBe(34);
    expect(result.fu).toBe(40);
    expect(result.han).toBe(1); // 役牌雀頭なので平和は不成立
    expect(result.payments.ron).toBe(2000); // 親 40符1翻 = 2000
  });

  it('七対子: 25符2翻（子ロン = 1600点）', () => {
    const result = calculateScore(
      makeInput(
        ['1m', '1m', '3m', '3m', '5p', '5p', '7p', '7p', '2s', '2s', '8s', '8s', '1z', '1z'],
        { winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.fu).toBe(25);
    expect(result.han).toBe(2);
    expect(result.payments.ron).toBe(1600);
  });

  it('喰い平和形ロン: 30符固定（喰いタン1翻 = 子1000点）', () => {
    const melds: Meld[] = [
      { id: 'm1', type: 'chi', tiles: ['2m', '3m', '4m'] },
    ];
    const result = calculateScore(
      makeInput(
        ['5m', '6m', '7m', '2p', '3p', '4p', '5s', '5s', '6s', '7s', '8s'],
        { melds, winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.han).toBe(1); // 断幺九
    expect(result.fu).toBe(30);
    expect(result.payments.ron).toBe(1000);
  });

  it('本場・供託の加算が正しく計算される（子ツモ・2本場・供託1本）', () => {
    // リーチ+ツモ+平和+赤ドラ = 4翻 20符? いや リーチ+ツモ+平和+タンヤオ+赤ドラ = 5翻 満貫
    const result = calculateScore(
      makeInput(
        ['2m', '3m', '4m', '4m', '0m', '6m', '2p', '3p', '4p', '5s', '5s', '6s', '7s', '8s'],
        {
          winType: 'tsumo',
          honba: 2,
          kyotaku: 1,
          options: { ...DEFAULT_OPTIONS, riichi: true },
        },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.han).toBe(5);
    expect(result.rankLabel).toBe('満貫');
    expect(result.payments.tsumoOya).toBe(4000);
    expect(result.payments.tsumoKo).toBe(2000);
    expect(result.payments.tsumoOyaWithHonba).toBe(4200);
    expect(result.payments.tsumoKoWithHonba).toBe(2200);
    expect(result.payments.total).toBe(8000);
    expect(result.payments.totalWithExtras).toBe(8000 + 600 + 1000);
  });
});

describe('高点法・複合役・喰い下がり', () => {
  it('二盃口と七対子が両方成立する形では高点法で二盃口を採用する', () => {
    // 223344m 667788p 55s (和了牌 8p -> 二盃口3 + 平和1 + タンヤオ1 = 5翻満貫 vs 七対子2 + タンヤオ1 = 3翻)
    const result = calculateScore(
      makeInput(
        ['2m', '2m', '3m', '3m', '4m', '4m', '6p', '6p', '7p', '7p', '5s', '5s', '8p', '8p'],
        { winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.parsedHand.form).toBe('standard');
    expect(result.yakuList.some((y) => y.id === 'ryanpeikou')).toBe(true);
    expect(result.yakuList.some((y) => y.id === 'iipeikou')).toBe(false);
    expect(result.han).toBe(5);
    expect(result.payments.ron).toBe(8000);
  });

  it('三色同順の喰い下がり（門前2翻 / 副露1翻）', () => {
    const melds: Meld[] = [
      { id: 'm1', type: 'chi', tiles: ['1m', '2m', '3m'] },
    ];
    const result = calculateScore(
      makeInput(
        ['1p', '2p', '3p', '1s', '2s', '3s', '6p', '7p', '8p', '9s', '9s'],
        { melds, winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    const sanshoku = result.yakuList.find((y) => y.id === 'sanshoku_doujun');
    expect(sanshoku?.han).toBe(1);
  });

  it('暗槓は門前扱いを維持し、暗槓符（么九32符）と門前清自摸和が成立する', () => {
    const melds: Meld[] = [
      { id: 'k1', type: 'ankan', tiles: ['1m', '1m', '1m', '1m'] },
    ];
    // 234p 567p 678s 99s ツモ (基本20 + ツモ2 + 么九暗槓32 = 54 -> 60符)
    const result = calculateScore(
      makeInput(
        ['2p', '3p', '4p', '5p', '6p', '7p', '9s', '9s', '6s', '7s', '8s'],
        { melds, winType: 'tsumo' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.isMenzen).toBe(true);
    expect(result.yakuList.some((y) => y.id === 'menzen_tsumo')).toBe(true);
    expect(result.rawFu).toBe(54);
    expect(result.fu).toBe(60);
  });

  it('シャンポン待ちのロンで完成した刻子は明刻扱い（四暗刻にならず三暗刻＋対々和）', () => {
    // 222m 333p 444s 555s 99m (和了牌 5s ロン)
    const result = calculateScore(
      makeInput(
        ['2m', '2m', '2m', '3p', '3p', '3p', '4s', '4s', '4s', '9m', '9m', '5s', '5s', '5s'],
        { winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.isYakuman).toBe(false);
    expect(result.yakuList.some((y) => y.id === 'sanankou')).toBe(true);
    expect(result.yakuList.some((y) => y.id === 'toitoi')).toBe(true);
  });

  it('小三元＋白・發・混一色＋ドラ表示牌', () => {
    const melds: Meld[] = [
      { id: 'p1', type: 'pon', tiles: ['5z', '5z', '5z'] }, // 白
      { id: 'p2', type: 'pon', tiles: ['6z', '6z', '6z'] }, // 發
    ];
    // 123m 456m 中中 (和了牌 6m、ドラ表示牌 6z -> 中がドラ2枚)
    const result = calculateScore(
      makeInput(['1m', '2m', '3m', '7z', '7z', '4m', '5m', '6m'], {
        melds,
        winType: 'ron',
        doraIndicators: ['6z'],
      }),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    // 白1 + 發1 + 小三元2 + 混一色(鳴き)2 + ドラ2 = 8翻 倍満
    expect(result.han).toBe(8);
    expect(result.rankLabel).toBe('倍満');
    expect(result.payments.ron).toBe(16000);
  });
});

describe('役満・ダブル役満・複合役満（雀魂準拠）', () => {
  it('四暗刻（シャンポンツモ = シングル役満）', () => {
    const result = calculateScore(
      makeInput(
        ['2m', '2m', '2m', '3p', '3p', '3p', '4s', '4s', '4s', '9m', '9m', '5s', '5s', '5s'],
        { winType: 'tsumo' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.isYakuman).toBe(true);
    expect(result.yakumanMultiplier).toBe(1);
    expect(result.rankLabel).toBe('役満');
    expect(result.payments.total).toBe(32000);
  });

  it('四暗刻単騎（ロンでもダブル役満）', () => {
    const result = calculateScore(
      makeInput(
        ['2m', '2m', '2m', '3p', '3p', '3p', '4s', '4s', '4s', '5s', '5s', '5s', '9m', '9m'],
        { winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.isYakuman).toBe(true);
    expect(result.yakumanMultiplier).toBe(2);
    expect(result.rankLabel).toBe('ダブル役満');
    expect(result.payments.ron).toBe(64000);
  });

  it('国士無双 vs 国士無双十三面待ち', () => {
    // 1mが2枚で和了牌が中(7z) -> 通常国士無双（シングル役満）
    const single = calculateScore(
      makeInput([
        '1m', '1m', '9m', '1p', '9p', '1s', '9s', '1z', '2z', '3z', '4z', '5z', '6z', '7z',
      ]),
    );
    expect(single.valid).toBe(true);
    if (single.valid) {
      expect(single.yakumanMultiplier).toBe(1);
      expect(single.yakuList[0].id).toBe('kokushi');
    }

    // 和了牌が1m（2枚ある牌） -> 十三面待ち（ダブル役満）
    const thirteen = calculateScore(
      makeInput(
        ['1m', '9m', '1p', '9p', '1s', '9s', '1z', '2z', '3z', '4z', '5z', '6z', '7z', '1m'],
        { seatWind: 'east' },
      ),
    );
    expect(thirteen.valid).toBe(true);
    if (thirteen.valid) {
      expect(thirteen.yakumanMultiplier).toBe(2);
      expect(thirteen.yakuList[0].id).toBe('kokushi_13');
      expect(thirteen.payments.ron).toBe(96000);
    }
  });

  it('大四喜＋字一色（トリプル役満 = 3倍）', () => {
    const melds: Meld[] = [
      { id: 'w1', type: 'pon', tiles: ['1z', '1z', '1z'] },
      { id: 'w2', type: 'pon', tiles: ['2z', '2z', '2z'] },
    ];
    const result = calculateScore(
      makeInput(['3z', '3z', '3z', '4z', '4z', '4z', '5z', '5z'], { melds }),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.isYakuman).toBe(true);
    expect(result.yakumanMultiplier).toBe(3);
    expect(result.rankLabel).toBe('トリプル役満');
    expect(result.payments.ron).toBe(96000);
  });

  it('純正九蓮宝燈（ダブル役満）と通常九蓮宝燈（シングル役満）', () => {
    // 1112345678999m + 5m -> 純正九蓮宝燈
    const junsei = calculateScore(
      makeInput([
        '1m', '1m', '1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m', '9m', '9m', '5m',
      ]),
    );
    expect(junsei.valid).toBe(true);
    if (junsei.valid) {
      expect(junsei.yakumanMultiplier).toBe(2);
      expect(junsei.yakuList[0].id).toBe('junsei_chuuren');
    }

    // 11123455678999m で 2m 和了 -> 2m抜くと1113455678999m なので通常九蓮宝燈
    const normal = calculateScore(
      makeInput([
        '1m', '1m', '1m', '3m', '4m', '5m', '5m', '6m', '7m', '8m', '9m', '9m', '9m', '2m',
      ]),
    );
    expect(normal.valid).toBe(true);
    if (normal.valid) {
      expect(normal.yakumanMultiplier).toBe(1);
      expect(normal.yakuList[0].id).toBe('chuuren');
    }
  });

  it('發なし緑一色も雀魂ルールで役満として認められる', () => {
    const result = calculateScore(
      makeInput([
        '2s', '2s', '3s', '3s', '4s', '4s', '6s', '6s', '6s', '8s', '8s', '8s', '2s', '2s',
      ]),
    );
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.yakuList.some((y) => y.id === 'ryuuiisou')).toBe(true);
  });
});

describe('バリデーションエラー', () => {
  it('役なし（ドラのみ）は NO_YAKU エラーを返す', () => {
    const melds: Meld[] = [
      { id: 'c1', type: 'chi', tiles: ['1m', '2m', '3m'] },
    ];
    const result = calculateScore(
      makeInput(
        ['4m', '0m', '6m', '2p', '3p', '4p', '9s', '9s', '6s', '7s', '8s'],
        { melds, winType: 'ron' },
      ),
    );
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errorCode).toBe('NO_YAKU');
    }
  });

  it('同一牌5枚以上は TOO_MANY_SAME_TILE エラーを返す', () => {
    const result = calculateScore(
      makeInput([
        '1m', '1m', '1m', '1m', '1m', '2m', '3m', '4m', '5m', '6m', '7m', '8m', '9m', '9m',
      ]),
    );
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errorCode).toBe('TOO_MANY_SAME_TILE');
    }
  });
});
