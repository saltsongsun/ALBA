// ✏️ 정기 개선 2026-12-31 14:35 새 파일
'use client'

import { useEffect, useRef, useState } from 'react'
import { photoTone, type PhotoTone } from '@/lib/photoTone'

/**
 * 얼굴 사진을 고른 뒤 밝기 안내 한 줄 (가입 · 내 정보 · 공고 사진 칸)
 * 너무 어둡거나 · 너무 밝거나 · 거의 한 가지 색(렌즈를 가림)이면 amber 줄 · 다시 찍어 괜찮아지면 '✓ 이번 사진은 잘 보여요' 3초
 * 휴대폰 안에서만 살펴봄 (서버로 보내는 것 없음) · 올리기·가입을 막지 않음
 */
const SAY: Record<Exclude<PhotoTone, 'ok'>, [string, string]> = {
  dark: ['사진이 어두워요', '밝은 곳에서 다시 찍어 주세요'],
  bright: ['사진이 너무 밝아요', '빛을 등지지 말고 다시 찍어 주세요'],
  flat: ['얼굴이 잘 안 보여요', '렌즈를 가리지 않았는지 보고 다시 찍어 주세요'],
}

export function PhotoToneHint({ data }: { data: string | null }) {
  const [tone, setTone] = useState<Exclude<PhotoTone, 'ok'> | 'fixed' | null>(null)
  const last = useRef<PhotoTone | null>(null)
  useEffect(() => {
    if (!data) {
      setTone(null)
      return
    }
    let live = true
    photoTone(data).then((t) => {
      if (!live) return
      const was = last.current
      last.current = t
      setTone(t === 'ok' ? (was && was !== 'ok' ? 'fixed' : null) : t)
    })
    return () => {
      live = false
    }
  }, [data])
  useEffect(() => {
    if (tone !== 'fixed') return
    const id = setTimeout(() => setTone(null), 3000)
    return () => clearTimeout(id)
  }, [tone])
  if (!tone) return null
  if (tone === 'fixed') {
    return (
      <p role="status" data-photo-tone="fixed" className="mt-2 animate-[pop_0.25s_var(--ease-spring)_both] text-[13px] font-semibold text-emerald-700 motion-reduce:animate-none">
        ✓ 이번 사진은 잘 보여요
      </p>
    )
  }
  const [head, tip] = SAY[tone]
  // 360px: 두 덩어리로 나눠 어색하게 꺾이지 않게 (제목 한 줄 · 도움말 한 줄)
  return (
    <p
      key={tone}
      role="status"
      data-photo-tone={tone}
      className="mt-2 animate-[pop_0.25s_var(--ease-spring)_both] rounded-xl bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-800 motion-reduce:animate-none"
    >
      <b className="inline-block whitespace-nowrap font-bold">{head}</b>
      <span className="text-amber-700/60"> · </span>
      <span className="inline-block">{tip}</span>
    </p>
  )
}
