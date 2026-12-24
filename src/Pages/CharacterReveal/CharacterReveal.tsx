import { useState } from 'react'
import {
  factions,
  getRarityBadgeClasses,
  type Character,
  type FactionId,
} from '../../data/characters'

export interface PlayerAssignment {
  player: string
  character: Character
}

interface CharacterRevealProps {
  assignments: PlayerAssignment[]
  onFinish: () => void
  onBackToDistribution: () => void
}

const factionBadgeStyles: Record<FactionId, string> = {
  cidade: 'border-sky-800/75 bg-sky-950/45 text-sky-300',
  impostores: 'border-red-800/80 bg-red-950/50 text-red-400',
  seita: 'border-purple-800/75 bg-purple-950/45 text-purple-300',
  independentes: 'border-amber-800/75 bg-amber-950/45 text-amber-300',
}

function CharacterReveal({
  assignments,
  onFinish,
  onBackToDistribution,
}: CharacterRevealProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)

  const totalPlayers = assignments.length
  const isCompleted = currentIndex >= totalPlayers
  const currentAssignment = !isCompleted ? assignments[currentIndex] : null

  function handleReveal() {
    setIsRevealed(true)
  }

  function handleHideAndNext() {
    setIsRevealed(false)
    setCurrentIndex((prev) => prev + 1)
  }

  if (isCompleted) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#09070a] px-6 py-10 text-[#e8dfd0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_22%,_rgba(185,28,28,0.28),_rgba(69,10,10,0.14)_42%,_rgba(9,7,10,0.98)_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
        />

        <div className="relative z-10 w-full max-w-md rounded-2xl border border-red-950/75 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.4em] text-red-500">
            Preparação concluída
          </p>

          <h1 className="font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0]">
            Todos estão prontos
          </h1>

          <div className="mx-auto my-6 h-px w-32 bg-gradient-to-r from-transparent via-red-700 to-transparent" />

          <p className="text-sm leading-7 text-neutral-300/90">
            Todos os {totalPlayers} participantes já visualizaram seus
            personagens em segredo.
          </p>

          <p className="mt-3 text-xs leading-6 text-neutral-500">
            Mantenham suas identidades ocultas e preparem-se para o início da
            partida.
          </p>

          <button
            type="button"
            onClick={onFinish}
            className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
          >
            INICIAR PARTIDA
          </button>

          <button
            type="button"
            onClick={onBackToDistribution}
            className="mt-3.5 w-full rounded-xl border border-neutral-800/90 bg-[#0d0a0f]/90 px-6 py-3 text-xs font-bold uppercase tracking-widest text-neutral-400 transition hover:border-red-900/70 hover:text-neutral-200"
          >
            Voltar à distribuição
          </button>
        </div>
      </main>
    )
  }

  if (!currentAssignment) return null

  const { player, character } = currentAssignment

  if (!isRevealed) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#09070a] px-6 py-10 text-[#e8dfd0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,_rgba(185,28,28,0.28),_rgba(69,10,10,0.14)_42%,_rgba(9,7,10,0.98)_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
        />

        <div className="relative z-10 w-full max-w-md rounded-2xl border border-red-950/75 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-red-500">
            Jogador {String(currentIndex + 1).padStart(2, '0')} de{' '}
            {String(totalPlayers).padStart(2, '0')}
          </p>

          <h1 className="mt-5 break-words font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0] sm:text-4xl">
            {player}
          </h1>

          <div className="mx-auto my-6 h-px w-32 bg-gradient-to-r from-transparent via-red-700 to-transparent" />

          <p className="text-sm leading-7 text-neutral-300/90">
            É a sua vez. Pegue o dispositivo para visualizar seu personagem.
          </p>

          <p className="mt-3 text-xs leading-6 text-neutral-500">
            Certifique-se de que ninguém mais esteja olhando para a tela antes
            de continuar.
          </p>

          <button
            type="button"
            onClick={handleReveal}
            className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
          >
            REVELAR MEU PERSONAGEM
          </button>
        </div>
      </main>
    )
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

      <div className="relative z-10 mx-auto max-w-2xl">
        <header className="rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_20px_55px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-neutral-400">
              Identidade secreta de{' '}
              <span className="text-[#e8dfd0]">{player}</span>
            </p>

            <span
              className={`rounded-lg border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${factionBadgeStyles[character.faction]}`}
            >
              {factions[character.faction].name}
            </span>
          </div>

          <h1 className="mt-4 font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0] sm:text-4xl">
            {character.name}
          </h1>

          <p className="mt-1 text-sm font-semibold uppercase tracking-widest text-red-500">
            {character.title} · {character.role}
          </p>
        </header>

        <section className="mt-4 space-y-4 rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 p-6 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              História
            </h2>
            <p className="mt-2 leading-7 text-neutral-300">{character.story}</p>
          </div>

          <div className="border-t border-red-950/45 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Objetivo
            </h2>
            <p className="mt-2 leading-7 text-neutral-200">
              {character.objective}
            </p>
          </div>

          <div className="border-t border-red-950/45 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Condição de vitória
            </h2>
            <p className="mt-2 font-semibold leading-7 text-[#e8dfd0]">
              {character.winCondition}
            </p>
          </div>
        </section>

        <section className="mt-4 space-y-4 rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 p-6 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Habilidade ativa
            </h2>
            <p className="mt-2 leading-7 text-neutral-200">
              {character.activeAbility}
            </p>
          </div>

          <div className="border-t border-red-950/45 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Habilidade passiva
            </h2>
            <p className="mt-2 leading-7 text-neutral-200">
              {character.passiveAbility}
            </p>
          </div>

          <div className="border-t border-red-950/45 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-500">
              Limitações
            </h2>
            <p className="mt-2 leading-7 text-neutral-300">
              {character.limitations}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-red-950/45 pt-4 sm:grid-cols-3">
            <div className="rounded-xl border border-neutral-800/80 bg-[#0b090d] p-3">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Uso
              </h3>
              <p className="mt-1 text-xs leading-6 text-neutral-300">
                {character.usage}
              </p>
            </div>

            <div className="rounded-xl border border-neutral-800/80 bg-[#0b090d] p-3">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Momento de uso
              </h3>
              <p className="mt-1 text-xs leading-6 text-neutral-300">
                {character.timing}
              </p>
            </div>

            <div className="rounded-xl border border-neutral-800/80 bg-[#0b090d] p-3">
              <h3 className="text-[11px] font-bold uppercase tracking-widest text-neutral-500">
                Raridade
              </h3>
              <span
                className={`mt-1 inline-block rounded-lg border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${getRarityBadgeClasses(character.rarity.tier)}`}
              >
                {character.rarity.badgeText}
              </span>
            </div>
          </div>
        </section>

        <div className="mt-8 rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#140e16]/90 to-[#09070a]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <p className="mb-4 text-center text-xs text-neutral-400">
            Memorize suas informações. Ao clicar abaixo, sua ficha será
            completamente ocultada antes de passar o dispositivo.
          </p>

          <button
            type="button"
            onClick={handleHideAndNext}
            className="w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
          >
            OCULTAR E PASSAR O DISPOSITIVO
          </button>
        </div>
      </div>
    </main>
  )
}

export default CharacterReveal