import {
  INITIAL_QUICK_LOG_STATE,
  countByKind,
  createEntryIdGenerator,
  createQuickLogEntry,
  quickLogReducer,
} from '../quickLogReducer';

const FIXED_NOW = new Date('2026-11-23T10:15:00.000Z');

describe('createQuickLogEntry', () => {
  it('builds an entry with the injected id and clock', () => {
    const entry = createQuickLogEntry('weight', { weightKilograms: 72.4 }, { createId: () => 'log-1', now: () => FIXED_NOW });
    expect(entry).toEqual({
      id: 'log-1',
      kind: 'weight',
      createdAt: '2026-11-23T10:15:00.000Z',
      values: { weightKilograms: 72.4 },
    });
  });

  it('produces an ISO 8601 createdAt', () => {
    const entry = createQuickLogEntry('water', { amountMilliliters: 250 }, { createId: () => 'x', now: () => new Date() });
    expect(new Date(entry.createdAt).toISOString()).toBe(entry.createdAt);
  });
});

describe('createEntryIdGenerator', () => {
  it('generates unique ids even within the same millisecond', () => {
    const createId = createEntryIdGenerator(() => 1_000);
    const ids = Array.from({ length: 50 }, () => createId());
    expect(new Set(ids).size).toBe(50);
    ids.forEach((id) => expect(id).toMatch(/^log-1000-\d+$/));
  });
});

describe('quickLogReducer', () => {
  it('starts empty', () => {
    expect(INITIAL_QUICK_LOG_STATE.entries).toEqual([]);
  });

  it('appends an added entry without mutating the previous state', () => {
    const entry = createQuickLogEntry('water', { amountMilliliters: 250 }, { createId: () => 'a', now: () => FIXED_NOW });
    const next = quickLogReducer(INITIAL_QUICK_LOG_STATE, { type: 'entryAdded', entry });
    expect(next.entries).toEqual([entry]);
    expect(INITIAL_QUICK_LOG_STATE.entries).toEqual([]);
  });

  it('ignores an entry whose id is already stored', () => {
    const entry = createQuickLogEntry('water', { amountMilliliters: 250 }, { createId: () => 'a', now: () => FIXED_NOW });
    const once = quickLogReducer(INITIAL_QUICK_LOG_STATE, { type: 'entryAdded', entry });
    expect(quickLogReducer(once, { type: 'entryAdded', entry })).toBe(once);
  });
});

describe('countByKind', () => {
  it('counts entries per kind, with zero for kinds without entries', () => {
    const options = { createId: createEntryIdGenerator(() => 1), now: () => FIXED_NOW };
    const entries = [
      createQuickLogEntry('water', { amountMilliliters: 250 }, options),
      createQuickLogEntry('water', { amountMilliliters: 500 }, options),
      createQuickLogEntry('weight', { weightKilograms: 70 }, options),
    ];
    expect(countByKind(entries)).toEqual({ meal: 0, workout: 0, water: 2, weight: 1, activity: 0 });
  });
});
