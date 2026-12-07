// 활동 아이콘: 머리 위 풍선에 글자 대신 넣는 픽셀 그림 (D 묶음)
// 10×10 칸 그림 + 자동 테두리 → 12×12 칸. 선물 아이콘과 같은 방식·같은 크기.
// 선물·감정 아이콘에 같은 그림이 있으면 그걸 가져다 쓴다 ({ gift: id } / { emote: id }).
// 새 활동 아이콘을 넣으려면 data 의 icon 이름으로 여기에 칸 그림을 추가한다. 없으면 stage/icons.js 의 글자로 나온다.
import { EMOTE_PX } from './emotes.js'

export const PROP_CELLS = 12
const OUTLINE = '#3a2a20' // 선물·감정 아이콘과 같은 테두리

// 자주 쓰는 색
const WOOD = { B: '#b07a48', b: '#7a4e2c' }
const METAL = { S: '#d8dde4', s: '#8a95a3' }

const PROPS = {
  zzz: { emote: 'zzz' }, note: { emote: 'note' }, heart: { emote: 'heart' }, sparkle: { emote: 'sparkle' },
  dots: { emote: 'dots' }, exclaim: { emote: 'exclaim' },
  cookie: { gift: 'cookie' }, book: { gift: 'book' }, letter: { gift: 'letter' }, flower: { gift: 'flowers' },
  mushroom: { gift: 'mushroom' }, fish: { gift: 'fish' }, cup: { gift: 'teacup' },
  bowl: {
    colors: { V: '#bdb4aa', W: '#fff6e6', w: '#e8d6b8', R: '#f2efe8', B: '#6fa8d8', b: '#3f78a8' }, soft: 'V',
    px: [
      '..........',
      '...V..V...',
      '..V..V....',
      '...V..V...',
      '.RRRRRRRR.',
      'BWwRRRRwWB',
      'BBBBBBBBBB',
      '.BbBBBBbB.',
      '..bBBBBb..',
      '...bbbb...',
    ],
  },
  pot: {
    colors: { V: '#bdb4aa', K: '#4a4f5a', k: '#2e323b', H: '#8a909c', O: '#ff8a3a' }, soft: 'V',
    px: [
      '...V..V...',
      '..V..V....',
      '...V..V...',
      '.HKKKKKKH.',
      'HHKkkkkKHH',
      '..KKKKKK..',
      '..KKKKKK..',
      '..KkKKkK..',
      '...kkkk...',
      '..O.OO.O..',
    ],
  },
  box: {
    colors: { ...WOOD, Y: '#d9a865', y: '#a8743c' },
    px: [
      '..........',
      '.YYYYYYYY.',
      '.YyyyyyyY.',
      '.BBBBBBBB.',
      '.BbBBBBbB.',
      '.BBBYYBBB.',
      '.BbBYYBbB.',
      '.BBBBBBBB.',
      '.bbbbbbbb.',
      '..........',
    ],
  },
  fire: {
    colors: { R: '#e8503a', O: '#ff9a3a', Y: '#ffe07a', ...WOOD },
    px: [
      '....R.....',
      '...RR..R..',
      '..RROR.RR.',
      '..ROOORRR.',
      '.RROYOORR.',
      '.ROYYYORR.',
      '.ROYYYOOR.',
      '..RRRRRR..',
      '.BbBBbBBb.',
      'bBBbbBBbB.',
    ],
  },
  window: {
    colors: { ...WOOD, L: '#a8d8f0', l: '#78b8e0', W: '#ffffff' },
    px: [
      'BBBBBBBBBB',
      'BLLLLbLLlB',
      'BLWLLbLLlB',
      'BLLLLbLlLB',
      'BbbbbbbbbB',
      'BLLLLbLLlB',
      'BLLLLbLlLB',
      'BLLLlbllLB',
      'BBBBBBBBBB',
      '.bbbbbbbb.',
    ],
  },
  drop: {
    colors: { L: '#8ccaf2', l: '#4a90d0', W: '#ffffff' },
    px: [
      '....L.....',
      '....L.....',
      '...LLL....',
      '...LLL....',
      '..LLLLL...',
      '.LWLLLLL..',
      '.LWLLLLl..',
      '.LLLLLLl..',
      '..LLLll...',
      '...lll....',
    ],
  },
  sword: {
    colors: { ...METAL, ...WOOD, Y: '#e8c050' },
    px: [
      '.........S',
      '........SS',
      '.......SSs',
      '......SSs.',
      '.....SSs..',
      '..Y.SSs...',
      '...YYs....',
      '...bYY....',
      '..bB..Y...',
      '.bB.......',
    ],
  },
  stretch: {
    colors: { S: '#ffd8b8', s: '#e0a888', K: '#5a4a40', B: '#9ec8f0', b: '#6a98c8' },
    px: [
      'S........S',
      '.S..KK..S.',
      '..SKSSKS..',
      '...SSSS...',
      '....BB....',
      '...BBBB...',
      '...BBBB...',
      '...BbbB...',
      '...B..B...',
      '...s..s...',
    ],
  },
  map: {
    colors: { P: '#f2e2b8', p: '#d0b880', R: '#e8505a', G: '#7cc25a', L: '#7ab8e0' },
    px: [
      '..........',
      'PPPpPPPpPP',
      'PGGpPLLpPP',
      'PGGpLLLpRP',
      'PPPpLLPpPP',
      'PPRpPPPpGP',
      'PPPpPRPpGP',
      'PLLpPPPpPP',
      'pppPpppPpp',
      '..........',
    ],
  },
  door: {
    colors: { ...WOOD, Y: '#ffd36a', D: '#8a5a34' },
    px: [
      '...BBBB...',
      '..BBDDBB..',
      '.BBDDDDBB.',
      '.BDBDDBDB.',
      '.BDBDDBDB.',
      '.BDBDDBYB.',
      '.BDBDDBDB.',
      '.BDBDDBDB.',
      '.BDBDDBDB.',
      'bbbbbbbbbb',
    ],
  },
  needle: {
    colors: { ...METAL, R: '#e8505a', r: '#b03040', P: '#f49ab4' },
    px: [
      '.........S',
      '........Ss',
      '.......Ss.',
      '......Ss..',
      '..R..Ss...',
      '.RrRSs....',
      '.RRrR.....',
      '..RRr.....',
      '...P......',
      '..P.......',
    ],
  },
  lute: {
    colors: { ...WOOD, Y: '#e0b070', y: '#c08a48', K: '#3a2a20', W: '#f4ead8' },
    px: [
      '........bb',
      '.......bB.',
      '......bW..',
      '.....bW...',
      '..YYYW....',
      '.YYYYYY...',
      'YYKKYYYy..',
      'YYKKYYYy..',
      '.YYYYYy...',
      '..yyyy....',
    ],
  },
  bag: {
    colors: { ...WOOD, Y: '#d9b080', y: '#b08850', G: '#7cc25a', R: '#e8505a' },
    px: [
      '...G..R...',
      '..GGG.RR..',
      '..bYYYYb..',
      '.b.YYYY.b.',
      '.YYYYYYYY.',
      '.YyYYYYyY.',
      '.YYYYYYYY.',
      '.YyYYYYyY.',
      '.YYYYYYYY.',
      '..yyyyyy..',
    ],
  },
  bath: {
    colors: { V: '#bdb4aa', L: '#8ccaf2', l: '#4a90d0', ...WOOD }, soft: 'V',
    px: [
      '..V...V...',
      '...V...V..',
      '..V...V...',
      '..........',
      'BLLLLLLLLB',
      'BLlLLLlLLB',
      'BBBBBBBBBB',
      'BbBBBBBBbB',
      '.BBBBBBBB.',
      '.b......b.',
    ],
  },
  lance: {
    colors: { ...METAL, ...WOOD, R: '#e8505a' },
    px: [
      '.......SS.',
      '......SSSS',
      '.......Ss.',
      '......RRs.',
      '.....bR...',
      '....bB....',
      '...bB.....',
      '..bB......',
      '.bB.......',
      'bB........',
    ],
  },
  shirt: {
    colors: { P: '#9ec8f0', p: '#6a98c8', W: '#ffffff' },
    px: [
      '..PP..PP..',
      '.PPPWWPPP.',
      'PPPPPPPPPP',
      'PPpPPPPpPP',
      '.p.PPPP.p.',
      '...PWPP...',
      '...PPPP...',
      '...PWPP...',
      '...PPPP...',
      '...pppp...',
    ],
  },
  gunblade: {
    colors: { ...METAL, K: '#4a4f5a', k: '#2e323b', Y: '#e8c050', W: '#ffffff' },
    px: [
      '.........S',
      '........SS',
      '.......SSs',
      '......SSs.',
      '.....SSs..',
      '..KKKKs...',
      '..KkYK....',
      '..Kk......',
      '.Kk...W...',
      '.k...W.W..',
    ],
  },
  eye: {
    colors: { W: '#ffffff', w: '#d8dde4', B: '#5a8ad8', K: '#2a2420' },
    px: [
      '..........',
      '..........',
      '...KKKK...',
      '.KKWWWWKK.',
      'KWWBBBBWWK',
      'KWWBKKBWwK',
      '.KWWBBWwK.',
      '..KKKKKK..',
      '..........',
      '..........',
    ],
  },
  hand: {
    colors: { S: '#ffd8b8', s: '#e0a888' },
    px: [
      '...S.S....',
      '..SS.S.S..',
      '..SS.S.S..',
      '..SSSSSS..',
      'S.SSSSSS..',
      'SSSSSSSS..',
      '.SSSSSSs..',
      '..SSSSs...',
      '..SSSSs...',
      '...sss....',
    ],
  },
  speech: {
    colors: { W: '#ffffff', w: '#d8dde4', K: '#6a5a50' },
    px: [
      '..........',
      '.WWWWWWWW.',
      'WWWWWWWWWW',
      'WKWWKWWKWw',
      'WWWWWWWWWw',
      '.WWWWWWww.',
      '..WW......',
      '..W.......',
      '..........',
      '..........',
    ],
  },
  gift: {
    colors: { R: '#e8505a', r: '#b03040', Y: '#ffe07a', y: '#e0a83c' },
    px: [
      '...Y..Y...',
      '..Y.YY.Y..',
      '...YYYY...',
      '.RRRYYRRR.',
      '.RRRYYRRR.',
      '.YYYYYYYY.',
      '.RRRYYRRr.',
      '.RRRYYRRr.',
      '.RRRYYRRr.',
      '.rrrYyrrr.',
    ],
  },
  brush: {
    colors: { ...WOOD, S: '#c0c8d0', P: '#e8505a', p: '#ff8aa0' },
    px: [
      '........bB',
      '.......bB.',
      '......bB..',
      '.....bB...',
      '....SS....',
      '...SS.....',
      '..PP......',
      '.PpP......',
      'PpP.......',
      'P.........',
    ],
  },
  magic: {
    colors: { ...WOOD, Y: '#ffe07a', P: '#c890ff', p: '#9a60e0' },
    px: [
      '.P....Y...',
      '..p..YYY..',
      '......Y...',
      '....bB..P.',
      '...bB.....',
      '..bB...p..',
      '.bB.......',
      'bB...P....',
      'B....pP...',
      '......p...',
    ],
  },
  wave: {
    colors: { L: '#8ccaf2', l: '#4a90d0', W: '#ffffff' },
    px: [
      '..........',
      '..........',
      '..WW...WW.',
      '.WLLW.WLLW',
      'WLllLWLllL',
      'Ll..lLl..l',
      '..........',
      '.WW...WW..',
      'WLLW.WLLW.',
      'Ll.lLLl.lL',
    ],
  },
  wind: {
    colors: { W: '#e8f4ff', w: '#a8c8e8', G: '#7cc25a' },
    px: [
      '..........',
      '.WWWWWw...',
      '......Ww..',
      '..WWWW.w.G',
      '.......GG.',
      'WWWWWWWw..',
      '........w.',
      '..WWWWW.w.',
      '......ww..',
      '..........',
    ],
  },
  laundry: {
    colors: { ...WOOD, P: '#f49ab4', L: '#9ec8f0', W: '#ffffff' },
    px: [
      'bbbbbbbbbb',
      '.B....B...',
      'PPPP.LLLLL',
      'PPPP.LLLLL',
      'PWPP.LLWLL',
      'PPPP.LLLLL',
      'PPPP.LL.LL',
      'PPPP.LL.LL',
      '.....LL.LL',
      '..........',
    ],
  },
  sunset: {
    colors: { O: '#ff9a4a', Y: '#ffd36a', R: '#e8606a', P: '#c87aa8', L: '#4a90d0' },
    px: [
      '..........',
      '...YYYY...',
      '..YYYYYY..',
      '.OYYYYYYO.',
      '.OOOOOOOO.',
      'RRRRRRRRRR',
      'LLLLLLLLLL',
      'LPPPPLLLLL',
      'LLLLLPPPPL',
      'LLLLLLLLLL',
    ],
  },
  star: {
    colors: { Y: '#ffe07a', y: '#e0a83c', W: '#ffffff' },
    px: [
      '....Y.....',
      '....Y.....',
      '...YYY....',
      'YYYYWYYYY.',
      '.YYYYYYy..',
      '..YYYYy...',
      '..YYyYY...',
      '.YYy.yYY..',
      '.Yy...yY..',
      '..........',
    ],
  },
  comb: {
    colors: { P: '#f49ab4', p: '#d0607e' },
    px: [
      '..........',
      '..........',
      '.PPPPPPPP.',
      'PPPPPPPPPP',
      'PppppppppP',
      'P.P.P.P.P.',
      'P.P.P.P.P.',
      'p.p.p.p.p.',
      '..........',
      '..........',
    ],
  },
  axe: {
    colors: { ...METAL, ...WOOD },
    px: [
      '...SSS....',
      '..SSSSb...',
      '.SSSSsB...',
      '.SSSsbB...',
      '..Ss.bB...',
      '.....bB...',
      '.....bB...',
      '.....bB...',
      '.....bB...',
      '.....bb...',
    ],
  },
  cards: {
    colors: { W: '#ffffff', w: '#d8dde4', R: '#e8505a', K: '#2a2420', B: '#6fa8d8' },
    px: [
      '..........',
      '.BBBB.....',
      '.BwwB.WWW.',
      '.BwwBWWRWW',
      '.BwwBWRRRW',
      '.BBBBWWRWW',
      '.....WWWWW',
      '..K..WWKWW',
      '.KKK.WWWWw',
      '..K...wwww',
    ],
  },
  dinner: {
    colors: { W: '#ffffff', w: '#d8dde4', B: '#c08040', b: '#8a5a2c', G: '#7cc25a', R: '#e8505a', S: '#c0c8d0' },
    px: [
      '..........',
      '..........',
      'S.BBBBB..S',
      'S.BbBGB..S',
      'SBBBRBBB.S',
      'SWWWWWWWWS',
      '.WwwwwwwW.',
      '..WWWWWW..',
      '..........',
      '..........',
    ],
  },
}

// soft: 테두리를 두르지 않는 글자 (김처럼 흐린 것). 칸마다 { c, soft } 로 둔다
function gridFrom(colors, px, soft = '') {
  return px.map((row) => [...row].map((ch) => (ch !== '.' && colors[ch] ? { c: colors[ch], soft: soft.includes(ch) } : null)))
}

/** 칸 그림(가운데 정렬) + 테두리 → 12×12 → 가로로 같은 색을 묶은 네모들 */
function build(grid) {
  const N = PROP_CELLS
  const g = Array.from({ length: N }, () => Array(N).fill(null))
  const oy = Math.floor((N - grid.length) / 2)
  const ox = Math.floor((N - grid[0].length) / 2)
  const soft = Array.from({ length: N }, () => Array(N).fill(false))
  grid.forEach((row, y) => row.forEach((p, x) => { if (p) { g[y + oy][x + ox] = p.c; soft[y + oy][x + ox] = p.soft } }))
  {
    const filled = (x, y) => x >= 0 && y >= 0 && x < N && y < N && g[y][x] && g[y][x] !== OUTLINE && !soft[y][x]
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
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

/**
 * 선물 목록(data/gifts.json items)을 받아 '아이콘 이름 → 픽셀 네모 목록' 함수를 만든다 (없으면 null → 글자 풍선).
 * json 은 브라우저(vite)와 node 테스트에서 불러오는 법이 달라서 바깥에서 넣어 준다 (stage/propIcons.js)
 */
export function makePropRuns(giftItems = []) {
  const giftById = Object.fromEntries(giftItems.map((it) => [it.id, it]))
  const cache = {}
  return (icon) => {
    if (icon in cache) return cache[icon]
    const p = PROPS[icon]
    let runs = null
    if (p?.gift && giftById[p.gift]) runs = build(gridFrom(giftById[p.gift].colors, giftById[p.gift].px))
    else if (p?.emote && EMOTE_PX[p.emote]) runs = build(gridFrom(EMOTE_PX[p.emote].colors, EMOTE_PX[p.emote].px))
    else if (p?.px) runs = build(gridFrom(p.colors, p.px, p.soft))
    cache[icon] = runs
    return runs
  }
}

export const PROP_ICONS = Object.keys(PROPS)
export const PROP_PX = PROPS // 테스트용: 칸 그림 원본
