// 화면 설정. 세이브와 따로 저장하므로 '처음부터 다시'를 해도 남는다.
export const SETTINGS_KEY = 'aquarium-settings-v1'

export const DEFAULT_SETTINGS = {
  theme: 'stone', // stone | wood
  ui: 'dark', // dark | light
  bubbles: 'normal', // off | few | normal | many
  logDetail: 'all', // all | important
  nameTags: 'always', // always | select
  motion: 'auto', // auto | reduce | full
  startSpeed: 'last', // last | 0 | 1 | 3
  clock: 'game', // game (1초 = 게임 1분) | real (현실 시각과 같이 흐름)
  aiLines: 'on', // on | off — 특별한 순간 AI 대사 (서버가 있을 때만)
}

export const CHOICES = {
  theme: ['stone', 'wood'],
  ui: ['dark', 'light'],
  bubbles: ['off', 'few', 'normal', 'many'],
  logDetail: ['all', 'important'],
  nameTags: ['always', 'select'],
  motion: ['auto', 'reduce', 'full'],
  startSpeed: ['last', '0', '1', '3'],
  clock: ['game', 'real'],
  aiLines: ['on', 'off'],
}

// 말풍선 양 → 동시에 뜨는 개수, 떠 있는 시간 배율, 몸짓·침묵 표시 여부
export const BUBBLE_PRESETS = {
  off: { max: 0, time: 1, quiet: false },
  few: { max: 1, time: 0.8, quiet: false },
  normal: { max: 2, time: 1, quiet: true },
  many: { max: 3, time: 1.3, quiet: true },
}

// 잘못되거나 모르는 값은 기본값으로 되돌린다
export function normalizeSettings(raw) {
  const out = { ...DEFAULT_SETTINGS }
  if (raw && typeof raw === 'object') {
    for (const [k, list] of Object.entries(CHOICES)) {
      const v = raw[k] == null ? null : String(raw[k])
      if (v != null && list.includes(v)) out[k] = v
    }
  }
  return out
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw ? JSON.parse(raw) : null)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function writeSettings(s) {
  try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(s))) } catch { /* 저장소를 못 쓰는 환경 */ }
}
