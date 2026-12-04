'use client'

// ✏️ 정기 개선 2026-12-04 10:36: 새 파일 — 옆으로 미는 칩 줄에서 고른 칩이 화면 밖에 숨지 않게
import { useEffect, useRef } from 'react'

/**
 * 옆으로 미는 칩 줄(.fade-x) 안에 넣으면: 고른 칩이 줄 밖이나 흐린 끝에 걸려 있을 때 또렷한 곳까지 그 줄만 옆으로 밀어 줌
 * (예: 360px 휴대폰에서 '알림 꺼짐'·'성실한 순'을 고르고 다시 열면 고른 칩이 오른쪽 밖에 숨어 무엇을 골랐는지 안 보였음)
 * 처음 열 때는 바로 (움직임 없이) · 그다음 다른 칩을 고르면 부드럽게 (0.2~0.3초쯤) · 움직임 줄이기면 바로
 * 페이지 위아래는 그대로 (scrollIntoView 대신 그 줄의 scrollTo) · 이미 잘 보이면 아무것도 안 함
 * 화면에는 아무것도 그리지 않음 (숨은 빈 칸 하나 · display:none이라 칩 사이 간격에 안 끼움)
 */
export default function ChipInView({ active, selector = '[aria-current]' }: { active: string; selector?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const first = useRef(true)
  useEffect(() => {
    const row = ref.current?.parentElement
    const initial = first.current
    first.current = false
    if (!row || row.scrollWidth <= row.clientWidth + 1) return
    const chip = row.querySelector<HTMLElement>(selector)
    if (!chip) return
    const r = row.getBoundingClientRect()
    const c = chip.getBoundingClientRect()
    // 끝 흐림(.fade-x: 왼쪽 20px · 오른쪽 28px)보다 조금 안쪽까지
    const edge = 28
    let dx = 0
    if (c.left < r.left + edge) dx = c.left - r.left - edge
    else if (c.right > r.right - edge) dx = c.right - r.right + edge
    if (Math.abs(dx) < 2) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollTo({ left: row.scrollLeft + dx, behavior: initial || reduce ? 'auto' : 'smooth' })
  }, [active, selector])
  return <span ref={ref} hidden data-chip-in-view />
}
