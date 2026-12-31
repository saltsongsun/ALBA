// ✏️ 정기 개선 2026-12-31 14:35 새 파일
// 얼굴 사진 밝기 살펴보기 (휴대폰 안에서만 · 서버로 보내는 것 없음 · 올리기를 막지 않음)
// 이유: 어두운 곳이나 렌즈를 가린 채 찍은 사진이 그대로 올라가면 현장 담당자가 얼굴을 알아보기 어려움

export type PhotoTone = 'ok' | 'dark' | 'bright' | 'flat'

/** 32×32로 줄여서 평균 밝기(0~255)와 흩어진 정도를 봄 → 너무 어두움 · 너무 밝음 · 거의 한 가지 색 */
export function toneOf(pixels: Uint8ClampedArray): PhotoTone {
  let sum = 0
  let sq = 0
  let n = 0
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const y = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
    sum += y
    sq += y * y
    n++
  }
  if (!n) return 'ok'
  const mean = sum / n
  const sd = Math.sqrt(Math.max(0, sq / n - mean * mean))
  if (sd < 10) return 'flat'
  if (mean < 55) return 'dark'
  if (mean > 232) return 'bright'
  return 'ok'
}

/** 줄인 사진(data URL)을 읽어서 밝기 판단 · 읽지 못하면 'ok' (안내를 띄우지 않음) */
export async function photoTone(dataUrl: string): Promise<PhotoTone> {
  try {
    const img = new Image()
    img.src = dataUrl
    await img.decode()
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (!ctx) return 'ok'
    ctx.drawImage(img, 0, 0, 32, 32)
    return toneOf(ctx.getImageData(0, 0, 32, 32).data)
  } catch {
    return 'ok'
  }
}
