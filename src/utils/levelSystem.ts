import type { UserAccountState } from '../Pages/Settings/Settings'

export const MAX_PLAYER_LEVEL = 150
export const DEVELOPER_LEVEL = 150
export const DEVELOPER_EMAIL = 'brunobdslima@gmail.com'
export const ADMIN_EMAIL = '11gamerconta1@gmail.com'

export type AccountRole = 'creator' | 'admin' | 'player'

export interface RankBadgeInfo {
  label: string
  tier: 'bronze' | 'prata' | 'ouro' | 'diamante' | 'pro' | 'criador' | 'admin'
  className: string
  icon: string
}

export function getAccountRole(
  account: Pick<UserAccountState, 'contactLabel' | 'username'>,
): AccountRole {
  const email = account.contactLabel.trim().toLowerCase()
  if (email === DEVELOPER_EMAIL.toLowerCase()) return 'creator'
  if (email === ADMIN_EMAIL.toLowerCase()) return 'admin'
  return 'player'
}

export function isDeveloperAccount(
  account: Pick<UserAccountState, 'contactLabel' | 'username'>,
): boolean {
  const role = getAccountRole(account)
  return role === 'creator' || role === 'admin'
}

export function getExclusiveBio(
  account: Pick<UserAccountState, 'contactLabel' | 'username'>,
): string | null {
  if (!isDeveloperAccount(account)) return null
  return 'Fiel torcedor do Corinthians pra vida toda — Vai, Corinthians!'
}

/**
 * XP necessário para sair do `level` atual e ir para `level + 1`.
 */
export function getXpRequiredForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level))
  if (safeLevel >= MAX_PLAYER_LEVEL) return 0
  if (safeLevel <= 45) {
    return 100 + (safeLevel - 1) * 45
  }
  return 100 + (45 - 1) * 45
}

/**
 * Calcula o novo nível e XP restante ao ganhar `xpGain` pontos de XP.
 */
export function applyXpGain(
  currentLevel: number,
  currentXp: number,
  xpGain: number,
): { level: number; xp: number } {
  let level = Math.min(MAX_PLAYER_LEVEL, Math.max(1, currentLevel))
  let xp = Math.max(0, currentXp) + Math.max(0, xpGain)

  if (level >= MAX_PLAYER_LEVEL) {
    return { level: MAX_PLAYER_LEVEL, xp: 0 }
  }

  while (level < MAX_PLAYER_LEVEL) {
    const needed = getXpRequiredForNextLevel(level)
    if (xp < needed) break
    xp -= needed
    level += 1
  }

  if (level >= MAX_PLAYER_LEVEL) {
    return { level: MAX_PLAYER_LEVEL, xp: 0 }
  }

  return { level, xp }
}

/**
 * Retorna a medalha correspondente ao nível ou cargo da conta.
 */
export function getLevelBadge(
  level: number,
  isDev = false,
  role: AccountRole = isDev ? 'creator' : 'player',
): RankBadgeInfo {
  if (role === 'admin') {
    return {
      label: 'ADM',
      tier: 'admin',
      icon: '🛡️',
      className:
        'border-red-400/80 bg-gradient-to-r from-red-950/85 via-rose-950/85 to-red-950/85 text-red-200 shadow-[0_0_15px_rgba(248,113,113,0.28)]',
    }
  }

  if (role === 'creator') {
    return {
      label: 'Creator · Dev',
      tier: 'criador',
      icon: '👑',
      className:
        'border-amber-400/80 bg-gradient-to-r from-amber-950/80 via-red-950/80 to-amber-950/80 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.25)]',
    }
  }

  if (isDev) {
    return {
      label: 'PRO · EXCLUSIVO',
      tier: 'pro',
      icon: '✦',
      className:
        'border-fuchsia-400/85 bg-gradient-to-r from-fuchsia-950/90 via-amber-950/80 to-rose-950/90 text-fuchsia-200 shadow-[0_0_18px_rgba(232,121,249,0.35)]',
    }
  }

  if (level >= 46) {
    return {
      label: 'PRO',
      tier: 'pro',
      icon: '🔥',
      className:
        'border-red-500/80 bg-red-950/60 text-red-300 shadow-[0_0_12px_rgba(239,68,68,0.25)]',
    }
  }

  if (level >= 36) {
    return {
      label: 'Diamante',
      tier: 'diamante',
      icon: '💎',
      className: 'border-cyan-400/70 bg-cyan-950/50 text-cyan-300',
    }
  }

  if (level >= 26) {
    return {
      label: 'Ouro',
      tier: 'ouro',
      icon: '🥇',
      className: 'border-yellow-500/70 bg-yellow-950/40 text-yellow-300',
    }
  }

  if (level >= 16) {
    return {
      label: 'Prata',
      tier: 'prata',
      icon: '🥈',
      className: 'border-slate-400/70 bg-slate-900/70 text-slate-200',
    }
  }

  return {
    label: 'Bronze',
    tier: 'bronze',
    icon: '🥉',
    className: 'border-amber-700/70 bg-amber-950/40 text-amber-400',
  }
}