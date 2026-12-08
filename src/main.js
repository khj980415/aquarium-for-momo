import { createApp } from 'vue'
import App from './App.vue'
import './styles/main.scss'

createApp(App).mount('#app')

// 홈 화면 웹앱: 배포본에서만 서비스워커를 건다(개발 서버에선 캐시가 헷갈리게 하므로 제외).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {})
  })
}
