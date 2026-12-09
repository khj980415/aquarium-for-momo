const P = globalThis.MOMO_PET
const enabledBox = document.getElementById('enabled')
const charsBox = document.getElementById('chars')
const bubblesBox = document.getElementById('bubbles')
const opBox = document.getElementById('opacity')
const opVal = document.getElementById('opVal')
let state = P.defaults()

const save = () => chrome.storage.local.set({ [P.KEY]: state })

function render() {
  enabledBox.checked = state.enabled
  charsBox.classList.toggle('off', !state.enabled)
  bubblesBox.checked = state.bubbles
  bubblesBox.parentElement.classList.toggle('off', !state.enabled)
  opBox.value = state.opacity
  opVal.textContent = state.opacity + '%'
  opBox.parentElement.classList.toggle('off', !state.enabled)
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
enabledBox.addEventListener('change', () => { state.enabled = enabledBox.checked; save(); render() })

chrome.storage.local.get(P.KEY).then((got) => { state = P.normalize(got[P.KEY]); render() })

// 실제 지정된 단축키 표시 (사용자가 바꿨을 수 있음)
chrome.commands?.getAll?.().then((cmds) => {
  const c = cmds.find((x) => x.name === 'toggle-pets')
  document.getElementById('key').textContent = c?.shortcut || '없음 (확장 단축키 설정에서 지정)'
})
