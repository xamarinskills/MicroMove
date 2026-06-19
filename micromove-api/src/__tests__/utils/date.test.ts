import { parseRelativeDate } from '../../utils/date';

describe('parseRelativeDate', () => {
  it('should parse days correctly (e.g. 7d, 90d)', () => {
    const d1 = parseRelativeDate('7d');
    const d2 = parseRelativeDate('90d');
    
    expect(d1).toBeInstanceOf(Date);
    expect(d2).toBeInstanceOf(Date);
    expect(isNaN(d1.getTime())).toBe(false);
    expect(isNaN(d2.getTime())).toBe(false);
    
    const now = new Date();
    
    const expected1 = new Date();
    expected1.setDate(now.getDate() - 7);
    expect(d1.getFullYear()).toBe(expected1.getFullYear());
    expect(d1.getMonth()).toBe(expected1.getMonth());
    expect(d1.getDate()).toBe(expected1.getDate());
    
    const expected2 = new Date();
    expected2.setDate(now.getDate() - 90);
    expect(d2.getFullYear()).toBe(expected2.getFullYear());
    expect(d2.getMonth()).toBe(expected2.getMonth());
    expect(d2.getDate()).toBe(expected2.getDate());
  });

  it('should parse weeks correctly (e.g. 16w)', () => {
    const d = parseRelativeDate('16w');
    
    expect(d).toBeInstanceOf(Date);
    expect(isNaN(d.getTime())).toBe(false);
    
    const now = new Date();
    const expected = new Date();
    expected.setDate(now.getDate() - 16 * 7);
    
    expect(d.getFullYear()).toBe(expected.getFullYear());
    expect(d.getMonth()).toBe(expected.getMonth());
    expect(d.getDate()).toBe(expected.getDate());
  });

  it('should parse months correctly (e.g. 3m)', () => {
    const d = parseRelativeDate('3m');
    
    expect(d).toBeInstanceOf(Date);
    expect(isNaN(d.getTime())).toBe(false);
    
    const now = new Date();
    const expected = new Date();
    expected.setMonth(now.getMonth() - 3);
    
    // Check dates (excluding exact milliseconds)
    expect(d.getFullYear()).toBe(expected.getFullYear());
    expect(d.getMonth()).toBe(expected.getMonth());
    expect(d.getDate()).toBe(expected.getDate());
  });

  it('should parse standard date strings correctly', () => {
    const isoString = '2026-06-12T00:00:00.000Z';
    const d = parseRelativeDate(isoString);
    
    expect(d).toBeInstanceOf(Date);
    expect(d.toISOString()).toBe(isoString);
  });

  it('should return Invalid Date for invalid inputs', () => {
    const d1 = parseRelativeDate('');
    const d2 = parseRelativeDate('invalid');
    const d3 = parseRelativeDate('7dd');
    
    expect(isNaN(d1.getTime())).toBe(true);
    expect(isNaN(d2.getTime())).toBe(true);
    expect(isNaN(d3.getTime())).toBe(true);
  });
});
