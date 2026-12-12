'use client'

import { useEffect } from 'react'

/**
 * 바로 가기(예: 문의 채팅 '서류 서명하러 가기' → /me#sign-docs)로 왔으면
 * 그 자리의 첫 버튼을 화면 가운데로 옮기고 둘레를 몇 번 번쩍여서 어디를 누를지 바로 보이게
 * (움직임 줄이기면 테두리만 — globals.css [data-flash])
 */
// ✏️ 정기 개선 2026-12-13 01:35: pick — 번쩍일 곳을 직접 고름 (예: 내 근무 '근무시간이 바뀌었어요' 카드는 첫 버튼이 '네, 계속할게요'라, 한쪽 답만 번쩍이지 않게 요청 칸 전체를 고름)
//   주지 않으면 예전과 같음 (그 자리의 첫 버튼) · 예전: HashFlash({ id }: { id: string })
export default function HashFlash({ id, pick }: { id: string; pick?: string }) {
  useEffect(() => {
    if (location.hash !== `#${id}`) return
    let off = 0
    const t = window.setTimeout(() => {
      const box = document.getElementById(id)
      if (!box) return
      const picked = pick ? box.querySelector<HTMLElement>(pick) : null
      const el = picked ?? (box.matches('a, button') ? box : (box.querySelector<HTMLElement>('a, button') ?? box))
      el.scrollIntoView({ block: 'center' })
      el.setAttribute('data-flash', '')
      off = window.setTimeout(() => el.removeAttribute('data-flash'), 3200)
    }, 60)
    return () => {
      clearTimeout(t)
      clearTimeout(off)
    }
  }, [id, pick])
  return null
}
