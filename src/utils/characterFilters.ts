import {
  type Character,
  type FactionId,
  type RarityTier,
} from '../data/characters'

export interface CharacterFilterOptions {
  search: string
  faction: 'all' | FactionId
  rarity: 'all' | RarityTier
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function filterCharacters(
  list: Character[],
  options: CharacterFilterOptions,
): Character[] {
  const query = normalizeText(options.search)

  return list.filter((character) => {
    if (options.faction !== 'all' && character.faction !== options.faction) {
      return false
    }

    if (options.rarity !== 'all' && character.rarity.tier !== options.rarity) {
      return false
    }

    if (!query) return true

    const searchable = normalizeText(
      [
        character.name,
        character.title,
        character.role,
        character.activeAbility,
        character.passiveAbility,
        character.story,
      ].join(' '),
    )

    return searchable.includes(query)
  })
}

export function countCharactersByFaction(
  list: Character[],
): Record<FactionId, number> {
  return list.reduce<Record<FactionId, number>>(
    (acc, character) => {
      acc[character.faction] += 1
      return acc
    },
    {
      cidade: 0,
      impostores: 0,
      seita: 0,
      independentes: 0,
    },
  )
}

export function getPrestigeProgress(trophies: number, maxTrophies: number) {
  const safeTrophies = Math.min(maxTrophies, Math.max(0, Math.floor(trophies)))
  const step = 1000
  const nextMilestone =
    safeTrophies >= maxTrophies
      ? maxTrophies
      : Math.min(maxTrophies, (Math.floor(safeTrophies / step) + 1) * step)
  const previousMilestone =
    safeTrophies >= maxTrophies ? maxTrophies : Math.floor(safeTrophies / step) * step
  const percent =
    safeTrophies >= maxTrophies
      ? 100
      : Math.round(((safeTrophies - previousMilestone) / step) * 100)

  return {
    safeTrophies,
    nextMilestone,
    percent: Math.min(100, Math.max(0, percent)),
    isMax: safeTrophies >= maxTrophies,
  }
}

export function warnDuplicateCharacterIds(list: Character[]): void {
  const seen = new Set<string>()
  const duplicates = new Set<string>()

  for (const character of list) {
    if (seen.has(character.id)) {
      duplicates.add(character.id)
    } else {
      seen.add(character.id)
    }
  }

  if (duplicates.size > 0) {
    console.warn(
      '[Entre Sombras] IDs de personagens duplicados encontrados:',
      Array.from(duplicates),
    )
  }
}