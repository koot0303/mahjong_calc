import { ArrowUpDown, RotateCcw, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { Meld, MeldType, TileCode } from '../engine';
import { TileImage } from './TileImage';

export type HandTapMode = 'remove' | 'setWin';

interface HandStageProps {
  handTiles: TileCode[];
  winTileIndex: number;
  melds: Meld[];
  tapMode: HandTapMode;
  onChangeTapMode: (mode: HandTapMode) => void;
  onTapHandTile: (index: number) => void;
  onRemoveMeld: (meldId: string) => void;
  onSortHand: () => void;
  onUndoTile: () => void;
  onClearAll: () => void;
}

const MELD_LABEL: Record<MeldType, string> = {
  chi: 'チー',
  pon: 'ポン',
  minkan: '明槓',
  ankan: '暗槓',
};

export function HandStage({
  handTiles,
  winTileIndex,
  melds,
  tapMode,
  onChangeTapMode,
  onTapHandTile,
  onRemoveMeld,
  onSortHand,
  onUndoTile,
  onClearAll,
}: HandStageProps) {
  const expectedClosed = 14 - melds.length * 3;
  const remaining = expectedClosed - handTiles.length;
  const safeWinIdx =
    handTiles.length > 0 && winTileIndex >= 0 && winTileIndex < handTiles.length
      ? winTileIndex
      : handTiles.length - 1;

  // 和了牌以外の通常手牌と和了牌を分けて表示しつつ、元のインデックスを保持
  const normalEntries = handTiles
    .map((code, index) => ({ code, index }))
    .filter(({ index }) => index !== safeWinIdx);
  const winEntry = handTiles.length > 0 ? { code: handTiles[safeWinIdx], index: safeWinIdx } : null;

  return (
    <section className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl">
      {/* 上部バー */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold tracking-wide text-emerald-100">
            手牌・副露
          </h2>
          <span
            className={[
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
              remaining === 0
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : remaining > 0
                  ? 'bg-amber-500/15 text-amber-200 border border-amber-400/35'
                  : 'bg-rose-500/20 text-rose-200 border border-rose-400/40',
            ].join(' ')}
          >
            {handTiles.length} / {expectedClosed} 枚
            {remaining > 0 ? `（あと ${remaining} 枚）` : remaining < 0 ? '（超過）' : '（入力完了）'}
          </span>
        </div>

        {/* タップ動作切替 & 補助ボタン */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-black/30 p-0.5 border border-emerald-800/60 text-xs">
            <button
              type="button"
              onClick={() => onChangeTapMode('remove')}
              className={[
                'px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1',
                tapMode === 'remove'
                  ? 'bg-rose-500/25 text-rose-100 font-medium'
                  : 'text-stone-400 hover:text-stone-200',
              ].join(' ')}
            >
              <Trash2 className="w-3 h-3" />
              タップで削除
            </button>
            <button
              type="button"
              onClick={() => onChangeTapMode('setWin')}
              className={[
                'px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1',
                tapMode === 'setWin'
                  ? 'bg-amber-500/25 text-amber-100 font-medium'
                  : 'text-stone-400 hover:text-stone-200',
              ].join(' ')}
            >
              <Sparkles className="w-3 h-3" />
              和了牌に指定
            </button>
          </div>

          <button
            type="button"
            onClick={onSortHand}
            disabled={handTiles.length <= 1}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/60 bg-emerald-950/70 px-2.5 py-1.5 text-xs text-emerald-100 hover:bg-emerald-900/70 disabled:opacity-40 cursor-pointer transition-colors"
            title="手牌を理牌（ソート）"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            理牌
          </button>
          <button
            type="button"
            onClick={onUndoTile}
            disabled={handTiles.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-700/60 bg-emerald-950/70 px-2.5 py-1.5 text-xs text-emerald-100 hover:bg-emerald-900/70 disabled:opacity-40 cursor-pointer transition-colors"
            title="最後の1枚を戻す"
          >
            <Undo2 className="w-3.5 h-3.5" />
            戻す
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={handTiles.length === 0 && melds.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-800/50 bg-rose-950/50 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-900/60 disabled:opacity-40 cursor-pointer transition-colors"
            title="手牌と副露をすべてクリア"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            クリア
          </button>
        </div>
      </div>

      {/* 手牌表示マット */}
      <div className="rounded-xl border border-emerald-800/60 bg-[#082017] px-3 py-4 min-h-[96px] flex flex-wrap items-end gap-y-3 gap-x-3">
        {handTiles.length === 0 && melds.length === 0 ? (
          <div className="w-full py-3 text-center text-sm text-emerald-200/60">
            下の牌パレットから手牌（14枚）を選んでください。
          </div>
        ) : (
          <>
            {/* 門前手牌（和了牌除く） */}
            <div className="flex flex-wrap items-end gap-0.5 sm:gap-1">
              {normalEntries.map(({ code, index }) => (
                <button
                  key={`${code}-${index}`}
                  type="button"
                  onClick={() => onTapHandTile(index)}
                  className="group relative cursor-pointer focus:outline-none"
                  title={
                    tapMode === 'remove'
                      ? 'クリックでこの牌を削除'
                      : 'クリックでこの牌を和了牌に指定'
                  }
                >
                  <TileImage
                    code={code}
                    size="md"
                    className="tile-card group-hover:-translate-y-1 transition-transform"
                  />
                  {tapMode === 'remove' && (
                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 hidden group-hover:flex w-4 h-4 items-center justify-center rounded-full bg-rose-600 text-white shadow">
                      <X className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* 和了牌スロット */}
            {winEntry && (
              <div className="flex flex-col items-center pl-2.5 border-l border-emerald-700/60">
                <span className="mb-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-amber-300 border border-amber-400/40">
                  和了牌
                </span>
                <button
                  type="button"
                  onClick={() => onTapHandTile(winEntry.index)}
                  className="group relative cursor-pointer focus:outline-none"
                  title={
                    tapMode === 'remove'
                      ? 'クリックで和了牌を削除'
                      : '現在この牌が和了牌です'
                  }
                >
                  <TileImage
                    code={winEntry.code}
                    size="md"
                    highlighted
                    className="tile-card group-hover:-translate-y-1 transition-transform"
                  />
                </button>
              </div>
            )}

            {/* 副露（鳴き）グループ */}
            {melds.length > 0 && (
              <div className="flex flex-wrap items-end gap-2.5 pl-2 border-l border-emerald-700/60">
                {melds.map((meld) => (
                  <div
                    key={meld.id}
                    className="flex flex-col items-center rounded-lg border border-emerald-700/50 bg-emerald-950/60 px-2 py-1.5"
                  >
                    <div className="flex items-center justify-between w-full gap-1.5 mb-1">
                      <span
                        className={[
                          'text-[10px] font-semibold px-1.5 py-0.2 rounded',
                          meld.type === 'ankan'
                            ? 'bg-indigo-500/25 text-indigo-200'
                            : 'bg-emerald-500/20 text-emerald-200',
                        ].join(' ')}
                      >
                        {MELD_LABEL[meld.type]}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveMeld(meld.id)}
                        className="text-stone-400 hover:text-rose-300 cursor-pointer"
                        title="この副露を削除"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {meld.tiles.map((t, i) => (
                        <TileImage
                          key={`${meld.id}-${i}`}
                          code={t}
                          size="sm"
                          className={
                            meld.type === 'ankan' && (i === 0 || i === 3)
                              ? 'brightness-75 ring-indigo-400/50'
                              : ''
                          }
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <p className="mt-2 text-[11px] text-emerald-200/60">
        ヒント: 最後に入力した牌が自動で「和了牌」になります。待ち形を変えたい場合は「和了牌に指定」に切り替えて手牌をタップしてください。
      </p>
    </section>
  );
}
