// 머리 위 감정 아이콘(이모트): 9×9 칸 픽셀 그림 + 자동 테두리 → 11×11 칸
// 엔진은 종류 이름만 정한다 (w.emote). 그림은 여기서만 그린다.
// 새 감정을 넣으려면 아래 EMOTES 에 칸 그림을 추가하고 engine/emotes.js 의 EMOTE_KINDS 에도 이름을 적는다.

export const EMOTE_CELLS = 11
// 무대에서 아이콘 1칸 크기(px). 처음 2 → 마: 실제 화면에서 커 보여서 줄임
export const EMOTE_CELL_PX = 1.5
const OUTLINE = '#3a2a20' // 선물 아이콘과 같은 테두리

const EMOTES = {
  heart: {
    colors: { R: '#ff6b88', r: '#d0405e', W: '#fff3f0' },
    px: [
      '.RR...RR.',
      'RWRR.RRRR',
      'RWRRRRRRr',
      'RRRRRRRRr',
      '.RRRRRRr.',
      '..RRRRr..',
      '...RRr...',
      '....r....',
      '.........',
    ],
  },
  // 화남: 만화식 핏줄 표시
  anger: {
    colors: { R: '#ff4a3a', r: '#c0281e' },
    px: [
      '.RR...RR.',
      'RRr...rRR',
      'Rr.....rR',
      '.........',
      '.........',
      '.........',
      'Rr.....rR',
      'RRr...rRR',
      '.RR...RR.',
    ],
  },
  // 잠: 크고 작은 Z
  zzz: {
    colors: { B: '#cfe0ff', b: '#8aa6e0' },
    px: [
      '....BBBBB',
      '.......Bb',
      '......Bb.',
      '.....Bb..',
      '....BBBBB',
      'BBB......',
      '..B......',
      '.B.......',
      'BBB......',
    ],
  },
  // 신남: 음표
  note: {
    colors: { Y: '#ffd35a', y: '#d89a28' },
    px: [
      '...YYYYYY',
      '...YyyyyY',
      '...Y....Y',
      '...Y....Y',
      '...Y....Y',
      '.YYY..YYY',
      'YYYy.YYYy',
      'YYyy.YYyy',
      '.yy...yy.',
    ],
  },
  sparkle: {
    colors: { Y: '#fff2a0', y: '#ffc84a', W: '#ffffff' },
    px: [
      '....y....',
      '....Y....',
      '...yWy...',
      '.yYWWWYy.',
      'yYWWWWWYy',
      '.yYWWWYy.',
      '...yWy...',
      '....Y..y.',
      '....y.yWy',
    ],
  },
  // 당황·민망: 땀방울
  sweat: {
    colors: { B: '#9fd8ff', b: '#4a9ad8', W: '#ffffff' },
    px: [
      '....B....',
      '...BB....',
      '...BBB...',
      '..BBBBB..',
      '.BWBBBBB.',
      '.BWBBBBb.',
      '.BBBBBbb.',
      '..BBbbb..',
      '...bbb...',
    ],
  },
  exclaim: {
    colors: { Y: '#ffe07a', y: '#e0a83c' },
    px: [
      '...YYY...',
      '...YYy...',
      '...YYy...',
      '...YYy...',
      '...YYy...',
      '....y....',
      '.........',
      '...YYy...',
      '...yyy...',
    ],
  },
  question: {
    colors: { W: '#f3ead8', w: '#b8a888' },
    px: [
      '..WWWW...',
      '.WWwwWW..',
      '.Ww..WW..',
      '.....WW..',
      '....WWw..',
      '...WWw...',
      '...Ww....',
      '.........',
      '...WW....',
    ],
  },
  // 우울·외로움: 먹구름
  gloom: {
    colors: { G: '#8a90a8', g: '#5c6078', B: '#7fb0e8' },
    px: [
      '...GGG...',
      '.GGGGGGG.',
      'GGGGGGGGg',
      'GGGGGGGgg',
      '.ggggggg.',
      '.........',
      '.B...B...',
      '...B...B.',
      '.B.......',
    ],
  },
  // 심심·머쓱: 점 세 개
  dots: {
    colors: { W: '#f3ead8', w: '#b8a888' },
    px: [
      '.........',
      '.........',
      '.........',
      '.........',
      'WW.WW.WW.',
      'Ww.Ww.Ww.',
      '.........',
      '.........',
      '.........',
    ],
  },
  // 출출: 꼬르륵 (밥그릇)
  hungry: {
    colors: { W: '#fff8ea', w: '#e0d4bc', B: '#c86a3a', b: '#8a4422' },
    px: [
      '..W.W.W..',
      '...W.W...',
      '..WWWWW..',
      '.WWWwwWW.',
      'BBBBBBBBB',
      'BBBBBBBBb',
      '.BBBBBBb.',
      '..bbbbb..',
      '...bbb...',
    ],
  },
}

function build(item) {
  const N = EMOTE_CELLS
  const g = Array.from({ length: N }, () => Array(N).fill(null))
  item.px.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && item.colors[ch]) g[y + 1][x + 1] = item.colors[ch]
  }))
  const filled = (x, y) => x >= 0 && y >= 0 && x < N && y < N && g[y][x] && g[y][x] !== OUTLINE
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!g[y][x] && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1))) g[y][x] = OUTLINE
    }
  }
  const runs = []
  for (let y = 0; y < N; y++) {
    let x = 0
    while (x < N) {
      const c = g[y][x]
      let e = x + 1
      while (e < N && g[y][e] === c) e++
      if (c) runs.push({ x, y, w: e - x, c })
      x = e
    }
  }
  return runs
}

const BY_KIND = Object.fromEntries(Object.entries(EMOTES).map(([k, v]) => [k, build(v)]))

export const emoteRuns = (kind) => BY_KIND[kind] ?? null
export const EMOTE_ART = Object.keys(BY_KIND)
export const EMOTE_PX = EMOTES // 테스트용: 칸 그림 원본

// 기분마다 가끔 혼자 띄우는 감정 (화면 전용, 시뮬레이션에 영향 없음)
export const MOOD_EMOTES = {
  신남: ['note', 'sparkle', 'heart'],
  언짢음: ['anger', 'gloom'],
  졸림: ['zzz'],
  출출: ['hungry'],
  외로움: ['gloom', 'dots'],
  심심: ['dots', 'question'],
}

// 기분에 따른 몸짓: 걷는 발 바꾸는 간격(ms), 걸을 때 튀는 높이, 숨쉬기 빠르기·폭, 몸이 처지는 정도(px)
export const MOOD_GAIT = {
  신남: { stepMs: 190, hop: 3, breath: 0.7, amp: 2.5, sink: 0, bounce: true },
  평온: { stepMs: 260, hop: 2, breath: 1, amp: 1.5, sink: 0 },
  심심: { stepMs: 300, hop: 1, breath: 1.2, amp: 1, sink: 0 },
  졸림: { stepMs: 380, hop: 0, breath: 1.8, amp: 2.5, sink: 1, sway: true },
  출출: { stepMs: 320, hop: 1, breath: 1.2, amp: 1, sink: 1 },
  외로움: { stepMs: 340, hop: 0, breath: 1.4, amp: 1, sink: 1 },
  언짢음: { stepMs: 220, hop: 1, breath: 0.9, amp: 1, sink: 0, stomp: true },
}
export const gaitOf = (mood) => MOOD_GAIT[mood] ?? MOOD_GAIT.평온
