import { getResponsiveMetrics } from '../src/util/responsive';
import { parseServerDateTime, parseChatDate } from '../src/util/chatHelpers';

describe('getResponsiveMetrics', () => {
  it('adapts breakpoints and widths for small, standard, and tablet screens', () => {
    const small = getResponsiveMetrics(320, 568);
    expect(small.isSmallScreen).toBe(true);
    expect(small.isCompactScreen).toBe(true);
    expect(small.isTablet).toBe(false);
    expect(small.drawerWidth).toBe(288);
    expect(small.sideNavWidth).toBe(262);
    expect(small.emailBubbleMinWidth).toBe(173);
    expect(small.messageMaxWidth).toBe('84%');

    const standard = getResponsiveMetrics(390, 844);
    expect(standard.isSmallScreen).toBe(false);
    expect(standard.isTablet).toBe(false);
    expect(standard.drawerWidth).toBe(351);
    expect(standard.emailBubbleMinWidth).toBe(211);
    expect(standard.messageMaxWidth).toBe('78%');

    const tablet = getResponsiveMetrics(1024, 768);
    expect(tablet.isTablet).toBe(true);
    expect(tablet.isLandscape).toBe(true);
    expect(tablet.drawerWidth).toBe(420);
    expect(tablet.sideNavWidth).toBe(340);
    expect(tablet.emailBubbleMinWidth).toBe(220);
    expect(tablet.messageMaxWidth).toBe('66%');
  });
});

describe('parseServerDateTime & parseChatDate', () => {
  it('interprets naive server timestamps in America/New_York (EST/EDT) as true UTC instants', () => {
    // Dec 9, 2026 02:01:00 EST (UTC-5) === 2026-12-09T07:01:00.000Z
    const winter = parseServerDateTime('2026-12-09T02:01:00');
    expect(winter).not.toBeNull();
    expect(winter.toISOString()).toBe('2026-12-09T07:01:00.000Z');

    // July 15, 2026 10:30:00 EDT (UTC-4) === 2026-07-15T14:30:00.000Z
    const summer = parseServerDateTime('2026-07-15 10:30:00');
    expect(summer).not.toBeNull();
    expect(summer.toISOString()).toBe('2026-07-15T14:30:00.000Z');
  });

  it('preserves explicit timezone offsets without double-shifting', () => {
    const utcExplicit = parseServerDateTime('2026-12-09T07:01:00Z');
    expect(utcExplicit.toISOString()).toBe('2026-12-09T07:01:00.000Z');

    const offsetExplicit = parseServerDateTime('2026-12-09T12:31:00+05:30');
    expect(offsetExplicit.toISOString()).toBe('2026-12-09T07:01:00.000Z');
  });

  it('falls back to date and time strings when primary dateTime is missing', () => {
    const parsed = parseServerDateTime('', '2026-12-09', '02:01 AM');
    expect(parsed).not.toBeNull();
    expect(parsed.toISOString()).toBe('2026-12-09T07:01:00.000Z');
  });

  it('returns null for empty/invalid input on parseServerDateTime and fallback Date on parseChatDate', () => {
    expect(parseServerDateTime('')).toBeNull();
    expect(parseServerDateTime('not-a-date')).toBeNull();
    expect(parseChatDate('')).toBeInstanceOf(Date);
  });
});
