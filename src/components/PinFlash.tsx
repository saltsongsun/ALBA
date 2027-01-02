'use client'

// ✏️ 정기 개선 2027-01-02 10:35 새 파일: '내 근무' 카드의 '📌 단체방 공지' 줄을 눌러 들어오면 방 위 고정 공지가 한 번 반짝임
//   (?pin=1 일 때만 · 공지 카드는 화면 위에 붙어 있어 스크롤하지 않음 — 방은 처음에 맨 아래로 내려가므로 스크롤을 건드리면 서로 다툼)
// · 0.3초 뒤 둘레가 0.3초 한 번 퍼짐 ([data-filled] 반짝임 그대로) · 움직임 줄이기면 없음
import { useEffect } from 'react'

export default function PinFlash() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = document.querySelector<HTMLElement>('[data-room-pinned]')
    if (!el) return
    const t = window.setTimeout(() => {
      el.setAttribute('data-filled', '')
      // 떼는 건 따로 (정리 함수가 먼저 돌아도 꼭 지워지게 — LandOn과 같은 방식)
      window.setTimeout(() => el.removeAttribute('data-filled'), 600)
    }, 300)
    return () => clearTimeout(t)
  }, [])
  return null
}
