'use client'

import { useEffect, useRef, useState } from 'react' // ✏️ 정기 개선 2026-12-20 21:35: useRef 추가 (예전: useEffect, useState)
import { haptic } from './ui'

// ✏️ 정기 개선 2026-12-20 21:35 (새로 추가): 맨 위로 버튼이 바로 밑의 버튼·입력칸을 가리는지 봄
//   360px에서 화면 아래 '지원하기'·'저장' 같은 큰 버튼 오른쪽 끝을 이 동그란 버튼이 덮어 누르기 어려웠음
//   → 가운데와 네 귀퉁이 아래를 보고, 버튼·링크·입력칸(높이 80px 이하 · 공고 카드처럼 큰 링크는 뺌)이 1/4 넘게 깔려 있으면 비켜 줌
const CONTROL = 'button, a[href], input, select, textarea, summary, [role="button"]'
function coversControl(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect()
  if (!r.width) return false
  const area = r.width * r.height
  const pts: [number, number][] = [
    [r.left + r.width / 2, r.top + r.height / 2],
    [r.left + 6, r.top + 6],
    [r.right - 6, r.top + 6],
    [r.left + 6, r.bottom - 6],
    [r.right - 6, r.bottom - 6],
  ]
  for (const [x, y] of pts) {
    // 비켜 있을 땐 이 버튼이 누를 수 없게(pointer-events 없음) 돼 목록에 안 나옴 → 자기 자신만 건너뜀
    const under = document.elementsFromPoint(x, y).find((u) => u !== el && !el.contains(u))
    const hit = under?.closest<HTMLElement>(CONTROL)
    if (!hit || hit.closest('[data-scroll-top]')) continue
    const h = hit.getBoundingClientRect()
    const field = hit.matches('input, select, textarea')
    if (!field && h.height > 80) continue
    const ow = Math.max(0, Math.min(r.right, h.right) - Math.max(r.left, h.left))
    const oh = Math.max(0, Math.min(r.bottom, h.bottom) - Math.max(r.top, h.top))
    if (ow * oh >= area / 4) return true
  }
  return false
}

/** 긴 화면을 한참 내려가면 오른쪽 아래에 '맨 위로' 버튼 (아래 탭 위) */
export default function ScrollTop() {
  const [show, setShow] = useState(false)
  // ✏️ 정기 개선 2026-12-20 21:35 (새로 추가): 밑의 버튼·입력칸을 가리면 잠깐 비켜 줌 (아래로 살짝 내려가며 흐려짐 0.2초 · 움직임 줄이기면 바로)
  const [aside, setAside] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  // ✏️ 정기 개선 2026-12-20 21:35 (새로 추가): 보일 때만 — 내릴 때(한 프레임에 한 번)·화면 크기 바뀔 때·1초마다(펼침·입력으로 아래가 바뀔 때) 다시 봄
  useEffect(() => {
    if (!show) {
      setAside(false)
      return
    }
    let frame = 0
    const check = () => {
      frame = 0
      if (ref.current) setAside(coversControl(ref.current))
    }
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    soon()
    const tick = window.setInterval(soon, 1000)
    window.addEventListener('scroll', soon, { passive: true })
    window.addEventListener('resize', soon)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.clearInterval(tick)
      window.removeEventListener('scroll', soon)
      window.removeEventListener('resize', soon)
    }
  }, [show])
  if (!show) return null
  return (
    <button
      ref={ref /* ✏️ 정기 개선 2026-12-20 21:35 */}
      type="button"
      aria-label="맨 위로"
      data-scroll-top
      data-scroll-aside={aside ? '' : undefined /* ✏️ 정기 개선 2026-12-20 21:35: 밑의 버튼을 가려 비켜 있음 */}
      aria-hidden={aside || undefined /* ✏️ 정기 개선 2026-12-20 21:35 */}
      tabIndex={aside ? -1 : undefined /* ✏️ 정기 개선 2026-12-20 21:35 */}
      data-vv="pin"
      onClick={() => {
        haptic(8)
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
      }}
      // ✏️ 정기 개선 2026-12-20 21:35: 끝에 비켜 줄 때 모양 추가 (흐려짐 + 아래로 8px + 작아짐, 누를 수 없음 · 0.2초 · 움직임 줄이기면 바로)
      //   예전: '... transition active:scale-90 sm:bottom-6' 까지 (비켜 주기 없음)
      className={`no-print fixed right-4 bottom-[calc(var(--tabbar-space)+12px)] z-30 grid size-11 animate-pop place-items-center glass rounded-full text-sub transition active:scale-90 sm:bottom-6 duration-200 motion-reduce:transition-none ${
        aside ? 'pointer-events-none translate-y-2 scale-75 opacity-0' : ''
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  )
}
