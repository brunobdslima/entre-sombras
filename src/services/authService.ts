import { supabase, isSupabaseConfigured } from './supabase'
import type { UserAccountState } from '../Pages/Settings/Settings'

export interface AuthResult {
  ok: boolean
  error?: string
  account?: Partial<UserAccountState>
}

export interface ProfileLookupResult {
  id: string
  username: string
  email: string | null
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

function normalizeUsername(value: string): string {
  return value.trim().replace(/^@+/, '')
}

function formatAuthError(err: unknown): string {
  const anyErr = err as { code?: string; message?: string } | null
  const code = anyErr?.code ?? ''
  const message =
    err instanceof Error
      ? err.message
      : anyErr?.message || String(err ?? 'Erro desconhecido.')

  if (code === '23505' || /duplicate key|unique constraint/i.test(message)) {
    return 'Esse nome de usuário já está em uso por outro jogador.'
  }

  if (/failed to fetch|networkerror|fetch/i.test(message)) {
    return 'Não foi possível conectar ao servidor de login. Verifique sua internet ou as variáveis do Supabase na Vercel.'
  }

  return message
}

export async function isUsernameAvailable(
  username: string,
  excludeUserId?: string,
): Promise<{ available: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { available: true }
  }

  const clean = normalizeUsername(username)
  if (!clean) {
    return { available: false, error: 'Informe um nome de usuário.' }
  }

  try {
    let query = supabase
      .from('profiles')
      .select('id')
      .ilike('username', clean)

    if (excludeUserId) {
      query = query.neq('id', excludeUserId)
    }

    const { data, error } = await query.limit(1)
    if (error) {
      return { available: false, error: formatAuthError(error) }
    }

    return { available: !data || data.length === 0 }
  } catch (err) {
    return { available: false, error: formatAuthError(err) }
  }
}

export async function findProfileByUsername(
  username: string,
): Promise<{ profile: ProfileLookupResult | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { profile: null, error: 'Supabase não configurado.' }
  }

  const clean = normalizeUsername(username)
  if (!clean) {
    return { profile: null, error: 'Informe o nome de usuário do jogador.' }
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, email')
      .ilike('username', clean)
      .limit(1)
      .maybeSingle()

    if (error) {
      return { profile: null, error: formatAuthError(error) }
    }

    if (!data) {
      return {
        profile: null,
        error: `Nenhum jogador encontrado com o nome "${clean}".`,
      }
    }

    return {
      profile: {
        id: data.id as string,
        username: (data.username as string) || clean,
        email: (data.email as string | null) ?? null,
      },
    }
  } catch (err) {
    return { profile: null, error: formatAuthError(err) }
  }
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
  const cleanUsername = normalizeUsername(username)

  const check = await isUsernameAvailable(cleanUsername)
  if (check.error) {
    return { ok: false, error: check.error }
  }
  if (!check.available) {
    return {
      ok: false,
      error: `O nome "${cleanUsername}" já está em uso por outro jogador.`,
    }
  }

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

    const { error: profileError } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: cleanEmail,
        username: cleanUsername,
        level: 1,
        xp: 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )

    if (profileError) {
      return { ok: false, error: formatAuthError(profileError) }
    }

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
      .select('username, level, xp, email')
      .eq('id', data.user.id)
      .maybeSingle()

    if (!profile?.email) {
      await supabase
        .from('profiles')
        .update({ email: cleanEmail, updated_at: new Date().toISOString() })
        .eq('id', data.user.id)
    }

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
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true }

  try {
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) return { ok: true }

    const cleanUsername = normalizeUsername(username) || 'Jogador'
    const availability = await isUsernameAvailable(cleanUsername, user.id)
    if (availability.error) {
      return { ok: false, error: availability.error }
    }
    if (!availability.available) {
      return {
        ok: false,
        error: `O nome "${cleanUsername}" já está em uso por outro jogador.`,
      }
    }

    const { error } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: (user.email || '').toLowerCase() || null,
        username: cleanUsername,
        level,
        xp,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatAuthError(err) }
  }
}

export async function sendFriendRequestByUsername(
  senderEmail: string,
  senderUsername: string,
  targetUsername: string,
): Promise<{ ok: boolean; error?: string; targetUsername?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase não configurado.' }
  }

  const fromEmail = senderEmail.trim().toLowerCase()
  const cleanTarget = normalizeUsername(targetUsername)

  if (!fromEmail) {
    return { ok: false, error: 'Entre na sua conta para enviar pedidos.' }
  }
  if (!cleanTarget) {
    return { ok: false, error: 'Informe o nome de usuário do jogador.' }
  }

  const lookup = await findProfileByUsername(cleanTarget)
  if (!lookup.profile) {
    return {
      ok: false,
      error: lookup.error || `Jogador "${cleanTarget}" não encontrado.`,
    }
  }

  const toEmail = lookup.profile.email?.trim().toLowerCase() || ''
  if (!toEmail) {
    return {
      ok: false,
      error: `A conta "${lookup.profile.username}" ainda não sincronizou e-mail na nuvem.`,
    }
  }

  if (fromEmail === toEmail) {
    return { ok: false, error: 'Você não pode enviar pedido para si mesmo.' }
  }

  const cleanSenderName = normalizeUsername(senderUsername) || fromEmail.split('@')[0]
  const cleanReceiverName = lookup.profile.username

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
        return { ok: false, error: `Vocês já são amigos (${cleanReceiverName}).` }
      }
      if (existing.status === 'pending') {
        return {
          ok: false,
          error: `Já existe um pedido pendente com ${cleanReceiverName}.`,
        }
      }

      const { error: reopenError } = await supabase
        .from('friendships')
        .update({
          sender_email: fromEmail,
          sender_username: cleanSenderName,
          receiver_email: toEmail,
          receiver_username: cleanReceiverName,
          status: 'pending',
        })
        .eq('id', existing.id)

      if (reopenError) {
        return { ok: false, error: formatAuthError(reopenError) }
      }

      return { ok: true, targetUsername: cleanReceiverName }
    }

    const { error } = await supabase.from('friendships').insert({
      sender_email: fromEmail,
      sender_username: cleanSenderName,
      receiver_email: toEmail,
      receiver_username: cleanReceiverName,
      status: 'pending',
    })

    if (error) {
      return { ok: false, error: formatAuthError(error) }
    }

    return { ok: true, targetUsername: cleanReceiverName }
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