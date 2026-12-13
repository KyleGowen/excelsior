import { useLayoutEffect, useRef } from 'react';
import { useImageAssets } from '../../lib/images/useImageAssets';
import {
  STAT_ICON_PATHS,
  buildStatIconBadgeLabel,
  type StatIconType,
} from '../../lib/icons/statIconTypes';

export { buildStatIconBadgeLabel } from '../../lib/icons/statIconTypes';

export interface StatIconBadgeProps {
  type: StatIconType;
  value: number | string;
  size?: 'sm' | 'md' | 'lg';
  title?: string;
  className?: string;
}

const BADGE_PX: Record<NonNullable<StatIconBadgeProps['size']>, number> = {
  sm: 18,
  md: 32,
  lg: 40,
};

const VALUE_CANVAS_PX = 96;
const MAX_VALUE_INK_PX = VALUE_CANVAS_PX * 0.9;

export function StatIconBadge({
  type,
  value,
  size = 'md',
  title,
  className,
}: StatIconBadgeProps) {
  const { assetUrl } = useImageAssets();
  const displayValue = String(value);
  const defaultLabel = buildStatIconBadgeLabel(type, value);
  const ariaLabel = title ?? defaultLabel;
  const tooltip = title ?? defaultLabel;
  const valueCanvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = valueCanvas.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const font = `800 ${VALUE_CANVAS_PX}px ${getComputedStyle(canvas).fontFamily}`;
    const center = VALUE_CANVAS_PX / 2;

    function drawValue(ctx: CanvasRenderingContext2D) {
      ctx.resetTransform();
      ctx.clearRect(0, 0, VALUE_CANVAS_PX, VALUE_CANVAS_PX);
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Center the painted glyphs, including uneven side bearings and descenders.
      const {
        actualBoundingBoxLeft: left,
        actualBoundingBoxRight: right,
        actualBoundingBoxAscent: ascent,
        actualBoundingBoxDescent: descent,
      } = ctx.measureText(displayValue);
      const scaleX = Math.min(displayValue.length > 1 ? 0.7 : 1, MAX_VALUE_INK_PX / Math.max(1, left + right));
      const scaleY = Math.min(0.9, MAX_VALUE_INK_PX / Math.max(1, ascent + descent));
      ctx.setTransform(scaleX, 0, 0, scaleY, center, center);
      ctx.fillText(displayValue, (left - right) / 2, (ascent - descent) / 2);
    }

    drawValue(context);
    if (document.fonts.check(font, displayValue)) return;

    // Redraw with the bundled font if the first paint used a fallback.
    let active = true;
    void document.fonts.load(font, displayValue).then(() => {
      if (active) drawValue(context);
    }, () => {});
    return () => { active = false; };
  }, [displayValue]);

  return (
    <span
      className={['stat-icon-badge', `stat-icon-badge--${size}`, className].filter(Boolean).join(' ')}
      data-stat-type={type}
      aria-label={ariaLabel}
      title={tooltip}
    >
      <img
        src={assetUrl(STAT_ICON_PATHS[type])}
        alt=""
        className="stat-icon-badge__icon"
        width={BADGE_PX[size]}
        height={BADGE_PX[size]}
      />
      <canvas
        ref={valueCanvas}
        className="stat-icon-badge__value"
        aria-hidden="true"
        width={VALUE_CANVAS_PX}
        height={VALUE_CANVAS_PX}
      >
        {displayValue}
      </canvas>
    </span>
  );
}
