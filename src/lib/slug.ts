export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Prefers the bare first name (`/graduate/mahmoud`), falls back to the full
 * name, then numeric suffixes. `taken` is mutated so callers can loop safely.
 */
export function uniqueSlug(fullName: string, taken: Set<string>): string {
  const first = slugify(fullName.split(/\s+/)[0] ?? fullName)
  const full = slugify(fullName)

  for (const candidate of [first, full]) {
    if (candidate && !taken.has(candidate)) {
      taken.add(candidate)
      return candidate
    }
  }

  const base = full || first || 'graduate'
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`
    if (!taken.has(candidate)) {
      taken.add(candidate)
      return candidate
    }
  }
}
