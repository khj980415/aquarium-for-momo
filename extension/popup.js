const P = globalThis.MOMO_PET
const tabBox = document.getElementById('tabOn')
const allBox = document.getElementById('allTabs')
const charsBox = document.getElementById('chars')
const bubblesBox = document.getElementById('bubbles')
const opBox = document.getElementById('opacity')
const opVal = document.getElementById('opVal')
let state = P.defaults()

const save = () => chrome.storage.local.set({ [P.KEY]: state })

function render() {
  allBox.checked = state.allTabs
  // 모든 탭 모드면 이 탭도 당연히 켜짐 → 체크된 채로 잠금
  tabBox.checked = state.allTabs || tabOn
  tabBox.disabled = state.allTabs || tabId == null
  tabBox.parentElement.classList.toggle('locked', tabBox.disabled)
  bubblesBox.checked = state.bubbles
  opBox.value = state.opacity
  opVal.textContent = state.opacity + '%'
  charsBox.replaceChildren(...P.CHARS.map((c) => {
    const label = document.createElement('label')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = state.chars[c.id]
    box.addEventListener('change', () => { state.chars[c.id] = box.checked; save() })
    label.append(box, ' ' + c.name)
    return label
  }))
}

// 끄는 동안 바로바로 반영 (input), 너무 자주 저장하지 않게 짧게 모아서
let opTimer = 0
opBox.addEventListener('input', () => {
  state.opacity = Number(opBox.value)
  opVal.textContent = state.opacity + '%'
  clearTimeout(opTimer)
  opTimer = setTimeout(save, 60)
})
bubblesBox.addEventListener('change', () => { state.bubbles = bubblesBox.checked; save() })
allBox.addEventListener('change', () => { state.allTabs = allBox.checked; save(); render() })
tabBox.addEventListener('change', () => {
  tabOn = tabBox.checked
  chrome.runtime.sendMessage({ type: 'set-tab', tabId, on: tabOn })
})

let tabId = null
let tabOn = false
;(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  tabId = tab?.id ?? null
  if (tabId != null) tabOn = !!(await chrome.runtime.sendMessage({ type: 'get-tab', tabId }))?.on
  state = P.normalize((await chrome.storage.local.get(P.KEY))[P.KEY])
  render()
})()

// 실제 지정된 단축키 표시 (사용자가 바꿨을 수 있음)
chrome.commands?.getAll?.().then((cmds) => {
  const c = cmds.find((x) => x.name === 'toggle-pets')
  document.getElementById('key').textContent = c?.shortcut || '없음 (확장 단축키 설정에서 지정)'
})
