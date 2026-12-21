import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Text,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CatalogType } from '../../lib/api/types';
import type { CountEntry } from '../../lib/tournaments/types';
import type { DashboardTileVariant } from '../dashboard';
import { barMaxRowsForVariant, isDashboardRailVariant } from '../dashboard/dashboardTileVariants';
import { barColorAt, CHART_THEME } from './chartTheme';
import './TournamentCharts.css';

export interface BarChartDatum {
  name: string;
  count: number;
  catalogType: CatalogType;
  clickable: boolean;
}

interface TournamentBarChartProps {
  data: CountEntry[];
  limit?: number;
  compact?: boolean;
  /** Fill parent art zone (deck-tile proportions); truncates to maxRows. */
  fillContainer?: boolean;
  maxRows?: number;
  onSegmentClick?: (entry: CountEntry) => void;
  isClickable?: (entry: CountEntry) => boolean;
  /** Optional extra tooltip lines (e.g. homebase top8). */
  tooltipExtra?: (entry: CountEntry) => string[] | undefined;
  tileVariant?: DashboardTileVariant;
}

const COUNT_BAR_GAP = 6;
const NAME_COUNT_GAP = 9;

export function TournamentBarChart({
  data,
  limit,
  compact: _compactOverride = false,
  fillContainer = false,
  maxRows,
  onSegmentClick,
  isClickable,
  tooltipExtra,
  tileVariant = 'rail',
}: TournamentBarChartProps) {
  const compact = _compactOverride || isDashboardRailVariant(tileVariant);
  const effectiveMaxRows = maxRows ?? barMaxRowsForVariant(tileVariant, !isDashboardRailVariant(tileVariant));
  const capped = limit ? data.slice(0, limit) : data;
  const slice = fillContainer ? capped.slice(0, effectiveMaxRows) : capped;
  const chartData: BarChartDatum[] = slice.map((entry) => ({
    name: entry.name,
    count: entry.count,
    catalogType: entry.catalogType,
    clickable: isClickable ? isClickable(entry) : true,
  }));

  const height = fillContainer
    ? '100%'
    : compact
      ? Math.max(140, slice.length * 28 + 16)
      : Math.max(200, slice.length * 32 + 24);

  const nameWidth = fillContainer ? 88 : compact ? 72 : 96;
  const tickFontSize = fillContainer ? 10 : CHART_THEME.axisTickFontSize;
  const countDigits = Math.max(1, ...chartData.map(({ count }) => String(count).length));
  const countGutter = COUNT_BAR_GAP + NAME_COUNT_GAP + countDigits * 7;

  return (
    <div
      className={[
        'tournament-bar-chart',
        compact ? 'tournament-bar-chart--compact' : '',
        fillContainer ? 'tournament-bar-chart--fill' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={fillContainer ? { top: 2, right: 6, left: 0, bottom: 2 } : { top: 4, right: 8, left: 4, bottom: 4 }}
        >
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="name"
            width={nameWidth + countGutter}
            tickMargin={countGutter}
            tickSize={0}
            interval={0}
            tick={({ x, y, payload }) => (
              <Text
                className="tournament-bar-chart__name"
                x={x}
                y={y}
                width={nameWidth - 6}
                maxLines={2}
                lineHeight="1.1em"
                textAnchor="end"
                verticalAnchor="middle"
                fill={CHART_THEME.axisTick}
                style={{ fontSize: `${tickFontSize}px`, fontFamily: 'var(--font-sans)' }}
              >
                {String(payload.value)}
              </Text>
            )}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: 'rgba(0, 200, 232, 0.08)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.[0]) return null;
              const row = payload[0].payload as BarChartDatum;
              const entry = data.find((d) => d.name === row.name);
              const extras = entry && tooltipExtra ? tooltipExtra(entry) : undefined;
              return (
                <div className="tournament-chart-tooltip">
                  <strong>{row.name}</strong>
                  <span>{row.count}</span>
                  {extras?.map((line) => (
                    <span key={line} className="tournament-chart-tooltip__extra">{line}</span>
                  ))}
                </div>
              );
            }}
          />
          <Bar
            dataKey="count"
            radius={[0, 4, 4, 0]}
            minPointSize={3}
            maxBarSize={fillContainer ? 18 : undefined}
            isAnimationActive={false}
            onClick={(barData) => {
              const payload = barData as { payload?: BarChartDatum };
              const row = payload.payload;
              if (!row?.clickable || !onSegmentClick) return;
              const entry = data.find((d) => d.name === row.name);
              if (entry) onSegmentClick(entry);
            }}
          >
            {chartData.map((row, i) => (
              <Cell
                key={row.name}
                fill={barColorAt(i)}
                className={row.clickable ? 'tournament-bar-chart__cell--clickable' : 'tournament-bar-chart__cell--muted'}
              />
            ))}
            <LabelList
              dataKey="count"
              content={({ value, viewBox }) => {
                if (typeof value !== 'number' || !viewBox || !('height' in viewBox)) return <></>;

                return (
                  <text
                    className="tournament-bar-chart__count"
                    x={(viewBox.x ?? 0) - COUNT_BAR_GAP}
                    y={(viewBox.y ?? 0) + (viewBox.height ?? 0) / 2}
                    textAnchor="end"
                    dominantBaseline="central"
                  >
                    {value}
                  </text>
                );
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
