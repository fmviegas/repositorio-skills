import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { dismissToast, getToasts, subscribeToToasts, toast } from "./toast";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
});

it("mostra os avisos em ordem, e cada um some sozinho", () => {
  const listener = vi.fn();
  const unsubscribe = subscribeToToasts(listener);
  toast("Um");
  vi.advanceTimersByTime(4000);
  toast("Dois");
  expect(getToasts().map((t) => t.text)).toEqual(["Um", "Dois"]);

  vi.advanceTimersByTime(2000);
  expect(getToasts().map((t) => t.text)).toEqual(["Dois"]);
  expect(listener).toHaveBeenCalledTimes(3);
  unsubscribe();
});

it("fecha antes da hora, uma vez só", () => {
  toast("Um");
  const [{ id }] = getToasts();
  dismissToast(id);
  const after = getToasts();
  vi.runAllTimers();

  expect(after).toEqual([]);
  expect(getToasts()).toBe(after);
});
