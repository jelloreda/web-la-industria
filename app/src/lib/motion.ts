/** El usuario ha pedido "reducir movimiento" en su móvil u ordenador. */
export function sinMovimiento() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
