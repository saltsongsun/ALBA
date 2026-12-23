'use client'

/**
 * ✏️ 정기 개선 2026-12-23 16:35 (새로 만든 파일 · 예전: 없음)
 * 전화·문자 버튼 옆에 보이는 번호: 누르면 번호가 복사되고 '✓ 번호를 복사했어요'가 잠깐 뜸
 * - 현장에서 단체방·이체 메모·다른 앱에 번호를 붙여 넣을 때 길게 눌러 고르지 않아도 되게
 * - 글자 모양·크기는 예전 번호와 같음 (카드·표 칸 크기 그대로) · 복사한 뒤 1.6초 동안 번호가 초록으로
 * - 알림은 화면 위쪽 가운데 (메시지 '복사'와 같은 모양) · 0.2초 톡 · 움직임 줄이기면 톡 없이 글자만
 * - 이미 화면에 보이는 번호만 복사 (가려 둔 번호·다른 정보는 다루지 않음)
 * ✏️ 정기 개선 2026-12-23 20:35: size(글자 크기 칸) 넣을 수 있게 — 근무자 공고 화면 '담당자' 줄처럼 둘레 글자 크기를 그대로 따를 곳은 size=""
 *   예전: 글자 크기 'text-sm' 고정 (넘기지 않으면 예전과 똑같이 text-sm)
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// ✏️ 정기 개선 2026-12-23 20:35: size 추가 (예전: { digits, text }만)
export default function CopyPhone({ digits, text, size = 'text-sm' }: { digits: string; text: string; size?: string }) {
  const [done, setDone] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(digits)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = digits
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setDone(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setDone(false), 1600)
  }
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        title="눌러서 번호 복사"
        aria-label={`${text} 번호 복사`}
        data-copy-phone={done ? 'done' : ''}
        className={`cursor-pointer rounded ${size} whitespace-nowrap tabular-nums transition-colors duration-200 select-text outline-none focus-visible:ring-2 focus-visible:ring-brand-300 motion-reduce:transition-none ${done ? 'text-emerald-700' : 'text-sub'}`}
        onClick={(e) => {
          // 카드 전체가 눌리는 곳 안에 있어도 복사만 (다른 화면으로 넘어가지 않게)
          e.preventDefault()
          e.stopPropagation()
          void copy()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            void copy()
          }
        }}
      >
        {text}
      </span>
      {done &&
        createPortal(
          <p
            role="status"
            data-copy-phone-toast
            className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-50 mx-auto w-fit max-w-[88vw] animate-pop rounded-full bg-ink/90 px-4 py-2 text-sm font-semibold text-white shadow-lg [animation-duration:200ms] motion-reduce:animate-none"
          >
            ✓ 번호를 복사했어요
          </p>,
          document.body,
        )}
    </>
  )
}
