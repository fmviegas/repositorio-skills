import { LayoutDashboard as icon } from "lucide-react";
import { describe, expect, it } from "vitest";
import { activeHref } from "./navigation";

const sections = [
  { items: [{ label: "Painel", href: "/painel", icon }] },
  {
    label: "Catálogo",
    items: [
      { label: "Produtos", href: "/produtos", icon },
      { label: "Novo produto", href: "/produtos/novo", icon },
    ],
  },
];

describe("activeHref", () => {
  it.each([
    ["/painel", "/painel"],
    ["/produtos/123", "/produtos"],
    ["/produtos/novo", "/produtos/novo"],
    ["/produtos-antigos", undefined],
    ["/", undefined],
  ])("em %s, destaca %s", (pathname, expected) => {
    expect(activeHref(pathname, sections)).toBe(expected);
  });
});
