/** Quantas páginas há. Uma lista vazia tem uma página. */
export function countPages(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** As páginas a mostrar: a primeira, a última e as vizinhas da atual. `null` é um intervalo. */
export function visiblePages(page: number, count: number): (number | null)[] {
  const pages = [1, page - 1, page, page + 1, count]
    .filter((p) => p >= 1 && p <= count)
    .sort((a, b) => a - b);
  const result: (number | null)[] = [];
  let last = 0;
  for (const p of pages) {
    if (p === last) continue;
    // Um intervalo de uma página só ocupa o mesmo espaço que ela.
    if (p - last === 2) result.push(last + 1);
    else if (p - last > 2) result.push(null);
    result.push(p);
    last = p;
  }
  return result;
}
