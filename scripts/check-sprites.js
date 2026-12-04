import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const ROOT = path.resolve('public/sprites')
const CHARACTERS = ['khice', 'tei', 'momo', 'thancred']
const POSES = ['stand', 'walk1', 'walk2', 'sit', 'lie']
const EXPECTED = { width: 64, height: 96 }
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

function decodePng(file) {
  const buffer = fs.readFileSync(file)
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error('PNG signature가 올바르지 않음')

  let offset = 8
  let width, height, bitDepth, colorType, interlace
  const idat = []

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    offset += 12 + length

    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      bitDepth = data[8]
      colorType = data[9]
      interlace = data[12]
    } else if (type === 'IDAT') {
      idat.push(data)
    } else if (type === 'IEND') {
      break
    }
  }

  if (bitDepth !== 8 || colorType !== 6 || interlace !== 0) {
    throw new Error(`지원하지 않는 PNG 형식 (bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace})`)
  }

  const channels = 4
  const stride = width * channels
  const raw = zlib.inflateSync(Buffer.concat(idat))
  if (raw.length !== height * (stride + 1)) throw new Error('PNG 픽셀 데이터 길이가 올바르지 않음')

  const pixels = Buffer.alloc(height * stride)
  let src = 0

  for (let y = 0; y < height; y++) {
    const filter = raw[src++]
    const rowStart = y * stride

    for (let x = 0; x < stride; x++) {
      const value = raw[src++]
      const left = x >= channels ? pixels[rowStart + x - channels] : 0
      const up = y > 0 ? pixels[rowStart - stride + x] : 0
      const upperLeft = y > 0 && x >= channels ? pixels[rowStart - stride + x - channels] : 0
      let predictor = 0

      if (filter === 1) predictor = left
      else if (filter === 2) predictor = up
      else if (filter === 3) predictor = Math.floor((left + up) / 2)
      else if (filter === 4) {
        const p = left + up - upperLeft
        const pa = Math.abs(p - left)
        const pb = Math.abs(p - up)
        const pc = Math.abs(p - upperLeft)
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upperLeft
      } else if (filter !== 0) throw new Error(`알 수 없는 PNG 필터: ${filter}`)

      pixels[rowStart + x] = (value + predictor) & 0xff
    }
  }

  let minX = width, minY = height, maxX = -1, maxY = -1
  let semiTransparent = 0
  const colors = new Set()

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels
      const alpha = pixels[i + 3]
      if (alpha > 0) {
        minX = Math.min(minX, x)
        minY = Math.min(minY, y)
        maxX = Math.max(maxX, x)
        maxY = Math.max(maxY, y)
        colors.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]},${alpha}`)
      }
      if (alpha > 0 && alpha < 255) semiTransparent++
    }
  }

  return {
    width, height,
    bbox: maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
    colors: colors.size,
    semiTransparent,
  }
}

let failures = 0
console.log('캐릭터  포즈    크기       실제 그림 영역       색상  반투명  결과')

for (const character of CHARACTERS) {
  for (const pose of POSES) {
    const relative = `${character}/${pose}.png`
    const file = path.join(ROOT, character, `${pose}.png`)

    if (!fs.existsSync(file)) {
      console.log(`${character.padEnd(8)} ${pose.padEnd(7)} 파일 없음`)
      failures++
      continue
    }

    try {
      const info = decodePng(file)
      const errors = []
      if (info.width !== EXPECTED.width || info.height !== EXPECTED.height) errors.push('캔버스 크기 불일치')
      if (!info.bbox) errors.push('투명 이미지')
      else {
        const centerX = info.bbox.x + info.bbox.w / 2
        if (Math.abs(centerX - EXPECTED.width / 2) > 2) errors.push('가로 중심 정렬 확인 필요')
        if (info.bbox.y + info.bbox.h !== EXPECTED.height) errors.push('발 기준선 확인 필요')
      }
      if (info.semiTransparent > 0) errors.push('반투명 픽셀 있음')

      const bbox = info.bbox ? `${info.bbox.w}×${info.bbox.h} @ ${info.bbox.x},${info.bbox.y}` : '-'
      const result = errors.length ? `확인 필요: ${errors.join(', ')}` : '정상'
      console.log(`${character.padEnd(8)} ${pose.padEnd(7)} ${String(info.width + '×' + info.height).padEnd(10)} ${bbox.padEnd(20)} ${String(info.colors).padStart(4)} ${String(info.semiTransparent).padStart(7)}  ${result}`)
      if (errors.length) failures++
    } catch (error) {
      console.log(`${character.padEnd(8)} ${pose.padEnd(7)} 오류: ${error.message}`)
      failures++
    }
  }
}

console.log(`\n검사: ${CHARACTERS.length * POSES.length}개 / 문제: ${failures}개`)
if (failures) process.exitCode = 1
