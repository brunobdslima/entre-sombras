interface GameRulesProps {
  players: string[]
  gameMode: 'presencial' | 'online'
  villagerMathNightEnabled?: boolean
  onToggleVillagerMathNight?: (enabled: boolean) => void
  onBack: () => void
  onContinue: () => void
}

function GameRules({
  players,
  gameMode,
  villagerMathNightEnabled = false,
  onToggleVillagerMathNight,
  onBack,
  onContinue,
}: GameRulesProps) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09070a] px-5 py-10 text-[#e8dfd0] sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,_rgba(185,28,28,0.28),_rgba(69,10,10,0.14)_42%,_rgba(9,7,10,0.98)_78%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.18)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
      />

      <div className="relative z-10 mx-auto max-w-2xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-8 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
        >
          ← Voltar aos participantes
        </button>

        <header className="rounded-2xl border border-red-950/75 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.4em] text-red-500">
            {gameMode === 'presencial' ? 'Um dispositivo' : 'Sala privada'}
          </p>

          <h1 className="font-serif text-3xl font-black uppercase tracking-[0.06em] text-[#e8dfd0] sm:text-4xl">
            Regras e preparação
          </h1>

          <p className="mt-3 text-sm leading-7 text-neutral-300/80">
            {players.length} participante(s) na mesa. Revise o ciclo da partida e
            ajuste as opções opcionais antes de sortear os personagens.
          </p>

          <div className="mt-6 space-y-3 text-xs leading-6 text-neutral-300">
            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-4">
              <strong className="uppercase tracking-wider text-red-400">
                1. Noite em sigilo:{' '}
              </strong>
              Cada jogador vivo assume o dispositivo na sua vez para agir sem
              expor a identidade.
            </div>
            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-4">
              <strong className="uppercase tracking-wider text-amber-400">
                2. Amanhecer e discussão:{' '}
              </strong>
              O relatório mostra mortes e eventos sem entregar quem executou
              cada ação.
            </div>
            <div className="rounded-xl border border-red-950/50 bg-[#09070a]/90 p-4">
              <strong className="uppercase tracking-wider text-sky-400">
                3. Votação:{' '}
              </strong>
              A mesa vota em quem eliminar; empates ou rodadas protegidas não
              eliminam ninguém.
            </div>
          </div>

          {onToggleVillagerMathNight && (
            <section className="mt-6 rounded-2xl border border-amber-800/60 bg-gradient-to-b from-amber-950/30 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400">
                    Opção do host · Exclusivo do Aldren Voss
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-bold uppercase text-[#e8dfd0]">
                    Salvação Divina Noturna
                  </h2>
                  <p className="mt-1.5 text-xs leading-6 text-neutral-300/85">
                    Dá ao Aldren Voss (único aldeão sem atividade noturna) uma
                    conta aleatória de 2 números com 4 opções a cada noite.
                    Acertar concede +1 sobrevivência noturna extra; errar não
                    causa penalidade.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={villagerMathNightEnabled}
                  onClick={() =>
                    onToggleVillagerMathNight(!villagerMathNightEnabled)
                  }
                  className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    villagerMathNightEnabled
                      ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200'
                      : 'border-neutral-700 bg-[#09070a] text-neutral-400 hover:border-neutral-500'
                  }`}
                >
                  {villagerMathNightEnabled ? 'Ativado' : 'Desativado'}
                </button>
              </div>
            </section>
          )}

          <button
            type="button"
            onClick={onContinue}
            className="mt-7 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.22em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
          >
            Distribuir personagens
          </button>
        </header>
      </div>
    </main>
  )
}

export default GameRules