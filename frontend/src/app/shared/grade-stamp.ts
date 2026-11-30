/** The field chart stamps a grade in one of three inks: pass, mid, fail. */
export function stampClass(grade: string): string {
  if (grade.startsWith('A')) return 'stamp--pass';
  return grade.startsWith('B') ? 'stamp--mid' : 'stamp--fail';
}

/** Full = pass, partial = mid, zero = fail, for weight bars and tags. */
export function statusClass(status: string): string {
  if (status === 'full') return 'pass';
  return status === 'partial' ? 'mid' : 'fail';
}

/** A header name as a title: `strict-transport-security` → `Strict Transport Security`. */
export function formatHeaderName(name: string): string {
  return name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
