import { useEffect, useMemo, useState } from 'react'
import {
  createPrivateRoom,
  joinPrivateRoom,
  leavePrivateRoom,
  normalizeRoomCode,
  subscribeToRoom,
  toggleMemberReady,
  type PrivateRoomState,
} from '../../services/roomService'

interface PrivateRoomProps {
  defaultUsername: string
  onBack: () => void
  onStartRoomMatch: (players: string[], roomCode: string) => void
}

export default function PrivateRoom({
  defaultUsername,
  onBack,
  onStartRoomMatch,
}: PrivateRoomProps) {
  const [nickname, setNickname] = useState(defaultUsername || 'Jogador')
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [activeRoom, setActiveRoom] = useState<PrivateRoomState | null>(null)
  const [currentMemberId, setCurrentMemberId] = useState('')
  const [copiedCode, setCopiedCode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [feedbackError, setFeedbackError] = useState<string | null>(null)

  const currentMember = useMemo(
    () => activeRoom?.members.find((m) => m.id === currentMemberId) ?? null,
    [activeRoom, currentMemberId],
  )

  useEffect(() => {
    if (!activeRoom?.code) return

    const unsubscribe = subscribeToRoom(
      activeRoom.code,
      (updatedRoom) => setActiveRoom(updatedRoom),
      () => {
        setActiveRoom(null)
        setCurrentMemberId('')
        setFeedbackError('A sala foi encerrada pelo anfitrião.')
      },
    )

    return unsubscribe
  }, [activeRoom?.code])

  async function handleCreateRoom() {
    setFeedbackError(null)
    setLoading(true)
    const result = await createPrivateRoom(nickname)
    setLoading(false)

    if (result.error || !result.room || !result.memberId) {
      setFeedbackError(result.error ?? 'Erro ao criar sala.')
      return
    }

    setCurrentMemberId(result.memberId)
    setActiveRoom(result.room)
  }

  async function handleJoinRoom() {
    setFeedbackError(null)
    setLoading(true)
    const result = await joinPrivateRoom(joinCodeInput, nickname)
    setLoading(false)

    if (result.error || !result.room || !result.memberId) {
      setFeedbackError(result.error ?? 'Erro ao entrar na sala.')
      return
    }

    setCurrentMemberId(result.memberId)
    setActiveRoom(result.room)
  }

  async function handleToggleReady() {
    if (!activeRoom || !currentMemberId) return
    setLoading(true)
    const result = await toggleMemberReady(activeRoom, currentMemberId)
    setLoading(false)

    if (result.error) {
      setFeedbackError(result.error)
      return
    }
    if (result.room) {
      setActiveRoom(result.room)
    }
  }

  async function handleLeaveRoom() {
    if (activeRoom && currentMemberId) {
      await leavePrivateRoom(activeRoom, currentMemberId)
    }
    setActiveRoom(null)
    setCurrentMemberId('')
    setCopiedCode(false)
    setFeedbackError(null)
  }

  async function handleCopyCode() {
    if (!activeRoom) return
    try {
      await navigator.clipboard.writeText(activeRoom.code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      setFeedbackError('Não foi possível copiar automaticamente.')
    }
  }

  const allReady = activeRoom
    ? activeRoom.members.length >= 3 &&
      activeRoom.members.every((m) => m.ready)
    : false

  function handleStartMatch() {
    if (!activeRoom) return
    if (activeRoom.members.length < 3) {
      setFeedbackError('São necessários pelo menos 3 jogadores para iniciar.')
      return
    }
    if (!allReady) {
      setFeedbackError('Todos os participantes precisam marcar "Pronto".')
      return
    }

    onStartRoomMatch(
      activeRoom.members.map((m) => m.name),
      activeRoom.code,
    )
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0b0f] px-5 py-10 text-white sm:px-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(120,20,20,0.18),_transparent_65%)]" />

      <div className="relative z-10 mx-auto max-w-2xl">
        <button
          type="button"
          onClick={activeRoom ? handleLeaveRoom : onBack}
          className="mb-8 text-sm text-neutral-400 hover:text-white"
        >
          {activeRoom ? '← Sair da sala' : '← Voltar'}
        </button>

        <header className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.4em] text-red-700">
            Sala privada · Tempo real
          </p>
          <h1 className="text-4xl font-black uppercase tracking-wider text-[#e8dfd0] sm:text-5xl">
            {activeRoom ? `Sala ${activeRoom.code}` : 'Salas Privadas'}
          </h1>
          <p className="mt-3 text-sm leading-7 text-neutral-400">
            {activeRoom
              ? 'Compartilhe o código da sala com o grupo e aguarde todos ficarem prontos.'
              : 'Crie uma sala com código de convite ou entre em uma sala existente de qualquer dispositivo.'}
          </p>
        </header>

        {feedbackError && (
          <div className="mb-6 rounded-lg border border-red-800/80 bg-red-950/35 p-4 text-xs leading-6 text-red-200">
            {feedbackError}
          </div>
        )}

        {!activeRoom ? (
          <div className="space-y-6">
            <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
              <label
                htmlFor="room-nickname"
                className="block text-xs font-bold uppercase tracking-widest text-neutral-300"
              >
                Seu apelido na sala
              </label>
              <input
                id="room-nickname"
                type="text"
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Como os outros vão te ver..."
                className="mt-3 w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-sm text-white outline-none focus:border-red-600"
              />
            </section>

            <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-red-500">
                Nova sessão
              </p>
              <h2 className="mt-1 text-xl font-black uppercase text-[#e8dfd0]">
                Criar sala privada
              </h2>
              <p className="mt-2 text-xs leading-6 text-neutral-400">
                Gera um código exclusivo na nuvem para você convidar seus amigos pelo celular ou PC.
              </p>

              <button
                type="button"
                disabled={loading}
                onClick={handleCreateRoom}
                className="mt-5 w-full rounded-lg border border-red-800 bg-red-950/80 px-6 py-4 text-xs font-bold uppercase tracking-[0.22em] text-white transition hover:border-red-500 hover:bg-red-900 disabled:opacity-50"
              >
                {loading ? 'Criando sala...' : 'Gerar código e criar sala'}
              </button>
            </section>

            <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber-400">
                Convite
              </p>
              <h2 className="mt-1 text-xl font-black uppercase text-[#e8dfd0]">
                Entrar com código
              </h2>
              <p className="mt-2 text-xs leading-6 text-neutral-400">
                Digite o código de 6 caracteres compartilhado pelo anfitrião.
              </p>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  maxLength={7}
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(normalizeRoomCode(e.target.value))
                  }
                  placeholder="EX: ABC-123"
                  className="flex-1 rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3.5 text-center font-mono text-base font-bold uppercase tracking-[0.25em] text-white outline-none focus:border-amber-500"
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleJoinRoom}
                  className="rounded-lg border border-neutral-700 bg-neutral-950 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.2em] text-[#e8dfd0] transition hover:border-neutral-400 hover:bg-neutral-900 disabled:opacity-50"
                >
                  {loading ? 'Entrando...' : 'Entrar na sala'}
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border border-red-900/70 bg-gradient-to-b from-red-950/25 to-neutral-950 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-red-400">
                    Código de convite
                  </p>
                  <p className="mt-1 font-mono text-3xl font-black tracking-[0.25em] text-[#e8dfd0]">
                    {activeRoom.code}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-600"
                >
                  {copiedCode ? 'Código copiado ✓' : 'Copiar código'}
                </button>
              </div>
            </section>

            <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
                  Jogadores na sala
                </h2>
                <span className="text-xs font-semibold text-neutral-400">
                  {activeRoom.members.length}/{activeRoom.maxPlayers}
                </span>
              </div>

              <div className="space-y-2.5">
                {activeRoom.members.map((member, idx) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-[#0b0b0f] p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-red-500">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#e8dfd0]">
                          {member.name}
                          {member.id === currentMemberId && (
                            <span className="ml-2 text-[10px] font-semibold uppercase text-neutral-500">
                              (você)
                            </span>
                          )}
                        </p>
                        {member.isHost && (
                          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                            Anfitrião da sala
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                        member.ready
                          ? 'bg-emerald-950/80 text-emerald-300'
                          : 'bg-neutral-900 text-neutral-400'
                      }`}
                    >
                      {member.ready ? 'Pronto' : 'Aguardando'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <div className="flex flex-col gap-3">
              {currentMember && !currentMember.isHost && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleToggleReady}
                  className="w-full rounded-lg border border-amber-700/80 bg-amber-950/35 px-6 py-4 text-xs font-bold uppercase tracking-[0.2em] text-amber-200 transition hover:border-amber-500"
                >
                  {currentMember.ready
                    ? 'Cancelar "Pronto"'
                    : 'Marcar como "Pronto"'}
                </button>
              )}

              {currentMember?.isHost ? (
                <button
                  type="button"
                  onClick={handleStartMatch}
                  className="w-full rounded-lg border border-red-800 bg-red-950/80 px-6 py-4 text-sm font-bold uppercase tracking-[0.22em] text-white transition hover:border-red-500 hover:bg-red-900"
                >
                  Iniciar configuração da partida
                </button>
              ) : (
                <div className="rounded-lg border border-neutral-800 bg-neutral-950/80 p-4 text-center text-xs text-neutral-400">
                  Aguardando o anfitrião iniciar a configuração da partida
                  (mínimo de 3 jogadores prontos).
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}