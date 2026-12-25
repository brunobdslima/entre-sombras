import { supabase, isSupabaseConfigured } from './supabase'
import type { UserAccountState } from '../Pages/Settings/Settings'

export interface AuthResult {
  ok: boolean
  error?: string
  account?: Partial<UserAccountState>
}

export type FriendshipStatus = 'pending' | 'accepted' | 'declined'

export interface FriendshipRecord {
  id: string
  sender_email: string
  sender_username: string
  receiver_email: string
  receiver_username: string
  status: FriendshipStatus
  created_at: string
  updated_at: string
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
      error:
        'Supabase não configurado. Verifique o arquivo .env e as variáveis na Vercel.',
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
      error:
        'Supabase não configurado. Verifique o arquivo .env e as variáveis na Vercel.',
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

export async function sendFriendRequest(
  senderEmail: string,
  senderUsername: string,
  receiverEmail: string,
  receiverUsername?: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase não configurado.' }
  }

  const fromEmail = senderEmail.trim().toLowerCase()
  const toEmail = receiverEmail.trim().toLowerCase()

  if (!fromEmail || !toEmail) {
    return { ok: false, error: 'Informe o e-mail do jogador.' }
  }

  if (fromEmail === toEmail) {
    return { ok: false, error: 'Você não pode enviar pedido para si mesmo.' }
  }

  try {
    const { data: existing, error: lookupError } = await supabase
      .from('friendships')
      .select('id, status')
      .or(
        `and(sender_email.eq.${fromEmail},receiver_email.eq.${toEmail}),and(sender_email.eq.${toEmail},receiver_email.eq.${fromEmail})`,
      )
      .maybeSingle()

    if (lookupError) {
      return { ok: false, error: formatAuthError(lookupError) }
    }

    if (existing) {
      if (existing.status === 'accepted') {
        return { ok: false, error: 'Vocês já são amigos.' }
      }
      if (existing.status === 'pending') {
        return { ok: false, error: 'Já existe um pedido pendente entre vocês.' }
      }

      const { error: reopenError } = await supabase
        .from('friendships')
        .update({
          sender_email: fromEmail,
          sender_username: senderUsername.trim() || fromEmail.split('@')[0],
          receiver_email: toEmail,
          receiver_username: (receiverUsername || toEmail.split('@')[0]).trim(),
          status: 'pending',
        })
        .eq('id', existing.id)

      if (reopenError) {
        return { ok: false, error: formatAuthError(reopenError) }
      }

      return { ok: true }
    }

    const { error } = await supabase.from('friendships').insert({
      sender_email: fromEmail,
      sender_username: senderUsername.trim() || fromEmail.split('@')[0],
      receiver_email: toEmail,
      receiver_username: (receiverUsername || toEmail.split('@')[0]).trim(),
      status: 'pending',
    })

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export async function listFriendshipsForEmail(
  email: string,
): Promise<FriendshipRecord[]> {
  if (!isSupabaseConfigured || !supabase) return []
  const clean = email.trim().toLowerCase()
  if (!clean) return []

  try {
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .or(`sender_email.eq.${clean},receiver_email.eq.${clean}`)
      .order('updated_at', { ascending: false })

    if (error || !data) return []
    return data as FriendshipRecord[]
  } catch {
    return []
  }
}

export async function respondFriendRequest(
  friendshipId: string,
  decision: 'accepted' | 'declined',
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase não configurado.' }
  }

  try {
    const { error } = await supabase
      .from('friendships')
      .update({ status: decision })
      .eq('id', friendshipId)

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export async function removeFriendship(
  friendshipId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase não configurado.' }
  }

  try {
    const { error } = await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId)

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export function subscribeFriendshipsRealtime(
  email: string,
  onChange: () => void,
): () => void {
  if (!isSupabaseConfigured || !supabase) return () => {}
  const clean = email.trim().toLowerCase()
  if (!clean) return () => {}

  const channel = supabase
    .channel(`friendships-${clean}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'friendships' },
      (payload) => {
        const row = (payload.new || payload.old) as
          | Partial<FriendshipRecord>
          | undefined
        const sender = row?.sender_email?.toLowerCase()
        const receiver = row?.receiver_email?.toLowerCase()
        if (sender === clean || receiver === clean) {
          onChange()
        }
      },
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}