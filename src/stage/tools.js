// 서서 하는 활동일 때 손에 얹는 작은 도구 도트 (요리·저녁 차리기·쿠키·씻기).
// 그림 칸(64×96) 기준 네모 목록 [x, y, w, color] 으로 바꿔 무대에서 그린다.

const PAL = {
  K: '#2a2420', // 테두리
  W: '#a8723f', // 나무
  w: '#d39a5e', // 나무 밝은 쪽
  M: '#d6dbe1', // 쇠
  m: '#8e96a3', // 쇠 그늘
  P: '#3c3c44', // 팬
  p: '#5a5a64',
  C: '#e0a961', // 쿠키
  c: '#6b3e22', // 초코칩
  T: '#aab2bc', // 쟁반
  t: '#7d8590',
  B: '#f6b8d1', // 비누
  b: '#e58fb4',
  H: '#ffffff',
}

// grip: 그림 안에서 손에 닿는 칸. both: 두 손 가운데에 둔다
const ART = {
  ladle: { grip: [5, 4], rows: [
    '........KK',
    '.......KMK',
    '......KMK.',
    '.....KMK..',
    '....KMK...',
    'KKKKMK....',
    'KMMMMMK...',
    'KMMmmMK...',
    'KMmmmMK...',
    '.KMMMK....',
    '..KKK.....',
  ] },
  pan: { grip: [1, 2], rows: [
    '.........KKKKKKKK.',
    'KKKKKKKKKPppppppPK',
    'KWwwwwwWKPpPPPPpPK',
    'KKKKKKKKKKPPPPPPK.',
    '..........KKKKKK..',
  ] },
  tray: { both: true, rows: [
    '..KKKK....KKKK....KKKK..',
    '.KCCcCK..KCcCCK..KCCcCK.',
    '.KCcCCK..KCCCcK..KcCCCK.',
    'KKKKKKKKKKKKKKKKKKKKKKKK',
    'KTTTTTTTTTTTTTTTTTTTTTTK',
    '.KttttttttttttttttttttK.',
    '..KKKKKKKKKKKKKKKKKKKK..',
  ] },
  soap: { grip: [2, 2], rows: [
    '.KKKKK.',
    'KBHHBBK',
    'KBHBBbK',
    'KbbbbbK',
    '.KKKKK.',
  ] },
}

// 서 있는 그림에서 손(앞발) 위치: 왼손, 오른손
export const HANDS = {
  khice: [[18, 80], [44, 80]],
  tei: [[14, 80], [50, 80]],
  momo: [[16, 79], [50, 79]],
  thancred: [[19, 80], [42, 80]],
}

// 활동 → 도구
export const TOOL_BY_ACT = {
  cook: 'ladle',
  cook_dinner: 'pan',
  bake_cookies: 'tray',
  wash: 'soap',
}
// 비눗방울이 퐁퐁 올라오는 활동
export const BUBBLE_ACTS = ['wash']

function runsOf(rows, ox, oy) {
  const out = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.' || !PAL[ch]) { x++; continue }
      let w = 1
      while (row[x + w] === ch) w++
      out.push([ox + x, oy + y, w, PAL[ch]])
      x += w
    }
  })
  return out
}

/** 도구 네모들 (서 있을 때만, 없으면 빈 배열) */
export function toolRuns(charId, pose, activityId) {
  if (pose !== 'stand') return []
  const art = ART[TOOL_BY_ACT[activityId]]
  const hands = HANDS[charId]
  if (!art || !hands) return []
  if (art.both) {
    const w = art.rows[0].length
    const cx = Math.round((hands[0][0] + hands[1][0]) / 2)
    const y = Math.max(hands[0][1], hands[1][1]) - 2
    return runsOf(art.rows, cx - Math.floor(w / 2), y)
  }
  const [hx, hy] = hands[1]
  return runsOf(art.rows, hx - art.grip[0], hy - art.grip[1])
}

/** 비눗방울을 띄울지 */
export const bubblesFor = (pose, activityId) => pose === 'stand' && BUBBLE_ACTS.includes(activityId)
