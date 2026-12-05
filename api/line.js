// Vercel 서버리스 함수: POST /api/line — 특별한 순간 AI 대사.
// 설정: Vercel 프로젝트 환경 변수 ANTHROPIC_API_KEY (필수), LINE_DAILY_CAP (선택, 기본 200).
// 키가 없거나 실패하면 204 를 돌려주고, 게임은 정해 둔 대사로 간다. 자세한 건 docs/ai-lines.md.
import Anthropic from '@anthropic-ai/sdk'
// 데이터는 정적 import 로 읽어야 Vercel 이 함수에 같이 묶는다
import characters from '../data/characters.json' with { type: 'json' }
import conversations from '../data/conversations.json' with { type: 'json' }
import lines from '../data/lines.json' with { type: 'json' }
import interactions from '../data/interactions.json' with { type: 'json' }
import actions from '../data/actions.json' with { type: 'json' }
import events from '../data/events.json' with { type: 'json' }
import voices from '../data/voices.json' with { type: 'json' }
import { MODEL, TURNS_SCHEMA, readRequest, buildPrompt, readTurns, makeDailyCap } from './_lib/special.js'

const data = { characters, conversations, lines, interactions, actions, events }
const allow = makeDailyCap(Number(process.env.LINE_DAILY_CAP ?? 200))
let client = null

const json = (status, body) => new Response(body == null ? null : JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
})

export async function POST(request) {
  if (!process.env.ANTHROPIC_API_KEY) return json(204)
  let body
  try { body = await request.json() } catch { return json(400, { error: 'JSON 이 아닙니다' }) }
  const req = readRequest(body, data)
  if (req.error) return json(400, { error: req.error })
  if (!allow()) return json(429, { error: '오늘 호출 상한에 닿았습니다' })

  const { system, user } = buildPrompt(req, data, voices)
  client ??= new Anthropic()
  try {
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 600,
      thinking: { type: 'disabled' }, // 짧은 대사라 생각할 필요 없음 (low 노력에서 허용)
      output_config: { effort: 'low', format: { type: 'json_schema', schema: TURNS_SCHEMA } },
      system,
      messages: [{ role: 'user', content: user }],
    })
    const turns = readTurns(message)
    if (!turns) return json(204)
    return json(200, { turns })
  } catch (e) {
    console.error('line: Claude API 실패', e?.status ?? '', e?.message ?? e)
    return json(204)
  }
}
