import { supabase, isSupabaseConfigured } from './supabase'
import type { UserAccountState } from '../Pages/Settings/Settings'

export interface AuthResult {
  ok: boolean
  error?: string
  account?: Partial<UserAccountState>
}

function formatAuthError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : String(err ?? 'Erro desconhecido.')

  if (/failed to fetch|networkerror|fetch/i.test(message)) {
    return 'Não foi possível conectar ao servidor de login. Verifique sua internet ou as variáveis do Supabase na Vercel.'
  }

  return message
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string,
): Promise<AuthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase não configurado. Verifique o arquivo .env e as variáveis na Vercel.',
    }
  }

  const cleanEmail = email.trim().toLowerCase()
  const cleanUsername = username.trim()

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username: cleanUsername },
      },
    })

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    const user = data.user
    if (!user) {
      return {
        ok: true,
        error:
          'Cadastro enviado! Verifique seu e-mail para confirmar a conta antes de entrar.',
      }
    }

    await supabase.from('profiles').upsert(
      {
        id: user.id,
        username: cleanUsername,
        level: 1,
        xp: 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )

    return {
      ok: true,
      account: {
        loggedIn: Boolean(data.session),
        provider: 'email',
        contactLabel: cleanEmail,
        username: cleanUsername,
        level: 1,
        xp: 0,
      },
    }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error: 'Supabase não configurado. Verifique o arquivo .env e as variáveis na Vercel.',
    }
  }

  const cleanEmail = email.trim().toLowerCase()

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })

    if (error || !data.user) {
      return {
        ok: false,
        error: error ? formatAuthError(error) : 'E-mail ou senha inválidos.',
      }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('username, level, xp')
      .eq('id', data.user.id)
      .maybeSingle()

    const fallbackUsername =
      (data.user.user_metadata?.username as string | undefined)?.trim() ||
      cleanEmail.split('@')[0]

    return {
      ok: true,
      account: {
        loggedIn: true,
        provider: 'email',
        contactLabel: cleanEmail,
        username: profile?.username || fallbackUsername,
        level: profile?.level ?? 1,
        xp: profile?.xp ?? 0,
      },
    }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return
  try {
    await supabase.auth.signOut()
  } catch {
    // Evita travar a exclusão/saída local se estiver offline
  }
}

export async function syncProfileProgress(
  username: string,
  level: number,
  xp: number,
): Promise<void> {
  if (!supabase) return

  try {
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) return

    await supabase.from('profiles').upsert(
      {
        id: user.id,
        username: username.trim() || 'Jogador',
        level,
        xp,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
  } catch {
    // Sincronização silenciosa para não quebrar o app
  }
}