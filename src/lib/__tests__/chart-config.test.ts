/**
 * Tests for chart-config utilities
 */

import {
  CHART_COLORS,
  TOOLTIP_STYLE,
  TOOLTIP_LABEL_STYLE,
  getChartColor,
  formatTooltipValue,
} from '../chart-config';
import { BRAND, BRAND_SCALE } from '@/lib/brand';

describe('chart-config', () => {
  describe('brand palette', () => {
    // The scale is the app's only link to the marketing site's palette, so pin
    // the two anchors rather than the whole ramp: 600 is the brand teal and 900
    // the brand ink. A change to either should be deliberate.
    it('anchors the scale on the marketing site colours', () => {
      expect(BRAND_SCALE[600]).toBe(BRAND.teal);
      expect(BRAND_SCALE[900]).toBe(BRAND.ink);
    });

    it('every brand colour is a valid hex code', () => {
      const hexRegex = /^#[0-9a-f]{6}$/i;
      Object.values(BRAND).forEach((c) => expect(c).toMatch(hexRegex));
      Object.values(BRAND_SCALE).forEach((c) => expect(c).toMatch(hexRegex));
    });
  });

  describe('CHART_COLORS', () => {
    it('exports brandGradient color array with 10 colors', () => {
      expect(CHART_COLORS.brandGradient).toHaveLength(10);
      expect(CHART_COLORS.brandGradient[0]).toBe(BRAND_SCALE[900]);
    });

    it('exports brandGradientReverse color array with 10 colors', () => {
      expect(CHART_COLORS.brandGradientReverse).toHaveLength(10);
      expect(CHART_COLORS.brandGradientReverse[0]).toBe(BRAND_SCALE[50]);
    });

    it('exports multiModel color array with 8 colors', () => {
      expect(CHART_COLORS.multiModel).toHaveLength(8);
      expect(CHART_COLORS.multiModel[0]).toBe(BRAND.ink);
      expect(CHART_COLORS.multiModel[2]).toBe(BRAND.amber);
    });

    it('all colors are valid hex codes', () => {
      const hexRegex = /^#[0-9a-f]{6}$/i;

      CHART_COLORS.brandGradient.forEach((color) => {
        expect(color).toMatch(hexRegex);
      });

      CHART_COLORS.multiModel.forEach((color) => {
        expect(color).toMatch(hexRegex);
      });
    });
  });

  describe('getChartColor', () => {
    it('returns correct color for valid index', () => {
      const result = getChartColor(CHART_COLORS.brandGradient, 0);
      expect(result).toBe(BRAND_SCALE[900]);
    });

    it('returns correct color for middle index', () => {
      const result = getChartColor(CHART_COLORS.brandGradient, 4);
      expect(result).toBe(BRAND_SCALE[500]);
    });

    it('cycles through colors when index exceeds array length', () => {
      // brandGradient has 10 colors, index 10 should wrap to index 0
      const result = getChartColor(CHART_COLORS.brandGradient, 10);
      expect(result).toBe(CHART_COLORS.brandGradient[0]);
    });

    it('cycles correctly for large index', () => {
      // Index 24 with 10 colors = index 4
      const result = getChartColor(CHART_COLORS.brandGradient, 24);
      expect(result).toBe(CHART_COLORS.brandGradient[4]);
    });

    it('works with multiModel palette', () => {
      const result = getChartColor(CHART_COLORS.multiModel, 2);
      expect(result).toBe(BRAND.amber);
    });
  });

  describe('formatTooltipValue', () => {
    it('formats number with default 4 decimal places', () => {
      const result = formatTooltipValue(0.123456789);
      expect(result).toBe('0.1235');
    });

    it('formats number with custom decimal places', () => {
      const result = formatTooltipValue(0.123456789, 2);
      expect(result).toBe('0.12');
    });

    it('formats whole numbers correctly', () => {
      const result = formatTooltipValue(42);
      expect(result).toBe('42.0000');
    });

    it('handles zero', () => {
      const result = formatTooltipValue(0);
      expect(result).toBe('0.0000');
    });

    it('handles negative numbers', () => {
      const result = formatTooltipValue(-1.5, 2);
      expect(result).toBe('-1.50');
    });

    // Recharts hands a formatter `ValueType | undefined`, so these are shapes
    // this can genuinely receive. Before it accepted them, `.toFixed()` on a
    // string threw and took the chart's tooltip down with it.
    it('formats a numeric string', () => {
      expect(formatTooltipValue('0.5', 2)).toBe('0.50');
    });

    it('falls back for a non-numeric string', () => {
      expect(formatTooltipValue('n/a')).toBe('\u2014');
    });

    it('falls back for undefined', () => {
      expect(formatTooltipValue(undefined)).toBe('\u2014');
    });

    it('falls back for an array of values', () => {
      expect(formatTooltipValue([1, 2])).toBe('\u2014');
    });
  });

  describe('TOOLTIP_STYLE', () => {
    it('has expected backgroundColor', () => {
      expect(TOOLTIP_STYLE.backgroundColor).toBe('var(--surface)');
    });

    it('has expected border', () => {
      expect(TOOLTIP_STYLE.border).toBe('1px solid var(--color-gray-200)');
    });

    it('has expected borderRadius', () => {
      expect(TOOLTIP_STYLE.borderRadius).toBe('0.375rem');
    });
  });

  describe('TOOLTIP_LABEL_STYLE', () => {
    it('has expected color', () => {
      expect(TOOLTIP_LABEL_STYLE.color).toBe('var(--color-gray-700)');
    });
  });
});
