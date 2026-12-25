import { useEffect, useMemo, useRef, useState } from 'react'
import {
  characters,
  factions,
  type Character,
  type FactionId,
} from '../../data/characters'
import { AttractionCharacterPicker } from '../../components/AttractionCharacterPicker'

export interface PlayerAssignment {
  player: string
  character: Character
}

interface DistributionProps {
  players: string[]
  onBack: () => void
  onComplete: (assignments: PlayerAssignment[]) => void
}

type DistributionMode = 'automatic' | 'manual'

const FACTION_ORDER: FactionId[] = [
  'cidade',
  'impostores',
  'seita',
  'independentes',
]

const ATTRACTION_WEIGHT_MULTIPLIER = 3.5
const ALLOW_DUPLICATE_CHARACTER_IDS = new Set(['aldren-voss'])

// Núcleo / prioridades por facção (Envenenadora nerissa-vhal fica livre)
const IMPOSTOR_KILLER_PRIORITY_IDS = ['malachar-veyne']
const CULT_CORE_PRIORITY_IDS = ['azrakh-malver']

// Regras objetivas de dependência (só entram na trava quando falta base/mesa)
const IMPOSTOR_NEEDS_KILLER_AND_TABLE = new Set(['lucien-draven'])
const IMPOSTOR_NEEDS_MULTI_OR_TABLE = new Set(['vaelith-morcant'])
const CULT_NEEDS_CORE_AND_SLOTS = new Set([
  'soren-malakor',
  'vespera-nox',
])
const INDEPENDENT_NEEDS_LONGER_TABLE = new Set(['thorne-blackveil'])

function getFactionPool(): Record<FactionId, Character[]> {
  return {
    cidade: characters.filter((c) => c.faction === 'cidade'),
    impostores: characters.filter((c) => c.faction === 'impostores'),
    seita: characters.filter((c) => c.faction === 'seita'),
    independentes: characters.filter((c) => c.faction === 'independentes'),
  }
}

function getAldrenCharacter(pool?: Character[]): Character | null {
  return (
    characters.find((c) => c.id === 'aldren-voss') ??
    pool?.find((c) => ALLOW_DUPLICATE_CHARACTER_IDS.has(c.id)) ??
    null
  )
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function getRarityBaseWeight(character: Character): number {
  const tier = character.rarity?.tier
  if (tier === 'comum') return 4
  if (tier === 'raro') return 3
  if (tier === 'epico') return 2
  return 1
}

function pickWeightedCharacter(
  candidates: Character[],
  attractedCharacterId: string | null,
): Character | null {
  if (candidates.length === 0) return null

  const weights = candidates.map((item) => {
    const baseWeight = getRarityBaseWeight(item)
    if (attractedCharacterId && item.id === attractedCharacterId) {
      return baseWeight * ATTRACTION_WEIGHT_MULTIPLIER
    }
    return baseWeight
  })

  const totalWeight = weights.reduce((acc, w) => acc + w, 0)
  if (totalWeight <= 0) {
    return candidates[Math.floor(Math.random() * candidates.length)] ?? null
  }

  let roll = Math.random() * totalWeight
  let chosen = candidates[candidates.length - 1]

  for (let idx = 0; idx < candidates.length; idx += 1) {
    roll -= weights[idx]
    if (roll <= 0) {
      chosen = candidates[idx]
      break
    }
  }

  return chosen ?? null
}

function pickFactionCharactersWithDependencies(params: {
  faction: FactionId
  pool: Character[]
  count: number
  totalPlayers: number
  attractedCharacterId: string | null
  usedGlobalIds: Set<string>
}): Character[] {
  const {
    faction,
    pool,
    count,
    totalPlayers,
    attractedCharacterId,
    usedGlobalIds,
  } = params
  if (count <= 0 || pool.length === 0) return []

  const picked: Character[] = []
  const aldrenCharacter = getAldrenCharacter(pool)

  const takeSpecificIfAvailable = (ids: string[]) => {
    for (const id of ids) {
      if (picked.length >= count) break
      if (usedGlobalIds.has(id)) continue
      const match = pool.find((c) => c.id === id)
      if (match) {
        picked.push(match)
        usedGlobalIds.add(match.id)
      }
    }
  }

  if (faction === 'impostores') {
    takeSpecificIfAvailable(IMPOSTOR_KILLER_PRIORITY_IDS)
  }

  if (faction === 'seita') {
    takeSpecificIfAvailable(CULT_CORE_PRIORITY_IDS)
  }

  for (let i = picked.length; i < count; i += 1) {
    const hasImpostorKiller =
      faction !== 'impostores' ||
      picked.some((c) => IMPOSTOR_KILLER_PRIORITY_IDS.includes(c.id))
    const hasCultCore =
      faction !== 'seita' ||
      picked.some((c) => CULT_CORE_PRIORITY_IDS.includes(c.id))

    const unusedInPool = pool.filter((item) => {
      if (
        !ALLOW_DUPLICATE_CHARACTER_IDS.has(item.id) &&
        usedGlobalIds.has(item.id)
      ) {
        return false
      }

      if (faction === 'impostores') {
        if (
          IMPOSTOR_NEEDS_KILLER_AND_TABLE.has(item.id) &&
          (!hasImpostorKiller || totalPlayers < 6)
        ) {
          return false
        }
        if (
          IMPOSTOR_NEEDS_MULTI_OR_TABLE.has(item.id) &&
          count < 2 &&
          totalPlayers < 6
        ) {
          return false
        }
      }

      if (faction === 'seita') {
        if (
          CULT_NEEDS_CORE_AND_SLOTS.has(item.id) &&
          (!hasCultCore || totalPlayers < 7 || count < 2)
        ) {
          return false
        }
      }

      if (faction === 'independentes') {
        if (
          INDEPENDENT_NEEDS_LONGER_TABLE.has(item.id) &&
          totalPlayers <= 5
        ) {
          return false
        }
      }

      return true
    })

    const candidates =
      unusedInPool.length > 0
        ? unusedInPool
        : aldrenCharacter
          ? [aldrenCharacter]
          : pool

    const chosen = pickWeightedCharacter(candidates, attractedCharacterId)
    if (!chosen) continue

    picked.push(chosen)
    if (!ALLOW_DUPLICATE_CHARACTER_IDS.has(chosen.id)) {
      usedGlobalIds.add(chosen.id)
    }
  }

  return picked
}

function getSuggestedCounts(totalPlayers: number): Record<FactionId, number> {
  const safePlayers = Math.max(1, totalPlayers)
  const impostors =
    safePlayers <= 5 ? 1 : safePlayers <= 9 ? 2 : safePlayers <= 14 ? 3 : 4
  const cult = safePlayers >= 7 ? 1 : 0
  const independents = safePlayers >= 8 ? 1 : 0
  const cidade = Math.max(1, safePlayers - impostors - cult - independents)

  return {
    cidade,
    impostores: impostors,
    seita: cult,
    independentes: independents,
  }
}

function validateManualCounts(
  counts: Record<FactionId, number>,
  totalPlayers: number,
  pools: Record<FactionId, Character[]>,
): string[] {
  const errors: string[] = []
  const sum = FACTION_ORDER.reduce((acc, f) => acc + (counts[f] ?? 0), 0)

  if (sum !== totalPlayers) {
    errors.push(
      `Total distribuído (${sum}) precisa ser igual ao número de jogadores (${totalPlayers}).`,
    )
  }

  if ((counts.cidade ?? 0) < 1) {
    errors.push('A facção Cidade precisa de pelo menos 1 participante.')
  }

  if ((counts.impostores ?? 0) < 1) {
    errors.push('A facção Impostores precisa de pelo menos 1 participante.')
  }

  const maxAllowedImpostors = Math.max(1, Math.floor((totalPlayers - 1) / 2))
  if ((counts.impostores ?? 0) > maxAllowedImpostors) {
    errors.push(
      `Muitos Impostores para ${totalPlayers} jogadores (máximo recomendado: ${maxAllowedImpostors}).`,
    )
  }

  if ((counts.seita ?? 0) > 0 && totalPlayers < 7) {
    errors.push('Seita exige pelo menos 7 jogadores para não quebrar o fluxo.')
  }

  if ((counts.seita ?? 0) > pools.seita.length) {
    errors.push(
      `Seita excede o elenco único disponível (${pools.seita.length}).`,
    )
  }

  if ((counts.independentes ?? 0) > pools.independentes.length) {
    errors.push(
      `Independentes excedem o elenco único disponível (${pools.independentes.length}).`,
    )
  }

  if ((counts.impostores ?? 0) > pools.impostores.length) {
    errors.push(
      `Impostores excedem o elenco único disponível (${pools.impostores.length}).`,
    )
  }

  return errors
}

function buildAssignmentsFromCounts(
  players: string[],
  counts: Record<FactionId, number>,
  pools: Record<FactionId, Character[]>,
  attractedCharacterId: string | null,
): PlayerAssignment[] {
  if (players.length === 0) return []

  const usedGlobalIds = new Set<string>()
  const deck: Character[] = []

  for (const faction of FACTION_ORDER) {
    const picked = pickFactionCharactersWithDependencies({
      faction,
      pool: pools[faction],
      count: counts[faction] ?? 0,
      totalPlayers: players.length,
      attractedCharacterId,
      usedGlobalIds,
    })
    deck.push(...picked)
  }

  const fallbackChar = getAldrenCharacter() ?? characters[0]
  const shuffledDeck = shuffleArray(deck)

  return players.map((player, index) => ({
    player,
    character: shuffledDeck[index] ?? fallbackChar,
  }))
}

function Distribution({
  players,
  onBack,
  onComplete,
}: DistributionProps) {
  const totalPlayers = players.length
  const playersKey = players.join('\u0000')

  const factionPools = useMemo(() => getFactionPool(), [])

  const [mode, setMode] = useState<DistributionMode>('automatic')
  const [manualCounts, setManualCounts] = useState<Record<FactionId, number>>(
    () => getSuggestedCounts(totalPlayers),
  )
  const [attractionEnabled, setAttractionEnabled] = useState(false)
  const [attractionCharacterId, setAttractionCharacterId] = useState<
    string | null
  >(null)

  const activeAttractionId = attractionEnabled ? attractionCharacterId : null

  const [assignments, setAssignments] = useState<PlayerAssignment[]>(() =>
    buildAssignmentsFromCounts(
      players,
      getSuggestedCounts(totalPlayers),
      factionPools,
      null,
    ),
  )

  const initializedPlayersKeyRef = useRef<string | null>(null)
  const prevAttractionIdRef = useRef<string | null>(activeAttractionId)

  useEffect(() => {
    if (initializedPlayersKeyRef.current === playersKey) return
    initializedPlayersKeyRef.current = playersKey

    const suggested = getSuggestedCounts(totalPlayers)
    setMode('automatic')
    setManualCounts(suggested)
    setAssignments(
      buildAssignmentsFromCounts(
        players,
        suggested,
        factionPools,
        activeAttractionId,
      ),
    )
  }, [playersKey, totalPlayers, players, factionPools, activeAttractionId])

  useEffect(() => {
    if (prevAttractionIdRef.current === activeAttractionId) return
    prevAttractionIdRef.current = activeAttractionId

    const countsToUse =
      mode === 'automatic' ? getSuggestedCounts(totalPlayers) : manualCounts

    if (
      mode === 'manual' &&
      validateManualCounts(countsToUse, totalPlayers, factionPools).length > 0
    ) {
      return
    }

    setAssignments(
      buildAssignmentsFromCounts(
        players,
        countsToUse,
        factionPools,
        activeAttractionId,
      ),
    )
  }, [activeAttractionId, mode, totalPlayers, manualCounts, factionPools, players])

  const validationErrors = useMemo(
    () =>
      mode === 'manual'
        ? validateManualCounts(manualCounts, totalPlayers, factionPools)
        : [],
    [mode, manualCounts, totalPlayers, factionPools],
  )

  const currentManualSum = useMemo(
    () => FACTION_ORDER.reduce((acc, f) => acc + (manualCounts[f] ?? 0), 0),
    [manualCounts],
  )

  const isManualValid =
    totalPlayers > 0 && (mode === 'automatic' || validationErrors.length === 0)

  const cityExceedsUniquePool =
    (manualCounts.cidade ?? 0) > factionPools.cidade.length

  function handleSelectMode(nextMode: DistributionMode) {
    setMode(nextMode)
    const countsToUse =
      nextMode === 'automatic' ? getSuggestedCounts(totalPlayers) : manualCounts

    if (
      nextMode === 'manual' &&
      validateManualCounts(countsToUse, totalPlayers, factionPools).length > 0
    ) {
      return
    }

    setAssignments(
      buildAssignmentsFromCounts(
        players,
        countsToUse,
        factionPools,
        activeAttractionId,
      ),
    )
  }

  function adjustFactionCount(faction: FactionId, delta: number) {
    setManualCounts((prev) => {
      const nextCounts: Record<FactionId, number> = {
        ...prev,
        [faction]: Math.max(
          0,
          Math.min(totalPlayers, (prev[faction] ?? 0) + delta),
        ),
      }

      if (
        mode === 'manual' &&
        validateManualCounts(nextCounts, totalPlayers, factionPools).length === 0
      ) {
        setAssignments(
          buildAssignmentsFromCounts(
            players,
            nextCounts,
            factionPools,
            activeAttractionId,
          ),
        )
      }

      return nextCounts
    })
  }

  function handleApplySuggestedBalance() {
    const suggested = getSuggestedCounts(totalPlayers)
    setManualCounts(suggested)
    setAssignments(
      buildAssignmentsFromCounts(
        players,
        suggested,
        factionPools,
        activeAttractionId,
      ),
    )
  }

  function handleDrawCharacters() {
    if (!isManualValid) return

    const countsToUse =
      mode === 'automatic' ? getSuggestedCounts(totalPlayers) : manualCounts

    setAssignments(
      buildAssignmentsFromCounts(
        players,
        countsToUse,
        factionPools,
        activeAttractionId,
      ),
    )
  }

  function handleConfirm() {
    if (!isManualValid) return

    const countsToUse =
      mode === 'automatic' ? getSuggestedCounts(totalPlayers) : manualCounts

    const finalAssignments =
      assignments.length === players.length
        ? assignments
        : buildAssignmentsFromCounts(
            players,
            countsToUse,
            factionPools,
            activeAttractionId,
          )

    onComplete(finalAssignments)
  }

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

      <div className="relative z-10 mx-auto max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-8 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
        >
          ← Voltar
        </button>

        <header className="mb-8 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_20px_55px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.4em] text-red-500">
            Preparação · {totalPlayers} participantes
          </p>

          <h1 className="font-serif text-4xl font-black uppercase tracking-wider text-[#e8dfd0]">
            Distribuição
          </h1>

          <p className="mt-3 text-sm leading-7 text-neutral-300/80">
            Escolha entre sorteio automático ou composição manual com validação
            de equilíbrio e unicidade (exceção apenas para Aldren Voss).
          </p>
        </header>

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleSelectMode('automatic')}
            className={`rounded-2xl border p-4 text-left transition ${
              mode === 'automatic'
                ? 'border-red-600/90 bg-gradient-to-b from-red-950/65 to-[#110c12] text-white shadow-[0_12px_30px_rgba(153,27,27,0.22),inset_0_1px_0_rgba(255,255,255,0.07)]'
                : 'border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 text-neutral-400 hover:border-red-800/80'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-400">
              Legado
            </p>
            <p className="mt-1 font-serif text-base font-black uppercase tracking-wider">
              Automático
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              Equilibra automaticamente as facções conforme o número de
              jogadores.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleSelectMode('manual')}
            className={`rounded-2xl border p-4 text-left transition ${
              mode === 'manual'
                ? 'border-red-600/90 bg-gradient-to-b from-red-950/65 to-[#110c12] text-white shadow-[0_12px_30px_rgba(153,27,27,0.22),inset_0_1px_0_rgba(255,255,255,0.07)]'
                : 'border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 text-neutral-400 hover:border-red-800/80'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400">
              Controle total
            </p>
            <p className="mt-1 font-serif text-base font-black uppercase tracking-wider">
              Manual
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              Defina quantos slots cada facção terá com validação estrita de
              equilíbrio.
            </p>
          </button>
        </section>

        {mode === 'manual' && (
          <section className="mb-6 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-950/50 pb-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
                  Composição por facção
                </h2>
                <p className="mt-1 text-xs text-neutral-400">
                  Slots alocados:{' '}
                  <strong
                    className={
                      currentManualSum === totalPlayers
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    {currentManualSum} / {totalPlayers}
                  </strong>
                </p>
              </div>

              <button
                type="button"
                onClick={handleApplySuggestedBalance}
                className="rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-600"
              >
                Auto-balancear
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FACTION_ORDER.map((faction) => {
                const count = manualCounts[faction] ?? 0
                const maxPool = factionPools[faction].length
                return (
                  <div
                    key={faction}
                    className="flex items-center justify-between rounded-xl border border-red-950/50 bg-[#0b090d] p-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#e8dfd0]">
                        {factions[faction].name}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Elenco único: {maxPool}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => adjustFactionCount(faction, -1)}
                        disabled={count <= 0}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-700 bg-[#120e14] text-base font-bold text-neutral-200 transition hover:border-red-600 disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-black tabular-nums text-white">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustFactionCount(faction, 1)}
                        disabled={count >= totalPlayers}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-700 bg-[#120e14] text-base font-bold text-neutral-200 transition hover:border-red-600 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {cityExceedsUniquePool && (
              <div className="mt-4 rounded-xl border border-amber-800/70 bg-amber-950/30 p-3 text-xs text-amber-200">
                Cidade acima do elenco único: as vagas extras serão preenchidas
                com <strong>Aldren Voss</strong>.
              </div>
            )}

            {validationErrors.length > 0 ? (
              <div className="mt-4 rounded-xl border border-red-800/80 bg-red-950/35 p-3.5 text-xs text-red-200">
                <p className="font-bold uppercase tracking-wider text-red-400">
                  Ajustes necessários para equilibrar:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  {validationErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-emerald-800/70 bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-300">
                Distribuição manual válida e equilibrada para {totalPlayers}{' '}
                jogadores.
              </div>
            )}
          </section>
        )}

        <section className="mb-6 rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#e8dfd0]">
                Lei da Atração
              </p>
              <p className="mt-0.5 text-xs text-neutral-400">
                Aumenta o peso do personagem escolhido durante o sorteio oculto
                da facção correspondente.
              </p>
            </div>
            <input
              type="checkbox"
              checked={attractionEnabled}
              onChange={(e) => {
                const next = e.target.checked
                setAttractionEnabled(next)
                if (!next) setAttractionCharacterId(null)
              }}
              className="h-4 w-4 accent-red-600"
            />
          </label>

          <AttractionCharacterPicker
            enabled={attractionEnabled}
            selectedCharacterId={attractionCharacterId}
            onChangeCharacterId={setAttractionCharacterId}
          />
        </section>

        <section className="rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#151017]/92 to-[#0c090e]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
              Slots sorteados (ocultos na revelação)
            </h2>
            <button
              type="button"
              onClick={handleDrawCharacters}
              disabled={!isManualValid}
              className="rounded-xl border border-neutral-700 bg-[#09070a] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sortear novamente
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {assignments.map((item, idx) => (
              <div
                key={`${item.player}-${idx}`}
                className="flex items-center justify-between rounded-xl border border-red-950/45 bg-[#0b090d] px-3.5 py-3"
              >
                <span className="truncate text-xs font-bold text-[#e8dfd0]">
                  {String(idx + 1).padStart(2, '0')} · {item.player}
                </span>
                <span className="rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  Oculto
                </span>
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!isManualValid || assignments.length === 0}
          className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-8 py-4 text-sm font-bold uppercase tracking-[0.25em] text-white shadow-[0_12px_32px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Iniciar revelação secreta
        </button>
      </div>
    </main>
  )
}

export default Distribution