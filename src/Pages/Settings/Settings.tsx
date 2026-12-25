import { useEffect, useMemo, useState } from 'react'
import AccountAuthCard from '../../components/AccountAuthCard'
import {
  type FriendshipRecord,
  isUsernameAvailable,
  listFriendshipsForEmail,
  removeFriendship,
  respondFriendRequest,
  sendFriendRequestByUsername,
  signOutAccount,
  subscribeFriendshipsRealtime,
  syncProfileProgress,
} from '../../services/authService'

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
  const [savingUsername, setSavingUsername] = useState(false)

  const [newFriendInput, setNewFriendInput] = useState('')
  const [friendFeedback, setFriendFeedback] = useState<string | null>(null)
  const [friendLoading, setFriendLoading] = useState(false)

  const [friendships, setFriendships] = useState<FriendshipRecord[]>([])
  const [dismissedDeclinedIds, setDismissedDeclinedIds] = useState<string[]>([])

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    Boolean(document.fullscreenElement),
  )
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null)

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const myEmail = account.contactLabel.trim().toLowerCase()
  const canUseCloudFriends = account.loggedIn && Boolean(myEmail)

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

  useEffect(() => {
    if (!canUseCloudFriends) {
      setFriendships([])
      return
    }

    let active = true

    const refresh = async () => {
      const rows = await listFriendshipsForEmail(myEmail)
      if (active) setFriendships(rows)
    }

    void refresh()
    const unsubscribe = subscribeFriendshipsRealtime(myEmail, () => {
      void refresh()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [canUseCloudFriends, myEmail])

  const acceptedFriendships = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships],
  )

  const incomingRequests = useMemo(
    () =>
      friendships.filter(
        (f) =>
          f.status === 'pending' && f.receiver_email.toLowerCase() === myEmail,
      ),
    [friendships, myEmail],
  )

  const outgoingRequests = useMemo(
    () =>
      friendships.filter(
        (f) =>
          f.status === 'pending' && f.sender_email.toLowerCase() === myEmail,
      ),
    [friendships, myEmail],
  )

  const declinedAlerts = useMemo(
    () =>
      friendships.filter(
        (f) =>
          f.status === 'declined' &&
          f.sender_email.toLowerCase() === myEmail &&
          !dismissedDeclinedIds.includes(f.id),
      ),
    [friendships, myEmail, dismissedDeclinedIds],
  )

  useEffect(() => {
    if (!canUseCloudFriends) return

    const names = acceptedFriendships.map((f) =>
      f.sender_email.toLowerCase() === myEmail
        ? f.receiver_username
        : f.sender_username,
    )

    const same =
      names.length === account.friends.length &&
      names.every((n, i) => n === account.friends[i])

    if (!same) {
      onUpdateAccount({ ...account, friends: names })
    }
  }, [acceptedFriendships, account, canUseCloudFriends, myEmail, onUpdateAccount])

  async function handleSaveUsername(e: React.FormEvent) {
    e.preventDefault()
    setUsernameFeedback(null)
    setUsernameError(null)

    const trimmed = usernameInput.trim().replace(/^@+/, '')
    if (trimmed.length < 3) {
      setUsernameError('O nome de usuário deve ter pelo menos 3 caracteres.')
      return
    }

    if (trimmed.length > 20) {
      setUsernameError('O nome de usuário pode ter no máximo 20 caracteres.')
      return
    }

    const normalizedCandidate = trimmed.toLowerCase()
    const isTakenLocally = takenUsernames.some(
      (name) =>
        name.toLowerCase() === normalizedCandidate &&
        name.toLowerCase() !== account.username.toLowerCase(),
    )

    if (isTakenLocally) {
      setUsernameError(
        `O nome "${trimmed}" já está sendo usado por outro jogador.`,
      )
      return
    }

    setSavingUsername(true)

    if (canUseCloudFriends) {
      const check = await isUsernameAvailable(trimmed)
      if (check.error) {
        setSavingUsername(false)
        setUsernameError(check.error)
        return
      }

      const sameAsCurrent =
        normalizedCandidate === account.username.trim().toLowerCase()
      if (!sameAsCurrent && !check.available) {
        setSavingUsername(false)
        setUsernameError(
          `O nome "${trimmed}" já está sendo usado por outro jogador.`,
        )
        return
      }

      const syncResult = await syncProfileProgress(
        trimmed,
        account.level,
        account.xp,
      )
      if (!syncResult.ok) {
        setSavingUsername(false)
        setUsernameError(
          syncResult.error || 'Não foi possível salvar o nome na nuvem.',
        )
        return
      }
    }

    setSavingUsername(false)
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

  async function handleAddFriend(e: React.FormEvent) {
    e.preventDefault()
    setFriendFeedback(null)

    const candidate = newFriendInput.trim().replace(/^@+/, '')
    if (!candidate) return

    if (!canUseCloudFriends) {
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
      setFriendFeedback(`${candidate} foi adicionado localmente.`)
      return
    }

    setFriendLoading(true)
    const res = await sendFriendRequestByUsername(
      myEmail,
      account.username,
      candidate,
    )
    setFriendLoading(false)

    if (!res.ok) {
      setFriendFeedback(res.error || 'Não foi possível enviar o pedido.')
      return
    }

    const resolvedName = res.targetUsername || candidate
    setNewFriendInput('')
    setFriendFeedback(`Pedido de amizade enviado para ${resolvedName}.`)
    setFriendships(await listFriendshipsForEmail(myEmail))
  }

  async function handleDecision(id: string, decision: 'accepted' | 'declined') {
    setFriendLoading(true)
    const res = await respondFriendRequest(id, decision)
    setFriendLoading(false)

    if (!res.ok) {
      setFriendFeedback(res.error || 'Erro ao responder pedido.')
      return
    }

    setFriendFeedback(
      decision === 'accepted' ? 'Amizade aceita!' : 'Pedido recusado.',
    )
    setFriendships(await listFriendshipsForEmail(myEmail))
  }

  async function handleRemoveCloudFriendship(id: string, label: string) {
    setFriendLoading(true)
    const res = await removeFriendship(id)
    setFriendLoading(false)

    if (!res.ok) {
      setFriendFeedback(res.error || 'Erro ao remover amizade.')
      return
    }

    setFriendFeedback(`${label} removido.`)
    setFriendships(await listFriendshipsForEmail(myEmail))
  }

  function handleRemoveLocalFriend(friendName: string) {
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

  const friendCount = canUseCloudFriends
    ? acceptedFriendships.length
    : account.friends.length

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
        <AccountAuthCard account={account} onUpdateAccount={onUpdateAccount} />

        {/* NOME DE USUÁRIO ÚNICO */}
        <section className="mt-5 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
            Nome de usuário
          </h2>
          <p className="mt-1 text-xs leading-6 text-neutral-400">
            Escolha um nome único (3 a 20 caracteres). Nomes já utilizados por
            outros jogadores são bloqueados na nuvem.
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
              placeholder="Seu nome de usuário (ex.: Magnata)"
              className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-red-600"
            />
            <button
              type="submit"
              disabled={savingUsername}
              className="rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500 hover:brightness-110 disabled:opacity-50"
            >
              {savingUsername ? 'Salvando...' : 'Salvar nome'}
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
              {friendCount} amigo(s)
            </span>
          </div>

          <p className="mt-1 text-xs text-neutral-400">
            {canUseCloudFriends
              ? 'Envie pedidos pelo nome de usuário (ex.: Magnata). Pedidos aceitos ou recusados sincronizam em tempo real.'
              : 'Entre na sua conta para enviar e receber pedidos de amizade na nuvem.'}
          </p>

          <form
            onSubmit={handleAddFriend}
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={newFriendInput}
              onChange={(e) => setNewFriendInput(e.target.value)}
              placeholder={
                canUseCloudFriends
                  ? 'Nome de usuário do amigo (ex.: Magnata)'
                  : 'Nome de usuário do amigo'
              }
              className="flex-1 rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-2.5 text-sm text-white outline-none focus:border-red-600"
            />
            <button
              type="submit"
              disabled={friendLoading}
              className="rounded-xl border border-red-700/85 bg-gradient-to-r from-red-950 via-red-900/90 to-red-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500 hover:brightness-110 disabled:opacity-50"
            >
              {canUseCloudFriends ? 'Enviar pedido' : 'Adicionar'}
            </button>
          </form>

          {friendFeedback && (
            <p className="mt-2.5 text-xs text-neutral-300">{friendFeedback}</p>
          )}

          {/* AVISOS DE RECUSA */}
          {canUseCloudFriends && declinedAlerts.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                Avisos de recusa
              </p>
              {declinedAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-700/60 bg-amber-950/25 px-4 py-3"
                >
                  <span className="text-xs text-amber-200">
                    <strong>{alert.receiver_username}</strong> recusou seu pedido
                    de amizade.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDismissedDeclinedIds((prev) => [...prev, alert.id])
                    }
                    className="rounded-lg border border-amber-700/70 px-2.5 py-1 text-[11px] font-bold uppercase text-amber-200 hover:bg-amber-900/40"
                  >
                    Dispensar
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* PEDIDOS RECEBIDOS */}
          {canUseCloudFriends && incomingRequests.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                Pedidos recebidos ({incomingRequests.length})
              </p>
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-800/60 bg-[#09070a] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#e8dfd0]">
                      {req.sender_username}
                    </p>
                    <p className="text-xs text-neutral-400">
                      Pedido de amizade pendente
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={friendLoading}
                      onClick={() => void handleDecision(req.id, 'accepted')}
                      className="rounded-lg border border-emerald-700 bg-emerald-950/70 px-3 py-1.5 text-xs font-bold uppercase text-emerald-200 hover:bg-emerald-900"
                    >
                      Aceitar
                    </button>
                    <button
                      type="button"
                      disabled={friendLoading}
                      onClick={() => void handleDecision(req.id, 'declined')}
                      className="rounded-lg border border-red-800 bg-red-950/60 px-3 py-1.5 text-xs font-bold uppercase text-red-200 hover:bg-red-900"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PEDIDOS ENVIADOS */}
          {canUseCloudFriends && outgoingRequests.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Pedidos enviados ({outgoingRequests.length})
              </p>
              {outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-[#09070a] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-200">
                      {req.receiver_username}
                    </p>
                    <p className="text-[11px] text-amber-400/90">
                      Aguardando resposta
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={friendLoading}
                    onClick={() =>
                      void handleRemoveCloudFriendship(
                        req.id,
                        req.receiver_username,
                      )
                    }
                    className="rounded-lg border border-neutral-800 px-3 py-1.5 text-xs font-bold uppercase text-neutral-400 hover:border-red-700 hover:text-red-300"
                  >
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* AMIGOS ACEITOS */}
          <div className="mt-4 space-y-2">
            {canUseCloudFriends ? (
              acceptedFriendships.length === 0 ? (
                <p className="rounded-xl border border-red-950/45 bg-[#09070a] p-3.5 text-xs text-neutral-500">
                  Nenhum amigo adicionado ainda.
                </p>
              ) : (
                acceptedFriendships.map((item) => {
                  const isSender = item.sender_email.toLowerCase() === myEmail
                  const displayName = isSender
                    ? item.receiver_username
                    : item.sender_username

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-red-950/45 bg-[#09070a] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#e8dfd0]">
                          {displayName}
                        </p>
                        <p className="text-xs text-emerald-400/80">
                          Amigo na nuvem
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={friendLoading}
                        onClick={() =>
                          void handleRemoveCloudFriendship(item.id, displayName)
                        }
                        className="rounded-xl border border-neutral-800 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-400 transition hover:border-red-700 hover:text-red-300"
                      >
                        Remover
                      </button>
                    </div>
                  )
                })
              )
            ) : account.friends.length === 0 ? (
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
                    onClick={() => handleRemoveLocalFriend(friend)}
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