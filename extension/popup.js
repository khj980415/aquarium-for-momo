const P = globalThis.MOMO_PET
const enabledBox = document.getElementById('enabled')
const charsBox = document.getElementById('chars')
const bubblesBox = document.getElementById('bubbles')
let state = P.defaults()

const save = () => chrome.storage.local.set({ [P.KEY]: state })

function render() {
  enabledBox.checked = state.enabled
  charsBox.classList.toggle('off', !state.enabled)
  bubblesBox.checked = state.bubbles
  bubblesBox.parentElement.classList.toggle('off', !state.enabled)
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

bubblesBox.addEventListener('change', () => { state.bubbles = bubblesBox.checked; save() })
enabledBox.addEventListener('change', () => { state.enabled = enabledBox.checked; save(); render() })

chrome.storage.local.get(P.KEY).then((got) => { state = P.normalize(got[P.KEY]); render() })
