import { useState } from 'react'
import {
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
} from '../services/authService'
import type { UserAccountState } from '../Pages/Settings/Settings'

interface AccountAuthCardProps {
  account: UserAccountState
  onUpdateAccount: (next: UserAccountState) => void
}

export default function AccountAuthCard({
  account,
  onUpdateAccount,
}: AccountAuthCardProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup')
  const [username, setUsername] = useState(account.username || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success'
    text: string
  } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)

    if (!email.trim() || !password.trim()) {
      setFeedback({ type: 'error', text: 'Preencha e-mail e senha.' })
      return
    }

    if (mode === 'signup' && !username.trim()) {
      setFeedback({ type: 'error', text: 'Escolha um apelido para sua conta.' })
      return
    }

    setLoading(true)
    try {
      const result =
        mode === 'signup'
          ? await signUpWithEmail(email, password, username)
          : await signInWithEmail(email, password)

      if (!result.ok) {
        setFeedback({
          type: 'error',
          text: result.error ?? 'Não foi possível autenticar.',
        })
        return
      }

      if (result.account) {
        onUpdateAccount({
          ...account,
          ...result.account,
          friends: account.friends,
        })
        setPassword('')
        setFeedback({
          type: 'success',
          text:
            mode === 'signup'
              ? 'Conta criada e conectada com sucesso!'
              : 'Login realizado com sucesso!',
        })
      } else if (result.error) {
        setFeedback({ type: 'success', text: result.error })
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Falha de conexão com o servidor. Verifique sua internet ou as variáveis do Supabase na Vercel.',
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    setLoading(true)
    try {
      await signOutAccount()
    } finally {
      setLoading(false)
    }
    onUpdateAccount({
      ...account,
      loggedIn: false,
      provider: null,
      contactLabel: '',
    })
    setFeedback({ type: 'success', text: 'Você saiu da conta.' })
  }

  if (account.loggedIn) {
    return (
      <section className="rounded-sm border border-emerald-900/70 bg-[#110d12]/85 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-400">
              Conta conectada na nuvem
            </p>
            <h3 className="mt-1 font-serif text-lg font-black uppercase tracking-wider text-[#e8dfd0]">
              {account.username}
            </h3>
            <p className="mt-1 text-xs text-neutral-400">
              {account.contactLabel || 'Sessão ativa'} · Nível {account.level} ({account.xp} XP)
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleLogout}
            className="rounded-sm border border-red-800/80 bg-red-950/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-red-200 transition hover:border-red-500 hover:bg-red-900/70 disabled:opacity-50"
          >
            {loading ? 'Saindo...' : 'Sair da conta'}
          </button>
        </div>

        {feedback && (
          <p className="mt-4 text-xs text-emerald-300">{feedback.text}</p>
        )}
      </section>
    )
  }

  return (
    <section className="rounded-sm border border-neutral-800/90 bg-[#110d12]/85 p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-red-500">
            Conta Entre Sombras
          </p>
          <h3 className="mt-1 font-serif text-xl font-black uppercase tracking-wider text-[#e8dfd0]">
            {mode === 'signup' ? 'Criar conta' : 'Entrar na conta'}
          </h3>
        </div>

        <div className="flex rounded-sm border border-neutral-800 bg-[#09070a] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signup')
              setFeedback(null)
            }}
            className={`rounded-sm px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
              mode === 'signup'
                ? 'bg-red-900/85 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Criar conta
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setFeedback(null)
            }}
            className={`rounded-sm px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
              mode === 'login'
                ? 'bg-red-900/85 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Entrar
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-4 rounded-sm border p-3 text-xs leading-5 ${
            feedback.type === 'error'
              ? 'border-red-800/80 bg-red-950/40 text-red-200'
              : 'border-emerald-800/80 bg-emerald-950/40 text-emerald-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Apelido no jogo
            </label>
            <input
              type="text"
              maxLength={24}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ex.: Magnata"
              className="mt-1.5 w-full rounded-sm border border-neutral-700 bg-[#09070a] px-4 py-3 text-sm text-white outline-none focus:border-red-600"
            />
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            E-mail
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@email.com"
            className="mt-1.5 w-full rounded-sm border border-neutral-700 bg-[#09070a] px-4 py-3 text-sm text-white outline-none focus:border-red-600"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
            Senha (mínimo 6 caracteres)
          </label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••"
            className="mt-1.5 w-full rounded-sm border border-neutral-700 bg-[#09070a] px-4 py-3 text-sm text-white outline-none focus:border-red-600"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm border border-red-800 bg-gradient-to-r from-red-950/90 via-red-900/80 to-red-950/90 px-6 py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-white transition hover:border-red-500 hover:from-red-900 hover:to-red-950 disabled:opacity-50"
        >
          {loading
            ? 'Aguarde...'
            : mode === 'signup'
              ? 'Criar minha conta'
              : 'Entrar agora'}
        </button>
      </form>
    </section>
  )
}