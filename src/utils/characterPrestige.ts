import { characters } from '../data/characters'
import type { UserAccountState } from '../Pages/Settings/Settings'
import { isDeveloperAccount } from './levelSystem'

export const MAX_CHARACTER_TROPHIES = 3000
export const EXCLUSIVE_ACCOUNT_TROPHIES = 5000

export type PrestigeRank = 0 | 1 | 2 | 3

export type CharacterTrophiesMap = Record<string, number>

export interface PrestigeBadgeInfo {
  rank: PrestigeRank
  label: string
  shortLabel: string
  icon: string
  className: string
  nextThreshold: number | null
}

export function getPrestigeRank(trophies: number): PrestigeRank {
  const safe = Math.max(0, Math.floor(trophies))
  if (safe >= MAX_CHARACTER_TROPHIES) return 3
  if (safe >= 2000) return 2
  if (safe >= 1000) return 1
  return 0
}

export function getPrestigeBadge(trophies: number): PrestigeBadgeInfo {
  const rank = getPrestigeRank(trophies)

  if (rank === 3) {
    return {
      rank: 3,
      label: 'Prestígio III · Máximo',
      shortLabel: 'Prestígio III',
      icon: '🏆',
      className:
        'border-amber-400/80 bg-gradient-to-r from-amber-950/90 via-red-950/80 to-amber-950/90 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.25)]',
      nextThreshold: null,
    }
  }

  if (rank === 2) {
    return {
      rank: 2,
      label: 'Prestígio II',
      shortLabel: 'Prestígio II',
      icon: '⚡',
      className: 'border-purple-400/75 bg-purple-950/60 text-purple-200',
      nextThreshold: MAX_CHARACTER_TROPHIES,
    }
  }

  if (rank === 1) {
    return {
      rank: 1,
      label: 'Prestígio I',
      shortLabel: 'Prestígio I',
      icon: '✦',
      className: 'border-red-500/75 bg-red-950/60 text-red-200',
      nextThreshold: 2000,
    }
  }

  return {
    rank: 0,
    label: 'Sem Prestígio',
    shortLabel: 'Em progresso',
    icon: '◈',
    className: 'border-neutral-700 bg-neutral-900/80 text-neutral-400',
    nextThreshold: 1000,
  }
}

export function applyCreatorMaxPrestige(
  trophiesMap: CharacterTrophiesMap,
  account: Pick<UserAccountState, 'contactLabel' | 'username'>,
): CharacterTrophiesMap {
  const isExclusive = isDeveloperAccount(account)
  const next: CharacterTrophiesMap = {}

  for (const char of characters) {
    const current = Number(trophiesMap[char.id] ?? 0)
    if (isExclusive) {
      next[char.id] = EXCLUSIVE_ACCOUNT_TROPHIES
      continue
    }

    const clamped = Math.min(MAX_CHARACTER_TROPHIES, Math.max(0, current))
    next[char.id] = clamped
  }

  return next
}

export function addTrophiesToCharacter(
  trophiesMap: CharacterTrophiesMap,
  characterId: string,
  amount: number,
  isCreator: boolean,
): CharacterTrophiesMap {
  if (isCreator) {
    return {
      ...trophiesMap,
      [characterId]: EXCLUSIVE_ACCOUNT_TROPHIES,
    }
  }

  const current = Number(trophiesMap[characterId] ?? 0)
  const updated = Math.min(
    MAX_CHARACTER_TROPHIES,
    Math.max(0, current + Math.max(0, amount)),
  )

  return {
    ...trophiesMap,
    [characterId]: updated,
  }
}