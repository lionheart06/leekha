import { describe, expect, test } from 'vitest';
import { assignRest, emptyEntries, isValidPoints, poolStatus, poolWarning, setPoints } from './round';

const players = ['a', 'b', 'c', 'd'].map((id, order) => ({ id, name: id, order }));
const points = (entries: { points: number }[]) => entries.map((e) => e.points);
const enter = (...values: number[]) =>
  values.reduce((entries, v, i) => setPoints(entries, players[i]!.id, v, 36), emptyEntries(players));

describe('points', () => {
  test.each([0, 13, 36, 40])('accepts %s', (n) => expect(isValidPoints(n)).toBe(true));
  test.each([-1, 1.5, NaN, Infinity])('rejects %s', (n) => {
    expect(isValidPoints(n)).toBe(false);
    expect(() => setPoints(emptyEntries(players), 'a', n, 36)).toThrow(RangeError);
  });
});

describe('Rest', () => {
  test('takes what is left of the pool', () => {
    expect(points(assignRest(enter(13, 10, 5), 'd', 36))).toEqual([13, 10, 5, 8]);
  });

  test('never goes below zero', () => {
    expect(points(assignRest(enter(30, 10), 'c', 36))).toEqual([30, 10, 0, 0]);
  });

  test('moves to the latest player chosen', () => {
    const entries = assignRest(assignRest(enter(13, 10), 'c', 36), 'd', 36);
    expect(points(entries)).toEqual([13, 10, 0, 13]);
    expect(entries.map((e) => e.isRemainderAssigned)).toEqual([false, false, false, true]);
  });

  test('recalculates when another score changes', () => {
    const entries = setPoints(assignRest(enter(13, 10), 'd', 36), 'c', 4, 36);
    expect(points(entries)).toEqual([13, 10, 4, 9]);
  });

  test('is released by typing into its holder', () => {
    let entries = setPoints(assignRest(enter(13), 'd', 36), 'd', 2, 36);
    entries = setPoints(entries, 'b', 5, 36);
    expect(points(entries)).toEqual([13, 5, 0, 2]);
    expect(entries.some((e) => e.isRemainderAssigned)).toBe(false);
  });
});

describe('pool', () => {
  test('is balanced at 36', () => {
    expect(poolStatus(enter(13, 10, 13), 36)).toEqual({ allocated: 36, remaining: 0, isBalanced: true });
    expect(poolWarning(enter(13, 10, 13), 36)).toBeNull();
  });

  test('warns when short', () => {
    expect(poolWarning(enter(13, 10, 11), 36)).toBe('Round total is 34 (2 short of 36)');
  });

  test('warns when over', () => {
    expect(poolWarning(enter(30, 10), 36)).toBe('Round total is 40 (4 over 36)');
  });
});
