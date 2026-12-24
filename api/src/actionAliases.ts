/** Retired transaction ids that may still exist in saved drafts/requests.
 *  `translate-official` was a duplicate of `translate-legal` (same slots, same
 *  price) and was removed from the catalogue; old drafts carrying it must keep
 *  working instead of being stranded or deleted. Resolve the alias at lookup
 *  time only — stored draft data is never rewritten or dropped. */
const ALIASES: Record<string, string> = {
  'legal-translation-individuals:translate-official': 'translate-legal',
}
export function canonicalActionId(serviceId: string, actionId: unknown): unknown {
  return typeof actionId === 'string' ? (ALIASES[serviceId + ':' + actionId] ?? actionId) : actionId
}
