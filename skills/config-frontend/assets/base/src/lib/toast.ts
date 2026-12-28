export interface Toast {
  id: number;
  text: string;
}

const DURATION_MS = 6000;

let toasts: readonly Toast[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

function change(next: readonly Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

/**
 * Um aviso rápido de que algo deu certo, que some sozinho e continua na tela seguinte:
 * `toast("Produto criado.")`. Um erro não vai aqui, porque sumiria antes de ser lido: use o
 * `error` do campo ou o `Alert`.
 */
export function toast(text: string): void {
  lastId += 1;
  const id = lastId;
  change([...toasts, { id, text }]);
  setTimeout(() => dismissToast(id), DURATION_MS);
}

export function dismissToast(id: number): void {
  if (toasts.some((t) => t.id === id)) {
    change(toasts.filter((t) => t.id !== id));
  }
}

export const getToasts = () => toasts;

export function subscribeToToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
