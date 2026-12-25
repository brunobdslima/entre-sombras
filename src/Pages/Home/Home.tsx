import { characters } from '../../data/characters'

interface HomeProps {
  onStartMatch: () => void
  onOpenCharacters: () => void
  onOpenHowToPlay?: () => void
  onOpenProfile: () => void
  onOpenSettings: () => void
}

function Home({
  onStartMatch,
  onOpenCharacters,
  onOpenHowToPlay,
  onOpenProfile,
  onOpenSettings,
}: HomeProps) {
  return (
    <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#09070a] px-6 py-8 text-[#e8dfd0] sm:px-12 sm:py-10">
      {/* Camadas atmosféricas: lua de sangue, textura e névoa */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_24%,_rgba(185,28,28,0.34),_rgba(69,10,10,0.16)_38%,_rgba(9,7,10,0.96)_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,_rgba(239,68,68,0.28)_0%,_rgba(127,29,29,0.12)_55%,_transparent_75%)] blur-2xl sm:right-[12%] sm:h-96 sm:w-96"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#070608] via-[#070608]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
      />

      {/* Barra superior discreta */}
      <header className="relative z-20 flex items-center justify-between">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Abrir perfil"
          title="Perfil"
          className="group flex items-center gap-3 rounded-xl border border-red-950/80 bg-gradient-to-b from-[#161018]/90 to-[#0e0a10]/90 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#e8dfd0] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-sm transition hover:border-red-600/80 hover:bg-red-950/40"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 text-red-500 transition group-hover:text-red-400"
          >
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span className="hidden sm:inline">Perfil</span>
        </button>

        <span className="rounded-lg border border-red-950/50 bg-[#110c12]/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.36em] text-red-400/80">
          Edição Presencial
        </span>
      </header>

      {/* Coluna principal inspirada em menus góticos */}
      <section className="relative z-10 mx-auto my-auto flex w-full max-w-5xl flex-col justify-center py-10">
        <div className="max-w-xl rounded-2xl border border-red-950/55 bg-gradient-to-b from-[#151017]/75 via-[#100b11]/70 to-[#09070a]/75 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-[2px] sm:p-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.45em] text-red-500/90">
            Mistério · Dedução · Sobrevivência
          </p>

          <h1 className="font-serif text-5xl font-black uppercase leading-[0.96] tracking-[0.08em] text-[#e8dfd0] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)] sm:text-7xl">
            Entre
            <span className="mt-1 block text-red-600 drop-shadow-[0_0_24px_rgba(185,28,28,0.45)]">
              Sombras
            </span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-7 text-neutral-300/85">
            Nem todos são quem dizem ser. Passe o dispositivo, leia os sinais e
            descubra a verdade antes que a noite cobre a mesa.
          </p>

          {/* Lista vertical de navegação com trilho ornamental */}
          <nav
            aria-label="Menu principal"
            className="relative mt-9 pl-6 before:absolute before:bottom-1 before:left-1.5 before:top-1 before:w-px before:bg-gradient-to-b before:from-red-700/80 before:via-neutral-700/70 before:to-transparent"
          >
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onStartMatch}
                className="group relative flex w-full max-w-sm items-center justify-between rounded-xl border border-red-700/80 bg-gradient-to-r from-red-950/90 via-[#1d0e14]/92 to-[#120b10]/85 px-5 py-4 text-left shadow-[0_12px_28px_rgba(127,29,29,0.28),inset_0_1px_0_rgba(255,255,255,0.1)] transition hover:border-red-500 hover:brightness-110"
              >
                <span className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-red-500 transition group-hover:scale-125" />
                  <span className="text-sm font-bold uppercase tracking-[0.28em] text-white">
                    Jogar
                  </span>
                </span>
                <span className="text-xs tracking-[0.2em] text-red-300/80 transition group-hover:translate-x-1 group-hover:text-white">
                  →
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenCharacters}
                className="group flex w-full max-w-sm items-center justify-between rounded-xl border border-red-950/55 bg-gradient-to-r from-[#161118]/90 to-[#0e0b10]/90 px-5 py-3.5 text-left text-neutral-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition hover:border-red-800/80 hover:bg-[#191217]/95 hover:text-[#e8dfd0]"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.28em]">
                  Personagens
                </span>
                <span className="rounded-md border border-neutral-800 bg-[#09070a] px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-neutral-400 group-hover:border-red-900/70 group-hover:text-red-400">
                  {characters.length}
                </span>
              </button>

              {onOpenHowToPlay && (
                <button
                  type="button"
                  onClick={onOpenHowToPlay}
                  className="group flex w-full max-w-sm items-center justify-between rounded-xl border border-red-950/45 bg-gradient-to-r from-[#141016]/85 to-[#0d0a0f]/85 px-5 py-3.5 text-left text-neutral-300 transition hover:border-red-800/70 hover:bg-[#181116]/90 hover:text-white"
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.28em]">
                    Como jogar
                  </span>
                  <span className="rounded-md border border-neutral-800 bg-[#09070a] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-red-400/90 group-hover:border-red-900/70 group-hover:text-red-300">
                    Guia
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="group flex w-full max-w-sm items-center justify-between rounded-xl border border-neutral-800/90 bg-gradient-to-r from-[#120e14]/85 to-[#0b090d]/85 px-5 py-3.5 text-left text-neutral-400 transition hover:border-neutral-700 hover:text-white"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.28em]">
                  Configurações
                </span>
                <span className="text-[11px] text-neutral-600 group-hover:text-neutral-300">
                  •••
                </span>
              </button>
            </div>
          </nav>
        </div>
      </section>

      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#0a080c]/70 px-4 py-3 text-[10px] uppercase tracking-[0.32em] text-neutral-500 backdrop-blur-sm">
        <span>Quando a noite cai, cada sussurro entrega quem está acordado</span>
        <span className="text-red-900/90">Pass &amp; Play</span>
      </footer>
    </main>
  )
}

export default Home