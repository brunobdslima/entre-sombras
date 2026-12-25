import { useState } from 'react'

interface HowToPlayProps {
  onBack: () => void
}

type GuideTab = 'overview' | 'night' | 'meetings' | 'voting' | 'roles'

const TABS: { id: GuideTab; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'night', label: 'Noite' },
  { id: 'meetings', label: 'Reuniões' },
  { id: 'voting', label: 'Votação' },
  { id: 'roles', label: 'Personagens' },
]

export function HowToPlay({ onBack }: HowToPlayProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('overview')

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#09070a] px-5 py-10 text-[#e8dfd0] sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,_rgba(185,28,28,0.26),_rgba(69,10,10,0.12)_42%,_rgba(9,7,10,0.98)_78%)]"
      />

      <div className="relative z-10 mx-auto max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 rounded-xl border border-neutral-800/80 bg-[#120e14]/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400 transition hover:border-red-900/70 hover:text-white"
        >
          ← Voltar ao início
        </button>

        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-red-500">
            Guia rápido
          </p>
          <h1 className="mt-1 font-serif text-3xl font-black uppercase tracking-wider sm:text-4xl">
            Como jogar Entre Sombras
          </h1>
          <p className="mt-2 text-sm text-neutral-300/80">
            Inspirado em jogos de dedução e <em>Cidade Dorme</em>: cada um
            recebe um papel secreto no celular, e a mesa decide quem vive ou
            morre no papo.
          </p>
        </header>

        {/* ABAS */}
        <div className="mb-6 flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  isActive
                    ? 'border-red-600 bg-red-950/80 text-white'
                    : 'border-neutral-800 bg-[#120e14]/80 text-neutral-400 hover:border-red-900/60 hover:text-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* CONTEÚDO DA ABA */}
        <section className="rounded-2xl border border-red-950/70 bg-gradient-to-b from-[#161018]/92 to-[#0b080c]/95 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
          {activeTab === 'overview' && (
            <div className="space-y-4 text-sm leading-7 text-neutral-200">
              <h2 className="font-serif text-xl font-bold uppercase text-[#e8dfd0]">
                Objetivo da partida
              </h2>
              <p>
                O jogo mistura <strong>investigação</strong>,{' '}
                <strong>blefe</strong> e <strong>votação em grupo</strong>. No
                modo de um dispositivo, o celular passa de mão em mão na
                revelação e serve como painel da rodada.
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-neutral-300">
                <li>
                  <strong>Lado da Cidade / Inocentes:</strong> descobrir e
                  eliminar quem está sabotando o grupo.
                </li>
                <li>
                  <strong>Lado Oculto / Impostores:</strong> eliminar alvos sem
                  levantar suspeita até virar maioria ou cumprir a condição.
                </li>
                <li>
                  <strong>Papéis independentes / especiais:</strong> têm
                  objetivos próprios (ex.: sobreviver ou virar o jogo).
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'night' && (
            <div className="space-y-4 text-sm leading-7 text-neutral-200">
              <h2 className="font-serif text-xl font-bold uppercase text-[#e8dfd0]">
                Fase da Noite
              </h2>
              <p>
                Todos fecham os olhos (ou viram a tela pra baixo) enquanto o
                fluxo noturno roda. Papéis com ação ativa resolvem seus
                efeitos na ordem definida pelo jogo.
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-neutral-300">
                <li>Não faça barulho, olhares ou sinais pra entregar aliados.</li>
                <li>
                  Se o cronômetro noturno acabar, a mesa acorda para o resumo.
                </li>
                <li>
                  Nem toda noite tem eliminação — bloqueios, proteções e
                  venenos mudam o placar.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'meetings' && (
            <div className="space-y-4 text-sm leading-7 text-neutral-200">
              <h2 className="font-serif text-xl font-bold uppercase text-[#e8dfd0]">
                Reuniões e Discussão
              </h2>
              <p>
                É a hora de cruzar pistas, cobrar contradições e testar o
                blefe de quem ficou quieto demais.
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-neutral-300">
                <li>
                  Pergunte <strong>quem defendeu quem</strong> na última rodada.
                </li>
                <li>
                  Cuidado com claims falsos: dizer que é um papel útil sem
                  provas vira alvo rápido.
                </li>
                <li>
                  Respeite o tempo da reunião pra votação não virar bagunça.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'voting' && (
            <div className="space-y-4 text-sm leading-7 text-neutral-200">
              <h2 className="font-serif text-xl font-bold uppercase text-[#e8dfd0]">
                Votação e Eliminação
              </h2>
              <p>
                Terminou o papo, a mesa escolhe um suspeito (ou opta por
                pular, se a regra permitir).
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-neutral-300">
                <li>Maioria simples define quem sai da rodada.</li>
                <li>Empate costuma salvar todo mundo ou anular a execução.</li>
                <li>
                  Eliminados não entregam informações novas na mesa após
                  saírem.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'roles' && (
            <div className="space-y-4 text-sm leading-7 text-neutral-200">
              <h2 className="font-serif text-xl font-bold uppercase text-[#e8dfd0]">
                Personagens e Balanceamento
              </h2>
              <p>
                O sorteio evita papéis mortos em mesas pequenas (por exemplo,
                funções que dependem de sinergia só entram quando fazem
                sentido).
              </p>
              <p className="text-xs text-neutral-400">
                Dica: abra a aba <strong>Personagens</strong> no menu inicial
                pra ver habilidades e facções antes da partida.
              </p>
            </div>
          )}
        </section>

        {/* TABELA RESUMO */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-red-950/60 bg-[#110c12]/90">
          <div className="border-b border-red-950/50 px-5 py-3.5">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-red-400">
              Resumo da rodada
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-800 bg-[#09070a] text-neutral-400">
                <tr>
                  <th className="px-4 py-3">Etapa</th>
                  <th className="px-4 py-3">Quem age</th>
                  <th className="px-4 py-3">O que define</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900 text-neutral-200">
                <tr>
                  <td className="px-4 py-3 font-semibold">Revelação</td>
                  <td className="px-4 py-3">1 jogador por vez</td>
                  <td className="px-4 py-3">Papel secreto e facção</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">Noite</td>
                  <td className="px-4 py-3">Papéis ativos</td>
                  <td className="px-4 py-3">Ataques, proteções, pistas</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">Reunião</td>
                  <td className="px-4 py-3">Todos vivos</td>
                  <td className="px-4 py-3">Acusações, defesa e blefe</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold">Votação</td>
                  <td className="px-4 py-3">Todos vivos</td>
                  <td className="px-4 py-3">Quem é eliminado da mesa</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}