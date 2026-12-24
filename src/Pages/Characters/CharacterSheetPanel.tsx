import {
  factions,
  getRarityBadgeClasses,
  type Character,
} from '../../data/characters'
import {
  MAX_CHARACTER_TROPHIES,
  getPrestigeBadge,
} from '../../utils/characterPrestige'
import { getPrestigeProgress } from '../../utils/characterFilters'

interface CharacterSheetPanelProps {
  character: Character
  trophies: number
  isPinned: boolean
  canNavigate: boolean
  positionLabel: string
  onPrevious: () => void
  onNext: () => void
  onClose: () => void
  onTogglePin?: () => void
}

function CharacterSheetPanel({
  character,
  trophies,
  isPinned,
  canNavigate,
  positionLabel,
  onPrevious,
  onNext,
  onClose,
  onTogglePin,
}: CharacterSheetPanelProps) {
  const progress = getPrestigeProgress(trophies, MAX_CHARACTER_TROPHIES)
  const prestige = getPrestigeBadge(progress.safeTrophies)

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-800/90 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.32em] text-red-500">
              {factions[character.faction].name}
            </span>
            <span
              className={`rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRarityBadgeClasses(character.rarity.tier)}`}
            >
              {character.rarity.badgeText}
            </span>
            <span
              className={`rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isPinned
                  ? 'border-amber-700/80 bg-amber-950/40 text-amber-300'
                  : 'border-neutral-700 bg-neutral-900/80 text-neutral-400'
              }`}
            >
              {isPinned ? 'Fixado' : 'Prévia'}
            </span>
          </div>

          <h2 className="mt-1.5 font-serif text-2xl font-black uppercase tracking-wider text-[#e8dfd0]">
            {character.name}
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            <span className="italic">{character.title}</span> · Função:{' '}
            <strong className="text-[#e8dfd0]">{character.role}</strong>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              className="rounded-sm border border-neutral-700 bg-[#161017] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-200 transition hover:border-amber-500 hover:text-amber-300"
            >
              {isPinned ? 'Soltar' : 'Fixar'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ficha"
            className="rounded-sm border border-neutral-700 bg-[#161017] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-500 hover:text-white"
          >
            Fechar
          </button>
        </div>
      </div>

      {/* Barra de troféus e prestígio */}
      <div className="rounded-sm border border-neutral-800/90 bg-[#140f16] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono font-bold text-amber-300">
            🏆 {progress.safeTrophies.toLocaleString('pt-BR')} /{' '}
            {MAX_CHARACTER_TROPHIES.toLocaleString('pt-BR')}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${prestige.className}`}
          >
            <span>{prestige.icon}</span>
            <span>{prestige.label}</span>
          </span>
        </div>

        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-neutral-800">
          <div
            className="h-full bg-gradient-to-r from-red-800 via-red-600 to-amber-400 transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="mt-1.5 text-[10px] uppercase tracking-wider text-neutral-500">
          {progress.isMax
            ? 'Prestígio máximo alcançado'
            : `Próximo patamar: ${progress.nextMilestone.toLocaleString('pt-BR')} troféus`}
        </p>
      </div>

      {/* Conteúdo */}
      <div className="space-y-3">
        <section className="rounded-sm border border-neutral-800/90 bg-[#110c12] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#e8dfd0]">
            História
          </h3>
          <p className="mt-1.5 text-sm leading-6 text-neutral-300/90">
            {character.story}
          </p>
        </section>

        <section className="rounded-sm border border-red-950/80 bg-[#140d15] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-400">
            Objetivo
          </h3>
          <p className="mt-1.5 text-xs leading-6 text-neutral-200">
            {character.objective}
          </p>
        </section>

        <section className="rounded-sm border border-red-950/70 bg-[#120c13] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-400">
            Habilidade Ativa
          </h3>
          <p className="mt-1.5 text-xs leading-6 text-neutral-200">
            {character.activeAbility}
          </p>
        </section>

        <section className="rounded-sm border border-neutral-800/90 bg-[#110c12] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/90">
            Habilidade Passiva
          </h3>
          <p className="mt-1.5 text-xs leading-6 text-neutral-200">
            {character.passiveAbility}
          </p>
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-sm border border-neutral-800/80 bg-[#0d090e] p-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500">
              Uso
            </span>
            <p className="mt-1 text-xs font-semibold text-[#e8dfd0]">
              {character.usage}
            </p>
          </div>

          <div className="rounded-sm border border-neutral-800/80 bg-[#0d090e] p-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-500">
              Momento
            </span>
            <p className="mt-1 text-xs font-semibold text-[#e8dfd0]">
              {character.timing}
            </p>
          </div>
        </div>

        <section className="rounded-sm border border-amber-950/70 bg-[#151012] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300">
            Limitações
          </h3>
          <p className="mt-1.5 text-xs leading-5 text-neutral-300">
            {character.limitations}
          </p>
        </section>

        <section className="rounded-sm border border-emerald-950/70 bg-[#0e1412] p-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.28em] text-emerald-400">
            Condição de Vitória
          </h3>
          <p className="mt-1.5 text-xs leading-5 text-emerald-100/90">
            {character.winCondition}
          </p>
        </section>
      </div>

      {/* Navegação Anterior / Próximo */}
      {canNavigate && (
        <div className="flex items-center justify-between border-t border-neutral-800/90 pt-3">
          <button
            type="button"
            onClick={onPrevious}
            className="rounded-sm border border-neutral-700 bg-[#161017] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-600 hover:text-white"
          >
            ← Anterior
          </button>
          <span className="font-mono text-[11px] text-neutral-500">
            {positionLabel}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="rounded-sm border border-neutral-700 bg-[#161017] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-600 hover:text-white"
          >
            Próximo →
          </button>
        </div>
      )}
    </div>
  )
}

export default CharacterSheetPanel