export type FactionId = 'cidade' | 'impostores' | 'seita' | 'independentes'

export type RarityTier = 'lendario' | 'epico' | 'raro' | 'incomum' | 'comum'

export interface RarityClassInfo {
  tier: RarityTier
  label: 'Lendário' | 'Épico' | 'Raro' | 'Incomum' | 'Comum'
  rangeLabel: string
  percent: number
  badgeText: string
}

export interface Character {
  id: string
  name: string
  title: string
  role: string
  faction: FactionId
  rarity: RarityClassInfo
  story: string
  objective: string
  activeAbility: string
  passiveAbility: string
  usage: string
  timing: string
  limitations: string
  winCondition: string
}

export const factions: Record<
  FactionId,
  { name: string; description: string }
> = {
  cidade: {
    name: 'Cidade',
    description:
      'Habitantes que investigam, protegem e votam para eliminar as ameaças.',
  },
  impostores: {
    name: 'Impostores',
    description:
      'Infiltrados que agem em conjunto para eliminar a Cidade e assumir o controle.',
  },
  seita: {
    name: 'Seita',
    description:
      'Culto secreto focado em influência, rituais e expansão de alinhamento.',
  },
  independentes: {
    name: 'Independentes',
    description:
      'Personagens com objetivos próprios, individuais ou de sobrevivência.',
  },
}

function makeRarity(
  tier: RarityTier,
  label: RarityClassInfo['label'],
  rangeLabel: string,
  percent: number,
): RarityClassInfo {
  return {
    tier,
    label,
    rangeLabel,
    percent,
    badgeText: `${label} (${percent}%)`,
  }
}

export function getRarityBadgeClasses(tier: RarityTier): string {
  switch (tier) {
    case 'lendario':
      return 'border-amber-500/70 bg-amber-950/40 text-amber-300'
    case 'epico':
      return 'border-purple-500/70 bg-purple-950/40 text-purple-300'
    case 'raro':
      return 'border-sky-500/70 bg-sky-950/40 text-sky-300'
    case 'incomum':
      return 'border-emerald-500/70 bg-emerald-950/40 text-emerald-300'
    case 'comum':
    default:
      return 'border-neutral-700 bg-neutral-900 text-neutral-300'
  }
}

export const rarityClasses: Record<RarityTier, RarityClassInfo> = {
  lendario: makeRarity('lendario', 'Lendário', '0–3%', 2),
  epico: makeRarity('epico', 'Épico', '4–10%', 7),
  raro: makeRarity('raro', 'Raro', '11–25%', 18),
  incomum: makeRarity('incomum', 'Incomum', '26–40%', 32),
  comum: makeRarity('comum', 'Comum', '85%', 85),
}

export const characters: Character[] = [
  // CIDADE (7)
  {
    id: 'aldren-voss',
    name: 'Aldren Voss',
    title: 'O Último Cidadão',
    role: 'Cidadão',
    faction: 'cidade',
    rarity: makeRarity('comum', 'Comum', '85%', 85),
    story:
      'Aldren nunca procurou grandes feitos; agora permanece ao lado dos habitantes.',
    objective: 'Ajudar a Cidade a identificar e deter ameaças.',
    activeAbility:
      'Não possui ação noturna especial. Participa das discussões e votações durante o dia.',
    passiveAbility:
      'Identidade comum; sua força está na leitura social, argumentação e voto.',
    usage: 'Sem limite especial',
    timing: 'Dia (discussão e votação)',
    limitations: 'Sem habilidade noturna própria.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'seraphine-vale',
    name: 'Seraphine Vale',
    title: 'A Investigadora',
    role: 'Detetive',
    faction: 'cidade',
    rarity: makeRarity('raro', 'Raro', '11–25%', 18),
    story: 'Seraphine reconstrói acontecimentos por detalhes quase invisíveis.',
    objective: 'Descobrir apenas a facção dos suspeitos e apoiar a Cidade.',
    activeAbility:
      'Investiga um participante durante a noite e descobre apenas sua facção aparente.',
    passiveAbility:
      'Foca exclusivamente na leitura de facção, sem revelar a função exata do alvo.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não revela função; sujeita a disfarces e camuflagens.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'elyra-solenne',
    name: 'Elyra Solenne',
    title: 'A Anja da Vigília',
    role: 'Anjo',
    faction: 'cidade',
    rarity: makeRarity('raro', 'Raro', '11–25%', 15),
    story: 'Elyra percorre os corredores para proteger inocentes.',
    objective: 'Impedir eliminações noturnas contra participantes protegidos.',
    activeAbility:
      'Protege um participante contra eliminação noturna naquela noite.',
    passiveAbility:
      'Atua antes da resolução dos ataques e pode neutralizar venenos em quem protege.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não impede votação.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'darian-kross',
    name: 'Darian Kross',
    title: 'O Xerife de Ferro',
    role: 'Policial',
    faction: 'cidade',
    rarity: makeRarity('epico', 'Épico', '4–10%', 7),
    story: 'Darian jurou proteger a cidade, mas suas suspeitas podem ser fatais.',
    objective: 'Prender uma ameaça real sem eliminar inocentes.',
    activeAbility:
      'Prende um participante à noite: se for ameaça, elimina o alvo; se for inocente, Darian é eliminado e deixa sua arma para O Poderoso Chefão.',
    passiveAbility: 'Executa a prisão diretamente sem depender de votação.',
    usage: '1 vez por partida',
    timing: 'Noite',
    limitations: 'Apenas um uso em toda a partida; bloqueado durante imunidade.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'maelis-thorn',
    name: 'Maelis Thorn',
    title: 'A Médica das Cinzas',
    role: 'Médico',
    faction: 'cidade',
    rarity: makeRarity('raro', 'Raro', '11–25%', 16),
    story: 'Maelis transformou uma antiga enfermaria em abrigo.',
    objective: 'Tratar participantes e neutralizar efeitos nocivos.',
    activeAbility:
      'Trata um participante à noite, concedendo proteção e removendo veneno ativo.',
    passiveAbility: 'Identifica e limpa efeitos de veneno antes da resolução final.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não impede expulsão por votação.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'ilyan-noct',
    name: 'Ilyan Noct',
    title: 'O Oráculo Velado',
    role: 'Vidente',
    faction: 'cidade',
    rarity: makeRarity('incomum', 'Incomum', '26–40%', 28),
    story: 'Ilyan afirma perceber sinais que os demais não conseguem interpretar.',
    objective: 'Descobrir a função dos participantes consultados.',
    activeAbility:
      'Consulta um participante durante a noite e descobre a sua função (role).',
    passiveAbility:
      'Revela a função do alvo sem expor automaticamente o nome do jogador a outros.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Sujeito a camuflagens de investigação.',
    winCondition: 'Vitória da Cidade.',
  },
  {
    id: 'don-aurelio',
    name: 'Don Aurélio',
    title: 'O Poderoso Chefão',
    role: 'O Poderoso Chefão',
    faction: 'cidade',
    rarity: makeRarity('epico', 'Épico', '4–10%', 5),
    story:
      'Influente nos bastidores da Cidade, pode suspender uma votação ou herdar a arma do Policial caído.',
    objective: 'Conduzir a Cidade usando influência política e a arma herdada.',
    activeAbility:
      'Pode pular a próxima votação (anunciado a todos ao amanhecer) ou disparar com a arma herdada do Policial se ele errar e matar um inocente.',
    passiveAbility:
      'Se o Policial errar e matar um inocente, apenas O Poderoso Chefão é avisado que pegou a arma. Ao atirar, toda a cidade descobre e ele tem 13% de chance de se matar sem querer.',
    usage: '1 suspensão de votação + 1 disparo se herdar a arma',
    timing: 'Noite',
    limitations:
      'Disparar a arma expõe sua identidade à mesa e carrega 13% de risco de morte acidental.',
    winCondition: 'Vitória da Cidade.',
  },

  // IMPOSTORES (6)
  {
    id: 'malachar-veyne',
    name: 'Malachar Veyne',
    title: 'O Assassino',
    role: 'Assassino',
    faction: 'impostores',
    rarity: makeRarity('incomum', 'Incomum', '26–40%', 30),
    story: 'Malachar transformou a violência em método.',
    objective: 'Eliminar adversários e garantir o domínio dos Impostores.',
    activeAbility: 'Marca/escolhe alvo para eliminação noturna dos Impostores.',
    passiveAbility:
      'Compartilha inteligência com os demais Impostores e vê marcas de assassinato.',
    usage: 'Toda noite',
    timing: 'Noite',
    limitations: 'Respeita rodadas de imunidade e proteções.',
    winCondition: 'Vitória dos Impostores.',
  },
  {
    id: 'lucien-draven',
    name: 'Lucien Draven',
    title: 'O Cúmplice',
    role: 'Faxineiro',
    faction: 'impostores',
    rarity: makeRarity('incomum', 'Incomum', '26–40%', 27),
    story: 'Lucien sabe que o poder também pertence a quem planeja o golpe.',
    objective: 'Acompanhar marcas de assassinato, limpar rastros e manter cobertura.',
    activeAbility:
      'Enxerga quem recebeu marca de assassinato dos Impostores e pode escolher limpar as marcas.',
    passiveAbility:
      'Sempre que não limpar uma marca de assassinato na noite, aparece como Cidade para o Detetive.',
    usage: 'Toda noite',
    timing: 'Noite',
    limitations: 'Respeita imunidade e proteções em ataques.',
    winCondition: 'Vitória dos Impostores.',
  },
  {
    id: 'vaelith-morcant',
    name: 'Vaelith Morcant',
    title: 'A Metamorfa',
    role: 'Metamorfo',
    faction: 'impostores',
    rarity: makeRarity('epico', 'Épico', '4–10%', 9),
    story: 'Vaelith abandonou seu rosto original há muito tempo.',
    objective: 'Confundir investigações e proteger a facção.',
    activeAbility:
      'Imita um participante durante a noite para distorcer investigações.',
    passiveAbility: 'Complica leituras diretas de facção sobre o alvo.',
    usage: 'A cada 2 noites',
    timing: 'Noite',
    limitations: 'Não copia condição de vitória nem ignora imunidade.',
    winCondition: 'Vitória dos Impostores.',
  },
  {
    id: 'silas-nocturne',
    name: 'Silas Nocturne',
    title: 'O Silenciador',
    role: 'Silenciador',
    faction: 'impostores',
    rarity: makeRarity('raro', 'Raro', '11–25%', 20),
    story: 'Silas acredita que uma verdade não pronunciada pode ser útil.',
    objective: 'Impedir que a Cidade troque informações durante o dia.',
    activeAbility:
      'Silencia um participante para a discussão do dia seguinte (mantendo o voto).',
    passiveAbility: 'Silencia sem revelar publicamente quem aplicou o efeito.',
    usage: 'A cada 2 noites',
    timing: 'Noite (efeito no Dia)',
    limitations: 'Não impede o alvo de votar.',
    winCondition: 'Vitória dos Impostores.',
  },
  {
    id: 'nerissa-vhal',
    name: 'Nerissa Vhal',
    title: 'A Envenenadora',
    role: 'Envenenadora',
    faction: 'impostores',
    rarity: makeRarity('epico', 'Épico', '4–10%', 10),
    story: 'Nerissa estudou botânica e alquimia antes de servir aos Impostores.',
    objective: 'Eliminar alvos por efeito de veneno agendado.',
    activeAbility: 'Aplica veneno em um alvo para agir na rodada escolhida.',
    passiveAbility:
      'Veneno permanece oculto até ser curado ou resolvido; não atravessa imunidade.',
    usage: 'A cada 2 noites',
    timing: 'Noite',
    limitations: 'Bloqueado por imunidade; curado por proteção do Médico ou Anjo.',
    winCondition: 'Vitória dos Impostores.',
  },
  {
    id: 'corvus-malum',
    name: 'Corvus Malum',
    title: 'O Manipulador',
    role: 'Manipulador',
    faction: 'impostores',
    rarity: makeRarity('raro', 'Raro', '11–25%', 12),
    story:
      'Especialista em distorcer decisões coletivas e anular votos sem deixar vestígios.',
    objective:
      'Controlar as votações, confundir a Cidade e garantir a vitória dos Impostores.',
    activeAbility:
      'Voto Corrompido: escolhe outro jogador à noite; na próxima votação o alvo vota normalmente, mas seu voto vira abstenção sem ele saber.',
    passiveAbility:
      'Identidade Camuflada: na primeira investigação da Cidade contra ele na partida, o resultado aparece como inconclusivo.',
    usage: 'Ativa: 1 vez a cada 3 noites · Passiva: 1 vez por partida',
    timing: 'Noite / Votação',
    limitations:
      'Corrompe apenas 1 voto por uso; recarga de 3 noites; não pode escolher a si mesmo.',
    winCondition: 'Vitória dos Impostores.',
  },

  // SEITA (5)
  {
    id: 'azrakh-malver',
    name: 'Azrakh Malver',
    title: 'O Sumo Profeta',
    role: 'Líder da Seita',
    faction: 'seita',
    rarity: makeRarity('epico', 'Épico', '4–10%', 6),
    story: 'Azrakh afirma ter recebido uma revelação de uma entidade esquecida.',
    objective: 'Expandir a Seita e conduzi-la à vitória.',
    activeAbility: 'Convoca/recruta um participante para a facção Seita.',
    passiveAbility:
      'O convocado recebe o aviso de nova função assim que assumir o dispositivo.',
    usage: 'A cada 2 noites',
    timing: 'Noite',
    limitations: 'Não recruta Impostores nem alvos protegidos contra convocação.',
    winCondition: 'Vitória da Seita.',
  },
  {
    id: 'profeta-seita',
    name: 'Profeta da Seita',
    title: 'O Arauto das Profecias',
    role: 'Profeta da Seita',
    faction: 'seita',
    rarity: makeRarity('epico', 'Épico', '4–10%', 8),
    story:
      'Escreve presságios de vida ou morte destinados a se cumprirem em noites futuras.',
    objective: 'Profetizar destinos e assumir a liderança se o Líder cair.',
    activeAbility:
      'Profetiza um alvo para vida ou morte em uma rodada escolhida (se for morte, ocorre por causa natural na rodada marcada).',
    passiveAbility:
      'Atua como Vice-Líder: se o Líder morrer, assume a liderança acumulando os poderes, mas repassa a função de Profeta a outro membro da Seita (que se torna O Escolhido).',
    usage: '1 profecia agendada / sucessão automática',
    timing: 'Noite',
    limitations:
      'Respeita imunidade/proteções na execução da profecia; transfere o papel de Profeta ao assumir a liderança.',
    winCondition: 'Vitória da Seita.',
  },
  {
    id: 'morwen-thal',
    name: 'Morwen Thal',
    title: 'A Oráculo do Abismo',
    role: 'Oráculo',
    faction: 'seita',
    rarity: makeRarity('raro', 'Raro', '11–25%', 22),
    story: 'Morwen interpreta sinais que supostamente vêm de além do mundo conhecido.',
    objective: 'Avaliar alvos e fortalecer a Seita.',
    activeAbility: 'Consulta um participante durante a noite.',
    passiveAbility: 'Recebe indícios parciais sobre o alvo.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não revela identidade completa.',
    winCondition: 'Vitória da Seita.',
  },
  {
    id: 'vespera-nox',
    name: 'Vespera Nox',
    title: 'A Sacerdotisa Escarlate',
    role: 'Sacerdotisa',
    faction: 'seita',
    rarity: makeRarity('raro', 'Raro', '11–25%', 19),
    story: 'Vespera acredita que a devoção deve ser demonstrada por sacrifícios.',
    objective: 'Manter os integrantes da Seita protegidos.',
    activeAbility: 'Protege um integrante da Seita contra eliminação noturna.',
    passiveAbility: 'Atua de forma discreta durante a noite.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não protege contra votação.',
    winCondition: 'Vitória da Seita.',
  },
  {
    id: 'soren-malakor',
    name: 'Soren Malakor',
    title: 'O Escolhido',
    role: 'Escolhido da Seita',
    faction: 'seita',
    rarity: makeRarity('incomum', 'Incomum', '26–40%', 26),
    story:
      'Marcado pelo culto para herdar o manto profético quando o vice ascender ao comando.',
    objective: 'Servir à Seita e herdar a função de Profeta quando o Vice se tornar Líder.',
    activeAbility: 'Apoia o culto enquanto aguarda o chamado profético.',
    passiveAbility:
      'Sempre que o Vice-Líder se tornar Líder da Seita, recebe a função de Profeta.',
    usage: 'Passivo de sucessão',
    timing: 'Noite / Sucessão',
    limitations: 'Depende da queda do Líder para que o Vice assuma e repasse a função.',
    winCondition: 'Vitória da Seita.',
  },

  // INDEPENDENTES (6)
  {
    id: 'jesterion-vex',
    name: 'Jesterion Vex',
    title: 'O Bobo da Corte',
    role: 'Bobo da Corte',
    faction: 'independentes',
    rarity: makeRarity('lendario', 'Lendário', '0–3%', 2),
    story: 'Jesterion decidiu provocar o julgamento de todos.',
    objective: 'Ser eliminado por votação durante o dia.',
    activeAbility: 'Provoca a mesa durante o dia para atrair votos.',
    passiveAbility:
      'Se for expulso na votação, vence imediatamente a partida.',
    usage: 'Durante o dia e votação',
    timing: 'Dia / Votação',
    limitations: 'Se morrer à noite ou por prisão, perde a condição de vitória.',
    winCondition: 'Ser eliminado por votação.',
  },
  {
    id: 'edrik-stone',
    name: 'Edrik Stone',
    title: 'O Sobrevivente',
    role: 'Sobrevivente',
    faction: 'independentes',
    rarity: makeRarity('raro', 'Raro', '11–25%', 24),
    story: 'Edrik perdeu tudo e fez da sobrevivência sua prioridade.',
    objective: 'Permanecer vivo até o encerramento da partida.',
    activeAbility: 'Ativa proteção pessoal contra eliminação noturna.',
    passiveAbility: 'Foca em sobreviver às noites e votações.',
    usage: '1 vez por partida',
    timing: 'Noite',
    limitations: 'Não impede eliminação por votação.',
    winCondition: 'Sobreviver até o fim da partida.',
  },
  {
    id: 'cassian-rook',
    name: 'Cassian Rook',
    title: 'O Ladrão de Almas',
    role: 'Ladrão',
    faction: 'independentes',
    rarity: makeRarity('epico', 'Épico', '4–10%', 5),
    story: 'Cassian cresceu nas ruas e aprendeu a roubar para sobreviver.',
    objective: 'Coletar oportunidades e sobreviver até o fim.',
    activeAbility: 'Tenta copiar/roubar a ação ativa de um alvo à noite.',
    passiveAbility: 'Age de forma discreta sem entregar o alvo.',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Não copia condição de vitória.',
    winCondition: 'Sobreviver e cumprir o objetivo.',
  },
  {
    id: 'isolde-ravenna',
    name: 'Isolde Ravenna',
    title: 'A Caçadora de Recompensas',
    role: 'Caçadora de Recompensas',
    faction: 'independentes',
    rarity: makeRarity('epico', 'Épico', '4–10%', 4),
    story: 'Isolde percorre territórios em busca de alvos específicos.',
    objective:
      'Ter 3 alvos eliminados no total ou 2 eliminados juntos na mesma noite enquanto está viva.',
    activeAbility: 'Rastreia e marca/observa alvos para sua caçada.',
    passiveAbility:
      'Vence se 3 alvos forem eliminados ao longo da partida ou 2 alvos na mesma noite (estando viva).',
    usage: '1 vez por noite',
    timing: 'Noite',
    limitations: 'Isolde precisa estar viva no momento da eliminação dos alvos.',
    winCondition:
      '3 alvos eliminados no total ou 2 na mesma noite, com Isolde viva.',
  },
  {
    id: 'thorne-blackveil',
    name: 'Thorne Blackveil',
    title: 'O Necromante',
    role: 'Necromante',
    faction: 'independentes',
    rarity: makeRarity('lendario', 'Lendário', '0–3%', 3),
    story: 'Thorne acredita que a morte é uma porta, não um fim.',
    objective:
      'Descobrir a facção do último eliminado e usar o privilégio passivo correspondente.',
    activeAbility:
      'Consulta o último eliminado para descobrir qual facção o eliminou.',
    passiveAbility:
      'Se Impostores: ganha marca de já escolhido até um Impostor legítimo matá-lo. Se Cidade: ganha proteção de Anjo na rodada. Se Seita: fica imune a convocação e maldição.',
    usage: '1 vez por partida',
    timing: 'Noite',
    limitations: 'Não ressuscita jogadores.',
    winCondition:
      'Obter a pista e cumprir seu objetivo como Independente.',
  },
  {
    id: 'morgath-kells',
    name: 'Morgath Kells',
    title: 'O Arauto das Chamas',
    role: 'Pirômano',
    faction: 'independentes',
    rarity: makeRarity('epico', 'Épico', '4–10%', 6),
    story:
      'Espalha combustível em silêncio até o momento de transformar a noite em cinzas.',
    objective: 'Banhar alvos com gasolina e atear fogo para eliminá-los.',
    activeAbility:
      'Escolhe entre banhar um jogador em gasolina ou atear fogo nos alvos já banhados.',
    passiveAbility:
      'Se ficar 5 rodadas sem eliminar ninguém, ganha o bônus de banhar até 2 jogadores na noite seguinte.',
    usage: 'Toda noite (1 alvo, ou até 2 ao usar o bônus de 5 rodadas)',
    timing: 'Noite',
    limitations: 'Respeita imunidade e proteções.',
    winCondition: 'Eliminar alvos incendiados como Independente.',
  },
  {
    id: 'kaelan-vance',
    name: 'Kaelan Vance',
    title: 'O Apostador',
    role: 'Apostador',
    faction: 'independentes',
    rarity: makeRarity('lendario', 'Lendário', '0–3%', 2),
    story:
      'Não jura lealdade a nenhuma facção; aposta frio no destino de cada participante.',
    objective:
      'Conquistar 5 pontos através de apostas certeiras e vencer individualmente.',
    activeAbility:
      'Aposta da Morte: escolhe 1 jogador por noite para apostar em morte na votação (+1 pt), morte noturna por qualquer causa (+2 pts) ou sobrevivência (+1 pt).',
    passiveAbility:
      'Sorte Grande: pontos acumulam sem perda ao errar; ao alcançar 5 pontos, vence imediatamente a partida.',
    usage: '1 aposta por noite',
    timing: 'Noite / Resolução',
    limitations:
      'Não pode apostar em si mesmo, alterar após confirmar ou repetir o mesmo jogador em noites consecutivas.',
    winCondition: 'Alcançar 5 pontos de aposta.',
  },
]