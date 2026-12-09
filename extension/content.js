// 아무 웹페이지 아래쪽에 캐릭터를 띄운다 (가벼운 버전: 게임 엔진 없이 랜덤 행동).
// 페이지 클릭은 막지 않는다: 바닥 레이어는 pointer-events:none, 캐릭터 그림만 클릭 가능.
;(() => {
  if (window !== window.top || window.__momoPet) return
  window.__momoPet = true

  const P = globalThis.MOMO_PET
  const url = (p) => chrome.runtime.getURL(p)

  const W = 64, H = 96 // 스프라이트 칸 크기 (게임과 같음)
  const TICK = 100 // ms, 초당 10번이면 충분
  const WALK_SPEED = 22 // px/초
  const FRAME_MS = 260 // 걷기 그림 바꾸는 간격
  const LINE_GAP = 45_000 // 말풍선끼리 최소 간격 (모든 캐릭터 합쳐서)
  const POSES = ['stand', 'walk1', 'walk2', 'sit', 'lie']
  const GRAVITY = 2200 // px/초², 들었다 놓으면 떨어지는 속도
  const DRAG_START = 4 // px, 이만큼 움직여야 드래그 (그 전엔 클릭)

  // 상태별 대사 묶음 (data/lines.json 의 활동 id)
  const LINE_SETS = {
    stand: ['look_outside', 'stretch', 'zone_out', 'big_gesture'],
    sit: ['sit_by_fire', 'chin_on_hand_window', 'zone_out'],
    lie: ['nap'],
    click: ['look_outside', 'stretch', 'chat_good', 'zone_out'],
  }

  // 감정 아이콘: 게임 src/stage/emotes.js 와 같은 칸 그림
  const EMOTES = {
    heart: { colors: { R: '#ff6b88', r: '#d0405e', W: '#fff3f0' },
      px: ['.RR...RR.', 'RWRR.RRRR', 'RWRRRRRRr', 'RRRRRRRRr', '.RRRRRRr.', '..RRRRr..', '...RRr...', '....r....', '.........'] },
    zzz: { colors: { B: '#cfe0ff', b: '#8aa6e0' },
      px: ['....BBBBB', '.......Bb', '......Bb.', '.....Bb..', '....BBBBB', 'BBB......', '..B......', '.B.......', 'BBB......'] },
  }
  const OUTLINE = '#3a2a20'
  function emoteCanvas(kind) {
    const e = EMOTES[kind]
    const c = document.createElement('canvas')
    c.width = c.height = 11
    const g = c.getContext('2d')
    const at = (x, y) => e.px[y - 1]?.[x - 1] ?? '.'
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
      const ch = at(x, y)
      if (ch !== '.') g.fillStyle = e.colors[ch]
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== '.')) g.fillStyle = OUTLINE
      else continue
      g.fillRect(x, y, 1, 1)
    }
    c.className = 'emote'
    return c
  }

  // ---- 화면 ----
  const host = document.createElement('div')
  host.style.cssText = 'all:initial;position:fixed;left:0;bottom:0;width:100vw;height:0;z-index:2147483647;pointer-events:none;'
  const root = host.attachShadow({ mode: 'closed' })
  root.innerHTML = `<style>
    .floor { position: fixed; left: 0; top: 0; width: 100vw; height: 100vh; pointer-events: none; overflow: hidden; }
    .pet { position: absolute; bottom: 0; left: 0; width: ${W}px; height: ${H}px; }
    .pet img { width: ${W}px; height: ${H}px; image-rendering: pixelated; pointer-events: none;
               display: block; user-select: none; }
    .pet.flip img { transform: scaleX(-1); }
    .pet.held img { filter: drop-shadow(0 3px 0 rgba(0,0,0,.18)); }
    .emote { position: absolute; left: ${W / 2 - 11}px; top: 16px; width: 22px; height: 22px; image-rendering: pixelated; }
    .bubble { position: absolute; bottom: ${H - 6}px; left: 50%; transform: translateX(-50%); width: max-content; max-width: 170px;
              padding: 4px 8px; background: #fff8ee; color: #3a2a20; border: 2px solid #3a2a20; border-radius: 3px;
              font: 12px/1.4 system-ui, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; white-space: normal; word-break: keep-all; }
  </style><div class="floor"></div>`
  const floor = root.querySelector('.floor')

  // 그림 미리 불러오기 + 클릭 판정용 투명도 지도 (투명한 곳은 페이지가 클릭을 받게)
  const src = {}
  const masks = {}
  for (const c of P.CHARS) for (const pose of POSES) {
    const key = `${c.id}/${pose}`
    src[key] = url(`sprites/${c.id}/${pose}.png`)
    fetch(src[key]).then((r) => r.blob()).then(createImageBitmap).then((bmp) => {
      const cv = new OffscreenCanvas(W, H)
      const g = cv.getContext('2d')
      g.drawImage(bmp, 0, 0)
      const d = g.getImageData(0, 0, W, H).data
      const m = new Uint8Array(W * H)
      for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 40 ? 1 : 0
      masks[key] = m
    }).catch(() => {})
  }

  let lines = {}
  fetch(url('lines.json')).then((r) => r.json()).then((d) => { lines = d }).catch(() => {})
  let lastLineAt = -LINE_GAP / 2

  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
  const floorWidth = () => document.documentElement.clientWidth || window.innerWidth
  const floorHeight = () => window.innerHeight
  const maxX = () => Math.max(0, floorWidth() - W)
  const maxY = () => Math.max(0, floorHeight() - H) // 바닥에서 위로 몇 px 까지 (창 위쪽 끝)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

  function lineFor(id, set) {
    const pool = LINE_SETS[set].flatMap((act) => lines[act]?.[id] ?? [])
    return pool.length ? pick(pool) : null
  }

  // ---- 캐릭터 ----
  const pets = new Map()

  function makePet(c) {
    const el = document.createElement('div')
    el.className = 'pet'
    const img = document.createElement('img')
    img.alt = c.name
    img.draggable = false
    el.append(img)
    floor.append(el)
    const pet = { id: c.id, name: c.name, el, img, x: rand(0, maxX()), y: 0, vy: 0,
      state: 'stand', until: 0, target: 0, frame: 0, frameAt: 0, flip: false, bubble: null, emote: null }
    startState(pet, pick(['stand', 'walk', 'sit']))
    return pet
  }

  function poke(pet) {
    showEmote(pet, 'heart', 2200)
    if (pet.state === 'lie') startState(pet, 'stand') // 자다가 깸
    say(pet, lineFor(pet.id, 'click'), true)
  }

  // 화면 좌표가 어느 캐릭터의 색칠된 픽셀 위인지 (위에 그려진 캐릭터 먼저)
  function petAt(cx, cy) {
    for (const pet of [...pets.values()].reverse()) {
      const r = pet.img.getBoundingClientRect()
      if (cx < r.left || cx >= r.right || cy < r.top || cy >= r.bottom) continue
      let x = Math.floor((cx - r.left) * W / r.width)
      const y = Math.floor((cy - r.top) * H / r.height)
      if (pet.el.classList.contains('flip')) x = W - 1 - x
      const m = masks[`${pet.id}/${pet.pose}`]
      if (m && m[y * W + x]) return pet
    }
    return null
  }
  // 캐릭터를 누른 것만 가로채고(클릭·드래그), 나머지는 페이지로 그대로 보낸다
  let drag = null // { pet, sx, sy, ox, oy, moved }
  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation() }
  window.addEventListener('pointerdown', (e) => {
    if (!pets.size || host.style.display === 'none' || e.button !== 0) return
    const pet = petAt(e.clientX, e.clientY)
    if (!pet) return
    swallow(e)
    const r = pet.img.getBoundingClientRect()
    drag = { pet, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false }
  }, true)
  window.addEventListener('pointermove', (e) => {
    if (!drag) return
    swallow(e)
    const { pet } = drag
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < DRAG_START) return
    if (!drag.moved) { drag.moved = true; hold(pet) }
    pet.x = clamp(e.clientX - drag.ox, 0, maxX())
    pet.y = clamp(floorHeight() - (e.clientY - drag.oy) - H, 0, maxY())
    draw(pet)
  }, true)
  function endDrag(e) {
    if (!drag) return
    if (e) swallow(e)
    const { pet, moved } = drag
    drag = null
    if (moved) drop(pet)
    else poke(pet)
  }
  window.addEventListener('pointerup', endDrag, true)
  window.addEventListener('pointercancel', () => endDrag(), true)
  window.addEventListener('blur', () => endDrag())
  // 캐릭터 위에서 생기는 나머지 마우스 이벤트도 페이지로 안 가게
  for (const type of ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu']) {
    window.addEventListener(type, (e) => {
      if (!pets.size || host.style.display === 'none') return
      if (petAt(e.clientX, e.clientY)) swallow(e)
    }, true)
  }

  function hold(pet) {
    pet.state = 'held'
    pet.vy = 0
    pet.el.style.zIndex = '1' // 든 캐릭터는 맨 앞에
    document.documentElement.style.cursor = 'grabbing'
    pet.el.classList.add('held')
    pet.bubble?.remove(); pet.bubble = null
    if (pet.emote) { pet.emote.remove(); pet.emote = null }
  }
  function drop(pet) {
    pet.el.classList.remove('held')
    document.documentElement.style.cursor = ''
    pet.state = 'fall'
    pet.vy = 0
  }
  function land(pet) {
    pet.y = 0
    pet.vy = 0
    // 높은 데서 떨어졌으면 잠깐 주저앉았다 일어남
    if (pet.fellFrom > 160) { pet.state = 'sit'; pet.until = performance.now() + rand(1500, 2500) }
    else startState(pet, 'stand')
  }

  // 커서: 캐릭터 위에서만 손가락
  let hoverPet = null
  window.addEventListener('mousemove', (e) => {
    if (!pets.size || drag) return
    const pet = petAt(e.clientX, e.clientY)
    if (!!pet === !!hoverPet) { hoverPet = pet; return }
    hoverPet = pet
    document.documentElement.style.cursor = pet ? 'grab' : ''
  }, { passive: true })

  function removePet(pet) { pet.el.remove(); pets.delete(pet.id) }

  function showEmote(pet, kind, ms) {
    pet.emote?.remove()
    const c = emoteCanvas(kind)
    pet.el.append(c)
    pet.emote = c
    if (ms) setTimeout(() => { if (pet.emote === c) { c.remove(); pet.emote = null } }, ms)
  }

  function say(pet, text, force = false) {
    const now = performance.now()
    if (!text || !settings.bubbles || (!force && now - lastLineAt < LINE_GAP)) return
    lastLineAt = now
    pet.bubble?.remove()
    const b = document.createElement('div')
    b.className = 'bubble'
    b.textContent = text
    pet.el.append(b)
    pet.bubble = b
    // 창 끝에서 말풍선이 잘리지 않게 안쪽으로 밀기
    const r = b.getBoundingClientRect()
    const fw = floorWidth()
    const dx = r.left < 4 ? 4 - r.left : r.right > fw - 4 ? fw - 4 - r.right : 0
    if (dx) b.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`
    setTimeout(() => { if (pet.bubble === b) { b.remove(); pet.bubble = null } }, 4500)
  }

  // 다음 행동 고르기: 걷기가 제일 많고, 가끔 앉거나 존다
  const NEXT = [['walk', 45], ['stand', 28], ['sit', 17], ['lie', 10]]
  function nextState() {
    let r = Math.random() * 100
    for (const [s, w] of NEXT) { if ((r -= w) < 0) return s }
    return 'stand'
  }

  function startState(pet, state) {
    const now = performance.now()
    pet.el.style.zIndex = ''
    pet.state = state
    if (pet.emote && state !== 'lie') { pet.emote.remove(); pet.emote = null }
    if (state === 'walk') {
      const dist = rand(80, 360) * (Math.random() < 0.5 ? -1 : 1)
      pet.target = clamp(pet.x + dist, 0, maxX())
      pet.until = Infinity
    } else if (state === 'stand') pet.until = now + rand(3000, 9000)
    else if (state === 'sit') pet.until = now + rand(8000, 22000)
    else if (state === 'lie') { pet.until = now + rand(20000, 50000); showEmote(pet, 'zzz') }
    if (state !== 'walk' && Math.random() < 0.3) say(pet, lineFor(pet.id, state))
  }

  function step(pet, now, dt) {
    if (pet.state === 'held') return
    if (pet.state === 'fall') {
      if (pet.vy === 0) pet.fellFrom = pet.y
      pet.vy += GRAVITY * dt
      pet.y -= pet.vy * dt
      if (pet.y <= 0) land(pet)
    } else if (pet.state === 'walk') {
      const d = pet.target - pet.x
      const move = WALK_SPEED * dt
      if (Math.abs(d) <= move) { pet.x = pet.target; const s = nextState(); startState(pet, s === 'walk' ? 'stand' : s) }
      else {
        pet.x += Math.sign(d) * move
        pet.flip = d < 0 // 걷기 그림은 오른쪽(동쪽)을 봄
      }
      if (now - pet.frameAt > FRAME_MS) { pet.frame ^= 1; pet.frameAt = now }
    } else if (now >= pet.until) startState(pet, nextState())
    draw(pet)
  }

  function draw(pet) {
    const pose = pet.state === 'walk' ? (pet.frame ? 'walk2' : 'walk1')
      : pet.state === 'held' || pet.state === 'fall' ? 'stand' : pet.state
    pet.pose = pose
    const s = src[`${pet.id}/${pose}`]
    if (pet.img.getAttribute('src') !== s) pet.img.src = s
    // 앞을 보는 그림(서기·앉기)은 뒤집지 않음
    pet.el.classList.toggle('flip', pet.flip && (pet.state === 'walk' || pet.state === 'lie'))
    pet.el.style.transform = `translate(${Math.round(pet.x)}px, ${-Math.round(pet.y)}px)`
  }

  // ---- 설정 반영 ----
  let settings = P.defaults()
  let tabOn = false // 이 탭에서 켰는지 (팝업·단축키)
  function apply() {
    floor.style.opacity = String(settings.opacity / 100)
    if (!settings.bubbles) for (const pet of pets.values()) { pet.bubble?.remove(); pet.bubble = null }
    const want = settings.allTabs || tabOn ? P.CHARS.filter((c) => settings.chars[c.id]) : []
    for (const pet of [...pets.values()]) if (!want.some((c) => c.id === pet.id)) removePet(pet)
    for (const c of want) if (!pets.has(c.id)) pets.set(c.id, makePet(c))
    if (pets.size && !host.isConnected) document.documentElement.append(host)
    if (!pets.size) host.remove()
  }
  chrome.storage.local.get(P.KEY).then((got) => { settings = P.normalize(got[P.KEY]); apply() })
  chrome.runtime.sendMessage({ type: 'get-tab' }).then((r) => { tabOn = !!r?.on; apply() }).catch(() => {})
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === 'tab') { tabOn = !!msg.on; apply() }
  })
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch[P.KEY]) { settings = P.normalize(ch[P.KEY].newValue); apply() }
  })

  // ---- 돌리기 ----
  // 평소엔 초당 10번, 들고 있거나 떨어지는 중엔 매 프레임 (부드럽게)
  let last = performance.now()
  function loop(now) {
    requestAnimationFrame(loop)
    if (document.hidden || !pets.size) { last = now; return }
    const busy = drag || [...pets.values()].some((p) => p.state === 'fall')
    if (!busy && now - last < TICK) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    host.style.display = document.fullscreenElement ? 'none' : '' // 전체화면 동영상에서는 숨김
    for (const pet of pets.values()) {
      // 창 크기가 바뀌어도 캐릭터가 창 밖으로 나가지 않게
      pet.x = clamp(pet.x, 0, maxX())
      pet.y = clamp(pet.y, 0, maxY())
      if (pet.state === 'walk') pet.target = clamp(pet.target, 0, maxX())
      step(pet, now, dt)
    }
  }
  requestAnimationFrame(loop)
})()
