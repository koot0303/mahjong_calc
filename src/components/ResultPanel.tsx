import { AlertCircle, Award, CheckCircle2, Info, Layers } from 'lucide-react';
import {
  CalculationResult,
  ParsedHand,
  tileKindToCode,
  WaitType,
  WinType,
} from '../engine';
import { TileImage } from './TileImage';

interface ResultPanelProps {
  result: CalculationResult;
  winType: WinType;
  honba: number;
  kyotaku: number;
}

const WAIT_LABELS: Record<WaitType, string> = {
  ryanmen: '両面待ち',
  kanchan: '嵌張待ち',
  penchan: '辺張待ち',
  shanpon: '双碰待ち',
  tanki: '単騎待ち',
};

export function ResultPanel({ result, winType, honba, kyotaku }: ResultPanelProps) {
  if (!result.valid) {
    const isCountError = result.errorCode === 'INVALID_TILE_COUNT';
    return (
      <aside className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-5 sm:p-6 shadow-xl">
        <div className="flex items-start gap-3">
          {isCountError ? (
            <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="text-sm font-semibold text-stone-100">
              {isCountError ? '手牌を入力中' : '計算できません'}
            </h2>
            <p className="mt-1.5 text-sm text-stone-300 leading-relaxed">
              {result.message}
            </p>
          </div>
        </div>
      </aside>
    );
  }

  const { payments, yakuList, fuBreakdown, parsedHand } = result;
  const hasExtras = honba > 0 || kyotaku > 0;
  const isSpecialRank = result.isYakuman || result.isKazoeYakuman;

  return (
    <aside className="space-y-4">
      {/* メイン点数カード */}
      <div
        className={[
          'rounded-2xl border p-5 sm:p-6 shadow-2xl',
          isSpecialRank
            ? 'border-amber-400/70 bg-gradient-to-br from-amber-950/90 via-[#2a1d09] to-[#0d2b20]'
            : 'border-emerald-500/50 bg-gradient-to-br from-[#10382a] via-[#0d2b20] to-[#081d15]',
        ].join(' ')}
      >
        {/* バッジ行 */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5">
            <span
              className={[
                'rounded-md px-2 py-0.5 text-xs font-bold',
                result.isDealer
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40',
              ].join(' ')}
            >
              {result.isDealer ? '親' : '子'}
            </span>
            <span className="rounded-md bg-black/35 border border-emerald-700/60 px-2 py-0.5 text-xs font-medium text-stone-200">
              {winType === 'tsumo' ? 'ツモ' : 'ロン'}
            </span>
            <span className="rounded-md bg-black/35 border border-emerald-700/60 px-2 py-0.5 text-xs font-medium text-stone-300">
              {result.isMenzen ? '門前' : '副露'}
            </span>
          </div>

          {result.rankLabel && (
            <span
              className={[
                'inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-extrabold tracking-wide',
                isSpecialRank
                  ? 'bg-amber-400 text-stone-950 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                  : 'bg-amber-400/20 text-amber-200 border border-amber-400/50',
              ].join(' ')}
            >
              <Award className="w-3.5 h-3.5" />
              {result.rankLabel}
            </span>
          )}
        </div>

        {/* 翻数・符数 */}
        <div className="text-sm font-medium text-emerald-200/90 mb-1">
          {result.isYakuman ? (
            <span className="text-amber-300 font-bold">
              {result.yakumanMultiplier === 1
                ? '役満'
                : `${result.yakumanMultiplier}倍役満`}
            </span>
          ) : (
            <span>
              <strong className="text-lg text-white">{result.han}翻</strong>
              <span className="mx-1.5 text-emerald-500">/</span>
              <strong className="text-lg text-white">{result.fu}符</strong>
            </span>
          )}
        </div>

        {/* 点数表示 */}
        <div className="my-2">
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white tabular-nums">
            {payments.total.toLocaleString()}
            <span className="ml-1 text-base font-semibold text-emerald-200/80">点</span>
          </div>

          {/* 支払い内訳 */}
          <div className="mt-2 rounded-xl bg-black/30 border border-emerald-700/40 px-3.5 py-2.5 text-sm space-y-1">
            {winType === 'ron' ? (
              <div className="flex items-center justify-between">
                <span className="text-emerald-200/80">放銃者支払い</span>
                <span className="font-bold text-amber-200 tabular-nums">
                  {(payments.ronWithHonba ?? payments.total).toLocaleString()} 点
                  {honba > 0 && (
                    <span className="ml-1 text-xs font-normal text-stone-400">
                      ({payments.ron?.toLocaleString()} + {payments.honbaBonus.toLocaleString()})
                    </span>
                  )}
                </span>
              </div>
            ) : result.isDealer ? (
              <div className="flex items-center justify-between">
                <span className="text-emerald-200/80">各子の支払い</span>
                <span className="font-bold text-amber-200 tabular-nums">
                  {(payments.tsumoKoWithHonba ?? 0).toLocaleString()} オール
                  {honba > 0 && (
                    <span className="ml-1 text-xs font-normal text-stone-400">
                      ({payments.tsumoKo?.toLocaleString()} + {honba * 100})
                    </span>
                  )}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-200/80">親の支払い</span>
                  <span className="font-bold text-amber-200 tabular-nums">
                    {(payments.tsumoOyaWithHonba ?? 0).toLocaleString()} 点
                    {honba > 0 && (
                      <span className="ml-1 text-xs font-normal text-stone-400">
                        ({payments.tsumoOya?.toLocaleString()} + {honba * 100})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-200/80">子の支払い（各）</span>
                  <span className="font-bold text-amber-200 tabular-nums">
                    {(payments.tsumoKoWithHonba ?? 0).toLocaleString()} 点
                    {honba > 0 && (
                      <span className="ml-1 text-xs font-normal text-stone-400">
                        ({payments.tsumoKo?.toLocaleString()} + {honba * 100})
                      </span>
                    )}
                  </span>
                </div>
              </>
            )}

            {hasExtras && (
              <div className="pt-1.5 mt-1.5 border-t border-emerald-800/60 flex items-center justify-between text-xs">
                <span className="text-stone-300">
                  和了者獲得合計（
                  {[
                    honba > 0 ? `${honba}本場 +${payments.honbaBonus.toLocaleString()}` : '',
                    kyotaku > 0 ? `供託 +${payments.kyotakuBonus.toLocaleString()}` : '',
                  ]
                    .filter(Boolean)
                    .join(' / ')}
                  ）
                </span>
                <span className="font-bold text-emerald-300 tabular-nums">
                  {payments.totalWithExtras.toLocaleString()} 点
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 成立役一覧 */}
      <div className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-emerald-100">成立役</h3>
        </div>
        <ul className="divide-y divide-emerald-800/50">
          {yakuList.map((yaku) => (
            <li
              key={yaku.id}
              className="py-2 flex items-center justify-between text-sm"
            >
              <span
                className={
                  yaku.isYakuman
                    ? 'font-bold text-amber-300'
                    : yaku.isDora
                      ? 'text-amber-200/90'
                      : 'text-stone-100'
                }
              >
                {yaku.name}
              </span>
              <span
                className={[
                  'font-semibold tabular-nums rounded-md px-2 py-0.5 text-xs',
                  yaku.isYakuman
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                    : yaku.isDora
                      ? 'bg-amber-500/15 text-amber-200'
                      : 'bg-emerald-950/80 text-emerald-200 border border-emerald-700/50',
                ].join(' ')}
              >
                {yaku.isYakuman
                  ? yaku.yakumanMultiplier === 2
                    ? 'ダブル役満'
                    : '役満'
                  : `${yaku.han}翻`}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* 採用された面子分解 */}
      <div className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-emerald-100">
              採用された手牌構成（高点法）
            </h3>
          </div>
          {parsedHand.form === 'standard' && (
            <span className="rounded-md bg-emerald-950/90 border border-emerald-700/60 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              {WAIT_LABELS[parsedHand.waitType]}
            </span>
          )}
          {parsedHand.form === 'chitoitsu' && (
            <span className="rounded-md bg-emerald-950/90 border border-emerald-700/60 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              七対子形
            </span>
          )}
          {parsedHand.form === 'kokushi' && (
            <span className="rounded-md bg-amber-400/20 border border-amber-400/50 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              {parsedHand.isThirteenWait ? '十三面待ち' : '国士無双形'}
            </span>
          )}
        </div>

        <ParsedHandVisual parsedHand={parsedHand} />
      </div>

      {/* 符の内訳 */}
      {!result.isYakuman && fuBreakdown.length > 0 && (
        <div className="rounded-2xl border border-emerald-700/50 bg-[#0d2b20]/90 p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-emerald-100">符の計算内訳</h3>
            <span className="text-xs font-semibold text-amber-200 tabular-nums">
              {result.rawFu !== result.fu
                ? `${result.rawFu}符 → 切り上げ ${result.fu}符`
                : `${result.fu}符`}
            </span>
          </div>
          <ul className="space-y-1.5 text-xs">
            {fuBreakdown.map((item, idx) => (
              <li
                key={`${item.label}-${idx}`}
                className="flex items-center justify-between text-stone-300"
              >
                <span>{item.label}</span>
                <span className="font-mono font-semibold text-emerald-200">
                  +{item.fu}符
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

function ParsedHandVisual({ parsedHand }: { parsedHand: ParsedHand }) {
  if (parsedHand.form === 'chitoitsu') {
    return (
      <div className="flex flex-wrap gap-2">
        {parsedHand.pairs.map((k, idx) => {
          const code = tileKindToCode(k);
          return (
            <div
              key={`${k}-${idx}`}
              className="inline-flex items-center gap-0.5 rounded-lg bg-black/25 border border-emerald-800/50 p-1"
            >
              <TileImage code={code} size="xs" />
              <TileImage code={code} size="xs" />
            </div>
          );
        })}
      </div>
    );
  }

  if (parsedHand.form === 'kokushi') {
    const yaochu = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
    return (
      <div className="flex flex-wrap gap-1">
        {yaochu.map((k) => {
          const code = tileKindToCode(k);
          return (
            <span key={k} className="inline-flex gap-0.5">
              <TileImage code={code} size="xs" />
              {k === parsedHand.pair && <TileImage code={code} size="xs" highlighted />}
            </span>
          );
        })}
      </div>
    );
  }

  const headCode = tileKindToCode(parsedHand.head);
  return (
    <div className="flex flex-wrap gap-2">
      {/* 雀頭 */}
      <div className="flex flex-col items-center rounded-lg bg-black/25 border border-emerald-800/50 px-1.5 py-1">
        <span className="text-[10px] text-emerald-300/75 mb-1">雀頭</span>
        <div className="flex gap-0.5">
          <TileImage code={headCode} size="xs" highlighted={parsedHand.winningPart === 'head'} />
          <TileImage code={headCode} size="xs" highlighted={parsedHand.winningPart === 'head'} />
        </div>
      </div>

      {/* 4面子 */}
      {parsedHand.groups.map((g, idx) => {
        const typeLabel =
          g.type === 'shuntsu'
            ? g.isOpen
              ? '明順'
              : '順子'
            : g.type === 'koutsu'
              ? g.isOpen
                ? '明刻'
                : '暗刻'
              : g.isOpen
                ? '明槓'
                : '暗槓';
        return (
          <div
            key={`${g.type}-${idx}`}
            className="flex flex-col items-center rounded-lg bg-black/25 border border-emerald-800/50 px-1.5 py-1"
          >
            <span className="text-[10px] text-emerald-300/75 mb-1">{typeLabel}</span>
            <div className="flex gap-0.5">
              {g.tiles.map((k, ti) => (
                <TileImage
                  key={`${idx}-${ti}`}
                  code={tileKindToCode(k)}
                  size="xs"
                  highlighted={parsedHand.winningPart === idx}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
