import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  calculateScore,
  countTileKinds,
  HandOptions,
  isRedTile,
  Meld,
  sortTileCodes,
  TileCode,
  tileCodeToKind,
  tileKindToCode,
  Wind,
  WinType,
} from './engine';
import { HandStage, HandTapMode } from './components/HandStage';
import { PaletteMode, TilePalette } from './components/TilePalette';
import { GameOptionsPanel } from './components/GameOptionsPanel';
import { ResultPanel } from './components/ResultPanel';

const INITIAL_OPTIONS: HandOptions = {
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

let meldCounter = 1;

export function App() {
  const [handTiles, setHandTiles] = useState<TileCode[]>([]);
  const [winTileIndex, setWinTileIndex] = useState<number>(0);
  const [melds, setMelds] = useState<Meld[]>([]);
  const [winType, setWinType] = useState<WinType>('ron');
  const [roundWind, setRoundWind] = useState<Wind>('east');
  const [seatWind, setSeatWind] = useState<Wind>('south');
  const [doraIndicators, setDoraIndicators] = useState<TileCode[]>([]);
  const [uraDoraIndicators, setUraDoraIndicators] = useState<TileCode[]>([]);
  const [extraDoraCount, setExtraDoraCount] = useState<number>(0);
  const [honba, setHonba] = useState<number>(0);
  const [kyotaku, setKyotaku] = useState<number>(0);
  const [options, setOptions] = useState<HandOptions>({ ...INITIAL_OPTIONS });

  const [tapMode, setTapMode] = useState<HandTapMode>('remove');
  const [paletteMode, setPaletteMode] = useState<PaletteMode>('hand');
  const [useRedInMeld, setUseRedInMeld] = useState<boolean>(false);

  const isMenzen = useMemo(() => melds.every((m) => m.type === 'ankan'), [melds]);
  const hasAnyMeld = melds.length > 0;
  const hasKan = useMemo(
    () => melds.some((m) => m.type === 'minkan' || m.type === 'ankan'),
    [melds],
  );
  const isRiichiEnabled = isMenzen && (options.riichi || options.doubleRiichi);
  const expectedClosed = 14 - melds.length * 3;

  // 現在使用中のすべての牌（手牌 + 副露 + ドラ表示牌 + 裏ドラ表示牌）
  const { usedKindCounts, usedRedFlags } = useMemo(() => {
    const all: TileCode[] = [
      ...handTiles,
      ...melds.flatMap((m) => m.tiles),
      ...doraIndicators,
      ...(isRiichiEnabled ? uraDoraIndicators : []),
    ];
    const counts = countTileKinds(all);
    const reds: Record<'0m' | '0p' | '0s', boolean> = {
      '0m': false,
      '0p': false,
      '0s': false,
    };
    for (const t of all) {
      if (t === '0m' || t === '0p' || t === '0s') {
        reds[t] = true;
      }
    }
    return { usedKindCounts: counts, usedRedFlags: reds };
  }, [handTiles, melds, doraIndicators, uraDoraIndicators, isRiichiEnabled]);

  const result = useMemo(
    () =>
      calculateScore({
        handTiles,
        winTileIndex,
        melds,
        winType,
        roundWind,
        seatWind,
        doraIndicators,
        uraDoraIndicators,
        extraDoraCount,
        honba,
        kyotaku,
        options,
      }),
    [
      handTiles,
      winTileIndex,
      melds,
      winType,
      roundWind,
      seatWind,
      doraIndicators,
      uraDoraIndicators,
      extraDoraCount,
      honba,
      kyotaku,
      options,
    ],
  );

  function handleClearAll() {
    setHandTiles([]);
    setWinTileIndex(0);
    setMelds([]);
    setDoraIndicators([]);
    setUraDoraIndicators([]);
    setExtraDoraCount(0);
    setHonba(0);
    setKyotaku(0);
    setOptions({ ...INITIAL_OPTIONS });
    setPaletteMode('hand');
  }

  function handleSortHand() {
    if (handTiles.length <= 1) return;
    const safeIdx =
      winTileIndex >= 0 && winTileIndex < handTiles.length
        ? winTileIndex
        : handTiles.length - 1;
    const winTile = handTiles[safeIdx];
    const others = handTiles.filter((_, idx) => idx !== safeIdx);
    const sorted = [...sortTileCodes(others), winTile];
    setHandTiles(sorted);
    setWinTileIndex(sorted.length - 1);
  }

  function handleUndoTile() {
    if (handTiles.length === 0) return;
    const next = handTiles.slice(0, -1);
    setHandTiles(next);
    setWinTileIndex(Math.max(0, next.length - 1));
  }

  function handleTapHandTile(index: number) {
    if (tapMode === 'setWin') {
      setWinTileIndex(index);
      return;
    }
    const next = handTiles.filter((_, i) => i !== index);
    setHandTiles(next);
    if (next.length === 0) {
      setWinTileIndex(0);
    } else if (index === winTileIndex) {
      setWinTileIndex(next.length - 1);
    } else if (index < winTileIndex) {
      setWinTileIndex(winTileIndex - 1);
    }
  }

  function handleRemoveMeld(meldId: string) {
    setMelds((prev) => prev.filter((m) => m.id !== meldId));
  }

  function buildMeldTiles(mode: 'chi' | 'pon' | 'minkan' | 'ankan', code: TileCode): TileCode[] | null {
    const kind = tileCodeToKind(code);
    const clickedRed = isRedTile(code);

    const canUseRedForKind = (k: number): TileCode | null => {
      if (k === 4 && !usedRedFlags['0m']) return '0m';
      if (k === 13 && !usedRedFlags['0p']) return '0p';
      if (k === 22 && !usedRedFlags['0s']) return '0s';
      return null;
    };

    if (mode === 'chi') {
      if (kind >= 27 || (kind % 9) + 1 > 7) return null;
      const kinds = [kind, kind + 1, kind + 2];
      return kinds.map((k) => {
        const redCode = canUseRedForKind(k);
        if (redCode && (useRedInMeld || (clickedRed && k === kind))) {
          return redCode;
        }
        return tileKindToCode(k, false);
      });
    }

    const count = mode === 'pon' ? 3 : 4;
    const normalCode = tileKindToCode(kind, false);
    const redCode = canUseRedForKind(kind);
    const includeRed = Boolean(redCode && (clickedRed || useRedInMeld || mode === 'minkan' || mode === 'ankan'));

    const tiles: TileCode[] = [];
    for (let i = 0; i < count; i++) {
      if (i === 0 && includeRed && redCode) {
        tiles.push(redCode);
      } else {
        tiles.push(normalCode);
      }
    }
    return tiles;
  }

  function handleSelectPaletteTile(code: TileCode) {
    if (paletteMode === 'hand') {
      if (handTiles.length >= expectedClosed) return;
      const next = [...handTiles, code];
      setHandTiles(next);
      setWinTileIndex(next.length - 1);
      return;
    }

    if (paletteMode === 'dora') {
      if (doraIndicators.length >= 5) return;
      setDoraIndicators((prev) => [...prev, code]);
      return;
    }

    if (paletteMode === 'uradora') {
      if (!isRiichiEnabled || uraDoraIndicators.length >= 5) return;
      setUraDoraIndicators((prev) => [...prev, code]);
      return;
    }

    // 副露追加
    if (melds.length >= 4) return;
    const newTiles = buildMeldTiles(paletteMode, code);
    if (!newTiles) return;

    const newMeld: Meld = {
      id: `meld-${meldCounter++}`,
      type: paletteMode,
      tiles: newTiles,
    };

    const nextMelds = [...melds, newMeld];
    const nextMaxHand = 14 - nextMelds.length * 3;
    setMelds(nextMelds);

    // 副露追加により手牌が上限を超える場合は末尾から自動トリム
    if (handTiles.length > nextMaxHand) {
      const trimmed = handTiles.slice(0, nextMaxHand);
      setHandTiles(trimmed);
      setWinTileIndex(Math.max(0, trimmed.length - 1));
    }

    // 明副露を追加したらリーチ系を自動解除
    if (paletteMode !== 'ankan') {
      setOptions((prev) => ({
        ...prev,
        riichi: false,
        doubleRiichi: false,
        ippatsu: false,
        tenhou: false,
        chiihou: false,
      }));
    } else {
      setOptions((prev) => ({
        ...prev,
        tenhou: false,
        chiihou: false,
      }));
    }
  }

  function handleToggleOption(key: keyof HandOptions) {
    setOptions((prev) => {
      const next = { ...prev, [key]: !prev[key] };

      // 排他制御
      if (key === 'riichi' && next.riichi) {
        next.doubleRiichi = false;
      }
      if (key === 'doubleRiichi' && next.doubleRiichi) {
        next.riichi = false;
      }
      if (!next.riichi && !next.doubleRiichi) {
        next.ippatsu = false;
      }
      if (key === 'rinshan' && next.rinshan) {
        next.haitei = false;
      }
      if (key === 'haitei' && next.haitei) {
        next.rinshan = false;
        next.chankan = false;
      }
      if (key === 'chankan' && next.chankan) {
        next.haitei = false;
      }
      if (key === 'tenhou' && next.tenhou) {
        next.chiihou = false;
      }
      if (key === 'chiihou' && next.chiihou) {
        next.tenhou = false;
      }

      return next;
    });
  }

  function handleChangeWinType(nextWinType: WinType) {
    setWinType(nextWinType);
    setOptions((prev) => ({
      ...prev,
      rinshan: nextWinType === 'tsumo' ? prev.rinshan : false,
      chankan: nextWinType === 'ron' ? prev.chankan : false,
      tenhou: nextWinType === 'tsumo' ? prev.tenhou : false,
      chiihou: nextWinType === 'tsumo' ? prev.chiihou : false,
    }));
  }

  function handleChangeSeatWind(nextSeatWind: Wind) {
    setSeatWind(nextSeatWind);
    setOptions((prev) => ({
      ...prev,
      tenhou: nextSeatWind === 'east' ? prev.tenhou : false,
      chiihou: nextSeatWind !== 'east' ? prev.chiihou : false,
    }));
  }

  return (
    <div className="min-h-screen mahjong-felt-bg text-stone-100">
      {/* ヘッダー */}
      <header className="border-b border-emerald-800/60 bg-[#071912]/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shadow-lg">
              <Calculator className="w-5 h-5" />
            </div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
              mahojong_calc
            </h1>
          </div>

          <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-xs font-medium text-emerald-200">
            四麻・雀魂段位戦ルール準拠
          </span>
        </div>
      </header>

      {/* メイン 2 カラムレイアウト */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 左カラム: 入力系 */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-5">
          <HandStage
            handTiles={handTiles}
            winTileIndex={winTileIndex}
            melds={melds}
            tapMode={tapMode}
            onChangeTapMode={setTapMode}
            onTapHandTile={handleTapHandTile}
            onRemoveMeld={handleRemoveMeld}
            onSortHand={handleSortHand}
            onUndoTile={handleUndoTile}
            onClearAll={handleClearAll}
          />

          <TilePalette
            mode={paletteMode}
            onChangeMode={setPaletteMode}
            useRedInMeld={useRedInMeld}
            onToggleUseRedInMeld={() => setUseRedInMeld((v) => !v)}
            usedKindCounts={usedKindCounts}
            usedRedFlags={usedRedFlags}
            canAddMeld={melds.length < 4}
            canAddHandTile={handTiles.length < expectedClosed}
            isRiichiEnabled={isRiichiEnabled}
            doraCount={doraIndicators.length}
            uraDoraCount={uraDoraIndicators.length}
            onSelectTile={handleSelectPaletteTile}
          />

          <GameOptionsPanel
            roundWind={roundWind}
            seatWind={seatWind}
            winType={winType}
            options={options}
            doraIndicators={doraIndicators}
            uraDoraIndicators={uraDoraIndicators}
            extraDoraCount={extraDoraCount}
            honba={honba}
            kyotaku={kyotaku}
            isMenzen={isMenzen}
            hasAnyMeld={hasAnyMeld}
            hasKan={hasKan}
            onChangeRoundWind={setRoundWind}
            onChangeSeatWind={handleChangeSeatWind}
            onChangeWinType={handleChangeWinType}
            onToggleOption={handleToggleOption}
            onRemoveDoraIndicator={(idx) =>
              setDoraIndicators((prev) => prev.filter((_, i) => i !== idx))
            }
            onRemoveUraDoraIndicator={(idx) =>
              setUraDoraIndicators((prev) => prev.filter((_, i) => i !== idx))
            }
            onChangeExtraDora={(d) => setExtraDoraCount((v) => Math.max(0, v + d))}
            onChangeHonba={(d) => setHonba((v) => Math.max(0, v + d))}
            onChangeKyotaku={(d) => setKyotaku((v) => Math.max(0, v + d))}
            onJumpToDoraInput={(which) => setPaletteMode(which)}
          />
        </div>

        {/* 右カラム: 計算結果（デスクトップで sticky 追従） */}
        <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
          <ResultPanel
            result={result}
            winType={winType}
            honba={honba}
            kyotaku={kyotaku}
          />
        </div>
      </main>

      {/* フッター */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 py-6 border-t border-emerald-900/60 text-center text-xs text-emerald-200/70">
        <a
          href="https://github.com/koot0303/mahjong_calc"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-amber-300 underline underline-offset-4 transition-colors"
        >
          GitHub
        </a>
      </footer>
    </div>
  );
}

export default App;
