// 팝업과 페이지가 같이 쓰는 설정. chrome.storage.local 에 저장 (게임 세이브와 따로).
// 어느 탭에 띄울지: 기본은 켠 탭만 (탭별 켜짐은 background 가 storage.session 에 기억), allTabs 면 모든 탭.
// content script 는 ES 모듈을 못 써서 전역(globalThis.MOMO_PET)으로 내보낸다.
globalThis.MOMO_PET = {
  CHARS: [
    { id: 'khice', name: '키체' },
    { id: 'tei', name: '테이' },
    { id: 'momo', name: '모모' },
    { id: 'thancred', name: '산크레드' },
  ],
  KEY: 'momoPet',
  defaults() {
    return { allTabs: false, bubbles: true, opacity: 100, chars: { khice: true, tei: true, momo: true, thancred: true } }
  },
  normalize(raw) {
    const d = this.defaults()
    if (!raw || typeof raw !== 'object') return d
    const chars = { ...d.chars }
    for (const c of this.CHARS) if (typeof raw.chars?.[c.id] === 'boolean') chars[c.id] = raw.chars[c.id]
    const op = Number(raw.opacity)
    const opacity = Number.isFinite(op) ? Math.min(100, Math.max(20, Math.round(op))) : 100
    return { allTabs: raw.allTabs === true, bubbles: raw.bubbles !== false, opacity, chars }
  },
}
