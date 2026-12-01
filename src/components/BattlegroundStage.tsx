import { usePreferences } from '../context/PreferencesContext';
import type { AliPillar } from '../types/portfolio';

export interface BattlegroundStageProps {
  pillars: readonly AliPillar[];
  activeIndex: number;
  onSelectPillar: (index: number) => void;
}

const ARCHITECTURAL_STATS = [
  { id: 'nodes', value: '29', label: { en: 'Linux VMs', vi: 'Máy chủ Linux' } },
  { id: 'sla', value: '99.9%', label: { en: 'Prod SLA', vi: 'Cam kết SLA' } },
  { id: 'rca', value: '-95%', label: { en: 'AI RCA MTTR', vi: 'Giảm MTTR AI' } },
] as const;

export function BattlegroundStage({
  pillars,
  activeIndex,
  onSelectPillar,
}: BattlegroundStageProps) {
  const { t, pick } = usePreferences();

  return (
    <div className="border-t border-white/14 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#94A3B8] uppercase">
          {t.battleground.stageTitle}
        </span>

        {/* Interactive 01 / 02 / 03 pillar index selector */}
        <div
          role="group"
          aria-label={t.battleground.stageTitle}
          className="flex items-center gap-1.5"
        >
          {pillars.map((pillar, index) => {
            const isSelected = index === activeIndex;
            const pillarTitle = pick(pillar.title);
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => onSelectPillar(index)}
                aria-current={isSelected ? 'step' : undefined}
                aria-label={`${t.battleground.stepPrefix} ${pillar.index}: ${pillarTitle}`}
                className={`inline-flex min-h-7 min-w-8 items-center justify-center rounded-[2px] border px-2 font-mono text-[11px] font-semibold tabular-nums transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF] ${
                  isSelected
                    ? 'border-[#2DD4BF] bg-[#0F766E]/25 text-[#F7F6F2]'
                    : 'border-white/15 bg-white/[0.03] text-[#94A3B8] hover:border-white/35 hover:text-[#F7F6F2]'
                }`}
              >
                {pillar.index}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hairline-divided verified production metrics */}
      <dl className="mt-4 grid grid-cols-3 divide-x divide-white/12 border-y border-white/12 py-3">
        {ARCHITECTURAL_STATS.map((stat, idx) => (
          <div
            key={stat.id}
            className={idx === 0 ? 'pr-3' : idx === 1 ? 'px-3' : 'pl-3'}
          >
            <dt className="font-mono text-[10px] font-medium tracking-[0.12em] text-[#94A3B8] uppercase">
              {pick(stat.label)}
            </dt>
            <dd className="font-display mt-1 text-lg font-bold tracking-tight tabular-nums text-[#F7F6F2] sm:text-xl">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default BattlegroundStage;
