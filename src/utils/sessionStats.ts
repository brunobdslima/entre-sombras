import type { FactionId } from '../data/characters'

export interface SessionPlayerInput {
  id: string
  player: string
  alive: boolean
  character: {
    faction: FactionId
  }
}

export interface SessionPlayerStats {
  key: string
  name: string
  matches: number
  wins: number
  survivedMatches: number
  roundsSurvived: number
  correctVotes: number
  votesCast: number
  shadowMatches: number
  shadowWins: number
  shadowEscapes: number
}

export interface SessionStore {
  sessionId: string
  updatedAt: number
  matchesCount: number
  players: Record<string, SessionPlayerStats>
}

export interface VoteRecord {
  voterId: string
  targetId: string
  round: number
}

const STORAGE_KEY = 'entre_sombras:session_stats:v1'

export function normalizePlayerKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function createEmptySessionStore(): SessionStore {
  return {
    sessionId: `sess-${Date.now()}`,
    updatedAt: Date.now(),
    matchesCount: 0,
    players: {},
  }
}

export function loadSessionStore(): SessionStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createEmptySessionStore()
    const parsed = JSON.parse(raw) as SessionStore
    if (!parsed || typeof parsed !== 'object' || !parsed.players) {
      return createEmptySessionStore()
    }
    return parsed
  } catch {
    return createEmptySessionStore()
  }
}

export function saveSessionStore(store: SessionStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Ignora falha de quota/storage privado
  }
}

export function clearSessionStore(): SessionStore {
  const fresh = createEmptySessionStore()
  saveSessionStore(fresh)
  return fresh
}

function detectWinningFaction(winnerSummary: string | null): FactionId | 'independentes' | null {
  if (!winnerSummary) return null
  const text = winnerSummary.toLowerCase()
  if (text.includes('vitória da cidade')) return 'cidade'
  if (text.includes('vitória dos impostores')) return 'impostores'
  if (text.includes('vitória da seita')) return 'seita'
  if (text.includes('vitória individual')) return 'independentes'
  return null
}

export function recordMatchToSessionStore(params: {
  players: SessionPlayerInput[]
  roundReached: number
  winnerSummary: string | null
  voteRecords: VoteRecord[]
  eliminatedByVoteIds: string[]
}): SessionStore {
  const { players, roundReached, winnerSummary, voteRecords, eliminatedByVoteIds } = params
  const store = loadSessionStore()
  const winningFaction = detectWinningFaction(winnerSummary)
  const eliminatedSet = new Set(eliminatedByVoteIds)

  const playerById = new Map(players.map((p) => [p.id, p]))
  const correctVotesByPlayerId = new Map<string, number>()
  const totalVotesByPlayerId = new Map<string, number>()

  for (const vote of voteRecords) {
    totalVotesByPlayerId.set(vote.voterId, (totalVotesByPlayerId.get(vote.voterId) ?? 0) + 1)
    const target = playerById.get(vote.targetId)
    if (target && (target.character.faction === 'impostores' || target.character.faction === 'seita')) {
      correctVotesByPlayerId.set(
        vote.voterId,
        (correctVotesByPlayerId.get(vote.voterId) ?? 0) + 1,
      )
    }
  }

  const nextPlayers: Record<string, SessionPlayerStats> = { ...store.players }

  for (const p of players) {
    const key = normalizePlayerKey(p.player)
    const prev: SessionPlayerStats = nextPlayers[key] ?? {
      key,
      name: p.player.trim(),
      matches: 0,
      wins: 0,
      survivedMatches: 0,
      roundsSurvived: 0,
      correctVotes: 0,
      votesCast: 0,
      shadowMatches: 0,
      shadowWins: 0,
      shadowEscapes: 0,
    }

    const isShadow = p.character.faction === 'impostores'
    const isIndividualWinner =
      winningFaction === 'independentes' &&
      winnerSummary?.toLowerCase().includes(p.player.toLowerCase())

    const wonMatch =
      isIndividualWinner ||
      (winningFaction !== null &&
        winningFaction !== 'independentes' &&
        p.character.faction === winningFaction)

    const escapedVoteAsShadow = isShadow && !eliminatedSet.has(p.id)

    nextPlayers[key] = {
      ...prev,
      name: p.player.trim() || prev.name,
      matches: prev.matches + 1,
      wins: prev.wins + (wonMatch ? 1 : 0),
      survivedMatches: prev.survivedMatches + (p.alive ? 1 : 0),
      roundsSurvived: prev.roundsSurvived + Math.max(1, roundReached),
      correctVotes: prev.correctVotes + (correctVotesByPlayerId.get(p.id) ?? 0),
      votesCast: prev.votesCast + (totalVotesByPlayerId.get(p.id) ?? 0),
      shadowMatches: prev.shadowMatches + (isShadow ? 1 : 0),
      shadowWins: prev.shadowWins + (isShadow && wonMatch ? 1 : 0),
      shadowEscapes: prev.shadowEscapes + (escapedVoteAsShadow ? 1 : 0),
    }
  }

  const updated: SessionStore = {
    ...store,
    updatedAt: Date.now(),
    matchesCount: store.matchesCount + 1,
    players: nextPlayers,
  }

  saveSessionStore(updated)
  return updated
}