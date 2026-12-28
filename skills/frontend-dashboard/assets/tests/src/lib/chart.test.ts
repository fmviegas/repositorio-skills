import { describe, expect, it } from "vitest";
import {
  axisTicks,
  formatMonth,
  formatNumber,
  formatShare,
  formatShortMonth,
} from "./chart";

describe("axisTicks", () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [7, [0, 2, 4, 6, 8]],
    [97, [0, 50, 100]],
    [130, [0, 50, 100, 150]],
  ])("para %i, usa %j", (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });

  it("sempre começa no zero, cobre o maior valor e usa inteiros", () => {
    for (let max = 1; max < 5000; max += 7) {
      const ticks = axisTicks(max);
      expect(ticks[0]).toBe(0);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(ticks.every(Number.isInteger)).toBe(true);
    }
  });
});

describe("textos", () => {
  it("escreve números e partes como no Brasil", () => {
    expect(formatNumber(12345)).toBe("12.345");
    expect(formatShare(1, 8)).toBe("12,5%");
    expect(formatShare(0, 0)).toBe("0%");
  });

  it("escreve o mês sem trocar de mês por causa do fuso", () => {
    expect(formatShortMonth("2026-01")).toBe("jan");
    expect(formatMonth("2026-01")).toBe("janeiro de 2026");
  });
});
