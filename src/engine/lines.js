// 대사 고르기 · 토큰 치환 · 한국어 조사 자동 교정.

const JOSA = {
  '이(가)': ['이', '가'],
  '을(를)': ['을', '를'],
  '은(는)': ['은', '는'],
  '와(과)': ['과', '와'],
  '아(야)': ['아', '야'],
}

// 받침 여부. 한글이 아니면 숫자·영문 읽기를 대충 따른다.
function jong(ch) {
  const code = ch.charCodeAt(0)
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28
  if (/[0-9]/.test(ch)) return [1, 8, 0, 0, 0, 0, 1, 8, 1, 0][Number(ch)] // 영,일,이,삼… 대략
  if (/[lmnrLMNR]/.test(ch)) return 8
  return 0
}

/** "키체이(가)" → "키체가", "산크레드(으)로" → "산크레드로" */
export function fixJosa(text) {
  // 따옴표·닫는 괄호는 건너뛰고 그 앞 글자의 받침을 본다
  return text
    .replace(/([^\s"'」』)\]])(["'」』)\]]*)(이\(가\)|을\(를\)|은\(는\)|와\(과\)|아\(야\))/g, (_, ch, q, josa) => {
      const [withJong, noJong] = JOSA[josa]
      return ch + q + (jong(ch) ? withJong : noJong)
    })
    .replace(/([^\s"'」』)\]])(["'」』)\]]*)\(으\)로/g, (_, ch, q) => {
      const j = jong(ch)
      return ch + q + (j === 0 || j === 8 ? '로' : '으로')
    })
}

export function fillTokens(text, tokens = {}) {
  const out = text.replace(/\{(name|target|item|nickname)\}/g, (m, k) => (tokens[k] != null ? tokens[k] : m))
  return fixJosa(out)
}

/**
 * 상황 키 → "말하는id>듣는id"(상대별 대사) → 캐릭터 id → default 순서로 찾아 하나 고른다.
 * 예: "tei>khice" 는 테이가 키체에게 할 때만 쓰는 대사 (키체에겐 반말, 다른 사람에겐 존댓말)
 */
export function pickLine(lines, rng, key, speakerId, tokens, toId) {
  const entry = lines?.[key]
  if (!entry) return null
  const arr = (toId && entry[`${speakerId}>${toId}`]) || entry[speakerId] || entry.default
  if (!arr || !arr.length) return null
  return fillTokens(rng.pick(arr), tokens)
}
