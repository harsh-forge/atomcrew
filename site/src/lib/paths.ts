/** Site-internal links: every href must carry the base path GitHub Pages serves the site under. */
export function withBase(path: string): string {
  if (/^[a-z]+:/i.test(path) || path.startsWith('#')) return path
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}/${path.replace(/^\//, '')}`
}
