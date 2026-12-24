import { useEffect, useMemo, useRef, useState } from 'react'
import {
  characters,
  factions,
  getRarityBadgeClasses,
  type Character,
  type FactionId,
} from '../data/characters'
import { filterCharacters } from '../utils/characterFilters'

interface AttractionCharacterPickerProps {
  enabled: boolean
  selectedCharacterId: string | null
  onChangeCharacterId: (characterId: string | null) => void
  disabled?: boolean
}

export function AttractionCharacterPicker({
  enabled,
  selectedCharacterId,
  onChangeCharacterId,
  disabled = false,
}: AttractionCharacterPickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [faction, setFaction] = useState<'all' | FactionId>('all')
  const [highlightedIndex, setHighlightedIndex] = useState(0)

  const containerRef = useRef<HTMLDivElement | null>(null)

  const selectedCharacter: Character | null = useMemo(
    () => characters.find((c) => c.id === selectedCharacterId) ?? null,
    [selectedCharacterId],
  )

  const results = useMemo(
    () =>
      filterCharacters(characters, {
        search,
        faction,
        rarity: 'all',
      }),
    [search, faction],
  )

  useEffect(() => {
    setHighlightedIndex(0)
  }, [search, faction, open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
      } else if (e.key === 'ArrowDown' && results.length > 0) {
        e.preventDefault()
        setHighlightedIndex((prev) => (prev + 1) % results.length)
      } else if (e.key === 'ArrowUp' && results.length > 0) {
        e.preventDefault()
        setHighlightedIndex(
          (prev) => (prev - 1 + results.length) % results.length,
        )
      } else if (e.key === 'Enter' && results[highlightedIndex]) {
        e.preventDefault()
        onChangeCharacterId(results[highlightedIndex].id)
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, results, highlightedIndex, onChangeCharacterId])

  useEffect(() => {
    if (!open) return
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  if (!enabled) return null

  return (
    <div ref={containerRef} className="relative mt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.26em] text-red-400">
          Personagem atraído
        </span>
        {selectedCharacter && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeCharacterId(null)}
            className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 transition hover:text-red-400 disabled:opacity-40"
          >
            Limpar escolha
          </button>
        )}
      </div>

      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 rounded-sm border border-red-900/75 bg-[#120c13] px-4 py-3 text-left transition hover:border-red-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {selectedCharacter ? (
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif text-sm font-bold uppercase tracking-wider text-[#e8dfd0]">
                {selectedCharacter.name}
              </span>
              <span
                className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getRarityBadgeClasses(selectedCharacter.rarity.tier)}`}
              >
                {selectedCharacter.rarity.label}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-neutral-400">
              {factions[selectedCharacter.faction].name} ·{' '}
              {selectedCharacter.role}
            </p>
          </div>
        ) : (
          <span className="text-xs text-neutral-400">
            Escolha qual personagem terá maior chance de cair...
          </span>
        )}
        <span className="shrink-0 text-xs font-bold text-red-400">
          {open ? '▲' : '▼'}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/70 sm:hidden"
            onClick={() => setOpen(false)}
          />

          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[78vh] overflow-hidden rounded-t-md border-t border-red-800/85 bg-[#0e0a0f] shadow-[0_-18px_50px_rgba(0,0,0,0.95)] sm:absolute sm:inset-x-0 sm:bottom-auto sm:mt-2 sm:max-h-96 sm:rounded-sm sm:border sm:shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
            <div className="space-y-2.5 border-b border-neutral-800/90 p-3">
              <div className="flex items-center justify-between sm:hidden">
                <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-red-400">
                  Lei da Atração
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-xs font-bold uppercase text-neutral-300"
                >
                  Fechar
                </button>
              </div>

              <input
                type="search"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar personagem ou função..."
                className="w-full rounded-sm border border-neutral-800 bg-[#150f17] px-3 py-2 text-xs text-[#e8dfd0] placeholder:text-neutral-500 focus:border-red-600 focus:outline-none"
              />

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setFaction('all')}
                  className={`rounded-sm border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                    faction === 'all'
                      ? 'border-red-700 bg-red-950/80 text-white'
                      : 'border-neutral-800 bg-[#120d14] text-neutral-400'
                  }`}
                >
                  Todas
                </button>
                {(Object.keys(factions) as FactionId[]).map((factionId) => (
                  <button
                    key={factionId}
                    type="button"
                    onClick={() => setFaction(factionId)}
                    className={`rounded-sm border px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      faction === factionId
                        ? 'border-red-700 bg-red-950/80 text-white'
                        : 'border-neutral-800 bg-[#120d14] text-neutral-400'
                    }`}
                  >
                    {factions[factionId].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto p-1.5">
              {results.length === 0 ? (
                <p className="py-6 text-center text-xs text-neutral-500">
                  Nenhum personagem encontrado.
                </p>
              ) : (
                results.map((item, idx) => {
                  const isSelected = item.id === selectedCharacterId
                  const isHighlighted = idx === highlightedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        onChangeCharacterId(item.id)
                        setOpen(false)
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'bg-red-950/70 text-white'
                          : isHighlighted
                            ? 'bg-[#1a121c] text-[#e8dfd0]'
                            : 'text-neutral-300 hover:bg-[#161018]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-serif text-xs font-bold uppercase tracking-wider">
                          {item.name}
                        </p>
                        <p className="truncate text-[10px] text-neutral-400">
                          {factions[item.faction].name} · {item.role}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[9px] font-bold uppercase ${getRarityBadgeClasses(item.rarity.tier)}`}
                      >
                        {item.rarity.label}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}