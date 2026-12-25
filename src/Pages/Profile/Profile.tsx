import { useMemo } from 'react'
import { characters, factions } from '../../data/characters'
import type { UserAccountState } from '../Settings/Settings'
import {
  DEVELOPER_LEVEL,
  MAX_PLAYER_LEVEL,
  getAccountRole,
  getExclusiveBio,
  getLevelBadge,
  getXpRequiredForNextLevel,
  isDeveloperAccount,
} from '../../utils/levelSystem'
import {
  type CharacterTrophiesMap,
  EXCLUSIVE_ACCOUNT_TROPHIES,
  MAX_CHARACTER_TROPHIES,
  applyCreatorMaxPrestige,
  getPrestigeBadge,
} from '../../utils/characterPrestige'

interface ProfileProps {
  account: UserAccountState
  characterTrophies: CharacterTrophiesMap
  onGrantMatchXp: (xpAmount: number) => void
  onOpenSettings: () => void
  onBack: () => void
}

function getRequiredLevelForIndex(index: number): number {
  if (index < 6) return 1
  return 1 + Math.ceil((index - 5) / 2)
}

function Profile({
  account,
  characterTrophies,
  onGrantMatchXp,
  onOpenSettings,
  onBack,
}: ProfileProps) {
  const isDev = isDeveloperAccount(account)
  const accountRole = getAccountRole(account)
  const exclusiveBio = getExclusiveBio(account)
  const effectiveLevel = isDev ? DEVELOPER_LEVEL : account.level
  const isMaxLevel = effectiveLevel >= MAX_PLAYER_LEVEL

  const creatorBadge = isDev ? getLevelBadge(effectiveLevel, true, 'creator') : null
  const adminBadge = isDev ? getLevelBadge(effectiveLevel, true, 'admin') : null
  const exclusiveProBadge = isDev
    ? {
        label: 'PRO',
        icon: '✦',
        className:
          'border-fuchsia-400/85 bg-gradient-to-r from-fuchsia-950/90 via-amber-950/80 to-rose-950/90 text-fuchsia-200 shadow-[0_0_18px_rgba(232,121,249,0.35)]',
      }
    : null
  const normalRankBadge = !isDev ? getLevelBadge(effectiveLevel, false) : null

  const xpNeededForNext = getXpRequiredForNextLevel(effectiveLevel)
  const xpProgressPercent = isMaxLevel
    ? 100
    : Math.min(
        100,
        Math.round((account.xp / Math.max(1, xpNeededForNext)) * 100),
      )

  const normalizedTrophies = useMemo(
    () => applyCreatorMaxPrestige(characterTrophies, account),
    [characterTrophies, account],
  )

  const unlockedCharacters = useMemo(() => {
    return characters.map((character, index) => {
      const unlockLevel = getRequiredLevelForIndex(index)
      const trophies = normalizedTrophies[character.id] ?? 0
      const prestige = getPrestigeBadge(trophies)
      return {
        character,
        unlockLevel,
        unlocked: effectiveLevel >= unlockLevel,
        trophies,
        prestige,
      }
    })
  }, [effectiveLevel, normalizedTrophies])

  const unlockedCount = unlockedCharacters.filter((item) => item.unlocked).length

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

        <header className="rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#161018]/92 via-[#110c12]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.4em] text-red-500">
              Aba de perfil
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-xl border border-neutral-700 bg-[#09070a] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-neutral-200 transition hover:border-red-600"
            >
              {account.loggedIn ? 'Configurações' : 'Criar conta / Entrar'}
            </button>
          </div>

          {/* NOME + SELOS EXCLUSIVOS */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl font-black uppercase tracking-wider text-[#e8dfd0] sm:text-4xl">
              {account.username}
            </h1>

            {creatorBadge && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-black uppercase tracking-widest ${creatorBadge.className}`}
              >
                <span>{creatorBadge.icon}</span>
                <span>{creatorBadge.label}</span>
              </span>
            )}

            {adminBadge && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-black uppercase tracking-widest ${adminBadge.className}`}
              >
                <span>{adminBadge.icon}</span>
                <span>{adminBadge.label}</span>
              </span>
            )}

            {exclusiveProBadge && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-black uppercase tracking-widest ${exclusiveProBadge.className}`}
              >
                <span>{exclusiveProBadge.icon}</span>
                <span>{exclusiveProBadge.label}</span>
              </span>
            )}

            {normalRankBadge && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${normalRankBadge.className}`}
              >
                <span>{normalRankBadge.icon}</span>
                <span>{normalRankBadge.label}</span>
              </span>
            )}
          </div>

          {exclusiveBio && (
            <div className="relative mt-3 overflow-hidden rounded-xl border border-amber-500/35 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 px-4 py-3">
              {isDev && (
                <>
                  <img
                    src="/corinthians-badge.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-5 -bottom-7 w-32 -rotate-12 select-none object-contain opacity-25 brightness-75 contrast-125"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09070a]/90 via-[#09070a]/60 to-[#09070a]/25"
                  />
                </>
              )}

              <p className="relative z-10 text-xs font-semibold tracking-wide text-amber-200">
                ⚫⚪ {exclusiveBio}
              </p>
            </div>
          )}

          {account.loggedIn ? (
            <p className="mt-2 text-xs text-emerald-400">
              Conta conectada na nuvem ({account.contactLabel})
              {isDev ? ` · Cargo: ${accountRole.toUpperCase()}` : ''}
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-800/60 bg-amber-950/25 p-3.5">
              <p className="text-xs text-amber-200">
                Você está jogando no modo local. Crie uma conta ou entre para
                salvar seu progresso na nuvem.
              </p>
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-xl border border-amber-600 bg-amber-900/50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-amber-800"
              >
                Conectar agora
              </button>
            </div>
          )}

          {/* BARRA DE NÍVEL E XP */}
          <div className="mt-6 border-t border-red-950/50 pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black uppercase tracking-widest text-amber-400">
                {isDev
                  ? `Nível ${effectiveLevel} MAX`
                  : effectiveLevel >= MAX_PLAYER_LEVEL
                    ? `Nível MAX (${MAX_PLAYER_LEVEL})`
                    : `Nível ${effectiveLevel} / ${MAX_PLAYER_LEVEL}`}
              </span>

              <span className="font-mono tabular-nums text-neutral-300">
                {isDev
                  ? '∞ XP · ACESSO TOTAL'
                  : effectiveLevel >= MAX_PLAYER_LEVEL
                    ? 'NÍVEL MÁXIMO ALCANÇADO'
                    : `${account.xp} / ${xpNeededForNext} XP`}
              </span>
            </div>

            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-neutral-800">
              <div
                className={`h-full transition-all ${
                  isDev
                    ? 'bg-gradient-to-r from-fuchsia-500 via-amber-400 to-red-500'
                    : 'bg-red-700'
                }`}
                style={{ width: `${xpProgressPercent}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-neutral-400">
                Personagens desbloqueados:{' '}
                <strong className="text-[#e8dfd0]">
                  {unlockedCount}/{characters.length}
                </strong>
              </span>

              {account.loggedIn && isDev && !isMaxLevel && (
                <button
                  type="button"
                  onClick={() => onGrantMatchXp(150)}
                  className="rounded-xl border border-red-800 bg-red-950/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:border-red-500 hover:bg-red-900"
                >
                  +150 XP (Simular partida)
                </button>
              )}
            </div>
          </div>
        </header>

        {/* TABELA DE MEDALHAS POR NÍVEL */}
        <section className="mt-6 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
            Medalhas de Prestígio da Conta
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Limite padrão do jogo: nível 50 (3.000 troféus por personagem).
            Contas exclusivas quebram esse teto.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {[
              { range: 'Nív. 0–15', title: 'Bronze', icon: '🥉' },
              { range: 'Nív. 16–25', title: 'Prata', icon: '🥈' },
              { range: 'Nív. 26–35', title: 'Ouro', icon: '🥇' },
              { range: 'Nív. 36–45', title: 'Diamante', icon: '💎' },
              { range: 'Nív. 46–50', title: 'PRO', icon: '🔥' },
            ].map((tier) => (
              <div
                key={tier.title}
                className="rounded-xl border border-red-950/45 bg-[#09070a] p-3 text-center"
              >
                <div className="text-lg">{tier.icon}</div>
                <p className="mt-1 text-xs font-bold text-[#e8dfd0]">
                  {tier.title}
                </p>
                <p className="text-[10px] text-neutral-500">{tier.range}</p>
              </div>
            ))}
          </div>
        </section>

        {/* AMIGOS */}
        <section className="mt-6 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
              Amigos ({account.friends.length})
            </h2>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs text-red-400 hover:underline"
            >
              Gerenciar amizades
            </button>
          </div>

          {account.friends.length === 0 ? (
            <p className="text-xs text-neutral-500">
              Você ainda não adicionou amigos. Vá em Configurações para
              adicionar.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {account.friends.map((friend) => (
                <span
                  key={friend}
                  className="rounded-xl border border-neutral-800 bg-[#09070a] px-3 py-1.5 text-xs font-semibold text-[#e8dfd0]"
                >
                  {friend}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* PROGRESSÃO E PRESTÍGIO POR PERSONAGEM */}
        <section className="mt-6 rounded-2xl border border-red-950/60 bg-gradient-to-b from-[#161018]/92 to-[#0d0a0f]/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-[#e8dfd0]">
                Prestígio e Troféus por Personagem
              </h2>
              <p className="mt-1 text-xs text-neutral-400">
                1.000 = Prestígio I · 2.000 = Prestígio II · 3.000 = Prestígio
                III (Máximo do jogo)
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {unlockedCharacters.map(
              ({ character, unlockLevel, unlocked, trophies, prestige }) => (
                <div
                  key={character.id}
                  className={`rounded-xl border p-4 ${
                    unlocked
                      ? 'border-red-950/50 bg-[#09070a]'
                      : 'border-neutral-900 bg-[#09070a]/70 opacity-60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#e8dfd0]">
                        {character.name}
                      </h3>
                      <p className="text-xs text-neutral-500">
                        {character.role} · {factions[character.faction].name}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-amber-300">
                        🏆 {trophies.toLocaleString('pt-BR')} /{' '}
                        {(isDev
                          ? EXCLUSIVE_ACCOUNT_TROPHIES
                          : MAX_CHARACTER_TROPHIES
                        ).toLocaleString('pt-BR')}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${prestige.className}`}
                      >
                        <span>{prestige.icon}</span>
                        <span>{prestige.shortLabel}</span>
                      </span>

                      <span
                        className={`rounded-xl border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          unlocked
                            ? 'border-emerald-800 bg-emerald-950/30 text-emerald-400'
                            : 'border-neutral-800 bg-neutral-900 text-neutral-400'
                        }`}
                      >
                        {unlocked ? 'Desbloqueado' : `Nível ${unlockLevel}`}
                      </span>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default Profile