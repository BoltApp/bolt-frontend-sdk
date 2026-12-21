import type { BoltConfig } from '../../config'

type FamiliarCard = { image: string; title: string; subtitle: string }

type FamiliarSelection = {
  original: FamiliarCard
  variants: Record<string, FamiliarCard>
  permitted: boolean
  decision?: { appId: string; variant: string; expiresAtMs: number }
}

export interface FamiliarNamespace {
  select(selection: FamiliarSelection): FamiliarCard
}

export function createFamiliarNamespace(
  getConfig: () => BoltConfig
): FamiliarNamespace {
  return {
    // Display only. A page selection is never evidence for billing or access.
    select({
      original,
      variants,
      permitted,
      decision,
    }: FamiliarSelection): FamiliarCard {
      if (permitted !== true || !decision) return original
      const { appId, variant, expiresAtMs } = decision
      if (
        appId !== getConfig().appId ||
        !Number.isFinite(expiresAtMs) ||
        expiresAtMs <= Date.now() ||
        typeof variant !== 'string' ||
        !Object.prototype.hasOwnProperty.call(variants, variant)
      )
        return original
      return variants[variant] ?? original
    },
  }
}
