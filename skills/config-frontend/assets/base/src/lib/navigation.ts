import { LayoutDashboard, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Só aparece para quem tem este perfil. Esconder não protege: quem recusa é a API. */
  role?: string;
}

export interface NavSection {
  /** Título acima dos itens. Sem ele, os itens aparecem soltos. */
  label?: string;
  items: NavItem[];
}

/** O menu lateral. Ao criar uma tela em `src/app/(app)`, acrescente-a aqui. */
export const NAVIGATION: NavSection[] = [
  { items: [{ label: "Painel", href: "/painel", icon: LayoutDashboard }] },
];

/** O menu de quem tem este perfil. Uma seção sem nenhum item some. */
export function visibleSections(
  sections: readonly NavSection[],
  role?: string,
): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.role || item.role === role),
    }))
    .filter((section) => section.items.length > 0);
}

/**
 * O endereço do item a destacar: o que combina com mais partes do caminho.
 * Em `/produtos/novo`, vence `/produtos/novo`, se estiver no menu, e não `/produtos`.
 */
export function activeHref(
  pathname: string,
  sections: readonly NavSection[],
): string | undefined {
  return sections
    .flatMap((section) => section.items.map((item) => item.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
