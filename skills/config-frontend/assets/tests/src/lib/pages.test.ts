import { describe, expect, it } from "vitest";
import { countPages, visiblePages } from "./pages";

describe("countPages", () => {
  it.each([
    [0, 10, 1],
    [10, 10, 1],
    [11, 10, 2],
  ])("%i itens de %i em %i: %i", (total, size, expected) => {
    expect(countPages(total, size)).toBe(expected);
  });
});

describe("visiblePages", () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [1, 9, [1, 2, null, 9]],
    [3, 9, [1, 2, 3, 4, null, 9]],
    [4, 9, [1, 2, 3, 4, 5, null, 9]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [9, 9, [1, null, 8, 9]],
  ])("na página %i de %i", (page, count, expected) => {
    expect(visiblePages(page, count)).toEqual(expected);
  });
});
