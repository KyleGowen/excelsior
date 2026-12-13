import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { StatIconBadge } from '../components/StatIconBadge/StatIconBadge';
import { STAT_ICON_LABELS, type StatIconType } from '../lib/icons/statIconTypes';

const meta = {
  title: 'Cards/Stat Icon Badge',
  component: StatIconBadge,
  args: { type: 'energy', value: 8 },
} satisfies Meta<typeof StatIconBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Energy: Story = {};
export const Combat: Story = { args: { type: 'combat', value: 5 } };
export const BruteForce: Story = { args: { type: 'brute_force', value: 7 } };
export const Intelligence: Story = { args: { type: 'intelligence', value: 6 } };
export const Threat: Story = { args: { type: 'threat_level', value: 19 } };

export const ValueAlignment: Story = {
  render: () => (
    <table style={{ borderSpacing: '12px 8px', textAlign: 'center' }}>
      <thead>
        <tr>
          <th scope="col">Size and value</th>
          {Object.values(STAT_ICON_LABELS).map((label) => <th key={label} scope="col">{label}</th>)}
        </tr>
      </thead>
      <tbody>
        {(['sm', 'md', 'lg'] as const).flatMap((size) => (
          [0, 1, 8, 10, 72, 100, '74/76'].map((value) => (
            <tr key={`${size}-${value}`}>
              <th scope="row">{size} · {value}</th>
              {(Object.keys(STAT_ICON_LABELS) as StatIconType[]).map((type) => (
                <td key={type}><StatIconBadge type={type} value={value} size={size} /></td>
              ))}
            </tr>
          ))
        ))}
      </tbody>
    </table>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const overlays = canvasElement.querySelectorAll<HTMLCanvasElement>('.stat-icon-badge__value');
    await expect(overlays).toHaveLength(105);

    for (const overlay of overlays) {
      const { width, height } = overlay;
      const pixels = overlay.getContext('2d')!.getImageData(0, 0, width, height).data;
      let left = width;
      let right = -1;
      let top = height;
      let bottom = -1;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (pixels[(y * width + x) * 4 + 3]! < 128) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }

      const label = overlay.parentElement?.getAttribute('aria-label') ?? '';
      await expect(right, `${label} has visible ink`).toBeGreaterThanOrEqual(left);
      await expect(Math.abs((left + right + 1) / 2 - width / 2), `${label} horizontal center`).toBeLessThanOrEqual(2);
      await expect(Math.abs((top + bottom + 1) / 2 - height / 2), `${label} vertical center`).toBeLessThanOrEqual(2);
    }
  },
};
