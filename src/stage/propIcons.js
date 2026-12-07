// 브라우저용: 선물 그림을 넣어 활동 아이콘 함수를 만든다
import gifts from '../../data/gifts.json'
import { makePropRuns } from './props.js'

export const propRuns = makePropRuns(gifts.items)
