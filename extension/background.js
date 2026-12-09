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
