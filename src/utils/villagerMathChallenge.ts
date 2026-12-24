export type MathOperation = 'add' | 'sub' | 'mul' | 'div'

export interface VillagerMathChallenge {
  id: string
  round: number
  operation: MathOperation
  prompt: string
  options: number[]
  correctAnswer: number
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function pickOperationByRound(round: number): MathOperation {
  const pool: MathOperation[] =
    round <= 2
      ? ['add', 'add', 'sub', 'sub', 'mul']
      : round <= 4
        ? ['add', 'sub', 'mul', 'mul', 'div']
        : ['sub', 'mul', 'mul', 'div', 'div']

  return pool[randomInt(0, pool.length - 1)]
}

function buildDistractors(correct: number, spread: number): number[] {
  const options = new Set<number>([correct])
  let safety = 0

  while (options.size < 4 && safety < 60) {
    safety += 1
    const delta = randomInt(1, Math.max(3, spread)) * (Math.random() < 0.5 ? -1 : 1)
    const candidate = correct + delta
    if (candidate >= 0 && candidate !== correct) {
      options.add(candidate)
    }
  }

  let fallback = 1
  while (options.size < 4) {
    const candidate = correct + fallback * (fallback % 2 === 0 ? 2 : -1)
    if (candidate >= 0) options.add(candidate)
    fallback += 1
  }

  return shuffle(Array.from(options))
}

export function generateVillagerMathChallenge(round: number): VillagerMathChallenge {
  const tier = Math.min(5, Math.max(1, Math.ceil(round / 1.5)))
  const operation = pickOperationByRound(round)

  let left = 0
  let right = 0
  let symbol = '+'
  let answer = 0

  if (operation === 'add') {
    const min = tier === 1 ? 6 : tier === 2 ? 18 : tier === 3 ? 35 : 60
    const max = tier === 1 ? 28 : tier === 2 ? 65 : tier === 3 ? 140 : 280
    left = randomInt(min, max)
    right = randomInt(Math.max(4, Math.floor(min / 2)), Math.max(18, Math.floor(max * 0.75)))
    answer = left + right
    symbol = '+'
  } else if (operation === 'sub') {
    const min = tier === 1 ? 12 : tier === 2 ? 30 : tier === 3 ? 65 : 120
    const max = tier === 1 ? 45 : tier === 2 ? 95 : tier === 3 ? 210 : 420
    left = randomInt(min, max)
    right = randomInt(5, Math.max(8, left - 2))
    answer = left - right
    symbol = '-'
  } else if (operation === 'mul') {
    const leftRanges: [number, number][] = [
      [2, 9],
      [6, 14],
      [10, 25],
      [14, 35],
      [18, 45],
    ]
    const rightRanges: [number, number][] = [
      [2, 6],
      [3, 9],
      [4, 12],
      [5, 15],
      [6, 18],
    ]
    const [lMin, lMax] = leftRanges[tier - 1]
    const [rMin, rMax] = rightRanges[tier - 1]
    left = randomInt(lMin, lMax)
    right = randomInt(rMin, rMax)
    answer = left * right
    symbol = '×'
  } else {
    const divisorRanges: [number, number][] = [
      [2, 5],
      [3, 8],
      [4, 10],
      [6, 12],
      [7, 15],
    ]
    const quotientRanges: [number, number][] = [
      [3, 10],
      [5, 15],
      [8, 22],
      [10, 30],
      [12, 38],
    ]
    const [dMin, dMax] = divisorRanges[tier - 1]
    const [qMin, qMax] = quotientRanges[tier - 1]
    right = randomInt(dMin, dMax)
    answer = randomInt(qMin, qMax)
    left = right * answer
    symbol = '÷'
  }

  const spread = Math.max(4, Math.round(answer * (operation === 'mul' ? 0.18 : 0.14)))

  return {
    id: `math-r${round}-${Date.now()}-${randomInt(100, 999)}`,
    round,
    operation,
    prompt: `${left} ${symbol} ${right} = ?`,
    options: buildDistractors(answer, spread),
    correctAnswer: answer,
  }
}