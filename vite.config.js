import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { execSync } from 'node:child_process'

// 화면 구석에 "마지막 업데이트" 를 띄우기 위한 빌드 정보.
// 배포는 커밋이 올라올 때마다 일어나므로 최신 커밋 시각을 쓰고, git 이 없으면 빌드 시각으로 대신한다.
function buildInfo() {
  let iso = null
  let hash = ''
  try {
    const out = execSync('git log -1 --format=%cI%n%h', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split('\n')
    iso = out[0]
    hash = out[1] ?? ''
  } catch { /* git 없음 */ }
  const when = new Date(iso ?? Date.now())
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(when).map((x) => [x.type, x.value]))
  return { label: `${p.year}.${p.month}.${p.day} ${p.hour}:${p.minute}`, iso: when.toISOString(), hash }
}

export default defineConfig({
  base: './',
  plugins: [vue()],
  define: { __BUILD_INFO__: JSON.stringify(buildInfo()) },
  build: { outDir: 'dist', assetsDir: 'assets' },
})
