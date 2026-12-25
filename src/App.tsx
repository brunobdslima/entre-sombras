import { useEffect, useState } from 'react'
import Home from './Pages/Home/Home'
import Characters from './Pages/Characters/Characters'
import { HowToPlay } from './Pages/HowToPlay/HowToPlay'
import GameSetup from './Pages/GameSetup/GameSetup'
import Distribution, {
  type PlayerAssignment,
} from './Pages/Distribution/Distribution'
import GameRules from './Pages/GameRules/GameRules'
import CharacterReveal from './Pages/CharacterReveal/CharacterReveal'
import Match from './Pages/Match/Match'
import Profile from './Pages/Profile/Profile'
import Settings, { type UserAccountState } from './Pages/Settings/Settings'
import PrivateRoom from './Pages/PrivateRoom/PrivateRoom'
import { CopyrightFooter } from './components/CopyrightFooter'
import {
  applyXpGain,
  DEVELOPER_LEVEL,
  isDeveloperAccount,
} from './utils/levelSystem'
import {
  type CharacterTrophiesMap,
  addTrophiesToCharacter,
  applyCreatorMaxPrestige,
} from './utils/characterPrestige'
import { syncProfileProgress } from './services/authService'

type GameMode = 'presencial' | 'online'

type Page =
  | 'home'
  | 'characters'
  | 'how-to-play'
  | 'modes'
  | 'private-room'
  | 'confirmation'
  | 'setup'
  | 'participants'
  | 'rules'
  | 'distribution'
  | 'reveal'
  | 'match'
  | 'profile'
  | 'settings'

const ACCOUNT_STORAGE_KEY = 'nosso-jogo-account-v1'
const TROPHIES_STORAGE_KEY = 'entre-sombras-character-trophies-v1'

const DEFAULT_ACCOUNT: UserAccountState = {
  loggedIn: false,
  provider: null,
  contactLabel: '',
  username: 'Magnata',
  level: 1,
  xp: 0,
  friends: [],
}

function normalizeAccountState(
  raw: Partial<UserAccountState>,
): UserAccountState {
  const base: UserAccountState = {
    ...DEFAULT_ACCOUNT,
    ...raw,
    friends: Array.isArray(raw?.friends) ? raw.friends : [],
  }

  if (isDeveloperAccount(base)) {
    return {
      ...base,
      level: DEVELOPER_LEVEL,
      xp: 0,
    }
  }

  return base
}

function loadAccount(): UserAccountState {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY)
    if (!raw) return DEFAULT_ACCOUNT
    const parsed = JSON.parse(raw) as Partial<UserAccountState>
    return normalizeAccountState(parsed)
  } catch {
    return DEFAULT_ACCOUNT
  }
}

function loadCharacterTrophies(account: UserAccountState): CharacterTrophiesMap {
  try {
    const raw = localStorage.getItem(TROPHIES_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as CharacterTrophiesMap) : {}
    return applyCreatorMaxPrestige(parsed, account)
  } catch {
    return applyCreatorMaxPrestige({}, account)
  }
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home')
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null)
  const [registeredPlayers, setRegisteredPlayers] = useState<string[]>([])
  const [assignments, setAssignments] = useState<PlayerAssignment[]>([])
  const [villagerMathNightEnabled, setVillagerMathNightEnabled] =
    useState<boolean>(false)
  const [account, setAccount] = useState<UserAccountState>(loadAccount)
  const [characterTrophies, setCharacterTrophies] =
    useState<CharacterTrophiesMap>(() => loadCharacterTrophies(loadAccount()))

  function handleUpdateAccount(
    updater:
      | UserAccountState
      | ((prev: UserAccountState) => UserAccountState),
  ) {
    setAccount((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      const normalized = normalizeAccountState(next)
      setCharacterTrophies((prevTrophies) =>
        applyCreatorMaxPrestige(prevTrophies, normalized),
      )
      return normalized
    })
  }

  useEffect(() => {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account))
  }, [account])

  useEffect(() => {
    if (!account.loggedIn) return
    void syncProfileProgress(account.username, account.level, account.xp)
  }, [account.loggedIn, account.username, account.level, account.xp])

  useEffect(() => {
    localStorage.setItem(TROPHIES_STORAGE_KEY, JSON.stringify(characterTrophies))
  }, [characterTrophies])

  function handleGrantXp(amount: number) {
    handleUpdateAccount((prev) => {
      if (isDeveloperAccount(prev)) {
        return {
          ...prev,
          level: DEVELOPER_LEVEL,
          xp: 0,
        }
      }

      const { level, xp } = applyXpGain(prev.level, prev.xp, amount)
      return {
        ...prev,
        level,
        xp,
      }
    })
  }

  function handleRewardAssignments(rewardPerCharacter = 100) {
    const isCreator = isDeveloperAccount(account)
    if (isCreator) {
      setCharacterTrophies((prev) => applyCreatorMaxPrestige(prev, account))
      return
    }

    if (assignments.length === 0) return

    setCharacterTrophies((prev) => {
      let next = { ...prev }
      for (const item of assignments) {
        if (item.character?.id) {
          next = addTrophiesToCharacter(
            next,
            item.character.id,
            rewardPerCharacter,
            false,
          )
        }
      }
      return next
    })
  }

  function handleDeleteAccount() {
    localStorage.removeItem(ACCOUNT_STORAGE_KEY)
    localStorage.removeItem(TROPHIES_STORAGE_KEY)
    setAccount(DEFAULT_ACCOUNT)
    setCharacterTrophies(applyCreatorMaxPrestige({}, DEFAULT_ACCOUNT))
    setCurrentPage('home')
  }

  const takenUsernames = Array.from(
    new Set([
      account.username,
      ...account.friends,
      ...registeredPlayers,
      'Admin',
      'Moderador',
    ]),
  )

  const modes = [
    {
      id: 'presencial' as GameMode,
      title: 'Um dispositivo',
      subtitle: 'Modo presencial',
      description:
        'Jogue com seus amigos compartilhando um único aparelho. Cada participante recebe seu personagem individualmente.',
      icon: 'smartphone',
      locked: false,
    },
    {
      id: 'online' as GameMode,
      title: 'Sala privada',
      subtitle: 'Bloqueado · Disponível em breve',
      description:
        'Modo em desenvolvimento (sem prazo definido). Por enquanto, jogue no modo presencial com um único aparelho.',
      icon: 'globe',
      locked: true,
    },
  ]

  const selectedModeInfo = modes.find((mode) => mode.id === selectedMode)

  const hideFooterOnSecretScreens =
    currentPage === 'reveal' || currentPage === 'match'

  const renderPage = () => {
    if (currentPage === 'how-to-play') {
      return <HowToPlay onBack={() => setCurrentPage('home')} />
    }

    if (currentPage === 'profile') {
      return (
        <Profile
          account={account}
          characterTrophies={characterTrophies}
          onGrantMatchXp={handleGrantXp}
          onOpenSettings={() => setCurrentPage('settings')}
          onBack={() => setCurrentPage('home')}
        />
      )
    }

    if (currentPage === 'settings') {
      return (
        <Settings
          account={account}
          takenUsernames={takenUsernames}
          onUpdateAccount={handleUpdateAccount}
          onDeleteAccount={handleDeleteAccount}
          onBack={() => setCurrentPage('home')}
        />
      )
    }

    if (currentPage === 'characters') {
      return (
        <Characters
          characterTrophies={characterTrophies}
          onBack={() => setCurrentPage('home')}
        />
      )
    }

    if (currentPage === 'private-room') {
      return (
        <PrivateRoom
          defaultUsername={account.username}
          onBack={() => setCurrentPage('confirmation')}
          onStartRoomMatch={(roomPlayers) => {
            setRegisteredPlayers(roomPlayers)
            setAssignments([])
            setCurrentPage('rules')
          }}
        />
      )
    }

    if (currentPage === 'setup') {
      return (
        <GameSetup
          onBack={() => setCurrentPage('confirmation')}
          onContinue={(players) => {
            setRegisteredPlayers(players)
            setAssignments([])
            setCurrentPage('participants')
          }}
        />
      )
    }

    if (currentPage === 'rules') {
      return (
        <GameRules
          players={registeredPlayers}
          gameMode={selectedMode ?? 'presencial'}
          villagerMathNightEnabled={villagerMathNightEnabled}
          onToggleVillagerMathNight={setVillagerMathNightEnabled}
          onBack={() => setCurrentPage('participants')}
          onContinue={() => setCurrentPage('distribution')}
        />
      )
    }

    if (currentPage === 'distribution') {
      return (
        <Distribution
          players={registeredPlayers}
          onBack={() => setCurrentPage('rules')}
          onComplete={(generatedAssignments) => {
            setAssignments(generatedAssignments)
            setCurrentPage('reveal')
          }}
        />
      )
    }

    if (currentPage === 'reveal') {
      return (
        <CharacterReveal
          assignments={assignments}
          onFinish={() => setCurrentPage('match')}
          onBackToDistribution={() => {
            setAssignments([])
            setCurrentPage('distribution')
          }}
        />
      )
    }

    if (currentPage === 'match') {
      return (
        <Match
          assignments={assignments}
          villagerMathNightEnabled={villagerMathNightEnabled}
          onNewDistribution={() => {
            handleGrantXp(60)
            handleRewardAssignments(100)
            setAssignments([])
            setCurrentPage('distribution')
          }}
          onExitToHome={() => {
            handleGrantXp(60)
            handleRewardAssignments(100)
            setAssignments([])
            setCurrentPage('home')
          }}
        />
      )
    }

    if (currentPage === 'participants') {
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

          <div className="relative z-10 mx-auto max-w-xl">
            <div className="rounded-2xl border border-red-950/75 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-8">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.4em] text-red-500">
                Um dispositivo
              </p>

              <h1 className="font-serif text-3xl font-black uppercase tracking-[0.06em] text-[#e8dfd0] sm:text-4xl">
                Participantes confirmados
              </h1>

              <p className="mt-2.5 text-sm leading-7 text-neutral-300/80">
                Confira os participantes cadastrados antes de configurar a
                distribuição.
              </p>

              <div className="mt-7 flex flex-col gap-3">
                {registeredPlayers.map((player, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 rounded-xl border border-red-950/55 bg-gradient-to-r from-[#18111a]/90 via-[#120d14]/90 to-[#0d0a0f]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition hover:border-red-800/70"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-900/70 bg-[#09070a] text-xs font-bold text-red-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-[#e8dfd0]">
                      {player}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage('rules')}
                className="mt-7 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.22em] text-white shadow-[0_10px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
              >
                Configurar distribuição
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage('setup')}
                className="mt-3 w-full rounded-xl border border-neutral-800/90 bg-gradient-to-b from-[#171219]/90 to-[#0f0b11]/90 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-neutral-200 transition hover:border-red-900/80 hover:text-white"
              >
                Editar participantes
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage('home')}
                className="mt-3 w-full rounded-xl border border-neutral-900 bg-[#0c090e]/80 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-neutral-400 transition hover:border-neutral-700 hover:text-white"
              >
                Voltar ao início
              </button>
            </div>
          </div>
        </main>
      )
    }

    if (currentPage === 'modes') {
      return (
        <main className="relative min-h-screen overflow-hidden bg-[#09070a] px-5 py-10 text-[#e8dfd0] sm:px-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,_rgba(185,28,28,0.28),_rgba(69,10,10,0.14)_40%,_rgba(9,7,10,0.97)_75%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
          />

          <div className="relative z-10 mx-auto max-w-3xl">
            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              className="mb-8 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
            >
              ← Voltar ao início
            </button>

            <header className="mb-9">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.42em] text-red-500">
                Iniciar jornada
              </p>
              <h1 className="font-serif text-4xl font-black uppercase tracking-[0.08em] text-[#e8dfd0] sm:text-5xl">
                Como deseja jogar?
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-neutral-300/80">
                Escolha entre partilhar o mesmo dispositivo na mesa ou aguardar a
                abertura das salas privadas.
              </p>
            </header>

            <div className="flex flex-col gap-4">
              {modes.map((mode) => {
                const isSelected = selectedMode === mode.id
                const isLocked = mode.locked

                return (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    onClick={() => {
                      if (isLocked) return
                      setSelectedMode(mode.id)
                    }}
                    className={`group relative w-full rounded-2xl border p-5 text-left transition ${
                      isLocked
                        ? 'cursor-not-allowed border-neutral-800/80 bg-[#0d0b0f]/75 opacity-60'
                        : isSelected
                          ? 'border-red-600/90 bg-gradient-to-r from-red-950/75 via-[#1a0d12]/90 to-[#100c10]/90 shadow-[0_14px_34px_rgba(153,27,27,0.26),inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'border-red-950/55 bg-gradient-to-b from-[#151017]/90 to-[#0d0a0f]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-red-800/80 hover:bg-[#171016]/90'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-red-900/70 bg-[#09070a] text-2xl text-red-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                        {isLocked && '🔒'}
                        {!isLocked && mode.icon === 'smartphone' && '▣'}
                        {!isLocked && mode.icon === 'globe' && '◎'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-serif text-lg font-bold uppercase tracking-wider text-[#e8dfd0]">
                            {mode.title}
                          </h2>
                          {isLocked && (
                            <span className="rounded-lg border border-neutral-700 bg-neutral-950 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-400/90">
                              Em breve
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-red-500/90">
                          {mode.subtitle}
                        </p>
                        <p className="mt-2.5 text-xs leading-6 text-neutral-400">
                          {mode.description}
                        </p>
                      </div>

                      {isLocked ? (
                        <span
                          className="text-sm text-neutral-500"
                          aria-hidden="true"
                        >
                          🔒
                        </span>
                      ) : (
                        <div
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                            isSelected
                              ? 'border-red-500 bg-red-700 text-white'
                              : 'border-neutral-600 text-transparent'
                          }`}
                        >
                          <span className="text-xs font-bold">✓</span>
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              disabled={!selectedMode}
              onClick={() => setCurrentPage('confirmation')}
              className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-8 py-4 text-sm font-bold uppercase tracking-[0.26em] text-white shadow-[0_12px_32px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Confirmar modalidade
            </button>
          </div>
        </main>
      )
    }

    if (currentPage === 'confirmation' && selectedModeInfo) {
      return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09070a] px-6 py-10 text-[#e8dfd0]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,_rgba(185,28,28,0.26),_rgba(69,10,10,0.12)_42%,_rgba(9,7,10,0.97)_75%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(232,223,208,0.16)_1px,transparent_1px),linear-gradient(to_right,rgba(232,223,208,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(232,223,208,0.04)_1px,transparent_1px)] [background-size:24px_24px,64px_64px,64px_64px]"
          />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-red-950/75 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.42em] text-red-500">
              Modalidade selecionada
            </p>

            <h1 className="font-serif text-3xl font-black uppercase tracking-[0.06em] text-[#e8dfd0] sm:text-4xl">
              {selectedModeInfo.title}
            </h1>

            <p className="mt-4 text-sm leading-7 text-neutral-300/80">
              {selectedModeInfo.description}
            </p>

            {selectedMode === 'presencial' ? (
              <button
                type="button"
                onClick={() => setCurrentPage('setup')}
                className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.24em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
              >
                Configurar partida
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentPage('private-room')}
                className="mt-8 w-full rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-6 py-4 text-sm font-bold uppercase tracking-[0.24em] text-white shadow-[0_12px_30px_rgba(127,29,29,0.35),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-red-500 hover:brightness-110"
              >
                Abrir lobby da Sala Privada
              </button>
            )}

            <button
              type="button"
              onClick={() => setCurrentPage('modes')}
              className="mt-3 w-full rounded-xl border border-neutral-800/90 bg-gradient-to-b from-[#171219]/90 to-[#0f0b11]/90 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-neutral-300 transition hover:border-red-900/80 hover:text-white"
            >
              Escolher outro modo
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              className="mt-2 w-full rounded-xl px-6 py-3 text-xs uppercase tracking-[0.22em] text-neutral-500 transition hover:text-white"
            >
              Voltar ao início
            </button>
          </div>
        </main>
      )
    }

    return (
      <Home
        onStartMatch={() => setCurrentPage('modes')}
        onOpenCharacters={() => setCurrentPage('characters')}
        onOpenHowToPlay={() => setCurrentPage('how-to-play')}
        onOpenProfile={() => setCurrentPage('profile')}
        onOpenSettings={() => setCurrentPage('settings')}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#09070a]">
      {renderPage()}
      {!hideFooterOnSecretScreens && <CopyrightFooter />}
    </div>
  )
}

export default App