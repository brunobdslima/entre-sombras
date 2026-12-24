import { supabase, isSupabaseConfigured } from './supabase'

export interface RoomMember {
  id: string
  name: string
  isHost: boolean
  ready: boolean
}

export interface PrivateRoomState {
  code: string
  hostId: string
  hostName: string
  maxPlayers: number
  members: RoomMember[]
  status: 'lobby' | 'started'
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generateSafeId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

async function withTimeout<T>(
  promise: PromiseLike<T>,
  ms = 10000,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Tempo esgotado ao conectar com o servidor.'))
    }, ms)
  })
  try {
    return await Promise.race([Promise.resolve(promise), timeoutPromise])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function generateRoomCode(length = 6): string {
  let code = ''
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (cleaned.length <= 3) return cleaned
  return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}`
}

function mapRowToRoom(row: Record<string, unknown>): PrivateRoomState {
  return {
    code: String(row.code ?? ''),
    hostId: String(row.host_id ?? ''),
    hostName: String(row.host_name ?? ''),
    maxPlayers: Number(row.max_players ?? 16),
    members: Array.isArray(row.members) ? (row.members as RoomMember[]) : [],
    status: row.status === 'started' ? 'started' : 'lobby',
  }
}

export async function createPrivateRoom(
  hostName: string,
): Promise<{ room?: PrivateRoomState; memberId?: string; error?: string }> {
  try {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase não configurado. Verifique o arquivo .env.' }
    }

    const cleanName = hostName.trim()
    if (!cleanName) {
      return { error: 'Digite seu apelido antes de criar a sala.' }
    }

    const code = generateRoomCode(6)
    const hostId = generateSafeId()
    const members: RoomMember[] = [
      {
        id: hostId,
        name: cleanName,
        isHost: true,
        ready: true,
      },
    ]

    const { data, error } = await withTimeout(
      supabase
        .from('private_rooms')
        .insert({
          code,
          host_id: hostId,
          host_name: cleanName,
          max_players: 16,
          members,
          status: 'lobby',
        })
        .select()
        .single(),
    )

    if (error || !data) {
      return { error: error?.message ?? 'Erro ao criar a sala privada.' }
    }

    return {
      room: mapRowToRoom(data),
      memberId: hostId,
    }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao criar a sala.',
    }
  }
}

export async function joinPrivateRoom(
  rawCode: string,
  playerName: string,
): Promise<{ room?: PrivateRoomState; memberId?: string; error?: string }> {
  try {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase não configurado. Verifique o arquivo .env.' }
    }

    const cleanName = playerName.trim()
    const code = normalizeRoomCode(rawCode)

    if (!cleanName) {
      return { error: 'Digite seu apelido antes de entrar na sala.' }
    }
    if (code.length < 7) {
      return { error: 'Digite o código completo da sala (ex.: ABC-123).' }
    }

    const { data: existing, error: fetchError } = await withTimeout(
      supabase
        .from('private_rooms')
        .select('*')
        .eq('code', code)
        .maybeSingle(),
    )

    if (fetchError) {
      return { error: fetchError.message }
    }
    if (!existing) {
      return { error: `Nenhuma sala encontrada com o código ${code}.` }
    }

    const currentRoom = mapRowToRoom(existing)

    if (currentRoom.members.length >= currentRoom.maxPlayers) {
      return { error: 'Esta sala já está cheia.' }
    }

    const nameTaken = currentRoom.members.some(
      (m) => m.name.toLowerCase() === cleanName.toLowerCase(),
    )
    if (nameTaken) {
      return { error: 'Já existe um jogador com esse apelido na sala.' }
    }

    const memberId = generateSafeId()
    const updatedMembers: RoomMember[] = [
      ...currentRoom.members,
      {
        id: memberId,
        name: cleanName,
        isHost: false,
        ready: false,
      },
    ]

    const { data: updated, error: updateError } = await withTimeout(
      supabase
        .from('private_rooms')
        .update({ members: updatedMembers })
        .eq('code', code)
        .select()
        .single(),
    )

    if (updateError || !updated) {
      return {
        error: updateError?.message ?? 'Não foi possível entrar na sala.',
      }
    }

    return {
      room: mapRowToRoom(updated),
      memberId,
    }
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao entrar na sala.',
    }
  }
}

export async function toggleMemberReady(
  room: PrivateRoomState,
  memberId: string,
): Promise<{ room?: PrivateRoomState; error?: string }> {
  try {
    if (!supabase) return { error: 'Supabase não configurado.' }

    const updatedMembers = room.members.map((m) =>
      m.id === memberId ? { ...m, ready: !m.ready } : m,
    )

    const { data, error } = await withTimeout(
      supabase
        .from('private_rooms')
        .update({ members: updatedMembers })
        .eq('code', room.code)
        .select()
        .single(),
    )

    if (error || !data) {
      return { error: error?.message ?? 'Erro ao atualizar status.' }
    }

    return { room: mapRowToRoom(data) }
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : 'Erro ao atualizar status.',
    }
  }
}

export async function leavePrivateRoom(
  room: PrivateRoomState,
  memberId: string,
): Promise<void> {
  if (!supabase) return

  const remaining = room.members.filter((m) => m.id !== memberId)
  if (remaining.length === 0) {
    await supabase.from('private_rooms').delete().eq('code', room.code)
    return
  }

  const hasHost = remaining.some((m) => m.isHost)
  const normalizedMembers = hasHost
    ? remaining
    : remaining.map((m, idx) =>
        idx === 0 ? { ...m, isHost: true, ready: true } : m,
      )

  await supabase
    .from('private_rooms')
    .update({
      host_id: normalizedMembers[0].id,
      host_name: normalizedMembers[0].name,
      members: normalizedMembers,
    })
    .eq('code', room.code)
}

export function subscribeToRoom(
  code: string,
  onUpdate: (room: PrivateRoomState) => void,
  onDeleted: () => void,
) {
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`private-room-${code}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'private_rooms',
        filter: `code=eq.${code}`,
      },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          onDeleted()
          return
        }
        if (payload.new) {
          onUpdate(mapRowToRoom(payload.new as Record<string, unknown>))
        }
      },
    )
    .subscribe()

  return () => {
    supabase?.removeChannel(channel)
  }
}