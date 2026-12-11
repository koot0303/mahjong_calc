import { Minus, Plus, X } from 'lucide-react';
import {
  doraFromIndicator,
  getTileKindLabel,
  HandOptions,
  TileCode,
  Wind,
  WIND_LABELS,
  WinType,
} from '../engine';
import { TileImage } from './TileImage';

interface GameOptionsPanelProps {
  roundWind: Wind;
  seatWind: Wind;
  winType: WinType;
  options: HandOptions;
  doraIndicators: TileCode[];
  uraDoraIndicators: TileCode[];
  extraDoraCount: number;
  honba: number;
  kyotaku: number;
  isMenzen: boolean;
  hasAnyMeld: boolean;
  hasKan: boolean;
  onChangeRoundWind: (wind: Wind) => void;
  onChangeSeatWind: (wind: Wind) => void;
  onChangeWinType: (winType: WinType) => void;
  onToggleOption: (key: keyof HandOptions) => void;
  onRemoveDoraIndicator: (index: number) => void;
  onRemoveUraDoraIndicator: (index: number) => void;
  onChangeExtraDora: (delta: number) => void;
  onChangeHonba: (delta: number) => void;
  onChangeKyotaku: (delta: number) => void;
  onJumpToDoraInput: (which: 'dora' | 'uradora') => void;
}

const WINDS: Wind[] = ['east', 'south', 'west', 'north'];

export function GameOptionsPanel({
  roundWind,
  seatWind,
  winType,
  options,
  doraIndicators,
  uraDoraIndicators,
  extraDoraCount,
  honba,
  kyotaku,
  isMenzen,
  hasAnyMeld,
  hasKan,
  onChangeRoundWind,
  onChangeSeatWind,
  onChangeWinType,
  onToggleOption,
  onRemoveDoraIndicator,
  onRemoveUraDoraIndicator,
  onChangeExtraDora,
  onChangeHonba,
  onChangeKyotaku,
  onJumpToDoraInput,
}: GameOptionsPanelProps) {
  const isDealer = seatWind === 'east';
  const isRiichiActive = isMenzen && (options.riichi || options.doubleRiichi);

  const situationToggles: {
    key: keyof HandOptions;
    label: string;
    disabled: boolean;
    active: boolean;
  }[] = [
    {
      key: 'riichi',
      label: '立直',
      disabled: !isMenzen,
      active: isMenzen && options.riichi,
    },
    {
      key: 'doubleRiichi',
      label: 'ダブル立直',
      disabled: !isMenzen,
      active: isMenzen && options.doubleRiichi,
    },
    {
      key: 'ippatsu',
      label: '一発',
      disabled: !isRiichiActive,
      active: isRiichiActive && options.ippatsu,
    },
    {
      key: 'haitei',
      label: winType === 'tsumo' ? '海底摸月' : '河底撈魚',
      disabled: false,
      active: options.haitei,
    },
    {
      key: 'rinshan',
      label: '嶺上開花',
      disabled: winType !== 'tsumo' || !hasKan,
      active: winType === 'tsumo' && hasKan && options.rinshan,
    },
    {
      key: 'chankan',
      label: '槍槓',
      disabled: winType !== 'ron',
      active: winType === 'ron' && options.chankan,
    },
    {
      key: 'tenhou',
      label: '天和',
      disabled: hasAnyMeld || winType !== 'tsumo' || !isDealer,
      active: !hasAnyMeld && winType === 'tsumo' && isDealer && options.tenhou,
    },
    {
      key: 'chiihou',
      label: '地和',
      disabled: hasAnyMeld || winType !== 'tsumo' || isDealer,
      active: !hasAnyMeld && winType === 'tsumo' && !isDealer && options.chiihou,
    },
  ];

  return (
    <section className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl space-y-5">
      <h2 className="text-sm font-semibold tracking-wide text-emerald-100">
        局状況・ドラ・オプション
      </h2>

      {/* 場風・自風・ツモ/ロン */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label className="block text-xs text-emerald-200/75 mb-1.5">場風</label>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/30 p-1 border border-emerald-800/60">
            {WINDS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangeRoundWind(w)}
                className={[
                  'py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                  roundWind === w
                    ? 'bg-emerald-500 text-stone-950 shadow-sm'
                    : 'text-emerald-100/80 hover:bg-emerald-900/60',
                ].join(' ')}
              >
                {WIND_LABELS[w]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-emerald-200/75 mb-1.5">
            自風（東＝親）
          </label>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/30 p-1 border border-emerald-800/60">
            {WINDS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangeSeatWind(w)}
                className={[
                  'py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                  seatWind === w
                    ? w === 'east'
                      ? 'bg-amber-400 text-stone-950 shadow-sm'
                      : 'bg-emerald-500 text-stone-950 shadow-sm'
                    : 'text-emerald-100/80 hover:bg-emerald-900/60',
                ].join(' ')}
              >
                {WIND_LABELS[w]}
                {w === 'east' ? '親' : ''}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-emerald-200/75 mb-1.5">和了方法</label>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 border border-emerald-800/60">
            <button
              type="button"
              onClick={() => onChangeWinType('tsumo')}
              className={[
                'py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                winType === 'tsumo'
                  ? 'bg-sky-400 text-stone-950 shadow-sm'
                  : 'text-emerald-100/80 hover:bg-emerald-900/60',
              ].join(' ')}
            >
              ツモ
            </button>
            <button
              type="button"
              onClick={() => onChangeWinType('ron')}
              className={[
                'py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                winType === 'ron'
                  ? 'bg-rose-400 text-stone-950 shadow-sm'
                  : 'text-emerald-100/80 hover:bg-emerald-900/60',
              ].join(' ')}
            >
              ロン
            </button>
          </div>
        </div>
      </div>

      {/* 状況役トグル */}
      <div>
        <label className="block text-xs text-emerald-200/75 mb-1.5">
          状況役（条件に合わない役は自動で無効化されます）
        </label>
        <div className="flex flex-wrap gap-1.5">
          {situationToggles.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={item.disabled}
              onClick={() => onToggleOption(item.key)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                item.active
                  ? 'bg-amber-400/20 text-amber-200 border-amber-400/70 shadow-sm'
                  : 'bg-emerald-950/60 text-emerald-100/80 border-emerald-800/70 hover:bg-emerald-900/60',
                item.disabled ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer',
              ].join(' ')}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ドラ表示牌・裏ドラ表示牌 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-emerald-800/60 bg-black/20 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-emerald-100">
              表ドラ表示牌（{doraIndicators.length}/5）
            </span>
            <button
              type="button"
              onClick={() => onJumpToDoraInput('dora')}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline cursor-pointer"
            >
              パレットから追加
            </button>
          </div>
          {doraIndicators.length === 0 ? (
            <p className="text-[11px] text-emerald-200/50">未設定</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {doraIndicators.map((ind, idx) => (
                <div
                  key={`${ind}-${idx}`}
                  className="flex items-center gap-1 rounded-lg bg-emerald-950/70 border border-emerald-700/50 px-1.5 py-1"
                >
                  <TileImage code={ind} size="xs" />
                  <span className="text-[10px] text-amber-200 font-medium">
                    →{getTileKindLabel(doraFromIndicator(ind))}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveDoraIndicator(idx)}
                    className="text-stone-400 hover:text-rose-300 cursor-pointer"
                    title="削除"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-emerald-800/60 bg-black/20 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-emerald-100">
              裏ドラ表示牌（{uraDoraIndicators.length}/5）
              {!isRiichiActive && (
                <span className="ml-1 text-[10px] text-stone-400">※立直時のみ</span>
              )}
            </span>
            <button
              type="button"
              disabled={!isRiichiActive}
              onClick={() => onJumpToDoraInput('uradora')}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline disabled:opacity-40 cursor-pointer"
            >
              パレットから追加
            </button>
          </div>
          {uraDoraIndicators.length === 0 ? (
            <p className="text-[11px] text-emerald-200/50">未設定</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {uraDoraIndicators.map((ind, idx) => (
                <div
                  key={`${ind}-${idx}`}
                  className={[
                    'flex items-center gap-1 rounded-lg bg-emerald-950/70 border border-emerald-700/50 px-1.5 py-1',
                    !isRiichiActive ? 'opacity-45' : '',
                  ].join(' ')}
                >
                  <TileImage code={ind} size="xs" />
                  <span className="text-[10px] text-amber-200 font-medium">
                    →{getTileKindLabel(doraFromIndicator(ind))}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveUraDoraIndicator(idx)}
                    className="text-stone-400 hover:text-rose-300 cursor-pointer"
                    title="削除"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ステッパー: 追加ドラ・本場・供託 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StepperControl
          label="追加ドラ枚数"
          sub="表示牌以外で直接加算"
          value={extraDoraCount}
          unit="枚"
          onDecrement={() => onChangeExtraDora(-1)}
          onIncrement={() => onChangeExtraDora(1)}
        />
        <StepperControl
          label="本場"
          sub="+300点 / 本場"
          value={honba}
          unit="本場"
          onDecrement={() => onChangeHonba(-1)}
          onIncrement={() => onChangeHonba(1)}
        />
        <StepperControl
          label="供託（リーチ棒）"
          sub="+1,000点 / 本"
          value={kyotaku}
          unit="本"
          onDecrement={() => onChangeKyotaku(-1)}
          onIncrement={() => onChangeKyotaku(1)}
        />
      </div>

      {/* 雀魂ルール補足オプション */}
      <div className="pt-2 border-t border-emerald-800/50 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-emerald-200/70">
          標準設定: 雀魂段位戦ルール（切り上げ満貫なし・連風牌雀頭4符・W役満あり）
        </span>
        <label className="inline-flex items-center gap-2 text-stone-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(options.kiriageMangan)}
            onChange={() => onToggleOption('kiriageMangan')}
            className="accent-amber-400 rounded"
          />
          切り上げ満貫を有効にする（友人戦用）
        </label>
      </div>
    </section>
  );
}

interface StepperControlProps {
  label: string;
  sub: string;
  value: number;
  unit: string;
  onDecrement: () => void;
  onIncrement: () => void;
}

function StepperControl({
  label,
  sub,
  value,
  unit,
  onDecrement,
  onIncrement,
}: StepperControlProps) {
  return (
    <div className="rounded-xl border border-emerald-800/60 bg-black/20 px-3 py-2.5 flex items-center justify-between gap-2">
      <div>
        <div className="text-xs font-medium text-emerald-100">{label}</div>
        <div className="text-[10px] text-emerald-200/55">{sub}</div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onDecrement}
          disabled={value <= 0}
          className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-700/60 flex items-center justify-center text-emerald-100 hover:bg-emerald-900 disabled:opacity-35 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="min-w-[3.2rem] text-center text-xs font-semibold text-amber-200 tabular-nums">
          {value} {unit}
        </span>
        <button
          type="button"
          onClick={onIncrement}
          className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-700/60 flex items-center justify-center text-emerald-100 hover:bg-emerald-900 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
