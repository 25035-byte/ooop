/** Vrai pour la page d'aperçu unique (`vite build --mode apercu`), où l'impression et les URL sont limitées. */
export const IS_PREVIEW = import.meta.env.MODE === 'apercu'
