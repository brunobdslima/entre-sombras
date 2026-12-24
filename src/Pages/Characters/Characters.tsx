import { useEffect, useMemo, useRef, useState } from 'react'
import {
  characters,
  factions,
  getRarityBadgeClasses,
  rarityClasses,
  type Character,
  type FactionId,
  type RarityTier,
} from '../../data/characters'
import {
  type CharacterTrophiesMap,
  MAX_CHARACTER_TROPHIES,
  getPrestigeBadge,
} from '../../utils/characterPrestige'
import {
  countCharactersByFaction,
  filterCharacters,
  warnDuplicateCharacterIds,
} from '../../utils/characterFilters'
import CharacterSheetPanel from './CharacterSheetPanel'

interface CharactersProps {
  characterTrophies?: CharacterTrophiesMap
  onBack: () => void
}

function supportsHoverPointer(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function Characters({ characterTrophies = {}, onBack }: CharactersProps) {
  const [search, setSearch] = useState('')
  const [selectedFaction, setSelectedFaction] = useState<'all' | FactionId>('all')
  const [selectedRarity, setSelectedRarity] = useState<'all' | RarityTier>('all')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [pinnedByTap, setPinnedByTap] = useState(false)

  const hoverOpenTimerRef = useRef<number | null>(null)

  useEffect(() => {
    warnDuplicateCharacterIds(characters)
  }, [])

  const factionCounts = useMemo(() => countCharactersByFaction(characters), [])

  const filteredCharacters = useMemo(
    () =>
      filterCharacters(characters, {
        search,
        faction: selectedFaction,
        rarity: selectedRarity,
      }),
    [search, selectedFaction, selectedRarity],
  )

  const activeIndex = useMemo(() => {
    if (!activeId) return -1
    return filteredCharacters.findIndex((item) => item.id === activeId)
  }, [activeId, filteredCharacters])

  const activeCharacter: Character | null =
    activeIndex >= 0 ? filteredCharacters[activeIndex] : null

  useEffect(() => {
    if (!activeCharacter) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveId(null)
        setPinnedByTap(false)
      } else if (event.key === 'ArrowRight' && filteredCharacters.length > 1) {
        const nextIndex = (activeIndex + 1) % filteredCharacters.length
        setActiveId(filteredCharacters[nextIndex].id)
      } else if (event.key === 'ArrowLeft' && filteredCharacters.length > 1) {
        const prevIndex =
          (activeIndex - 1 + filteredCharacters.length) %
          filteredCharacters.length
        setActiveId(filteredCharacters[prevIndex].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeCharacter, activeIndex, filteredCharacters])

  // Trava scroll no mobile apenas quando a ficha estiver fixada por toque
  useEffect(() => {
    if (!pinnedByTap || !activeCharacter) return
    const isMobile = window.matchMedia('(max-width: 1023px)').matches
    if (!isMobile) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [pinnedByTap, activeCharacter])

  useEffect(() => {
    return () => {
      if (hoverOpenTimerRef.current !== null) {
        window.clearTimeout(hoverOpenTimerRef.current)
      }
    }
  }, [])

  function handleCardMouseEnter(character: Character) {
    if (!supportsHoverPointer() || pinnedByTap) return
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current)
    }
    hoverOpenTimerRef.current = window.setTimeout(() => {
      setActiveId(character.id)
    }, 60)
  }

  function handleCardClick(character: Character) {
    if (pinnedByTap && activeId === character.id) {
      setActiveId(null)
      setPinnedByTap(false)
      return
    }
    setActiveId(character.id)
    setPinnedByTap(true)
  }

  function closeSheet() {
    setActiveId(null)
    setPinnedByTap(false)
  }

  function goPrevious() {
    if (filteredCharacters.length <= 1) return
    const prevIndex =
      (activeIndex - 1 + filteredCharacters.length) % filteredCharacters.length
    setActiveId(filteredCharacters[prevIndex].id)
  }

  function goNext() {
    if (filteredCharacters.length <= 1) return
    const nextIndex = (activeIndex + 1) % filteredCharacters.length
    setActiveId(filteredCharacters[nextIndex].id)
  }

  const activeTrophies = activeCharacter
    ? Math.min(
        MAX_CHARACTER_TROPHIES,
        Math.max(0, Number(characterTrophies[activeCharacter.id] ?? 0)),
      )
    : 0

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09070a] px-5 py-10 text-[#e8dfd0] sm:px-8">
      {/* Camadas atmosféricas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,_rgba(185,28,28,0.26),_rgba(69,10,10,0.12)_42%,_rgba(9,7,10,0.98)_78%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
        >
          ← Voltar ao início
        </button>

        <header className="mb-7 space-y-5 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_20px_55px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.42em] text-red-500">
              Elenco de Entre Sombras
            </p>
            <h1 className="font-serif text-3xl font-black uppercase tracking-[0.06em] text-[#e8dfd0] sm:text-4xl">
              Personagens e Prestígio
            </h1>
            <p className="mt-2 text-xs leading-6 text-neutral-300/80">
              No PC, passe o mouse para pré-visualizar ou clique para fixar. No
              celular, toque no card para abrir a ficha completa.
            </p>
          </div>

          {/* Busca + Filtro por raridade */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, função, habilidade ou história..."
              className="w-full rounded-xl border border-red-950/55 bg-[#09070a]/90 px-4 py-2.5 text-sm text-[#e8dfd0] placeholder:text-neutral-500 focus:border-red-600 focus:outline-none"
            />

            <select
              value={selectedRarity}
              onChange={(e) =>
                setSelectedRarity(e.target.value as 'all' | RarityTier)
              }
              aria-label="Filtrar por raridade"
              className="rounded-xl border border-red-950/55 bg-[#09070a]/90 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-200 focus:border-red-600 focus:outline-none"
            >
              <option value="all">Todas as raridades</option>
              {(Object.keys(rarityClasses) as RarityTier[]).map((tier) => (
                <option key={tier} value={tier}>
                  {rarityClasses[tier].label}
                </option>
              ))}
            </select>
          </div>

          {/* Filtros de facção com contagem dinâmica */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedFaction('all')
                closeSheet()
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                selectedFaction === 'all'
                  ? 'border-red-600 bg-gradient-to-r from-red-950 to-red-900/90 text-white shadow-[0_6px_18px_rgba(127,29,29,0.3)]'
                  : 'border-neutral-800/90 bg-[#0d0a0f]/90 text-neutral-400 hover:border-red-900/70 hover:text-white'
              }`}
            >
              Todos ({characters.length})
            </button>

            {(Object.keys(factions) as FactionId[]).map((factionId) => (
              <button
                key={factionId}
                type="button"
                onClick={() => {
                  setSelectedFaction(factionId)
                  closeSheet()
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  selectedFaction === factionId
                    ? 'border-red-600 bg-gradient-to-r from-red-950 to-red-900/90 text-white shadow-[0_6px_18px_rgba(127,29,29,0.3)]'
                    : 'border-neutral-800/90 bg-[#0d0a0f]/90 text-neutral-400 hover:border-red-900/70 hover:text-white'
                }`}
              >
                {factions[factionId].name} ({factionCounts[factionId]})
              </button>
            ))}
          </div>
        </header>

        {/* Layout híbrido: grade + painel lateral fixo no PC */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_390px] lg:items-start">
          <div>
            {filteredCharacters.length === 0 ? (
              <div className="rounded-2xl border border-red-950/60 bg-[#110d12]/90 p-8 text-center">
                <p className="text-sm text-neutral-300">
                  Nenhum personagem encontrado com esses filtros.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setSelectedFaction('all')
                    setSelectedRarity('all')
                  }}
                  className="mt-4 rounded-xl border border-red-700/80 bg-red-950/75 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-900"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredCharacters.map((character) => {
                  const trophies = Math.min(
                    MAX_CHARACTER_TROPHIES,
                    Math.max(0, Number(characterTrophies[character.id] ?? 0)),
                  )
                  const prestige = getPrestigeBadge(trophies)
                  const isSelected = activeCharacter?.id === character.id

                  return (
                    <article
                      key={character.id}
                      role="button"
                      tabIndex={0}
                      onMouseEnter={() => handleCardMouseEnter(character)}
                      onClick={() => handleCardClick(character)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleCardClick(character)
                        }
                      }}
                      className={`cursor-pointer rounded-2xl border p-5 text-left transition ${
                        isSelected
                          ? 'border-red-600 bg-gradient-to-b from-[#1d1118]/95 to-[#100b11]/95 shadow-[0_14px_34px_rgba(153,27,27,0.28),inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-red-800/85 hover:bg-[#161015]/95'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-500">
                              {factions[character.faction].name}
                            </span>
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRarityBadgeClasses(character.rarity.tier)}`}
                            >
                              {character.rarity.label}
                            </span>
                          </div>

                          <h2 className="mt-1.5 font-serif text-lg font-black uppercase tracking-wider text-[#e8dfd0]">
                            {character.name}
                          </h2>
                          <p className="text-xs italic text-neutral-400">
                            {character.title} ·{' '}
                            <span className="not-italic text-neutral-300">
                              {character.role}
                            </span>
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${prestige.className}`}
                        >
                          <span>{prestige.icon}</span>
                          <span>{prestige.shortLabel}</span>
                        </span>
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-5 text-neutral-300/85">
                        <strong className="text-red-400">Ativa:</strong>{' '}
                        {character.activeAbility}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-red-950/45 pt-3 text-xs">
                        <span className="font-mono font-bold text-amber-300">
                          🏆 {trophies.toLocaleString('pt-BR')} /{' '}
                          {MAX_CHARACTER_TROPHIES.toLocaleString('pt-BR')}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-red-400">
                          Ver ficha →
                        </span>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          {/* Painel lateral fixo (apenas desktop) */}
          <aside className="hidden lg:sticky lg:top-6 lg:block">
            <div className="max-h-[calc(100vh-3rem)] overflow-y-auto rounded-2xl border border-red-900/75 bg-gradient-to-b from-[#150f17]/96 to-[#0b080d]/98 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.05)]">
              {activeCharacter ? (
                <CharacterSheetPanel
                  character={activeCharacter}
                  trophies={activeTrophies}
                  isPinned={pinnedByTap}
                  canNavigate={filteredCharacters.length > 1}
                  positionLabel={`${activeIndex + 1} / ${filteredCharacters.length}`}
                  onPrevious={goPrevious}
                  onNext={goNext}
                  onClose={closeSheet}
                  onTogglePin={() => setPinnedByTap((prev) => !prev)}
                />
              ) : (
                <div className="py-12 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-red-500">
                    Ficha Técnica
                  </p>
                  <p className="mt-3 text-xs leading-6 text-neutral-400">
                    Passe o mouse sobre qualquer personagem para ver história,
                    objetivo, habilidades, uso, limitações e condição de
                    vitória.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Bottom-sheet (apenas mobile/tablet quando fixado por toque) */}
      {activeCharacter && pinnedByTap && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-[2px] lg:hidden"
          onClick={closeSheet}
        >
          <aside
            aria-label={`Ficha de ${activeCharacter.name}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-2xl border-t border-red-800/85 bg-[#0e0a0f] p-5 text-[#e8dfd0] shadow-[0_-16px_50px_rgba(0,0,0,0.95)]"
          >
            <CharacterSheetPanel
              character={activeCharacter}
              trophies={activeTrophies}
              isPinned
              canNavigate={filteredCharacters.length > 1}
              positionLabel={`${activeIndex + 1} / ${filteredCharacters.length}`}
              onPrevious={goPrevious}
              onNext={goNext}
              onClose={closeSheet}
            />
          </aside>
        </div>
      )}
    </main>
  )
}

export default Characters 