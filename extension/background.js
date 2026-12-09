// 단축키(기본 Alt+Shift+M)로 캐릭터 보이기 켜기·끄기. 바꾸려면 chrome://extensions/shortcuts (웨일은 whale://extensions/shortcuts)
importScripts('settings.js')
const P = globalThis.MOMO_PET

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'toggle-pets') return
  const got = await chrome.storage.local.get(P.KEY)
  const s = P.normalize(got[P.KEY])
  s.enabled = !s.enabled
  await chrome.storage.local.set({ [P.KEY]: s })
})

// 설치·업데이트 직후, 이미 열려 있던 탭에도 바로 넣기 (원래는 새로고침해야 들어감)
// chrome:// · whale:// · 웹 스토어 같은 페이지는 브라우저가 막아서 실패 → 조용히 넘어감
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })
  for (const tab of tabs) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['settings.js', 'content.js'] }).catch(() => {})
  }
})
