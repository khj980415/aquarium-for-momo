// 계절 장식 화면 배치 (돌의 집). 그림은 public/deco/*.png, 눈 덮임·지붕 전구·꽃잎/낙엽/반딧불이는 픽셀 사각형으로 그린다.
import { GROUND_Y, OBJECTS, floorY } from './layout.js'

// 지붕선 (StoneStage ROOF_PX 와 같은 값: roof.png 에서 잰 실제 선)
const ROOF = { peak: -132.3, slope: 0.4055, left: 18, right: 982 }
export const roofY = (x) => ROOF.peak + ROOF.slope * Math.abs(x - 500)

// 고정 난수 (그릴 때마다 모양이 바뀌지 않게)
function rand(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/** 지붕 위 쌓인 눈: 4px 폭 기둥들. amount 0~1 로 두께가 늘어난다 */
export function roofSnow(amount = 1) {
  const r = rand(11)
  const out = []
  const thick = 2 + Math.round(4 * Math.min(1, amount))
  for (let x = ROOF.left; x < ROOF.right; x += 4) {
    const y = Math.round(roofY(x + 2))
    const h = thick + Math.round(r() * 2)
    out.push({ x, y: y - h + 2, w: 4, h, shade: r() < 0.3 })
  }
  return out
}

/** 땅 위 눈 (집 양옆 풀밭). 집 벽(40~960) 밖만 보인다 */
export function groundSnow(amount = 1) {
  const r = rand(5)
  const out = []
  const thick = 3 + Math.round(4 * Math.min(1, amount))
  for (const [a, b] of [[0, 44], [956, 1000]]) {
    for (let x = a; x < b; x += 4) {
      const h = thick + Math.round(r() * 3)
      out.push({ x, y: GROUND_Y - 6 - h + 4, w: 4, h, shade: r() < 0.25 })
    }
  }
  return out
}

/** 지붕 처마 끝에 단 전구. 두 무리로 번갈아 반짝인다 */
export function roofLights() {
  const cols = ['#ff6b6b', '#ffe66b', '#6bc7ff', '#9bff8a']
  const out = []
  let i = 0
  for (let x = 40; x <= 960; x += 22) {
    if (Math.abs(x - 500) < 14) continue
    out.push({ x: x - 2, y: Math.round(roofY(x) + 9), color: cols[i % 4], group: i % 2 })
    i++
  }
  return out
}

// 장식 그림 자리 (무대 좌표, 그림 왼쪽 위)
const tree = OBJECTS['hall:tree']
const door = OBJECTS['entrance:door']
export const DECOR_SPRITES = {
  tree: { x: tree.x - 22, y: floorY('hall') - 72, w: 44, h: 72 },
  presents: { x: tree.x - 60, y: floorY('hall') - 20, w: 47, h: 21 },
  wreath: { x: door.x - 9, y: floorY('entrance') - door.h + 2, w: 18, h: 21 },
  snowman: { x: 3, y: GROUND_Y - 48 + 2, w: 38, h: 48 },
  snowmanBuilding: { x: 3, y: GROUND_Y - 33 + 2, w: 38, h: 33 },
  // 봄: 부엌 식탁 위 꽃병 / 여름: 홀 창문 왼쪽 위 풍경 / 가을: 창고 수확 바구니, 핼러윈 호박은 집 왼쪽 밖
  flowers: { x: 707, y: 370 - 27 + 1, w: 22, h: 27 },
  // 풀밭에서 꺾어 온 꽃병 (봄 벚꽃 꽃병 오른쪽 옆, 같은 식탁)
  vase: { x: 734, y: 370 - 28 + 1, w: 24, h: 28 },
  windchime: { x: 406, y: 268, w: 12, h: 34 },
  harvest: { x: 230, y: floorY('storage') - 29 + 1, w: 42, h: 29 },
  pumpkin: { x: 8, y: GROUND_Y - 26 + 2, w: 28, h: 26 },
  // 여름엔 홀 벽난로 불을 끈다: 홀 그림(140, 250)의 (12~100, 88~154)를 덮는 꺼진 벽난로 조각 (불빛 번진 벽돌도 식힘)
  fireplaceCold: { x: 140 + 12, y: 250 + 88, w: 88, h: 66 },
}

/** 하늘 영역 다각형 (지붕선 위 + 집 벽 양옆, 땅 위) */
export function skyClipPoints() {
  const pts = [[0, -150], [1000, -150], [1000, GROUND_Y], [961, GROUND_Y], [961, 70], [ROOF.right, roofY(ROOF.right) - 2],
    [500, roofY(500) - 2], [ROOF.left, roofY(ROOF.left) - 2], [39, 70], [39, GROUND_Y], [0, GROUND_Y]]
  return pts.map(([x, y]) => `${x},${Math.round(y)}`).join(' ')
}

// 하늘에서 바깥인 점만 (지붕 위 또는 집 양옆)
const inSky = (x, y) => y < GROUND_Y - 4 && (x < 38 || x > 962 || y < roofY(x) - 6)

/**
 * 하늘에 떠다니는 계절 입자 (집 바깥 하늘). → [{ x, y, w, h, color, delay, dur, kind }]
 * 봄 꽃잎(비 아닐 때), 가을 낙엽(비 아닐 때), 여름 반딧불이(저녁·밤 맑을 때). 겨울은 눈 날씨가 따로 있다.
 */
export function seasonParticles(season, slot, weather) {
  const r = rand(23)
  const out = []
  const sky = (n, f) => { for (let i = 0; i < n; i++) out.push(f(i)) }
  // 하늘 안에서 n개 (지붕 위가 넓으니 고르게)
  const skyPts = (n, f) => {
    for (let i = 0, tries = 0; i < n && tries < 2000; tries++) {
      const x = r() * 1000
      const y = -150 + r() * (GROUND_Y + 150)
      if (inSky(x, y)) out.push(f(i++, x, y))
    }
  }
  if (season === '봄' && weather !== '비' && weather !== '눈') {
    const cols = ['#f7c6d4', '#f4a9c0', '#fde3ea']
    skyPts(40, (i, x, y) => ({ kind: 'petal', x, y, w: 4, h: 3, color: cols[i % 3], delay: -r() * 9, dur: 7 + r() * 5 }))
  } else if (season === '가을' && weather !== '비' && weather !== '눈') {
    const cols = ['#d9662b', '#e8a23a', '#b8432a', '#c98b2e']
    skyPts(30, (i, x, y) => ({ kind: 'leaf', x, y, w: 5, h: 4, color: cols[i % 4], delay: -r() * 10, dur: 8 + r() * 6 }))
  } else if (season === '여름' && (slot === '저녁' || slot === '밤') && weather === '맑음') {
    // 반딧불이는 땅 가까이 집 양옆에만
    sky(14, (i) => {
      const left = i % 2 === 0
      return { kind: 'firefly', x: left ? 4 + r() * 34 : 962 + r() * 34, y: GROUND_Y - 10 - r() * 120, w: 2, h: 2, color: '#e8ff8a', delay: -r() * 4, dur: 3 + r() * 3 }
    })
  }
  return out
}
