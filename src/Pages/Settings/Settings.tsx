import { useEffect, useState } from 'react'
import AccountAuthCard from '../../components/AccountAuthCard'
import { signOutAccount } from '../../services/authService'

export interface UserAccountState {
  loggedIn: boolean
  provider: 'email' | 'google' | 'facebook' | 'telefone' | null
  contactLabel: string
  username: string
  level: number
  xp: number
  friends: string[]
}

interface SettingsProps {
  account: UserAccountState
  takenUsernames: string[]
  onUpdateAccount: (next: UserAccountState) => void
  onDeleteAccount: () => void
  onBack: () => void
}

const MAX_XP_PER_LEVEL = 100

function Settings({
  account,
  takenUsernames,
  onUpdateAccount,
  onDeleteAccount,
  onBack,
}: SettingsProps) {
  const [usernameInput, setUsernameInput] = useState(account.username)
  const [usernameFeedback, setUsernameFeedback] = useState<string | null>(null)
  const [usernameError, setUsernameError] = useState<string | null>(null)

  const [newFriendInput, setNewFriendInput] = useState('')
  const [friendFeedback, setFriendFeedback] = useState<string | null>(null)

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    Boolean(document.fullscreenElement),
  )
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null)

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    setUsernameInput(account.username)
  }, [account.username])

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  function handleSaveUsername(e: React.FormEvent) {
    e.preventDefault()
    setUsernameFeedback(null)
    setUsernameError(null)

    const trimmed = usernameInput.trim()
    if (trimmed.length < 3) {
      setUsernameError('O nome de usuário deve ter pelo menos 3 caracteres.')
      return
    }

    if (trimmed.length > 20) {
      setUsernameError('O nome de usuário pode ter no máximo 20 caracteres.')
      return
    }

    const normalizedCandidate = trimmed.toLowerCase()
    const isTakenByOther = takenUsernames.some(
      (name) =>
        name.toLowerCase() === normalizedCandidate &&
        name.toLowerCase() !== account.username.toLowerCase(),
    )

    if (isTakenByOther) {
      setUsernameError(
        `O nome "${trimmed}" já está sendo usado por outro jogador.`,
      )
      return
    }

    onUpdateAccount({
      ...account,
      username: trimmed,
    })
    setUsernameFeedback(`Nome de usuário atualizado para "${trimmed}".`)
  }

  async function handleToggleFullscreen() {
    setFullscreenNote(null)
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch {
      setFullscreenNote(
        'Seu navegador ou dispositivo bloqueou a alternância automática de tela cheia.',
      )
    }
  }

  function handleAddFriend(e: React.FormEvent) {
    e.preventDefault()
    setFriendFeedback(null)

    const candidate = newFriendInput.trim()
    if (!candidate) return

    if (candidate.toLowerCase() === account.username.toLowerCase()) {
      setFriendFeedback('Você não pode adicionar a si mesmo como amigo.')
      return
    }

    const alreadyFriend = account.friends.some(
      (f) => f.toLowerCase() === candidate.toLowerCase(),
    )
    if (alreadyFriend) {
      setFriendFeedback(`${candidate} já está na sua lista de amizades.`)
      return
    }

    onUpdateAccount({
      ...account,
      friends: [...account.friends, candidate],
    })
    setNewFriendInput('')
    setFriendFeedback(`${candidate} foi adicionado à sua lista de amizades.`)
  }

  function handleRemoveFriend(friendName: string) {
    onUpdateAccount({
      ...account,
      friends: account.friends.filter((f) => f !== friendName),
    })
    setFriendFeedback(`${friendName} foi removido da lista de amizades.`)
  }

  async function handleConfirmDeleteAccount() {
    setConfirmDeleteOpen(false)
    await signOutAccount()
    onDeleteAccount()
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
          ← Voltar ao início
        </button>

        <header className="mb-8 rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.42em] text-red-500">
            Preferências e conta
          </p>
          <h1 className="font-serif text-3xl font-black uppercase tracking-[0.06em] text-[#e8dfd0] sm:text-4xl">
            Configurações
          </h1>
          <p className="mt-3 text-sm leading-7 text-neutral-300/80">
            Gerencie seu login na nuvem, nome de usuário único, tela cheia,
            lista de amizades e dados da conta.
          </p>
        </header>

        {/* CRIAR CONTA / ENTRAR REAL VIA SUPABASE */}
        <AccountAuthCard
          account={account}
          onUpdateAccount={onUpdateAccount}
        />

        {/* NOME DE USUÁRIO ÚNICO */}
        <section className="mt-5 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
            Nome de usuário
          </h2>
          <p className="mt-1 text-xs leading-6 text-neutral-400">
            Escolha um nome único (3 a 20 caracteres). Nomes já utilizados por
            outros jogadores não são permitidos.
          </p>

          <form
            onSubmit={handleSaveUsername}
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              maxLength={20}
              placeholder="Seu nome de usuário"
              className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-red-600"
            />
            <button
              type="submit"
              className="rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500 hover:brightness-110"
            >
              Salvar nome
            </button>
          </form>

          {usernameError && (
            <p className="mt-2.5 text-xs text-red-400">{usernameError}</p>
          )}
          {usernameFeedback && (
            <p className="mt-2.5 text-xs text-emerald-400">
              {usernameFeedback}
            </p>
          )}
        </section>

        {/* TELA CHEIA */}
        <section className="mt-5 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
                Modo de exibição
              </h2>
              <p className="mt-1 text-xs text-neutral-400">
                Estado atual: {isFullscreen ? 'Tela cheia' : 'Janela normal'}.
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="rounded-xl border border-neutral-700 bg-[#09070a] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-600"
            >
              {isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia'}
            </button>
          </div>

          {fullscreenNote && (
            <p className="mt-3 text-xs text-amber-400">{fullscreenNote}</p>
          )}
        </section>

        {/* LISTA DE AMIZADES */}
        <section className="mt-5 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
              Lista de amizades
            </h2>
            <span className="text-xs text-neutral-400">
              {account.friends.length} amigo(s)
            </span>
          </div>

          <form
            onSubmit={handleAddFriend}
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={newFriendInput}
              onChange={(e) => setNewFriendInput(e.target.value)}
              placeholder="Nome de usuário do amigo"
              className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-red-600"
            />
            <button
              type="submit"
              className="rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500 hover:brightness-110"
            >
              Adicionar
            </button>
          </form>

          {friendFeedback && (
            <p className="mt-2.5 text-xs text-neutral-300">{friendFeedback}</p>
          )}

          <div className="mt-4 space-y-2">
            {account.friends.length === 0 ? (
              <p className="rounded-xl border border-red-950/45 bg-[#09070a] p-3.5 text-xs text-neutral-500">
                Nenhum amigo adicionado ainda.
              </p>
            ) : (
              account.friends.map((friend) => (
                <div
                  key={friend}
                  className="flex items-center justify-between gap-3 rounded-xl border border-red-950/45 bg-[#09070a] px-4 py-3"
                >
                  <span className="text-sm font-semibold text-[#e8dfd0]">
                    {friend}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFriend(friend)}
                    className="rounded-xl border border-neutral-800 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-400 transition hover:border-red-700 hover:text-red-300"
                  >
                    Remover
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* EXCLUIR CONTA */}
        <section className="mt-5 rounded-2xl border border-red-950/80 bg-red-950/20 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-red-400">
            Zona de perigo · Excluir conta
          </h2>
          <p className="mt-2 text-xs leading-6 text-neutral-400">
            Encerra sua sessão e remove seus dados locais de conta, progresso de
            nível e lista de amizades deste navegador.
          </p>

          {!confirmDeleteOpen ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="mt-4 rounded-xl border border-red-800 bg-red-950/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-red-200 transition hover:bg-red-900"
            >
              Excluir conta
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-red-800 bg-[#09070a] p-4">
              <p className="w-full text-xs text-red-300">
                Tem certeza que deseja excluir permanentemente esta conta local?
              </p>
              <button
                type="button"
                onClick={handleConfirmDeleteAccount}
                className="rounded-xl border border-red-700 bg-red-800 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-700"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-xl border border-neutral-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white"
              >
                Cancelar
              </button>
            </div>
          )}
        </section>

        <div className="mt-6 text-xs text-neutral-500">
          Nível atual: {account.level} ({account.xp}/{MAX_XP_PER_LEVEL} XP)
        </div>
      </div>
    </main>
  )
}

export default Settings