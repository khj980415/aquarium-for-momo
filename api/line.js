// Vercel 서버리스 함수: POST /api/line — 특별한 순간 AI 대사 (Google Gemini API 무료 등급).
// 설정: Vercel 프로젝트 환경 변수 GEMINI_API_KEY (필수), GEMINI_MODEL (선택), LINE_DAILY_CAP (선택, 기본 200).
// 키가 없거나 실패하면 204 를 돌려주고, 게임은 정해 둔 대사로 간다. 자세한 건 docs/ai-lines.md.
// 데이터는 정적 import 로 읽어야 Vercel 이 함수에 같이 묶는다
import characters from '../data/characters.json' with { type: 'json' }
import conversations from '../data/conversations.json' with { type: 'json' }
import lines from '../data/lines.json' with { type: 'json' }
import interactions from '../data/interactions.json' with { type: 'json' }
import actions from '../data/actions.json' with { type: 'json' }
import events from '../data/events.json' with { type: 'json' }
import voices from '../data/voices.json' with { type: 'json' }
import gifts from '../data/gifts.json' with { type: 'json' }
import { DEFAULT_MODEL, readRequest, buildPrompt, geminiRequest, readGemini, makeDailyCap } from './_lib/special.js'

const data = { characters, conversations, lines, interactions, actions, events, gifts }
const allow = makeDailyCap(Number(process.env.LINE_DAILY_CAP ?? 200))
const TIMEOUT_MS = 8000

const json = (status, body) => new Response(body == null ? null : JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
})

export async function POST(request, { fetchImpl = fetch } = {}) {
  const key = process.env.GEMINI_API_KEY
  if (!key) return json(204)
  let body
  try { body = await request.json() } catch { return json(400, { error: 'JSON 이 아닙니다' }) }
  const req = readRequest(body, data)
  if (req.error) return json(400, { error: req.error })
  if (!allow()) return json(429, { error: '오늘 호출 상한에 닿았습니다' })

  const { url, init } = geminiRequest(buildPrompt(req, data, voices), { key, model: process.env.GEMINI_MODEL || DEFAULT_MODEL })
  try {
    const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) {
      const err = await res.text().catch(() => '')
      console.error('line: Gemini API 실패', res.status, err.slice(0, 300))
      return json(204)
    }
    const turns = readGemini(await res.json())
    return turns ? json(200, { turns }) : json(204)
  } catch (e) {
    console.error('line: Gemini API 호출 오류', e?.message ?? e)
    return json(204)
  }
}
