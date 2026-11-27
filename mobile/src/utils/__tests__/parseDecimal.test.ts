import { countDecimals, parseDecimal, parseGroupedInteger } from '../parseDecimal';

describe('parseDecimal', () => {
  it.each([
    ['72', 72],
    ['72.4', 72.4],
    ['72,4', 72.4],
    [' 32,5 ', 32.5],
    ['0', 0],
  ])('parses %p as %p', (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  it.each(['', '   ', '7a', '-3', '1.2.3', '1,2,3', '.5', '5.', 'abc', '1e3'])(
    'returns null for %p',
    (text) => {
      expect(parseDecimal(text)).toBeNull();
    },
  );
});

describe('countDecimals', () => {
  it.each([
    ['70', 0],
    ['70.2', 1],
    ['70,25', 2],
    [' 1.500 ', 3],
  ])('counts the decimals of %p as %p', (text, expected) => {
    expect(countDecimals(text)).toBe(expected);
  });
});

describe('parseGroupedInteger', () => {
  it('reads dots as Spanish thousands separators in groups of three digits', () => {
    expect(parseGroupedInteger('1.500')).toBe(1500);
    expect(parseGroupedInteger('10.000')).toBe(10000);
    expect(parseGroupedInteger(' 1.234.567 ')).toBe(1234567);
  });

  it('returns null for text that is not a grouped integer', () => {
    expect(parseGroupedInteger('1500')).toBeNull();
    expect(parseGroupedInteger('1.5')).toBeNull();
    expect(parseGroupedInteger('1.50')).toBeNull();
    expect(parseGroupedInteger('1,500')).toBeNull();
    expect(parseGroupedInteger('12.3456')).toBeNull();
    expect(parseGroupedInteger('1000.000')).toBeNull();
    // A leading zero group is a decimal: '0.250' L is not 250.
    expect(parseGroupedInteger('0.250')).toBeNull();
    expect(parseGroupedInteger('0.500')).toBeNull();
    expect(parseGroupedInteger('')).toBeNull();
  });
});
