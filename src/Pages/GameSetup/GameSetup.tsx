import { useState } from 'react'

interface GameSetupProps {
  onBack: () => void
  onContinue: (players: string[]) => void
}

type SetupMode = 'presencial' | 'privada'

function GameSetup({ onBack, onContinue }: GameSetupProps) {
  const [selectedMode, setSelectedMode] = useState<SetupMode>('presencial')
  const [playerCount, setPlayerCount] = useState(4)
  const [players, setPlayers] = useState(
    Array.from({ length: 18 }, (_, index) => `Jogador ${index + 1}`),
  )

  function updatePlayerName(index: number, name: string) {
    const updatedPlayers = [...players]
    updatedPlayers[index] = name
    setPlayers(updatedPlayers)
  }

  function handleContinue() {
    if (selectedMode !== 'presencial') return

    const activePlayers = players
      .slice(0, playerCount)
      .map((name) => name.trim())

    if (activePlayers.some((name) => !name)) {
      alert('Preencha o nome de todos os participantes.')
      return
    }

    if (
      new Set(activePlayers.map((name) => name.toLowerCase())).size !==
      activePlayers.length
    ) {
      alert('Cada participante precisa ter um nome diferente.')
      return
    }

    onContinue(activePlayers)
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
        <button
          type="button"
          onClick={onBack}
          className="mb-8 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
        >
          ← Voltar
        </button>

        <header className="mb-8 rounded-2xl border border-red-950/65 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_20px_55px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.4em] text-red-500">
            Nova partida · Um dispositivo
          </p>

          <h1 className="font-serif text-4xl font-black uppercase tracking-wider text-[#e8dfd0]">
            Configuração
          </h1>

          <p className="mt-3 text-sm leading-7 text-neutral-300/80">
            Escolha o modo de jogo, defina a quantidade de participantes e
            informe o nome de cada jogador.
          </p>
        </header>

        {/* Cartões de modo inspirados em lobbies visuais */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSelectedMode('presencial')}
            className={`group rounded-2xl border p-5 text-left transition ${
              selectedMode === 'presencial'
                ? 'border-red-600/90 bg-gradient-to-b from-red-950/65 via-[#170e14]/92 to-[#110c10] shadow-[0_14px_34px_rgba(153,27,27,0.25),inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0e0a10]/95 hover:border-red-800/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-red-400">
                Modo ativo
              </span>
              <span className="rounded-lg border border-emerald-700/70 bg-emerald-950/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Disponível
              </span>
            </div>
            <h2 className="mt-3 font-serif text-lg font-black uppercase tracking-wider text-white">
              Presencial
            </h2>
            <p className="mt-1.5 text-xs leading-6 text-neutral-400">
              Pass-and-play no mesmo dispositivo com revelação secreta e
              distribuição manual ou automática.
            </p>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="cursor-not-allowed rounded-2xl border border-neutral-800/80 bg-[#0d0b0f]/80 p-5 text-left opacity-65"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-neutral-500">
                Multiplayer
              </span>
              <span className="rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Em breve
              </span>
            </div>
            <h2 className="mt-3 font-serif text-lg font-black uppercase tracking-wider text-neutral-400">
              Sala Privada
            </h2>
            <p className="mt-1.5 text-xs leading-6 text-neutral-500">
              Partidas remotas por código de sala bloqueadas temporariamente
              enquanto o modo local é refinado.
            </p>
          </button>
        </section>

        <section className="mb-8 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">
            Quantidade de participantes
          </p>

          <div className="mt-6 flex items-center justify-center gap-8">
            <button
              type="button"
              onClick={() => setPlayerCount((count) => Math.max(4, count - 1))}
              disabled={playerCount <= 4}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-700 bg-[#09070a] text-2xl text-neutral-300 transition hover:border-red-600 hover:text-white disabled:opacity-30"
            >
              −
            </button>

            <div className="text-center">
              <p className="text-5xl font-black tabular-nums text-[#e8dfd0]">
                {playerCount}
              </p>
              <p className="mt-2 text-[10px] uppercase tracking-widest text-neutral-500">
                Jogadores
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPlayerCount((count) => Math.min(18, count + 1))}
              disabled={playerCount >= 18}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-700 bg-[#09070a] text-2xl text-neutral-300 transition hover:border-red-600 hover:text-white disabled:opacity-30"
            >
              +
            </button>
          </div>

          <p className="mt-5 text-center text-xs text-neutral-500">
            Mínimo: 4 jogadores · Máximo: 18 jogadores
          </p>
        </section>

        <section className="rounded-2xl border border-red-950/50 bg-gradient-to-b from-[#140f16]/85 to-[#0b080d]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
              Participantes
            </h2>

            <span className="rounded-lg border border-neutral-800 bg-[#09070a] px-2.5 py-1 text-xs text-neutral-400">
              {playerCount} nomes
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {players.slice(0, playerCount).map((player, index) => (
              <div
                key={index}
                className="flex items-center gap-4 rounded-xl border border-red-950/50 bg-[#0c090e]/90 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition focus-within:border-red-700/80"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-900/70 bg-[#09070a] text-sm font-bold text-red-500">
                  {String(index + 1).padStart(2, '0')}
                </div>

                <input
                  value={player}
                  onChange={(event) =>
                    updatePlayerName(index, event.target.value)
                  }
                  maxLength={24}
                  placeholder={`Nome do jogador ${index + 1}`}
                  className="w-full bg-transparent py-2 text-sm text-white outline-none placeholder:text-neutral-600"
                />
              </div>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={handleContinue}
          className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-8 py-4 text-sm font-bold uppercase tracking-[0.25em] text-white shadow-[0_12px_32px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
        >
          Confirmar participantes
        </button>

        <p className="mt-5 text-center text-[10px] uppercase tracking-widest text-neutral-600">
          Os nomes poderão ser utilizados durante toda a partida
        </p>
      </div>
    </main>
  )
}

export default GameSetup