// 선물 픽셀 아이콘: data/gifts.json 의 10×10 칸 그림 + 자동 테두리 → 12×12 칸
import data from '../../data/gifts.json'

export const GIFT_CELLS = 12

function build(item) {
  const g = Array.from({ length: GIFT_CELLS }, () => Array(GIFT_CELLS).fill(null))
  item.px.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && item.colors[ch]) g[y + 1][x + 1] = item.colors[ch]
  }))
  // 그림에 붙은 빈칸(상하좌우)에 테두리
  const filled = (x, y) => x >= 0 && y >= 0 && x < GIFT_CELLS && y < GIFT_CELLS && g[y][x] && g[y][x] !== data.outline
  for (let y = 0; y < GIFT_CELLS; y++) {
    for (let x = 0; x < GIFT_CELLS; x++) {
      if (!g[y][x] && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1))) g[y][x] = data.outline
    }
  }
  // 같은 색이 가로로 이어지면 한 네모로 합친다 (SVG rect 수 줄이기)
  const runs = []
  for (let y = 0; y < GIFT_CELLS; y++) {
    let x = 0
    while (x < GIFT_CELLS) {
      const c = g[y][x]
      let e = x + 1
      while (e < GIFT_CELLS && g[y][e] === c) e++
      if (c) runs.push({ x, y, w: e - x, c })
      x = e
    }
  }
  return runs
}

const BY_ID = Object.fromEntries(data.items.map((it) => [it.id, { id: it.id, label: it.label, runs: build(it) }]))

export const giftById = (id) => BY_ID[id] ?? null
export const GIFT_IDS = Object.keys(BY_ID)
