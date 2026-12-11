import {
  isRedTile,
  PALETTE_GROUPS,
  TileCode,
  tileCodeToKind,
} from '../engine';
import { TileImage } from './TileImage';

export type PaletteMode =
  | 'hand'
  | 'chi'
  | 'pon'
  | 'minkan'
  | 'ankan'
  | 'dora'
  | 'uradora';

interface TilePaletteProps {
  mode: PaletteMode;
  onChangeMode: (mode: PaletteMode) => void;
  useRedInMeld: boolean;
  onToggleUseRedInMeld: () => void;
  usedKindCounts: number[];
  usedRedFlags: Record<'0m' | '0p' | '0s', boolean>;
  canAddMeld: boolean;
  canAddHandTile: boolean;
  isRiichiEnabled: boolean;
  doraCount: number;
  uraDoraCount: number;
  onSelectTile: (code: TileCode) => void;
}

const MODE_TABS: { id: PaletteMode; label: string; hint: string }[] = [
  { id: 'hand', label: '手牌に追加', hint: '牌をタップして門前手牌に追加します' },
  { id: 'chi', label: 'チー', hint: '順子の先頭牌をタップ（例: 2萬 → 2-3-4萬）。赤5を含める切替も可' },
  { id: 'pon', label: 'ポン', hint: '牌をタップして刻子（3枚）を副露します' },
  { id: 'minkan', label: '明槓', hint: '牌をタップして明槓（4枚・非門前）を追加します' },
  { id: 'ankan', label: '暗槓', hint: '牌をタップして暗槓（4枚・門前扱い）を追加します' },
  { id: 'dora', label: '表ドラ表示', hint: 'ドラ表示牌をタップして追加（最大5枚・実際のドラは自動変換）' },
  { id: 'uradora', label: '裏ドラ表示', hint: '裏ドラ表示牌を追加（立直・ダブル立直時のみ有効）' },
];

export function TilePalette({
  mode,
  onChangeMode,
  useRedInMeld,
  onToggleUseRedInMeld,
  usedKindCounts,
  usedRedFlags,
  canAddMeld,
  canAddHandTile,
  isRiichiEnabled,
  doraCount,
  uraDoraCount,
  onSelectTile,
}: TilePaletteProps) {
  const activeTab = MODE_TABS.find((t) => t.id === mode) ?? MODE_TABS[0];

  function isTileDisabled(code: TileCode): boolean {
    const kind = tileCodeToKind(code);
    const used = usedKindCounts[kind] ?? 0;
    const red = isRedTile(code);
    const redUsed =
      (code === '0m' && usedRedFlags['0m']) ||
      (code === '0p' && usedRedFlags['0p']) ||
      (code === '0s' && usedRedFlags['0s']);

    if (mode === 'hand') {
      if (!canAddHandTile) return true;
      if (used >= 4) return true;
      if (red && redUsed) return true;
      return false;
    }

    if (mode === 'dora') {
      if (doraCount >= 5) return true;
      if (used >= 4) return true;
      if (red && redUsed) return true;
      return false;
    }

    if (mode === 'uradora') {
      if (!isRiichiEnabled || uraDoraCount >= 5) return true;
      if (used >= 4) return true;
      if (red && redUsed) return true;
      return false;
    }

    if (!canAddMeld) return true;

    if (mode === 'chi') {
      if (kind >= 27) return true; // 字牌はチー不可
      const num = (kind % 9) + 1;
      if (num > 7) return true; // 8, 9 からは開始不可
      if (red && redUsed) return true;
      // 3連番それぞれ1枚以上空きが必要
      if (
        (usedKindCounts[kind] ?? 0) >= 4 ||
        (usedKindCounts[kind + 1] ?? 0) >= 4 ||
        (usedKindCounts[kind + 2] ?? 0) >= 4
      ) {
        return true;
      }
      return false;
    }

    if (mode === 'pon') {
      if (used > 1) return true; // 3枚追加するので残り3枚必要
      if (red && redUsed) return true;
      return false;
    }

    if (mode === 'minkan' || mode === 'ankan') {
      if (used > 0) return true; // 4枚すべて必要
      if (red && redUsed) return true;
      return false;
    }

    return false;
  }

  const showRedMeldOption = mode === 'chi' || mode === 'pon' || mode === 'minkan' || mode === 'ankan';

  return (
    <section className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl">
      {/* モード選択タブ */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
        {MODE_TABS.map((tab) => {
          const disabled = tab.id === 'uradora' && !isRiichiEnabled;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={disabled}
              onClick={() => onChangeMode(tab.id)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border',
                active
                  ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-sm'
                  : 'bg-emerald-950/70 text-emerald-100/90 border-emerald-800/70 hover:bg-emerald-900/70',
                disabled ? 'opacity-40 cursor-not-allowed' : '',
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ヒント & 副露赤ドラオプション */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 text-xs text-emerald-200/75">
        <span>
          {mode === 'hand' && !canAddHandTile ? (
            <span className="text-amber-300">
              手牌が上限枚数に達しています。別の牌を入れるには上の手牌をタップして削除するか「クリア」を押してください。
            </span>
          ) : (
            activeTab.hint
          )}
        </span>
        {showRedMeldOption && (
          <label className="inline-flex items-center gap-1.5 rounded-md bg-rose-950/40 border border-rose-500/30 px-2.5 py-1 text-rose-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useRedInMeld}
              onChange={onToggleUseRedInMeld}
              className="accent-rose-500 rounded"
            />
            5を含む鳴きに赤ドラを混ぜる
          </label>
        )}
      </div>

      {/* 牌ボタン群 */}
      <div className="space-y-2.5">
        {PALETTE_GROUPS.map((group) => (
          <div
            key={group.suit}
            className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3"
          >
            <span className="w-10 shrink-0 text-xs font-semibold text-emerald-300/80">
              {group.title}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {group.tiles.map((code) => {
                const disabled = isTileDisabled(code);
                const kind = tileCodeToKind(code);
                const leftCount = Math.max(0, 4 - (usedKindCounts[kind] ?? 0));
                const isRed = isRedTile(code);
                return (
                  <button
                    key={code}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectTile(code)}
                    className={[
                      'relative group focus:outline-none',
                      disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                    ].join(' ')}
                  >
                    <TileImage
                      code={code}
                      size="md"
                      dimmed={disabled}
                      className={
                        disabled
                          ? ''
                          : 'tile-card group-hover:-translate-y-1 group-hover:ring-amber-300 transition-transform'
                      }
                    />
                    {isRed && !disabled && (
                      <span className="pointer-events-none absolute -top-1 -right-1 rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white leading-tight shadow">
                        赤
                      </span>
                    )}
                    {!isRed && leftCount <= 1 && !disabled && (
                      <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-full bg-stone-900/90 border border-stone-500 px-1 text-[9px] font-medium text-amber-200 leading-tight">
                        残{leftCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
