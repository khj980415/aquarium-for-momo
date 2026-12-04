// localStorage 저장·불러오기. 브라우저 전용 (엔진 밖).
export const SAVE_KEY = 'aquarium-save-v1'

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeSave(world, speed) {
  try {
    const payload = { savedAt: Date.now(), seed: world.seed, speed, state: world.exportState() }
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}

export function clearSave() {
  try { window.localStorage.removeItem(SAVE_KEY) } catch { /* 저장소를 못 쓰는 환경 */ }
}

// 내보내기: 세이브를 복사해 둘 수 있는 한 줄 글로 만든다
export function exportSave(world, speed) {
  return JSON.stringify({ v: 1, savedAt: Date.now(), seed: world.seed, speed, state: world.exportState() })
}

// 가져오기: 붙여 넣은 글을 세이브로 읽는다. 형식이 틀리면 한국어 오류를 던진다
export function parseSave(text) {
  let obj
  try {
    obj = JSON.parse(String(text ?? '').trim())
  } catch {
    throw new Error('세이브 글을 읽지 못했어요. 내보내기로 복사한 글 전체를 붙여 넣어 주세요.')
  }
  if (!obj || typeof obj !== 'object' || !obj.state || typeof obj.seed !== 'string') {
    throw new Error('돌의 집 세이브가 아닌 것 같아요.')
  }
  return { savedAt: Number(obj.savedAt) || Date.now(), seed: obj.seed, speed: [0, 1, 3].includes(obj.speed) ? obj.speed : 1, state: obj.state }
}

export function storeSave(payload) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload))
    return true
  } catch {
    return false
  }
}
