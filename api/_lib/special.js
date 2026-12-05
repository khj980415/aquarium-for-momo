// 특별한 순간 AI 대사 (Gemini) — 요청 검사 · 프롬프트 만들기 · 응답 꺼내기. 네트워크를 모르는 순수 함수만 둔다 (테스트용).
//
// 게임은 "누가·무슨 일·분위기" 만 보낸다. 문장(프롬프트)은 여기서 데이터 파일로 만든다.
// 그래서 이 주소를 아무나 불러도 이 집 캐릭터 대사 말고는 만들 수 없다.

// Google Gemini API 무료 등급. Flash-Lite 는 무료로 하루 500번 (Flash 는 20번). GEMINI_MODEL 환경 변수로 바꿀 수 있다
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
export const MAX_TURNS = 4
export const MAX_CHARS = 60

const EPISODE_TEXT = {
  fight: '둘이 투닥거린 일',
  great: '둘이 아주 즐겁게 보낸 일',
  gift: '선물을 주고받은 일',
  refused: '한쪽이 제안을 거절한 일',
  fall: '키체가 자다가 침대에서 떨어진 일 (쿵 소리를 다 들었다)',
  event: '집에 있었던 사건',
  outing: '말하는 사람이 밖에 다녀온 일',
  made: '말하는 사람이 옷을 다 지은 일',
  letter: '말하는 사람이 편지를 쓴 일',
}

// 짧은 한글 라벨만 받는다 (시간대·날씨·관계·기분)
const LABEL = /^[가-힣 ]{1,10}$/
const ID = /^[a-z][a-z0-9_]{0,40}$/

/** 요청을 검사하고 데이터에서 찾아 붙인다. 이상하면 { error } */
export function readRequest(body, data) {
  if (!body || typeof body !== 'object') return { error: '본문이 없습니다' }
  const chars = Object.fromEntries(data.characters.characters.map((c) => [c.id, c]))
  const convs = data.conversations.conversations ?? data.conversations
  const { conv: convId, a, b } = body
  if (!chars[a] || !chars[b] || a === b) return { error: '캐릭터가 이상합니다' }
  const conv = typeof convId === 'string' ? convs.find((c) => c.id === convId) : null
  if (!conv) return { error: '없는 대화입니다' }
  const ep = body.episode && typeof body.episode === 'object' ? body.episode : null
  if (ep && !EPISODE_TEXT[ep.kind]) return { error: '일화 종류가 이상합니다' }
  const label = (v) => (typeof v === 'string' && LABEL.test(v) ? v : null)
  // 선물 일화면 고른 물건(gift)을 먼저 본다
  const pickId = (v) => (typeof v === 'string' && ID.test(v) ? v : null)
  const item = ep ? pickId(ep.gift) ?? pickId(ep.item) : null
  return {
    conv,
    a: chars[a],
    b: chars[b],
    episode: ep ? { kind: ep.kind, label: itemLabel(data, item) } : null,
    slot: label(body.slot),
    weather: label(body.weather),
    relation: label(body.relation),
    mood: { a: label(body.mood?.a), b: label(body.mood?.b) },
  }
}

/** 일화의 물건/행동/사건 id → 화면에 쓰는 이름 */
function itemLabel(data, id) {
  if (!id) return null
  const pools = [data.gifts?.items, data.interactions?.interactions ?? data.interactions, data.actions?.actions ?? data.actions, data.events?.events ?? data.events]
  for (const pool of pools) {
    const hit = Array.isArray(pool) ? pool.find((x) => x.id === id) : null
    if (hit) return hit.label ?? hit.name ?? null
  }
  return null
}

/** 그 대화에 이미 써 둔 대사 (말투 예시). {nickname} 같은 토큰은 풀어서 보여 준다 */
function exampleLines(lines, conv, a, b) {
  const out = []
  conv.turns.forEach((who, i) => {
    const sp = who === 'a' ? a : b
    const to = who === 'a' ? b : a
    const row = lines[`conv_${conv.id}_${i + 1}`] ?? {}
    const texts = row[`${sp.id}>${to.id}`] ?? row[sp.id] ?? row.default ?? []
    if (texts.length) out.push(`${sp.short}: ${texts.map((t) => fill(t, sp, to)).join(' / ')}`)
  })
  return out
}

function fill(text, sp, to) {
  const nick = sp.nicknames?.[to.id]?.[0] ?? to.short
  return text.replaceAll('{name}', sp.short).replaceAll('{target}', to.short).replaceAll('{nickname}', nick).replaceAll('{item}', '그거')
}

function relationLine(data, from, to) {
  const r = (data.characters.relations ?? []).find((x) => x.from === from.id && x.to === to.id)
  return r?.label ? `${from.short} → ${to.short}: ${r.label}` : null
}

/** → { system, user } */
export function buildPrompt(req, data, voices) {
  const { a, b } = req
  const profile = (c) => {
    const v = voices.characters[c.id] ?? {}
    return `## ${c.short}\n${v.who ?? c.name}\n말투: ${v.voice ?? '자연스럽게'}`
  }
  const system = [
    '너는 작은 관찰형 게임의 대사 작가다. 두 캐릭터가 방금 떠올린 일을 두고 짧게 주고받는 대화를 한국어로 쓴다.',
    `# 세계\n${voices.world}`,
    `# 캐릭터\n${profile(a)}\n\n${profile(b)}`,
    ['# 규칙',
      `- 2~${MAX_TURNS}턴. 첫 턴은 a(${a.short})가 말한다. 그다음은 번갈아 가며.`,
      `- 한 턴은 말풍선 하나: ${MAX_CHARS}자 이내의 한두 문장.`,
      '- 말 대신 행동이면 문장 전체를 괄호로 감싼다. 예: (고개를 끄덕인다)',
      '- 이름표나 따옴표, 서술은 붙이지 않는다. 대사만.',
      '- 캐릭터 말투를 꼭 지킨다. 아래 예시 대사와 결이 같되 그대로 베끼지 않는다.',
      '- 잔잔하고 다정한 일상 분위기. 새로운 큰 사건이나 설정을 지어내지 않는다.',
      '- 답은 JSON 하나만: {"turns":[{"speaker":"a","text":"…"},{"speaker":"b","text":"…"}]}',
    ].join('\n'),
  ].join('\n\n')

  const ep = req.episode
  const facts = [
    ep && `떠올린 일: ${EPISODE_TEXT[ep.kind]}${ep.label ? ` — "${ep.label}"` : ''}`,
    req.slot && `시간대: ${req.slot}`,
    req.weather && `날씨: ${req.weather}`,
    relationLine(data, a, b) ?? (req.relation && `${a.short} → ${b.short}: ${req.relation}`),
    relationLine(data, b, a),
    req.mood.a && `${a.short} 기분: ${req.mood.a}`,
    req.mood.b && `${b.short} 기분: ${req.mood.b}`,
  ].filter(Boolean)
  const examples = exampleLines(data.lines, req.conv, a, b)
  const user = [
    `a = ${a.short}, b = ${b.short}`,
    facts.join('\n'),
    examples.length ? `# 이 상황에 써 둔 예시 대사 (같은 결로, 다르게)\n${examples.join('\n')}` : '',
    '이번 대화를 새로 써 줘.',
  ].filter(Boolean).join('\n\n')
  return { system, user }
}

/** Gemini 구조화 출력 스키마 (OpenAPI 형식) */
export const TURNS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    turns: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { speaker: { type: 'STRING', enum: ['a', 'b'] }, text: { type: 'STRING' } },
        required: ['speaker', 'text'],
      },
    },
  },
  required: ['turns'],
}

/** generateContent 요청 → { url, init }. 키는 헤더로만 보낸다 */
export function geminiRequest({ system, user }, { key, model = DEFAULT_MODEL }) {
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: TURNS_SCHEMA, maxOutputTokens: 600, temperature: 1 },
      }),
    },
  }
}

/** Gemini 응답 JSON → [{ speaker, text }] | null. 차단·잘림·모양이 틀리면 null */
export function readGemini(res) {
  const cand = res?.candidates?.[0]
  if (!cand || cand.finishReason !== 'STOP') return null
  return readTurnsText((cand.content?.parts ?? []).map((p) => p.text ?? '').join(''))
}

/** 모델이 쓴 JSON 글 → [{ speaker, text }] | null */
export function readTurnsText(text) {
  let parsed
  try { parsed = JSON.parse(String(text).trim().replace(/^```(?:json)?\s*|\s*```$/g, '')) } catch { return null }
  const turns = []
  for (const t of (parsed?.turns ?? []).slice(0, MAX_TURNS)) {
    if (t?.speaker !== 'a' && t?.speaker !== 'b') return null
    const s = String(t.text ?? '').replace(/^["'“”]+|["'“”]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_CHARS)
    if (!s) return null
    turns.push({ speaker: t.speaker, text: s })
  }
  if (turns.length < 2 || turns[0].speaker !== 'a') return null
  return turns
}

/** 하루 호출 상한 (서버 인스턴스 안에서만 센다. 무료 등급이라 Google 쪽 하루 한도를 넘으면 429 로 막힐 뿐 돈은 안 나간다) */
export function makeDailyCap(limit, now = () => Date.now()) {
  let day = null
  let used = 0
  return () => {
    const d = Math.floor(now() / 86400000)
    if (d !== day) { day = d; used = 0 }
    if (used >= limit) return false
    used += 1
    return true
  }
}
