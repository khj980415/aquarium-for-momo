import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixJosa, fillTokens } from '../src/engine/lines.js'

test('조사 자동 교정', () => {
  assert.equal(fixJosa('키체이(가) 웃는다'), '키체가 웃는다')
  assert.equal(fixJosa('산크레드이(가) 웃는다'), '산크레드가 웃는다')
  assert.equal(fixJosa('책을(를) 편다'), '책을 편다')
  assert.equal(fixJosa('테이을(를) 본다'), '테이를 본다')
  assert.equal(fixJosa('린은(는) 잘 지낸다'), '린은 잘 지낸다')
  assert.equal(fixJosa('키체와(과) 테이'), '키체와 테이')
  assert.equal(fixJosa('창문와(과) 문'), '창문과 문')
  assert.equal(fixJosa('부엌(으)로'), '부엌으로')
  assert.equal(fixJosa('홀(으)로'), '홀로')
  assert.equal(fixJosa('키체(으)로'), '키체로')
  assert.equal(fixJosa('"창문"이(가) 없다'), '"창문"이 없다')
  assert.equal(fixJosa("'몸 풀기'에 꽂혔다, '책'을(를)"), "'몸 풀기'에 꽂혔다, '책'을")
})

test('토큰 치환 후 조사 교정', () => {
  assert.equal(fillTokens('{name}이(가) {target}을(를) 부른다', { name: '산크레드', target: '테이' }), '산크레드가 테이를 부른다')
  assert.equal(fillTokens('{item}을(를) 가져왔다', { item: '빵' }), '빵을 가져왔다')
})
