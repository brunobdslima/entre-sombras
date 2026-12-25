import { useEffect, useMemo, useState } from 'react'
import {
  characters,
  factions,
  type Character,
  type FactionId,
} from '../../data/characters'
import type { PlayerAssignment } from '../Distribution/Distribution'
import {
  generateVillagerMathChallenge,
  type VillagerMathChallenge,
} from '../../utils/villagerMathChallenge'
import {
  clearSessionStore,
  loadSessionStore,
  recordMatchToSessionStore,
  type SessionStore,
  type VoteRecord,
} from '../../utils/sessionStats'

export type MatchPhase = 'noite' | 'dia' | 'votacao' | 'encerrada'

type GamblerBetType = 'vote_death' | 'night_death' | 'survive'

const MAX_DIVINE_SAVES_PER_MATCH = 3

const parseRoundInput = (raw: string, minRound: number, maxRound: number) => {
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return minRound
  return Math.min(maxRound, Math.max(minRound, Math.trunc(parsed)))
}

interface GamblerBet {
  targetId: string
  betType: GamblerBetType
  roundPlaced: number
  nightResolved: boolean
}

export interface MatchPlayerState {
  id: string
  player: string
  character: Character
  alive: boolean
  recruitedToCult?: boolean
  pendingCultNotification?: boolean
  markedByImpostorToKill?: boolean
  angelWardActive: boolean
  divineSaveCharges?: number
  divineSavesUsed?: number
  cultAndCurseImmune?: boolean
  bountyTargets?: string[]
  bountyEliminatedTotal?: number
  godfatherHasGun?: boolean
  godfatherGunNotification?: boolean
  godfatherSkipUsed?: boolean
  manipulatorCamouflageUsed?: boolean
  manipulatorLastUsedRound?: number
  gamblerPoints?: number
  gamblerLastTargetId?: string
}

interface PendingNightAction {
  actorId: string
  targetId: string
  secondTargetId?: string
  poisonTriggerRound?: number
  pyroAction?: 'douse' | 'ignite'
  prophecyOutcome?: 'vida' | 'morte'
  prophecyRound?: number
  cleanseMarks?: boolean
  godfatherMode?: 'skip_vote' | 'shoot_gun' | 'none'
  gamblerBetType?: GamblerBetType
  mathAnsweredCorrectly?: boolean
}

interface ActivePoison {
  targetId: string
  triggerRound: number
  appliedById: string
}

interface ActiveProphecy {
  id: string
  targetId: string
  triggerRound: number
  outcome: 'vida' | 'morte'
  prophetId: string
}

interface MorningReport {
  roundNumber: number
  wasImmune: boolean
  deaths: string[]
  events: string[]
  skipVoteByGodfather: boolean
}

interface PrivateCardInfo {
  badge: string
  title: string
  highlight: string
  detail: string
  tone: 'emerald' | 'amber' | 'sky' | 'neutral'
}

export interface MatchProps {
  assignments: PlayerAssignment[]
  villagerMathNightEnabled?: boolean
  onNewDistribution: () => void
  onExitToHome: () => void
}

const INDEPENDENT_SPECIAL_ROLES = new Set([
  'Bobo da Corte',
  'Sobrevivente',
  'Ladrão',
  'Caçadora de Recompensas',
  'Necromante',
  'Pirômano',
  'Apostador',
])

const NO_TARGET_CHARACTER_IDS = new Set([
  'aldren-voss',
  'edrik-stone',
  'jesterion-vex',
  'soren-malakor',
])

function getImmunityRounds(impostorCount: number): number {
  if (impostorCount <= 1) return 0
  if (impostorCount === 2) return 1
  if (impostorCount === 3) return 2
  if (impostorCount === 4) return 2
  return 3
}

const phaseLabels: Record<MatchPhase, string> = {
  noite: 'Noite',
  dia: 'Discussão',
  votacao: 'Votação',
  encerrada: 'Encerrada',
}

const factionBadgeClasses: Record<FactionId, string> = {
  cidade: 'border-sky-800/75 bg-sky-950/45 text-sky-300',
  impostores: 'border-red-800/80 bg-red-950/50 text-red-300',
  seita: 'border-purple-800/75 bg-purple-950/45 text-purple-300',
  independentes: 'border-amber-800/75 bg-amber-950/45 text-amber-300',
}

const privateCardToneClasses: Record<
  PrivateCardInfo['tone'],
  { wrapper: string; badge: string; highlight: string }
> = {
  emerald: {
    wrapper:
      'border-emerald-700/75 bg-gradient-to-br from-emerald-950/55 to-[#0b080d]',
    badge: 'border-emerald-700/60 bg-emerald-900/40 text-emerald-300',
    highlight: 'text-emerald-300',
  },
  amber: {
    wrapper:
      'border-amber-700/75 bg-gradient-to-br from-amber-950/50 to-[#0b080d]',
    badge: 'border-amber-700/60 bg-amber-900/40 text-amber-300',
    highlight: 'text-amber-300',
  },
  sky: {
    wrapper: 'border-sky-700/75 bg-gradient-to-br from-sky-950/50 to-[#0b080d]',
    badge: 'border-sky-700/60 bg-sky-900/40 text-sky-300',
    highlight: 'text-sky-300',
  },
  neutral: {
    wrapper:
      'border-red-950/70 bg-gradient-to-br from-[#18111a]/90 to-[#0b080d]',
    badge: 'border-neutral-700 bg-neutral-800/70 text-neutral-200',
    highlight: 'text-[#e8dfd0]',
  },
}

function Match({
  assignments,
  villagerMathNightEnabled = false,
  onNewDistribution,
  onExitToHome,
}: MatchProps) {
  function buildInitialPlayersState(): MatchPlayerState[] {
    const initialIds = assignments.map((item, idx) => `${idx}-${item.player}`)
    return assignments.map((item, index) => {
      const ownId = initialIds[index]
      const otherIds = initialIds.filter((id) => id !== ownId)
      const bountyTargets =
        item.character.id === 'isolde-ravenna' ? otherIds.slice(0, 3) : []

      return {
        id: ownId,
        player: item.player,
        character: item.character,
        alive: true,
        recruitedToCult: false,
        pendingCultNotification: false,
        markedByImpostorToKill: false,
        angelWardActive: false,
        divineSaveCharges: 0,
        divineSavesUsed: 0,
        cultAndCurseImmune: false,
        bountyTargets,
        bountyEliminatedTotal: 0,
        godfatherHasGun: false,
        godfatherGunNotification: false,
        godfatherSkipUsed: false,
        manipulatorCamouflageUsed: false,
        manipulatorLastUsedRound: -10,
        gamblerPoints: 0,
        gamblerLastTargetId: '',
      }
    })
  }

  const [playersState, setPlayersState] = useState<MatchPlayerState[]>(() =>
    buildInitialPlayersState(),
  )

  const [round, setRound] = useState(1)
  const [phase, setPhase] = useState<MatchPhase>('noite')
  const [winnerSummary, setWinnerSummary] = useState<string | null>(null)

  const alivePlayers = useMemo(
    () => playersState.filter((item) => item.alive),
    [playersState],
  )

  const [nightTurnIndex, setNightTurnIndex] = useState(0)
  const [isNightTurnActive, setIsNightTurnActive] = useState(false)
  const [hasConfirmedTurnAction, setHasConfirmedTurnAction] = useState(false)
  const [selectedNightTargetId, setSelectedNightTargetId] = useState<string>('')
  const [secondNightTargetId, setSecondNightTargetId] = useState<string>('')
  const [selectedPoisonRound, setSelectedPoisonRound] = useState<number>(2)
  const [pyroAction, setPyroAction] = useState<'douse' | 'ignite'>('douse')
  const [prophecyOutcome, setProphecyOutcome] = useState<'vida' | 'morte'>(
    'morte',
  )
  const [prophecyRound, setProphecyRound] = useState<number>(4)
  const [cleanseKillMarks, setCleanseKillMarks] = useState<boolean>(false)
  const [godfatherMode, setGodfatherMode] = useState<
    'skip_vote' | 'shoot_gun' | 'none'
  >('none')
  const [gamblerBetType, setGamblerBetType] =
    useState<GamblerBetType>('night_death')
  const [villagerMathChallenge, setVillagerMathChallenge] =
    useState<VillagerMathChallenge | null>(null)
  const [selectedMathAnswer, setSelectedMathAnswer] = useState<number | null>(
    null,
  )
  const [privateCard, setPrivateCard] = useState<PrivateCardInfo | null>(null)
  const [turnBanner, setTurnBanner] = useState<string | null>(null)
  const [nightActions, setNightActions] = useState<
    Record<string, PendingNightAction>
  >({})

  const [activePoisons, setActivePoisons] = useState<ActivePoison[]>([])
  const [activeProphecies, setActiveProphecies] = useState<ActiveProphecy[]>([])
  const [dousedTargetIds, setDousedTargetIds] = useState<string[]>([])
  const [pyroRoundsWithoutKill, setPyroRoundsWithoutKill] = useState<number>(0)
  const [pyroDoubleDouseReady, setPyroDoubleDouseReady] =
    useState<boolean>(false)
  const [corruptedVoterIds, setCorruptedVoterIds] = useState<string[]>([])
  const [silencedPlayerIds, setSilencedPlayerIds] = useState<string[]>([])
  const [activeGamblerBets, setActiveGamblerBets] = useState<
    Record<string, GamblerBet>
  >({})
  const [lastEliminatedByFaction, setLastEliminatedByFaction] = useState<
    FactionId | 'desconhecida' | null
  >(null)
  const [sheriffUsedIds, setSheriffUsedIds] = useState<Record<string, boolean>>(
    {},
  )
  const [morningReport, setMorningReport] = useState<MorningReport | null>(null)

  const [selectedVoteTargetId, setSelectedVoteTargetId] = useState<string>('')
  const [voteTallies, setVoteTallies] = useState<Record<string, number>>({})
  const [voterIndex, setVoterIndex] = useState(0)
  const [voteRecords, setVoteRecords] = useState<VoteRecord[]>([])
  const [eliminatedByVoteIds, setEliminatedByVoteIds] = useState<string[]>([])
  const [sessionStats, setSessionStats] = useState<SessionStore>(() =>
    loadSessionStore(),
  )
  const [hasRecordedMatchEnd, setHasRecordedMatchEnd] = useState(false)

  const [notice, setNotice] = useState<string | null>(null)
  const [logsByRound, setLogsByRound] = useState<Record<number, string[]>>(
    () => ({
      1: [
        'Partida iniciada — Rodada 1 · Noite. Passe o dispositivo para o primeiro jogador.',
      ],
    }),
  )

  const impostorCount = useMemo(
    () =>
      playersState.filter((item) => item.character.faction === 'impostores')
        .length,
    [playersState],
  )

  const immunityRounds = useMemo(
    () => getImmunityRounds(impostorCount),
    [impostorCount],
  )

  const isImmuneRound = round <= immunityRounds

  const currentNightPlayer = alivePlayers[nightTurnIndex] ?? null

  useEffect(() => {
    if (
      phase === 'noite' &&
      isNightTurnActive &&
      villagerMathNightEnabled &&
      currentNightPlayer?.character.id === 'aldren-voss'
    ) {
      setVillagerMathChallenge(generateVillagerMathChallenge(round))
      setSelectedMathAnswer(null)
    } else {
      setVillagerMathChallenge(null)
      setSelectedMathAnswer(null)
    }
  }, [
    phase,
    isNightTurnActive,
    villagerMathNightEnabled,
    currentNightPlayer?.id,
    currentNightPlayer?.character.id,
    round,
  ])

  useEffect(() => {
    if (phase !== 'encerrada' || hasRecordedMatchEnd) return
    const updated = recordMatchToSessionStore({
      players: playersState,
      roundReached: round,
      winnerSummary,
      voteRecords,
      eliminatedByVoteIds,
    })
    setSessionStats(updated)
    setHasRecordedMatchEnd(true)
  }, [
    phase,
    hasRecordedMatchEnd,
    playersState,
    round,
    winnerSummary,
    voteRecords,
    eliminatedByVoteIds,
  ])

  function handleQuickRematch() {
    setPlayersState(buildInitialPlayersState())
    setRound(1)
    setPhase('noite')
    setWinnerSummary(null)
    setNightTurnIndex(0)
    resetNightTurnInputs()
    setNightActions({})
    setActivePoisons([])
    setActiveProphecies([])
    setDousedTargetIds([])
    setPyroRoundsWithoutKill(0)
    setPyroDoubleDouseReady(false)
    setCorruptedVoterIds([])
    setSilencedPlayerIds([])
    setActiveGamblerBets({})
    setLastEliminatedByFaction(null)
    setSheriffUsedIds({})
    setMorningReport(null)
    setSelectedVoteTargetId('')
    setVoteTallies({})
    setVoterIndex(0)
    setVoteRecords([])
    setEliminatedByVoteIds([])
    setHasRecordedMatchEnd(false)
    setNotice(null)
    setLogsByRound({
      1: [
        'Revanche iniciada — Rodada 1 · Noite. Passe o dispositivo para o primeiro jogador.',
      ],
    })
  }

  function appendLog(roundNum: number, message: string) {
    setLogsByRound((prev) => ({
      ...prev,
      [roundNum]: [message, ...(prev[roundNum] ?? [])],
    }))
  }

  function resetNightTurnInputs() {
    setIsNightTurnActive(false)
    setHasConfirmedTurnAction(false)
    setSelectedNightTargetId('')
    setSecondNightTargetId('')
    setCleanseKillMarks(false)
    setGodfatherMode('none')
    setVillagerMathChallenge(null)
    setSelectedMathAnswer(null)
    setPrivateCard(null)
    setTurnBanner(null)
  }

  function checkMatchEndCondition(
    updatedPlayers: MatchPlayerState[],
    currentRound: number,
    eliminatedThisNightIds: Set<string>,
  ): boolean {
    const winningGambler = updatedPlayers.find(
      (p) => p.character.id === 'kaelan-vance' && (p.gamblerPoints ?? 0) >= 5,
    )
    if (winningGambler) {
      setPhase('encerrada')
      setWinnerSummary(
        `Vitória individual do Apostador (${winningGambler.player}) — alcançou ${winningGambler.gamblerPoints} pontos!`,
      )
      appendLog(
        currentRound,
        `Partida encerrada: ${winningGambler.player} (Apostador) venceu ao atingir ${winningGambler.gamblerPoints} pontos.`,
      )
      return true
    }

    const aliveIsolde = updatedPlayers.find(
      (p) => p.alive && p.character.id === 'isolde-ravenna',
    )
    if (aliveIsolde) {
      const totalEliminated = aliveIsolde.bountyEliminatedTotal ?? 0
      const eliminatedTogether = (aliveIsolde.bountyTargets ?? []).filter((id) =>
        eliminatedThisNightIds.has(id),
      ).length

      if (totalEliminated >= 3 || eliminatedTogether >= 2) {
        setPhase('encerrada')
        setWinnerSummary(
          `Vitória individual da Caçadora de Recompensas (${aliveIsolde.player}) — contrato concluído!`,
        )
        appendLog(
          currentRound,
          `Partida encerrada: ${aliveIsolde.player} (Caçadora de Recompensas) venceu.`,
        )
        return true
      }
    }

    const stillAlive = updatedPlayers.filter((p) => p.alive)
    const aliveImpostors = stillAlive.filter(
      (p) => p.character.faction === 'impostores',
    ).length
    const aliveCult = stillAlive.filter(
      (p) => p.character.faction === 'seita',
    ).length
    const aliveNonImpostors = stillAlive.filter(
      (p) => p.character.faction !== 'impostores',
    )

    if (aliveImpostors === 0 && aliveCult === 0) {
      setPhase('encerrada')
      setWinnerSummary(
        'Vitória da Cidade — todas as ameaças foram eliminadas.',
      )
      appendLog(currentRound, 'Partida encerrada: Vitória da Cidade.')
      return true
    }

    if (aliveImpostors === 0 && aliveCult > 0) {
      setPhase('encerrada')
      setWinnerSummary(
        'Vitória da Seita — os Impostores foram eliminados e a Seita prevaleceu.',
      )
      appendLog(currentRound, 'Partida encerrada: Vitória da Seita.')
      return true
    }

    const hasRelevantIndependentAlive = aliveNonImpostors.some(
      (p) =>
        p.character.faction === 'independentes' &&
        INDEPENDENT_SPECIAL_ROLES.has(p.character.role),
    )

    if (
      aliveImpostors >= aliveNonImpostors.length &&
      !hasRelevantIndependentAlive
    ) {
      setPhase('encerrada')
      setWinnerSummary(
        `Vitória dos Impostores — ${aliveImpostors} impostor(es) assumiram o controle contra ${aliveNonImpostors.length} jogador(es) restante(s).`,
      )
      appendLog(
        currentRound,
        `Partida encerrada: Vitória dos Impostores (${aliveImpostors} impostor(es) x ${aliveNonImpostors.length} restante(s)).`,
      )
      return true
    }

    return false
  }

  function applyCultSuccessionIfLeaderDied(
    playersList: MatchPlayerState[],
    events: string[],
  ): MatchPlayerState[] {
    const leaderAlive = playersList.some(
      (p) => p.alive && p.character.role === 'Líder da Seita',
    )
    if (leaderAlive) return playersList

    const prophetPlayer = playersList.find(
      (p) => p.alive && p.character.id === 'profeta-seita',
    )
    if (!prophetPlayer) return playersList

    const chosenPlayer = playersList.find(
      (p) => p.alive && p.character.id === 'soren-malakor',
    )

    const prophetTemplate =
      characters.find((c) => c.id === 'profeta-seita') ?? prophetPlayer.character

    events.push(
      'Uma mudança silenciosa na liderança da Seita ocorreu durante a noite.',
    )

    return playersList.map((p) => {
      if (p.id === prophetPlayer.id) {
        return {
          ...p,
          character: {
            ...p.character,
            role: 'Líder da Seita',
            title: 'O Líder Ascendente',
            activeAbility:
              'Convoca/recruta participantes para a Seita e executa profecias acumuladas.',
            passiveAbility:
              'Lidera a Seita; repassou o papel de Profeta ao Escolhido.',
          },
        }
      }

      if (chosenPlayer && p.id === chosenPlayer.id) {
        return {
          ...p,
          pendingCultNotification: true,
          character: {
            ...prophetTemplate,
            id: 'profeta-seita',
            name: p.player,
            title: 'O Escolhido · Profeta da Seita',
            role: 'Profeta da Seita',
          },
        }
      }

      return p
    })
  }

  function resolveNightAndBeginDay() {
    const events: string[] = []
    const deathsSet = new Set<string>()
    let skipVoteByGodfather = false
    const nextCorruptedIds: string[] = []
    const nextSilencedIds: string[] = []
    let workingPlayers: MatchPlayerState[] = playersState.map((p) => ({
      ...p,
      angelWardActive: false,
      divineSaveCharges: 0,
    }))

    const findPlayer = (id?: string) =>
      workingPlayers.find((p) => p.id === id && p.alive)

    // 1) Ações de controle, limpeza, voto e desafio matemático do Aldren Voss (noites ilimitadas)
    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (!actor) return

      if (
        actor.character.id === 'aldren-voss' &&
        villagerMathNightEnabled &&
        act.mathAnsweredCorrectly
      ) {
        workingPlayers = workingPlayers.map((p) =>
          p.id === actor.id
            ? { ...p, divineSaveCharges: (p.divineSaveCharges ?? 0) + 1 }
            : p,
        )
      }

      if (actor.character.id === 'vaelith-morcant' && act.targetId) {
        events.push('A Metamorfa manipulou as sombras durante a noite.')
      }

      if (actor.character.id === 'lucien-draven' && act.cleanseMarks) {
        workingPlayers = workingPlayers.map((p) => ({
          ...p,
          markedByImpostorToKill: false,
        }))
        events.push('Um cúmplice limpou marcas de assassinato durante a noite.')
      }

      if (
        actor.character.id === 'corvus-malum' &&
        act.targetId &&
        act.targetId !== actor.id
      ) {
        nextCorruptedIds.push(act.targetId)
        workingPlayers = workingPlayers.map((p) =>
          p.id === actor.id ? { ...p, manipulatorLastUsedRound: round } : p,
        )
      }

      if (
        actor.character.id === 'don-aurelio' &&
        act.godfatherMode === 'skip_vote' &&
        !actor.godfatherSkipUsed
      ) {
        skipVoteByGodfather = true
        workingPlayers = workingPlayers.map((p) =>
          p.id === actor.id ? { ...p, godfatherSkipUsed: true } : p,
        )
        events.push(
          'A Cidade pulou a votação desta rodada por determinação do Poderoso Chefão.',
        )
      }
    })
    setCorruptedVoterIds(nextCorruptedIds)

    // 2) Proteções noturnas (Anjo e Médico)
    const angelProtectedIds = new Set<string>()
    const doctorProtectedIds = new Set<string>()
    let angelActed = false
    let doctorActed = false

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (!actor || !act.targetId) return

      if (actor.character.id === 'elyra-solenne') {
        angelActed = true
        angelProtectedIds.add(act.targetId)
      }

      if (actor.character.id === 'maelis-thorn') {
        doctorActed = true
        doctorProtectedIds.add(act.targetId)
      }
    })

    const allProtectedIds = new Set<string>([
      ...angelProtectedIds,
      ...doctorProtectedIds,
    ])

    let updatedPoisons = activePoisons.filter((poison) => {
      const target = workingPlayers.find((p) => p.id === poison.targetId)
      if (!target) return false
      if (allProtectedIds.has(poison.targetId)) return false
      if (target.cultAndCurseImmune) return false
      return true
    })

    // 3) Investigações, Necromante, Seita e Profecias
    const nextProphecies: ActiveProphecy[] = [...activeProphecies]

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (!actor) return

      if (actor.character.id === 'seraphine-vale' && act.targetId) {
        events.push('A Detetive realizou uma investigação durante a noite.')
      }

      if (actor.character.id === 'ilyan-noct' && act.targetId) {
        events.push('O Vidente consultou os presságios durante a noite.')
      }

      if (actor.character.id === 'thorne-blackveil') {
        const discoveredFaction = lastEliminatedByFaction
        if (discoveredFaction === 'impostores') {
          workingPlayers = workingPlayers.map((p) =>
            p.id === actor.id ? { ...p, markedByImpostorToKill: true } : p,
          )
        } else if (discoveredFaction === 'cidade') {
          allProtectedIds.add(actor.id)
        } else if (discoveredFaction === 'seita') {
          workingPlayers = workingPlayers.map((p) =>
            p.id === actor.id ? { ...p, cultAndCurseImmune: true } : p,
          )
          updatedPoisons = updatedPoisons.filter(
            (poi) => poi.targetId !== actor.id,
          )
        }
        events.push('O Necromante consultou os vestígios da morte.')
      }

      if (actor.character.id === 'azrakh-malver' && act.targetId) {
        const target = findPlayer(act.targetId)
        if (
          target &&
          target.character.faction !== 'seita' &&
          target.character.faction !== 'impostores' &&
          !target.cultAndCurseImmune
        ) {
          workingPlayers = workingPlayers.map((p) =>
            p.id === target.id
              ? {
                  ...p,
                  recruitedToCult: true,
                  pendingCultNotification: true,
                  character: {
                    ...p.character,
                    faction: 'seita',
                    objective:
                      'Expandir a influência da Seita e conduzi-la à vitória.',
                    winCondition: 'Vitória da Seita.',
                  },
                }
              : p,
          )
          events.push('Um ritual silencioso da Seita ecoou na noite.')
        }
      }

      if (
        actor.character.id === 'profeta-seita' &&
        act.targetId &&
        act.prophecyOutcome &&
        act.prophecyRound
      ) {
        nextProphecies.push({
          id: `${actor.id}-${act.targetId}-${act.prophecyRound}-${round}`,
          targetId: act.targetId,
          triggerRound: act.prophecyRound,
          outcome: act.prophecyOutcome,
          prophetId: actor.id,
        })
        events.push('Uma profecia sombria foi selada durante a noite.')
      }
    })

    // 4) Apostas do Apostador
    const updatedBets: Record<string, GamblerBet> = { ...activeGamblerBets }
    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (
        actor?.character.id === 'kaelan-vance' &&
        act.targetId &&
        act.targetId !== actor.id &&
        act.gamblerBetType
      ) {
        updatedBets[actor.id] = {
          targetId: act.targetId,
          betType: act.gamblerBetType,
          roundPlaced: round,
          nightResolved: false,
        }
        workingPlayers = workingPlayers.map((p) =>
          p.id === actor.id
            ? { ...p, gamblerLastTargetId: act.targetId }
            : p,
        )
      }
    })

    // 5) Envenenadora
    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (actor?.character.id === 'nerissa-vhal' && act.targetId) {
        const target = findPlayer(act.targetId)
        const triggerRound = Math.max(round, act.poisonTriggerRound ?? round + 1)
        if (!target || target.cultAndCurseImmune) {
          events.push('Um veneno tentou agir durante a noite sem efeito.')
        } else if (allProtectedIds.has(act.targetId)) {
          events.push(
            'A Envenenadora tentou agir, mas o alvo estava protegido.',
          )
        } else {
          updatedPoisons = [
            ...updatedPoisons.filter((p) => p.targetId !== act.targetId),
            {
              targetId: act.targetId,
              triggerRound,
              appliedById: actor.id,
            },
          ]
          events.push('A Envenenadora preparou um veneno na noite.')
        }
      }
    })

    // 6) Pirômano
    let nextDousedIds = [...dousedTargetIds]
    let pyroIgnitedThisNight = false
    let pyroEliminatedCountThisNight = 0

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (!actor || actor.character.id !== 'morgath-kells') return

      if (act.pyroAction === 'ignite') {
        pyroIgnitedThisNight = true
        events.push('Chamas irromperam durante a noite.')
      } else {
        const chosenIds = [act.targetId, act.secondTargetId].filter(
          (id): id is string => Boolean(id),
        )
        chosenIds.forEach((id) => {
          if (!nextDousedIds.includes(id)) {
            nextDousedIds.push(id)
          }
        })
        if (chosenIds.length > 0) {
          events.push('Alvos foram marcados em segredo durante a noite.')
        }
      }
    })

    // 7) Ataques letais
    const impostorMarkedTargets = new Set<string>()
    let impostorTriedAttack = false

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (!actor || !act.targetId) return
      if (
        actor.character.faction === 'impostores' &&
        actor.character.id === 'malachar-veyne'
      ) {
        impostorTriedAttack = true
        impostorMarkedTargets.add(act.targetId)
      }
    })

    let savedSomeone = false
    let blockedByImmunity = false
    const deathCauseFactionMap: Record<string, FactionId | 'desconhecida'> = {}

    if (impostorTriedAttack && impostorMarkedTargets.size > 0) {
      if (isImmuneRound) {
        blockedByImmunity = true
      } else {
        let anyHit = false
        impostorMarkedTargets.forEach((targetId) => {
          const target = findPlayer(targetId)
          if (!target) return
          if (allProtectedIds.has(targetId)) {
            savedSomeone = true
          } else {
            deathsSet.add(targetId)
            deathCauseFactionMap[targetId] = 'impostores'
            anyHit = true
          }
        })

        if (anyHit && !savedSomeone) {
          events.push('Os Impostores atacaram durante a noite.')
        } else if (anyHit && savedSomeone) {
          events.push(
            'Os Impostores atacaram durante a noite, mas parte foi salva.',
          )
        } else {
          events.push(
            'Os Impostores atacaram durante a noite, mas o alvo foi salvo.',
          )
        }
      }
    }

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (
        actor?.character.id === 'don-aurelio' &&
        act.godfatherMode === 'shoot_gun' &&
        actor.godfatherHasGun &&
        act.targetId
      ) {
        if (isImmuneRound) {
          blockedByImmunity = true
        } else {
          workingPlayers = workingPlayers.map((p) =>
            p.id === actor.id ? { ...p, godfatherHasGun: false } : p,
          )
          events.push(
            `Um disparo ecoou pela cidade! Todos sabem que ${actor.player} (O Poderoso Chefão) atirou com a arma do Policial.`,
          )

          const misfire = Math.random() < 0.13
          if (misfire) {
            deathsSet.add(actor.id)
            deathCauseFactionMap[actor.id] = 'cidade'
            events.push(
              `Sem experiência com a arma, ${actor.player} acabou se matando acidentalmente!`,
            )
          } else {
            const target = findPlayer(act.targetId)
            if (target) {
              if (allProtectedIds.has(target.id)) {
                savedSomeone = true
              } else {
                deathsSet.add(target.id)
                deathCauseFactionMap[target.id] = 'cidade'
              }
            }
          }
        }
      }
    })

    if (pyroIgnitedThisNight && nextDousedIds.length > 0) {
      if (isImmuneRound) {
        blockedByImmunity = true
      } else {
        const survivingDoused: string[] = []
        nextDousedIds.forEach((targetId) => {
          const target = findPlayer(targetId)
          if (!target) return
          if (allProtectedIds.has(targetId)) {
            savedSomeone = true
            survivingDoused.push(targetId)
          } else {
            deathsSet.add(targetId)
            deathCauseFactionMap[targetId] = 'independentes'
            pyroEliminatedCountThisNight += 1
          }
        })
        nextDousedIds = survivingDoused
      }
    }
    setDousedTargetIds(nextDousedIds)

    if (pyroEliminatedCountThisNight > 0) {
      setPyroRoundsWithoutKill(0)
      setPyroDoubleDouseReady(false)
    }

    const remainingPoisons: ActivePoison[] = []
    updatedPoisons.forEach((poison) => {
      if (poison.triggerRound <= round) {
        const target = findPlayer(poison.targetId)
        if (target) {
          if (isImmuneRound) {
            blockedByImmunity = true
            remainingPoisons.push({ ...poison, triggerRound: round + 1 })
          } else if (allProtectedIds.has(poison.targetId)) {
            savedSomeone = true
          } else {
            deathsSet.add(poison.targetId)
            deathCauseFactionMap[poison.targetId] = 'impostores'
          }
        }
      } else {
        remainingPoisons.push(poison)
      }
    })
    setActivePoisons(remainingPoisons)

    const remainingProphecies: ActiveProphecy[] = []
    nextProphecies.forEach((prophecy) => {
      if (prophecy.triggerRound <= round) {
        if (prophecy.outcome === 'morte') {
          const target = findPlayer(prophecy.targetId)
          if (target) {
            if (isImmuneRound) {
              blockedByImmunity = true
              remainingProphecies.push({ ...prophecy, triggerRound: round + 1 })
            } else if (allProtectedIds.has(prophecy.targetId)) {
              savedSomeone = true
            } else {
              deathsSet.add(prophecy.targetId)
              deathCauseFactionMap[prophecy.targetId] = 'seita'
              events.push(
                `A profecia de morte cumpriu-se por causa natural para ${target.player}.`,
              )
            }
          }
        } else {
          events.push('Uma profecia de vida manteve um destino preservado.')
        }
      } else {
        remainingProphecies.push(prophecy)
      }
    })
    setActiveProphecies(remainingProphecies)

    const nextSheriffUsed = { ...sheriffUsedIds }
    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (
        actor?.character.id === 'darian-kross' &&
        act.targetId &&
        !nextSheriffUsed[actor.id]
      ) {
        nextSheriffUsed[actor.id] = true
        const target = findPlayer(act.targetId)
        if (target) {
          if (isImmuneRound) {
            blockedByImmunity = true
          } else if (target.character.faction === 'cidade') {
            deathsSet.add(actor.id)
            deathCauseFactionMap[actor.id] = 'cidade'
            events.push(
              'O Xerife de Ferro agiu na noite e sofreu consequência pelo alvo.',
            )
            workingPlayers = workingPlayers.map((p) =>
              p.alive && p.character.id === 'don-aurelio'
                ? {
                    ...p,
                    godfatherHasGun: true,
                    godfatherGunNotification: true,
                  }
                : p,
            )
          } else {
            deathsSet.add(target.id)
            deathCauseFactionMap[target.id] = 'cidade'
            events.push(
              'O Xerife de Ferro agiu na noite e neutralizou uma ameaça.',
            )
          }
        }
      }
    })
    setSheriffUsedIds(nextSheriffUsed)

    if (blockedByImmunity) {
      events.push(
        'Esta ação não pode eliminar ninguém durante a rodada de imunidade.',
      )
    }

    Object.values(nightActions).forEach((act) => {
      const actor = findPlayer(act.actorId)
      if (actor?.character.id === 'silas-nocturne' && act.targetId) {
        const target = findPlayer(act.targetId)
        if (target) {
          nextSilencedIds.push(target.id)
          events.push(
            `O Silenciador agiu na noite: ${target.player} está silenciado neste Dia.`,
          )
        }
      }
    })
    setSilencedPlayerIds(nextSilencedIds)

    if (angelActed) {
      events.push(
        savedSomeone
          ? 'O Anjo vigiou a noite e salvou alguém.'
          : 'O Anjo vigiou um participante, mas não houve ataque contra o protegido.',
      )
    }

    if (doctorActed) {
      events.push(
        savedSomeone
          ? 'O Médico interveio durante a noite e salvou alguém.'
          : 'O Médico prestou cuidados durante a noite.',
      )
    }

    // 8) Consumo de carga divina do Aldren Voss (máx. 3 por partida) + aviso de restantes
    const savedByDivineCharges = new Set<string>()
    deathsSet.forEach((deadId) => {
      const candidate = workingPlayers.find((p) => p.id === deadId && p.alive)
      const usedBefore = candidate?.divineSavesUsed ?? 0
      const remainingBefore = Math.max(
        0,
        MAX_DIVINE_SAVES_PER_MATCH - usedBefore,
      )

      if (
        candidate &&
        candidate.character.id === 'aldren-voss' &&
        (candidate.divineSaveCharges ?? 0) > 0 &&
        remainingBefore > 0
      ) {
        const usedAfter = usedBefore + 1
        const remainingAfter = Math.max(
          0,
          MAX_DIVINE_SAVES_PER_MATCH - usedAfter,
        )

        savedByDivineCharges.add(deadId)
        workingPlayers = workingPlayers.map((p) =>
          p.id === deadId
            ? {
                ...p,
                divineSaveCharges: 0,
                divineSavesUsed: usedAfter,
              }
            : p,
        )
        events.push(
          `Uma proteção divina salvou ${candidate.player} de um ataque letal nesta noite — ele só tem mais ${remainingAfter} salvação(ões) na partida.`,
        )
      }
    })

    // Garante que cargas noturnas expiram no fim da noite, independente de ataque
    workingPlayers = workingPlayers.map((p) =>
      p.character.id === 'aldren-voss' ? { ...p, divineSaveCharges: 0 } : p,
    )

    const deadNames: string[] = []
    const eliminatedSet = new Set<string>()

    workingPlayers = workingPlayers.map((item) => {
      if (
        deathsSet.has(item.id) &&
        !savedByDivineCharges.has(item.id) &&
        item.alive
      ) {
        deadNames.push(item.player)
        eliminatedSet.add(item.id)
        return { ...item, alive: false }
      }
      return item
    })

    // 9) Resolução de apostas noturnas do Apostador
    Object.entries(updatedBets).forEach(([gamblerId, bet]) => {
      if (bet.roundPlaced !== round || bet.nightResolved) return

      const targetDied = eliminatedSet.has(bet.targetId)
      if (bet.betType === 'night_death' && targetDied) {
        workingPlayers = workingPlayers.map((p) =>
          p.id === gamblerId
            ? { ...p, gamblerPoints: (p.gamblerPoints ?? 0) + 2 }
            : p,
        )
      } else if (bet.betType === 'survive' && !targetDied) {
        workingPlayers = workingPlayers.map((p) =>
          p.id === gamblerId
            ? { ...p, gamblerPoints: (p.gamblerPoints ?? 0) + 1 }
            : p,
        )
      }
      updatedBets[gamblerId] = { ...bet, nightResolved: true }
    })
    setActiveGamblerBets(updatedBets)

    if (eliminatedSet.size > 0) {
      const lastDeadId = Array.from(eliminatedSet)[eliminatedSet.size - 1]
      setLastEliminatedByFaction(
        deathCauseFactionMap[lastDeadId] ?? 'desconhecida',
      )

      workingPlayers = workingPlayers.map((p) => {
        if (p.character.id !== 'isolde-ravenna' || !p.bountyTargets) return p
        const newlyEliminatedBounties = p.bountyTargets.filter((id) =>
          eliminatedSet.has(id),
        ).length
        if (newlyEliminatedBounties <= 0) return p
        return {
          ...p,
          bountyEliminatedTotal:
            (p.bountyEliminatedTotal ?? 0) + newlyEliminatedBounties,
        }
      })
    }

    workingPlayers = applyCultSuccessionIfLeaderDied(workingPlayers, events)

    const uniqueDeadNames = Array.from(new Set(deadNames))
    setPlayersState(workingPlayers)

    const report: MorningReport = {
      roundNumber: round,
      wasImmune: isImmuneRound,
      deaths: uniqueDeadNames,
      events,
      skipVoteByGodfather,
    }

    setMorningReport(report)
    resetNightTurnInputs()

    const deathSummary =
      uniqueDeadNames.length > 0
        ? `Mortes ao amanhecer: ${uniqueDeadNames.join(', ')}.`
        : 'Ninguém morreu esta noite.'

    appendLog(
      round,
      `Amanheceu (${isImmuneRound ? 'Rodada de Imunidade' : 'Rodada sem imunidade'}). ${deathSummary}`,
    )

    if (checkMatchEndCondition(workingPlayers, round, eliminatedSet)) {
      return
    }

    setPhase('dia')
  }

  function startVotingPhase() {
    setPhase('votacao')
    setVoteTallies({})
    setSelectedVoteTargetId('')
    setVoterIndex(0)
    setNotice(null)
    appendLog(round, 'Fase de Votação iniciada.')
  }

  function advanceFromDiscussionToVoting() {
    if (morningReport?.skipVoteByGodfather) {
      handleSkipVoting('A Cidade pulou a votação pelo Poderoso Chefão.')
      return
    }
    startVotingPhase()
  }

  function startNextRoundNight() {
    const nextRound = round + 1

    const pyroAlive = playersState.some(
      (p) => p.alive && p.character.id === 'morgath-kells',
    )
    if (pyroAlive && !pyroDoubleDouseReady) {
      const nextWithoutKill = pyroRoundsWithoutKill + 1
      if (nextWithoutKill >= 5) {
        setPyroRoundsWithoutKill(5)
        setPyroDoubleDouseReady(true)
      } else {
        setPyroRoundsWithoutKill(nextWithoutKill)
      }
    }

    setRound(nextRound)
    setPhase('noite')
    setNightTurnIndex(0)
    setSilencedPlayerIds([])
    resetNightTurnInputs()
    setNightActions({})
    setLogsByRound((prev) => ({
      ...prev,
      [nextRound]: [
        `Rodada ${nextRound} iniciada · Noite. Passe o dispositivo para o próximo jogador.`,
        ...(prev[nextRound] ?? []),
      ],
    }))
  }

  function handleAssumeNightTurn() {
    const actor = alivePlayers[nightTurnIndex]
    setNotice(null)
    resetNightTurnInputs()

    if (actor) {
      if (actor.pendingCultNotification) {
        setTurnBanner(
          'Você assumiu um novo papel na Seita! Sua facção é a Seita e seu objetivo é expandir o culto e vencer com ele.',
        )
        setPlayersState((prev) =>
          prev.map((p) =>
            p.id === actor.id ? { ...p, pendingCultNotification: false } : p,
          ),
        )
      } else if (
        actor.character.id === 'don-aurelio' &&
        actor.godfatherGunNotification
      ) {
        setTurnBanner(
          'O Policial errou o alvo e você pegou a arma dele em segredo! Você pode disparar com ela durante a noite (13% de risco de morte acidental).',
        )
        setPlayersState((prev) =>
          prev.map((p) =>
            p.id === actor.id ? { ...p, godfatherGunNotification: false } : p,
          ),
        )
      } else {
        setTurnBanner(null)
      }

      if (actor.character.id === 'nerissa-vhal') {
        setSelectedPoisonRound(Math.max(round + 1, immunityRounds + 1))
      }

      if (actor.character.id === 'morgath-kells') {
        setPyroAction('douse')
      }

      if (actor.character.id === 'profeta-seita') {
        setProphecyOutcome('morte')
        setProphecyRound(Math.max(round + 1, 4))
      }

      if (actor.character.id === 'kaelan-vance') {
        setGamblerBetType('night_death')
      }
    }

    setIsNightTurnActive(true)
  }

  function handleConfirmNightAction(actor: MatchPlayerState) {
    if (hasConfirmedTurnAction || Boolean(nightActions[actor.id])) {
      setPrivateCard({
        badge: 'Turno bloqueado',
        title: 'Ação já registrada nesta noite',
        highlight: 'Aguarde a próxima rodada',
        detail:
          'Você já confirmou sua escolha noturna. Oculte a tela e passe o dispositivo para o próximo participante.',
        tone: 'neutral',
      })
      return
    }

    const target = playersState.find((p) => p.id === selectedNightTargetId)

    if (
      actor.character.id === 'darian-kross' &&
      sheriffUsedIds[actor.id] &&
      selectedNightTargetId
    ) {
      setPrivateCard({
        badge: 'Sem cargas',
        title: 'Prisão do Xerife esgotada',
        highlight: '1 uso por partida',
        detail: 'Você já utilizou sua prisão única nesta partida.',
        tone: 'amber',
      })
      return
    }

    if (actor.character.id === 'corvus-malum' && selectedNightTargetId) {
      if (selectedNightTargetId === actor.id) {
        setPrivateCard({
          badge: 'Regra de alvo',
          title: 'Escolha inválida',
          highlight: 'Não pode escolher a si mesmo',
          detail: 'O Manipulador deve selecionar outro participante.',
          tone: 'amber',
        })
        return
      }
      const roundsSinceLast = round - (actor.manipulatorLastUsedRound ?? -10)
      if (roundsSinceLast < 3) {
        setPrivateCard({
          badge: 'Em recarga',
          title: 'Voto Corrompido indisponível',
          highlight: `Faltam ${3 - roundsSinceLast} noite(s)`,
          detail: 'O Manipulador só pode corromper votos a cada 3 noites.',
          tone: 'amber',
        })
        return
      }
    }

    if (actor.character.id === 'kaelan-vance' && selectedNightTargetId) {
      if (selectedNightTargetId === actor.id) {
        setPrivateCard({
          badge: 'Regra de aposta',
          title: 'Aposta inválida',
          highlight: 'Não pode apostar em si mesmo',
          detail: 'Escolha outro participante para registrar sua aposta.',
          tone: 'amber',
        })
        return
      }
      if (selectedNightTargetId === actor.gamblerLastTargetId) {
        setPrivateCard({
          badge: 'Regra de aposta',
          title: 'Alvo repetido em noites seguidas',
          highlight: 'Troque o alvo da aposta',
          detail:
            'Você não pode apostar no mesmo jogador em noites consecutivas.',
          tone: 'amber',
        })
        return
      }
    }

    const isMathCorrect =
      actor.character.id === 'aldren-voss' &&
      villagerMathNightEnabled &&
      villagerMathChallenge !== null &&
      selectedMathAnswer === villagerMathChallenge.correctAnswer

    setNightActions((prev) => ({
      ...prev,
      [actor.id]: {
        actorId: actor.id,
        targetId: selectedNightTargetId,
        secondTargetId:
          actor.character.id === 'morgath-kells' &&
          pyroAction === 'douse' &&
          pyroDoubleDouseReady
            ? secondNightTargetId
            : undefined,
        poisonTriggerRound:
          actor.character.id === 'nerissa-vhal' ? selectedPoisonRound : undefined,
        pyroAction:
          actor.character.id === 'morgath-kells' ? pyroAction : undefined,
        prophecyOutcome:
          actor.character.id === 'profeta-seita' ? prophecyOutcome : undefined,
        prophecyRound:
          actor.character.id === 'profeta-seita' ? prophecyRound : undefined,
        cleanseMarks:
          actor.character.id === 'lucien-draven' ? cleanseKillMarks : undefined,
        godfatherMode:
          actor.character.id === 'don-aurelio' ? godfatherMode : undefined,
        gamblerBetType:
          actor.character.id === 'kaelan-vance' ? gamblerBetType : undefined,
        mathAnsweredCorrectly: isMathCorrect,
      },
    }))
    setHasConfirmedTurnAction(true)

    if (actor.character.id === 'aldren-voss' && villagerMathNightEnabled) {
      const remainingSaves = Math.max(
        0,
        MAX_DIVINE_SAVES_PER_MATCH - (actor.divineSavesUsed ?? 0),
      )
      setPrivateCard({
        badge: 'Desafio do Aldeão',
        title: isMathCorrect
          ? 'Resposta correta — Bênção da noite ativada'
          : selectedMathAnswer !== null
            ? 'Resposta incorreta'
            : 'Desafio não respondido',
        highlight: isMathCorrect
          ? `Proteção ativa só nesta noite · ${remainingSaves} restante(s)`
          : `${remainingSaves} salvação(ões) restante(s) na partida`,
        detail: isMathCorrect
          ? 'Disponível em noites ilimitadas; a carga dura apenas esta noite e consome do limite de 3 salvações da partida se houver ataque letal.'
          : 'Sua ação noturna foi registrada sem carga ativa para esta noite.',
        tone: isMathCorrect ? 'emerald' : 'neutral',
      })
      return
    }

    if (actor.character.id === 'seraphine-vale' && target) {
      if (
        target.character.id === 'corvus-malum' &&
        !target.manipulatorCamouflageUsed
      ) {
        setPlayersState((prev) =>
          prev.map((p) =>
            p.id === target.id ? { ...p, manipulatorCamouflageUsed: true } : p,
          ),
        )
        setPrivateCard({
          badge: 'Investigação do Detetive',
          title: `Alvo investigado: ${target.player}`,
          highlight: 'Resultado: Inconclusivo',
          detail:
            'A camuflagem do alvo distorceu esta primeira leitura. A informação é sigilosa e sua ação noturna já foi concluída.',
          tone: 'amber',
        })
        return
      }

      const disguisedByMetamorph = Object.values(nightActions).some((act) => {
        const metamorph = playersState.find(
          (p) => p.id === act.actorId && p.alive,
        )
        return (
          metamorph?.character.id === 'vaelith-morcant' &&
          act.targetId === target.id
        )
      })

      const lucyWithoutCleanse =
        target.character.id === 'lucien-draven' &&
        !nightActions[target.id]?.cleanseMarks

      const apparentFaction =
        disguisedByMetamorph || lucyWithoutCleanse
          ? 'Cidade'
          : factions[target.character.faction].name

      setPrivateCard({
        badge: 'Investigação do Detetive',
        title: `Alvo investigado: ${target.player}`,
        highlight: `Facção aparente: ${apparentFaction}`,
        detail:
          'Leitura concluída em sigilo. Oculte a tela e passe o dispositivo para o próximo jogador.',
        tone: 'emerald',
      })
      return
    }

    if (actor.character.id === 'ilyan-noct' && target) {
      if (
        target.character.id === 'corvus-malum' &&
        !target.manipulatorCamouflageUsed
      ) {
        setPlayersState((prev) =>
          prev.map((p) =>
            p.id === target.id ? { ...p, manipulatorCamouflageUsed: true } : p,
          ),
        )
        setPrivateCard({
          badge: 'Visão do Vidente',
          title: `Alvo consultado: ${target.player}`,
          highlight: 'Resultado: Inconclusivo',
          detail:
            'Uma névoa impediu identificar a função exata nesta primeira consulta. Sua ação noturna foi registrada.',
          tone: 'amber',
        })
        return
      }

      setPrivateCard({
        badge: 'Visão do Vidente',
        title: `Alvo consultado: ${target.player}`,
        highlight: `Função revelada: ${target.character.role}`,
        detail:
          'Revelação privada registrada. Mantenha o sigilo e passe o dispositivo ao avançar.',
        tone: 'emerald',
      })
      return
    }

    if (actor.character.id === 'don-aurelio') {
      if (godfatherMode === 'skip_vote') {
        setPrivateCard({
          badge: 'O Poderoso Chefão',
          title: 'Votação suspensa para o dia',
          highlight: 'A Cidade será avisada ao amanhecer',
          detail: 'A votação desta rodada será pulada por sua influência.',
          tone: 'sky',
        })
      } else if (godfatherMode === 'shoot_gun' && target) {
        setPrivateCard({
          badge: 'O Poderoso Chefão',
          title: `Disparo preparado em ${target.player}`,
          highlight: 'Risco de 13% de auto-morte',
          detail:
            'O tiro será anunciado para toda a cidade na resolução da noite.',
          tone: 'amber',
        })
      } else {
        setPrivateCard({
          badge: 'O Poderoso Chefão',
          title: 'Noite observada em silêncio',
          highlight: 'Nenhuma ordem ativa emitida',
          detail: 'Seu turno foi concluído.',
          tone: 'neutral',
        })
      }
      return
    }

    if (actor.character.id === 'corvus-malum' && target) {
      setPrivateCard({
        badge: 'Manipulador',
        title: `Voto corrompido: ${target.player}`,
        highlight: 'Voto contará como abstenção',
        detail:
          'O alvo votará normalmente na próxima reunião, mas seu voto será anulado sem ele perceber.',
        tone: 'sky',
      })
      return
    }

    if (actor.character.id === 'kaelan-vance' && target) {
      const betLabel =
        gamblerBetType === 'vote_death'
          ? 'Eliminação por votação (+1 pt)'
          : gamblerBetType === 'night_death'
            ? 'Morte nesta noite (+2 pts)'
            : 'Sobreviver a esta noite (+1 pt)'
      setPrivateCard({
        badge: 'Apostador · Sorte Grande',
        title: `Aposta em ${target.player}`,
        highlight: betLabel,
        detail: `Pontuação atual: ${actor.gamblerPoints ?? 0}/5. Meta: 5 pontos para vencer sozinho.`,
        tone: 'amber',
      })
      return
    }

    if (actor.character.id === 'lucien-draven') {
      setPrivateCard({
        badge: 'Faxineiro',
        title: cleanseKillMarks
          ? 'Marcas de assassinato limpas'
          : 'Marcas mantidas nesta noite',
        highlight: cleanseKillMarks
          ? 'Rastros removidos'
          : 'Aparece como Cidade ao Detetive',
        detail: 'Sua escolha noturna foi salva em sigilo.',
        tone: 'neutral',
      })
      return
    }

    if (actor.character.id === 'morgath-kells') {
      if (pyroAction === 'ignite') {
        setPrivateCard({
          badge: 'Pirômano',
          title: 'Chamas preparadas',
          highlight: `${dousedTargetIds.length} alvo(s) banhado(s)`,
          detail:
            'Os alvos com gasolina sofrerão o ataque na resolução da noite.',
          tone: 'amber',
        })
      } else {
        const secondTarget = playersState.find(
          (p) => p.id === secondNightTargetId,
        )
        const names = [target?.player, secondTarget?.player].filter(Boolean)
        setPrivateCard({
          badge: 'Pirômano',
          title: 'Gasolina espalhada',
          highlight: names.length > 0 ? names.join(' e ') : 'Nenhum alvo',
          detail:
            'Os alvos permanecem marcados até você decidir atear fogo.',
          tone: 'amber',
        })
      }
      return
    }

    if (actor.character.id === 'profeta-seita' && target) {
      setPrivateCard({
        badge: 'Profeta da Seita',
        title: `Profecia selada: ${target.player}`,
        highlight: `Destino: ${prophecyOutcome.toUpperCase()} · Rodada ${prophecyRound}`,
        detail: 'A profecia ficará ativa até a rodada escolhida.',
        tone: 'sky',
      })
      return
    }

    if (actor.character.id === 'thorne-blackveil') {
      const fLabel =
        lastEliminatedByFaction && lastEliminatedByFaction !== 'desconhecida'
          ? factions[lastEliminatedByFaction].name
          : 'Desconhecida'
      setPrivateCard({
        badge: 'Necromante',
        title: 'Vestígios da última morte',
        highlight: `Origem: ${fLabel}`,
        detail: 'Privilégio passivo aplicado conforme a facção identificada.',
        tone: 'emerald',
      })
      return
    }

    if (
      actor.character.id === 'azrakh-malver' &&
      target &&
      target.character.faction !== 'seita'
    ) {
      if (target.cultAndCurseImmune) {
        setPrivateCard({
          badge: 'Líder da Seita',
          title: `Alvo resistente: ${target.player}`,
          highlight: 'Imune a convocação',
          detail: 'Este jogador não pode ser convertido para a Seita.',
          tone: 'amber',
        })
        return
      }
      setPrivateCard({
        badge: 'Líder da Seita',
        title: `Convocação enviada a ${target.player}`,
        highlight: 'Novo membro da Seita',
        detail:
          'O jogador receberá o aviso confidencial ao assumir o dispositivo.',
        tone: 'sky',
      })
      return
    }

    if (actor.character.id === 'nerissa-vhal' && target) {
      setPrivateCard({
        badge: 'Envenenadora',
        title: `Veneno aplicado em ${target.player}`,
        highlight: `Age na Rodada ${selectedPoisonRound}`,
        detail: 'O veneno permanece oculto até a rodada marcada ou cura.',
        tone: 'emerald',
      })
    } else if (target) {
      setPrivateCard({
        badge: 'Ação registrada',
        title: `Alvo escolhido: ${target.player}`,
        highlight: 'Registrado em sigilo',
        detail: 'Sua escolha foi salva. Oculte a tela e passe o dispositivo.',
        tone: 'emerald',
      })
    } else {
      setPrivateCard({
        badge: 'Turno concluído',
        title: 'Noite encerrada sem alvo',
        highlight: 'Nenhuma ação selecionada',
        detail:
          'Você pode ocultar a tela e passar o dispositivo para o próximo jogador.',
        tone: 'neutral',
      })
    }
  }

  function handleHideAndPassNightDevice() {
    resetNightTurnInputs()
    setNotice(null)

    const nextIdx = nightTurnIndex + 1
    if (nextIdx >= alivePlayers.length) {
      resolveNightAndBeginDay()
    } else {
      setNightTurnIndex(nextIdx)
    }
  }

  function handleCastVote() {
    const currentVoter = alivePlayers[voterIndex]
    if (!currentVoter) return

    if (!selectedVoteTargetId) {
      setNotice(
        'Selecione um jogador para votar ou clique em Avançar / Pular votação.',
      )
      return
    }

    const target = playersState.find((p) => p.id === selectedVoteTargetId)
    if (!target) return

    const isCorrupted = corruptedVoterIds.includes(currentVoter.id)
    const updatedTallies = isCorrupted
      ? { ...voteTallies }
      : {
          ...voteTallies,
          [target.id]: (voteTallies[target.id] ?? 0) + 1,
        }

    if (!isCorrupted) {
      setVoteRecords((prev) => [
        ...prev,
        { voterId: currentVoter.id, targetId: target.id, round },
      ])
    }

    setVoteTallies(updatedTallies)
    setNotice(null)
    appendLog(round, `${currentVoter.player} registrou seu voto.`)

    const nextVoterIdx = voterIndex + 1
    if (nextVoterIdx < alivePlayers.length) {
      setVoterIndex(nextVoterIdx)
      setSelectedVoteTargetId('')
      return
    }

    resolveVoteTallies(updatedTallies)
  }

  function resolveVoteTallies(tallies: Record<string, number>) {
    setSelectedVoteTargetId('')
    setVoteTallies({})
    setVoterIndex(0)
    setCorruptedVoterIds([])

    let topId: string | null = null
    let topVotes = 0
    let tie = false

    for (const [id, count] of Object.entries(tallies)) {
      if (count > topVotes) {
        topVotes = count
        topId = id
        tie = false
      } else if (count === topVotes && topVotes > 0) {
        tie = true
      }
    }

    if (!topId || topVotes === 0 || tie) {
      setNotice(
        'Votação encerrada sem eliminação (empate ou sem votos válidos).',
      )
      appendLog(round, 'Votação encerrada sem eliminação.')
      startNextRoundNight()
      return
    }

    const accused = playersState.find((p) => p.id === topId && p.alive)
    if (!accused) {
      startNextRoundNight()
      return
    }

    if (accused.character.role === 'Bobo da Corte') {
      const nextPlayers = playersState.map((item) =>
        item.id === accused.id ? { ...item, alive: false } : item,
      )
      setEliminatedByVoteIds((prev) => [...prev, accused.id])
      setPlayersState(nextPlayers)
      setPhase('encerrada')
      setWinnerSummary(
        `Vitória individual do Bobo da Corte (${accused.player}) — eliminado na votação!`,
      )
      appendLog(
        round,
        `Partida encerrada: ${accused.player} (Bobo da Corte) venceu por votação.`,
      )
      return
    }

    if (isImmuneRound) {
      setNotice(
        `${accused.player} foi o mais votado (${topVotes}), mas a Rodada ${round} está sob imunidade. Esta ação não pode eliminar ninguém durante a rodada de imunidade.`,
      )
      appendLog(
        round,
        `Eliminação de ${accused.player} por votação bloqueada pela imunidade.`,
      )
      startNextRoundNight()
      return
    }

    const eventsAfterVote: string[] = []
    let nextPlayers: MatchPlayerState[] = playersState.map((item) =>
      item.id === accused.id ? { ...item, alive: false } : item,
    )

    setEliminatedByVoteIds((prev) => [...prev, accused.id])

    Object.entries(activeGamblerBets).forEach(([gamblerId, bet]) => {
      if (
        bet.roundPlaced === round &&
        bet.betType === 'vote_death' &&
        bet.targetId === accused.id
      ) {
        nextPlayers = nextPlayers.map((p) =>
          p.id === gamblerId
            ? { ...p, gamblerPoints: (p.gamblerPoints ?? 0) + 1 }
            : p,
        )
      }
    })

    setLastEliminatedByFaction('desconhecida')
    nextPlayers = nextPlayers.map((p) => {
      if (p.character.id !== 'isolde-ravenna' || !p.bountyTargets) return p
      if (!p.bountyTargets.includes(accused.id)) return p
      return {
        ...p,
        bountyEliminatedTotal: (p.bountyEliminatedTotal ?? 0) + 1,
      }
    })

    nextPlayers = applyCultSuccessionIfLeaderDied(nextPlayers, eventsAfterVote)

    setPlayersState(nextPlayers)
    setNotice(
      `${accused.player} foi eliminado por votação (${topVotes} voto(s)).`,
    )
    appendLog(
      round,
      `${accused.player} foi eliminado por votação (${topVotes} voto(s)).`,
    )

    if (checkMatchEndCondition(nextPlayers, round, new Set([accused.id]))) {
      return
    }

    startNextRoundNight()
  }

  function handleSkipVoting(reasonText?: string) {
    setSelectedVoteTargetId('')
    setVoteTallies({})
    setVoterIndex(0)
    setCorruptedVoterIds([])
    const msg = reasonText ?? 'Votação encerrada / pulada. Ninguém foi eliminado.'
    setNotice(msg)
    appendLog(round, msg)
    startNextRoundNight()
  }

  const currentVoter = alivePlayers[voterIndex] ?? null
  const orderedLogRounds = Object.keys(logsByRound)
    .map(Number)
    .sort((a, b) => b - a)

  const fellowImpostors = currentNightPlayer
    ? playersState.filter(
        (p) =>
          p.id !== currentNightPlayer.id &&
          p.character.faction === 'impostores',
      )
    : []

  const markedKillTargetIds = useMemo(() => {
    const ids = new Set<string>()
    Object.values(nightActions).forEach((act) => {
      const actActor = playersState.find((p) => p.id === act.actorId)
      if (
        actActor &&
        currentNightPlayer &&
        actActor.id !== currentNightPlayer.id &&
        actActor.character.faction === 'impostores' &&
        act.targetId
      ) {
        ids.add(act.targetId)
      }
    })
    return ids
  }, [nightActions, playersState, currentNightPlayer])

  const hasNightTargetSelection = currentNightPlayer
    ? !NO_TARGET_CHARACTER_IDS.has(currentNightPlayer.character.id) &&
      !(
        currentNightPlayer.character.id === 'morgath-kells' &&
        pyroAction === 'ignite'
      ) &&
      !(
        currentNightPlayer.character.id === 'don-aurelio' &&
        godfatherMode !== 'shoot_gun'
      )
    : false

  const eligibleNightTargets = useMemo(() => {
    if (!currentNightPlayer) return []
    return alivePlayers.filter((p) => {
      if (
        currentNightPlayer.character.id === 'corvus-malum' ||
        currentNightPlayer.character.id === 'kaelan-vance'
      ) {
        return p.id !== currentNightPlayer.id
      }
      return true
    })
  }, [alivePlayers, currentNightPlayer])

  const rankedStats = useMemo(
    () =>
      Object.values(sessionStats.players).sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins
        if (b.survivedMatches !== a.survivedMatches) {
          return b.survivedMatches - a.survivedMatches
        }
        return b.correctVotes - a.correctVotes
      }),
    [sessionStats.players],
  )

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09070a] px-5 py-10 text-[#e8dfd0] sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,_rgba(185,28,28,0.26),_rgba(69,10,10,0.12)_42%,_rgba(9,7,10,0.98)_78%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
      />

      <div className="relative z-10 mx-auto max-w-2xl">
        <header className="rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-red-500">
              Entre Sombras · Um Dispositivo
            </p>

            <span className="rounded-xl border border-red-900/70 bg-[#09070a] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#e8dfd0]">
              Rodada {round} · {phaseLabels[phase]}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0] sm:text-4xl">
            Mesa da Partida
          </h1>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-red-950/50 pt-5">
            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Vivos
              </p>
              <p className="mt-1 text-xl font-black tabular-nums text-emerald-400">
                {alivePlayers.length}
                <span className="text-sm font-semibold text-neutral-500">
                  /{playersState.length}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Imunidade
              </p>
              <p className="mt-1 text-xs font-black uppercase text-amber-400 sm:text-sm">
                {isImmuneRound
                  ? `Ativa (${round}/${immunityRounds})`
                  : 'Encerrada'}
              </p>
            </div>

            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                Impostores
              </p>
              <p className="mt-1 text-xl font-black tabular-nums text-red-400">
                {impostorCount}
              </p>
            </div>
          </div>
        </header>

        {notice && (
          <div className="mt-4 rounded-xl border border-amber-700/75 bg-amber-950/35 p-4 text-xs leading-6 text-amber-200">
            {notice}
          </div>
        )}

        {phase === 'encerrada' && (
          <section className="mt-6 rounded-2xl border border-red-700/80 bg-gradient-to-b from-red-950/45 to-[#0b080d] p-6 text-center shadow-[0_20px_50px_rgba(127,29,29,0.28)]">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-red-400">
              Fim de jogo
            </p>
            <h2 className="mt-2 font-serif text-2xl font-black uppercase text-[#e8dfd0]">
              Partida encerrada
            </h2>
            <p className="mt-3 text-sm leading-7 text-neutral-200">
              {winnerSummary ?? 'A partida chegou ao fim.'}
            </p>

            <div className="mt-6 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  Placar da noite ({sessionStats.matchesCount} partida(s))
                </p>
                <button
                  type="button"
                  onClick={() => setSessionStats(clearSessionStore())}
                  className="rounded-lg border border-neutral-700 bg-[#09070a] px-2.5 py-1 text-[10px] font-bold uppercase text-neutral-400 transition hover:text-white"
                >
                  Zerar placar
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {rankedStats.map((stat) => {
                  const bluffRate =
                    stat.shadowMatches > 0
                      ? `${Math.round((stat.shadowWins / stat.shadowMatches) * 100)}%`
                      : '—'
                  return (
                    <div
                      key={stat.key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-950/60 bg-[#09070a]/90 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-bold text-[#e8dfd0]">
                        {stat.name}
                      </span>
                      <span className="text-neutral-300">
                        Vitórias: <strong>{stat.wins}</strong> · Vivos:{' '}
                        <strong>{stat.survivedMatches}</strong> · Mira:{' '}
                        <strong>
                          {stat.correctVotes}/{stat.votesCast}
                        </strong>{' '}
                        · Blefe Sombra: <strong>{bluffRate}</strong>
                      </span>
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={handleQuickRematch}
                className="mt-5 w-full rounded-xl border border-emerald-700/80 bg-emerald-950/40 px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-emerald-200 transition hover:border-emerald-500"
              >
                Revanche relâmpago (manter nomes)
              </button>
            </div>
          </section>
        )}

        {/* FASE 1: NOITE INDIVIDUAL */}
        {phase === 'noite' && currentNightPlayer && (
          <section className="mt-6 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-between gap-2 border-b border-red-950/50 pb-3">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-500">
                Noite · Jogador {nightTurnIndex + 1} de {alivePlayers.length}
              </p>
              <span className="rounded-lg border border-neutral-800 bg-[#09070a] px-2.5 py-1 text-xs font-semibold text-neutral-400">
                Rodada {round}
              </span>
            </div>

            {!isNightTurnActive ? (
              <div className="mt-6 rounded-2xl border border-red-950/55 bg-[#09070a]/95 p-6 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-neutral-500">
                  Passar dispositivo para
                </p>
                <h2 className="mt-3 font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0]">
                  {currentNightPlayer.player}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-neutral-400">
                  Assuma o dispositivo em sigilo para ver seu personagem e
                  confirmar sua ação desta noite.
                </p>
                <button
                  type="button"
                  onClick={handleAssumeNightTurn}
                  className="mt-7 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
                >
                  Assumir minha noite
                </button>
              </div>
            ) : (
              <div className="mt-5">
                {turnBanner && (
                  <div className="mb-4 rounded-xl border border-amber-600/80 bg-amber-950/40 p-4 text-xs leading-6 text-amber-200">
                    <strong className="uppercase tracking-wider text-amber-300">
                      Aviso confidencial:{' '}
                    </strong>
                    {turnBanner}
                  </div>
                )}

                <div className="rounded-xl border border-red-950/60 bg-[#09070a]/95 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-neutral-400">
                        Participante:{' '}
                        <strong className="text-[#e8dfd0]">
                          {currentNightPlayer.player}
                        </strong>
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-black uppercase text-[#e8dfd0]">
                        {currentNightPlayer.character.name}
                      </h2>
                    </div>

                    <span
                      className={`rounded-xl border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        factionBadgeClasses[
                          currentNightPlayer.character.faction
                        ]
                      }`}
                    >
                      {factions[currentNightPlayer.character.faction].name}
                    </span>
                  </div>

                  <p className="mt-1 text-xs font-semibold text-neutral-400">
                    {currentNightPlayer.character.role} ·{' '}
                    {currentNightPlayer.character.rarity.badgeText}
                  </p>
                </div>

                {currentNightPlayer.character.faction === 'impostores' && (
                  <div className="mt-4 rounded-xl border border-red-900/65 bg-red-950/25 p-4 text-xs leading-6">
                    <p className="font-bold uppercase tracking-wider text-red-400">
                      Rede dos Impostores
                    </p>
                    <p className="mt-1 text-neutral-300">
                      Aliados Impostores:{' '}
                      {fellowImpostors.length > 0
                        ? fellowImpostors
                            .map(
                              (imp) =>
                                `${imp.player} (${imp.alive ? 'Vivo' : 'Eliminado'})`,
                            )
                            .join(', ')
                        : 'Nenhum outro impostor na partida.'}
                    </p>
                    {markedKillTargetIds.size > 0 && (
                      <p className="mt-1.5 font-semibold text-amber-300">
                        Marca de assassinato ativa nesta rodada:{' '}
                        {Array.from(markedKillTargetIds)
                          .map(
                            (targetId) =>
                              playersState.find((p) => p.id === targetId)
                                ?.player,
                          )
                          .filter(Boolean)
                          .join(', ')}
                        .
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 space-y-2.5 rounded-xl border border-red-950/50 bg-[#09070a]/80 p-4 text-xs leading-6 text-neutral-300">
                  <p>
                    <strong className="text-[#e8dfd0]">Habilidade ativa:</strong>{' '}
                    {currentNightPlayer.character.activeAbility}
                  </p>
                  <p>
                    <strong className="text-[#e8dfd0]">
                      Habilidade passiva:
                    </strong>{' '}
                    {currentNightPlayer.character.passiveAbility}
                  </p>
                  {isImmuneRound && (
                    <p className="font-medium text-amber-400">
                      Esta ação não pode eliminar ninguém durante a rodada de
                      imunidade. Habilidades não letais continuam funcionando.
                    </p>
                  )}
                </div>

                {currentNightPlayer.character.id === 'aldren-voss' &&
                  villagerMathNightEnabled &&
                  villagerMathChallenge && (
                    <div className="mt-4 rounded-xl border border-emerald-900/65 bg-emerald-950/20 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold uppercase tracking-wider text-emerald-300">
                          Desafio Matemático Noturno (Noites ilimitadas)
                        </p>
                        <span className="rounded-md border border-emerald-800/70 bg-[#09070a] px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          Restantes na partida:{' '}
                          {Math.max(
                            0,
                            MAX_DIVINE_SAVES_PER_MATCH -
                              (currentNightPlayer.divineSavesUsed ?? 0),
                          )}
                          /{MAX_DIVINE_SAVES_PER_MATCH}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-[#e8dfd0]">
                        {villagerMathChallenge.prompt}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {villagerMathChallenge.options.map((option) => {
                          const isSelected = selectedMathAnswer === option
                          return (
                            <button
                              key={option}
                              type="button"
                              disabled={hasConfirmedTurnAction}
                              onClick={() => setSelectedMathAnswer(option)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                                isSelected
                                  ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                                  : 'border-neutral-800 bg-[#09070a] text-neutral-300 hover:border-emerald-800/70'
                              } disabled:opacity-50`}
                            >
                              {option}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                {currentNightPlayer.character.id === 'don-aurelio' && (
                  <div className="mt-4 rounded-xl border border-sky-900/65 bg-sky-950/25 p-4 text-xs">
                    <p className="font-bold uppercase tracking-wider text-sky-300">
                      Influência do Poderoso Chefão
                    </p>
                    <div className="mt-2.5 space-y-2">
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="godfatherMode"
                          disabled={hasConfirmedTurnAction}
                          checked={godfatherMode === 'none'}
                          onChange={() => setGodfatherMode('none')}
                        />
                        Apenas observar
                      </label>

                      {!currentNightPlayer.godfatherSkipUsed && (
                        <label className="flex items-center gap-2 text-neutral-200">
                          <input
                            type="radio"
                            name="godfatherMode"
                            disabled={hasConfirmedTurnAction}
                            checked={godfatherMode === 'skip_vote'}
                            onChange={() => setGodfatherMode('skip_vote')}
                          />
                          Pular próxima votação (toda a cidade será avisada)
                        </label>
                      )}

                      {currentNightPlayer.godfatherHasGun && (
                        <label className="flex items-center gap-2 text-amber-300">
                          <input
                            type="radio"
                            name="godfatherMode"
                            disabled={hasConfirmedTurnAction}
                            checked={godfatherMode === 'shoot_gun'}
                            onChange={() => setGodfatherMode('shoot_gun')}
                          />
                          Atirar com a arma do Policial (13% de risco de
                          auto-morte)
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {currentNightPlayer.character.id === 'kaelan-vance' && (
                  <div className="mt-4 rounded-xl border border-amber-900/65 bg-amber-950/25 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="font-bold uppercase tracking-wider text-amber-300">
                        Aposta da Morte
                      </p>
                      <span className="font-bold text-amber-400">
                        Pontos: {currentNightPlayer.gamblerPoints ?? 0}/5
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-2">
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="gamblerBet"
                          disabled={hasConfirmedTurnAction}
                          checked={gamblerBetType === 'night_death'}
                          onChange={() => setGamblerBetType('night_death')}
                        />
                        Morre nesta noite (+2 pontos)
                      </label>
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="gamblerBet"
                          disabled={hasConfirmedTurnAction}
                          checked={gamblerBetType === 'vote_death'}
                          onChange={() => setGamblerBetType('vote_death')}
                        />
                        Eliminado na próxima votação (+1 ponto)
                      </label>
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="gamblerBet"
                          disabled={hasConfirmedTurnAction}
                          checked={gamblerBetType === 'survive'}
                          onChange={() => setGamblerBetType('survive')}
                        />
                        Sobrevive a esta noite (+1 ponto)
                      </label>
                    </div>
                  </div>
                )}

                {currentNightPlayer.character.id === 'lucien-draven' && (
                  <div className="mt-4 rounded-xl border border-red-950/55 bg-[#09070a] p-4 text-xs">
                    <label className="flex items-center gap-2 text-neutral-200">
                      <input
                        type="checkbox"
                        disabled={hasConfirmedTurnAction}
                        checked={cleanseKillMarks}
                        onChange={(e) => setCleanseKillMarks(e.target.checked)}
                        className="accent-red-600"
                      />
                      Limpar marcas de assassinato nesta noite
                    </label>
                    <p className="mt-1.5 text-[11px] text-neutral-500">
                      Se não limpar marcas nesta noite, sua leitura para o
                      Detetive aparecerá como Cidade.
                    </p>
                  </div>
                )}

                {currentNightPlayer.character.id === 'morgath-kells' && (
                  <div className="mt-4 rounded-xl border border-amber-900/65 bg-amber-950/25 p-4 text-xs">
                    <p className="font-bold uppercase tracking-wider text-amber-300">
                      Ação do Pirômano
                    </p>
                    <div className="mt-2.5 flex gap-4">
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="pyroMode"
                          disabled={hasConfirmedTurnAction}
                          checked={pyroAction === 'douse'}
                          onChange={() => setPyroAction('douse')}
                        />
                        Banhar com gasolina
                      </label>
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="pyroMode"
                          disabled={hasConfirmedTurnAction}
                          checked={pyroAction === 'ignite'}
                          onChange={() => setPyroAction('ignite')}
                        />
                        Atear fogo ({dousedTargetIds.length} banhado(s))
                      </label>
                    </div>
                    {pyroDoubleDouseReady && pyroAction === 'douse' && (
                      <p className="mt-2 text-[11px] font-semibold text-emerald-300">
                        Bônus de 5 rodadas ativo: você pode escolher até 2 alvos
                        com gasolina nesta noite.
                      </p>
                    )}
                  </div>
                )}

                {currentNightPlayer.character.id === 'profeta-seita' && (
                  <div className="mt-4 rounded-xl border border-purple-900/65 bg-purple-950/25 p-4 text-xs">
                    <p className="font-bold uppercase tracking-wider text-purple-300">
                      Profecia de Vida ou Morte
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="prophecyOutcome"
                          disabled={hasConfirmedTurnAction}
                          checked={prophecyOutcome === 'morte'}
                          onChange={() => setProphecyOutcome('morte')}
                        />
                        Profetizar Morte
                      </label>
                      <label className="flex items-center gap-2 text-neutral-200">
                        <input
                          type="radio"
                          name="prophecyOutcome"
                          disabled={hasConfirmedTurnAction}
                          checked={prophecyOutcome === 'vida'}
                          onChange={() => setProphecyOutcome('vida')}
                        />
                        Profetizar Vida
                      </label>
                      <label className="flex items-center gap-2 text-neutral-300">
                        <span>Rodada:</span>
                        <input
                          type="number"
                          min={round}
                          max={round + 12}
                          disabled={hasConfirmedTurnAction}
                          value={prophecyRound}
                          onChange={(e) =>
                            setProphecyRound(
                              parseRoundInput(
                                e.target.value,
                                round,
                                round + 12,
                              ),
                            )
                          }
                          className="w-20 rounded-lg border border-neutral-700 bg-[#09070a] px-2 py-1 text-white"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {NO_TARGET_CHARACTER_IDS.has(
                  currentNightPlayer.character.id,
                ) && (
                  <div className="mt-4 rounded-xl border border-red-950/50 bg-[#09070a]/85 p-4 text-xs leading-6 text-neutral-400">
                    <p className="font-bold uppercase tracking-wider text-neutral-300">
                      Sem seleção de alvo nesta noite
                    </p>
                    <p className="mt-1">
                      Seu papel não exige escolher outro participante agora.
                      Confirme seu turno ou oculte e passe o dispositivo.
                    </p>
                  </div>
                )}

                {hasNightTargetSelection && (
                  <div className="mt-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                          Escolher alvo da noite
                        </label>
                        {selectedNightTargetId && !hasConfirmedTurnAction && (
                          <button
                            type="button"
                            onClick={() => setSelectedNightTargetId('')}
                            className="text-[11px] font-semibold text-neutral-400 hover:text-white"
                          >
                            Limpar alvo
                          </button>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={hasConfirmedTurnAction}
                          onClick={() => setSelectedNightTargetId('')}
                          className={`rounded-xl border p-3 text-left transition ${
                            selectedNightTargetId === ''
                              ? 'border-neutral-500 bg-neutral-800/80 text-white'
                              : 'border-red-950/50 bg-[#09070a] text-neutral-400 hover:border-red-900/70'
                          } disabled:opacity-50`}
                        >
                          <p className="text-xs font-bold uppercase tracking-wider">
                            Sem alvo / Observar
                          </p>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            Passar sem selecionar ninguém
                          </p>
                        </button>

                        {eligibleNightTargets.map((p) => {
                          const isSelected = selectedNightTargetId === p.id
                          const hasKillMark =
                            currentNightPlayer.character.faction ===
                              'impostores' && markedKillTargetIds.has(p.id)

                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={hasConfirmedTurnAction}
                              onClick={() => setSelectedNightTargetId(p.id)}
                              className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition ${
                                isSelected
                                  ? 'border-red-600 bg-red-950/50 text-white shadow-[0_0_0_1px_rgba(220,38,38,0.35)]'
                                  : 'border-red-950/50 bg-[#09070a] text-neutral-200 hover:border-red-800/70'
                              } disabled:opacity-50`}
                            >
                              <span className="truncate text-xs font-bold">
                                {p.player}
                              </span>

                              {hasKillMark ? (
                                <span className="shrink-0 rounded-md bg-amber-950/80 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                                  Alvo marcado
                                </span>
                              ) : isSelected ? (
                                <span className="shrink-0 text-xs font-black text-red-400">
                                  ●
                                </span>
                              ) : null}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {currentNightPlayer.character.id === 'morgath-kells' &&
                      pyroAction === 'douse' &&
                      pyroDoubleDouseReady && (
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-300">
                            Segundo alvo com gasolina (Bônus de 5 rodadas)
                          </label>
                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {eligibleNightTargets
                              .filter((p) => p.id !== selectedNightTargetId)
                              .map((p) => {
                                const isSecond = secondNightTargetId === p.id
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    disabled={hasConfirmedTurnAction}
                                    onClick={() =>
                                      setSecondNightTargetId(
                                        isSecond ? '' : p.id,
                                      )
                                    }
                                    className={`rounded-xl border p-3 text-left text-xs font-bold transition ${
                                      isSecond
                                        ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                                        : 'border-red-950/50 bg-[#09070a] text-neutral-300 hover:border-red-800/70'
                                    } disabled:opacity-50`}
                                  >
                                    {p.player}
                                  </button>
                                )
                              })}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                {currentNightPlayer.character.id === 'nerissa-vhal' &&
                  selectedNightTargetId && (
                    <div className="mt-4 rounded-xl border border-purple-900/65 bg-purple-950/25 p-4">
                      <label className="block text-xs font-bold uppercase tracking-wider text-purple-300">
                        Em qual rodada o veneno deve agir neste alvo?
                      </label>
                      <div className="mt-3 flex items-center gap-3">
                        <span className="text-xs text-neutral-300">Rodada:</span>
                        <input
                          type="number"
                          min={round}
                          max={round + 10}
                          disabled={hasConfirmedTurnAction}
                          value={selectedPoisonRound}
                          onChange={(e) =>
                            setSelectedPoisonRound(
                              parseRoundInput(
                                e.target.value,
                                round,
                                round + 10,
                              ),
                            )
                          }
                          className="w-24 rounded-lg border border-neutral-700 bg-[#09070a] px-3 py-2 text-sm font-bold text-white outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                  )}

                {privateCard && (
                  <div
                    className={`mt-5 rounded-2xl border p-4 shadow-md ${
                      privateCardToneClasses[privateCard.tone].wrapper
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          privateCardToneClasses[privateCard.tone].badge
                        }`}
                      >
                        {privateCard.badge}
                      </span>
                      <span
                        className={`text-xs font-black uppercase tracking-wider ${
                          privateCardToneClasses[privateCard.tone].highlight
                        }`}
                      >
                        {privateCard.highlight}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-black text-[#e8dfd0]">
                      {privateCard.title}
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-neutral-300">
                      {privateCard.detail}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={hasConfirmedTurnAction}
                    onClick={() => handleConfirmNightAction(currentNightPlayer)}
                    className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-4 py-3.5 text-xs font-bold uppercase tracking-widest text-neutral-200 transition hover:border-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {hasConfirmedTurnAction
                      ? 'Ação confirmada'
                      : 'Confirmar ação noturna'}
                  </button>

                  <button
                    type="button"
                    onClick={handleHideAndPassNightDevice}
                    className="flex-1 rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-4 py-3.5 text-xs font-bold uppercase tracking-widest text-white shadow-[0_10px_24px_rgba(127,29,29,0.3)] transition hover:border-red-500 hover:brightness-110"
                  >
                    Ocultar e passar dispositivo
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* FASE 2: DISCUSSÃO */}
        {phase === 'dia' && (
          <section className="mt-6 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-amber-400">
                Amanheceu · Discussão da Rodada {round}
              </p>

              <span
                className={`rounded-xl border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                  morningReport?.wasImmune
                    ? 'border-amber-700 bg-amber-950/40 text-amber-300'
                    : 'border-red-900 bg-red-950/40 text-red-400'
                }`}
              >
                {morningReport?.wasImmune
                  ? 'Rodada de Imunidade'
                  : 'Sem imunidade'}
              </span>
            </div>

            <h2 className="mt-3 font-serif text-2xl font-black uppercase text-[#e8dfd0]">
              Relatório do Amanhecer
            </h2>

            {morningReport?.skipVoteByGodfather && (
              <div className="mt-4 rounded-xl border border-sky-700 bg-sky-950/35 p-4 text-xs leading-6 text-sky-200">
                <strong className="uppercase tracking-wider text-sky-300">
                  Decreto do Poderoso Chefão:{' '}
                </strong>
                A Cidade pulou a votação desta rodada por decisão do Poderoso
                Chefão.
              </div>
            )}

            <div className="mt-4 rounded-xl border border-red-950/55 bg-[#09070a]/95 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Quem morreu na noite
              </p>
              {morningReport && morningReport.deaths.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {morningReport.deaths.map((deadName) => (
                    <p
                      key={deadName}
                      className="text-base font-black text-red-400"
                    >
                      † {deadName} morreu durante a noite.
                    </p>
                  ))}
                  <p className="mt-2 text-xs text-neutral-500">
                    As identidades dos participantes permanecem em segredo.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm font-semibold text-emerald-400">
                  Ninguém morreu esta noite.
                </p>
              )}
            </div>

            <div className="mt-4 rounded-xl border border-red-950/55 bg-[#09070a]/95 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Acontecimentos da noite
              </p>
              {morningReport && morningReport.events.length > 0 ? (
                <ul className="mt-3 space-y-2 text-xs leading-6 text-neutral-300">
                  {morningReport.events.map((ev, index) => (
                    <li
                      key={index}
                      className="border-b border-neutral-800/70 pb-2 last:border-b-0 last:pb-0"
                    >
                      • {ev}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-neutral-500">
                  A noite passou sem ações especiais registradas.
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {!morningReport?.skipVoteByGodfather && (
                <button
                  type="button"
                  onClick={advanceFromDiscussionToVoting}
                  className="flex-1 rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
                >
                  Avançar para votação
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  handleSkipVoting(
                    morningReport?.skipVoteByGodfather
                      ? 'A Cidade pulou a votação pelo Poderoso Chefão.'
                      : 'Discussão encerrada sem votação. Avançando para a próxima noite.',
                  )
                }
                className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-neutral-300 transition hover:border-neutral-400"
              >
                {morningReport?.skipVoteByGodfather
                  ? 'Avançar para próxima noite'
                  : 'Pular votação'}
              </button>
            </div>
          </section>
        )}

        {/* FASE 3: VOTAÇÃO */}
        {phase === 'votacao' && currentVoter && (
          <section className="mt-6 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-500">
                Votação · Eleitor {voterIndex + 1} de {alivePlayers.length}
              </p>
              <span className="rounded-lg border border-neutral-800 bg-[#09070a] px-2.5 py-1 text-xs font-semibold text-neutral-400">
                Rodada {round}
              </span>
            </div>

            <h2 className="mt-3 font-serif text-2xl font-black uppercase text-[#e8dfd0]">
              Vez de votar: {currentVoter.player}
            </h2>
            {silencedPlayerIds.includes(currentVoter.id) && (
              <div className="mt-3 rounded-xl border border-purple-700/70 bg-purple-950/35 px-4 py-2.5 text-xs font-semibold text-purple-200">
                Você está silenciado neste Dia: evite falar na discussão, mas
                seu voto ainda pode ser registrado.
              </div>
            )}
            <p className="mt-2 text-xs leading-6 text-neutral-400">
              Escolha um participante nos cartões abaixo para registrar o voto,
              avance para apurar os votos atuais ou pule a votação.
            </p>

            <div className="mt-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300">
                Escolher alvo do voto
              </label>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {alivePlayers.map((target) => {
                  const isSelected = selectedVoteTargetId === target.id
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setSelectedVoteTargetId(target.id)}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-red-600 bg-red-950/50 text-white shadow-[0_0_0_1px_rgba(220,38,38,0.35)]'
                          : 'border-red-950/50 bg-[#09070a] text-neutral-200 hover:border-red-800/70'
                      }`}
                    >
                      <span className="truncate text-xs font-bold">
                        {target.player}
                      </span>
                      {isSelected && (
                        <span className="text-xs font-black text-red-400">
                          ●
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleCastVote}
                  className="flex-1 rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
                >
                  Confirmar voto
                </button>

                <button
                  type="button"
                  onClick={() => resolveVoteTallies(voteTallies)}
                  className="flex-1 rounded-xl border border-amber-700/80 bg-amber-950/40 px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-amber-200 transition hover:border-amber-500"
                >
                  Avançar e apurar votos
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleSkipVoting()}
                className="w-full rounded-xl border border-neutral-700 bg-[#09070a] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-neutral-300 transition hover:border-neutral-400"
              >
                Pular votação
              </button>
            </div>
          </section>
        )}

        {/* ESTADO DOS PARTICIPANTES */}
        <section className="mt-6 rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
              Participantes
            </h2>
            <span className="rounded-lg border border-neutral-800 bg-[#09070a] px-2.5 py-1 text-xs font-semibold text-neutral-400">
              {alivePlayers.length} vivos
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {playersState.map((item, index) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                  item.alive
                    ? 'border-red-950/50 bg-[#09070a]'
                    : 'border-neutral-900 bg-neutral-950/60 opacity-55'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                    #{String(index + 1).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[#e8dfd0]">
                    {item.player}
                  </p>
                </div>

                <span
                  className={`rounded-lg px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    item.alive
                      ? 'bg-emerald-950/70 text-emerald-300'
                      : 'bg-red-950/70 text-red-400'
                  }`}
                >
                  {item.alive ? 'Vivo' : 'Eliminado'}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* REGISTRO POR RODADA */}
        <section className="mt-6 rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
            Registro por rodada
          </h2>

          <div className="mt-4 space-y-3.5">
            {orderedLogRounds.map((roundNum) => (
              <div
                key={roundNum}
                className="rounded-xl border border-red-950/45 bg-[#09070a] p-4"
              >
                <p className="text-xs font-black uppercase tracking-widest text-red-500">
                  Rodada {roundNum}
                </p>

                <ul className="mt-2.5 space-y-1.5 text-xs leading-6 text-neutral-300">
                  {(logsByRound[roundNum] ?? []).map((entry, idx) => (
                    <li
                      key={idx}
                      className="border-b border-neutral-800/60 pb-1.5 last:border-b-0 last:pb-0"
                    >
                      {entry}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={onNewDistribution}
            className="w-full rounded-xl border border-neutral-700 bg-[#120e14]/90 px-6 py-4 text-xs font-bold uppercase tracking-widest text-neutral-200 transition hover:border-red-700 hover:text-white"
          >
            Nova distribuição
          </button>

          <button
            type="button"
            onClick={onExitToHome}
            className="w-full rounded-xl border border-neutral-800 bg-[#09070a]/80 px-6 py-4 text-xs font-bold uppercase tracking-widest text-neutral-500 transition hover:text-white"
          >
            Encerrar e voltar ao início
          </button>
        </div>
      </div>
    </main>
  )
}

export default Match