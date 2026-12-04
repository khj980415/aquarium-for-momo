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
