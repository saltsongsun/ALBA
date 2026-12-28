'use client'

// ✏️ 정기 개선 2026-12-28 02:35: 새 파일 — 출석 체크 탭 '🔒 지급 완료된 기록이에요 · 정산 탭 ›'에서 오면
//    정산 표에서 그 사람의 '지급완료' 버튼으로 데려가는 작은 안내 (긴 표에서 사람을 찾고 옆으로 밀 필요 없게)
import { useEffect, useRef } from 'react'

/**
 * 정산 표 '지급' 칸 안, 그 사람 줄에만 둠 ('↑ 눌러서 미지급으로' 작은 노란 글 · 톡 0.25초).
 * 화면을 열면 한 번:
 * 1) 그 줄을 위아래 가운데로 (부드럽게 · 움직임 줄이기면 바로)
 * 2) 0.35초 뒤 표를 옆으로 밀어 '지급' 칸이 왼쪽에 붙은 이름 칸 바로 오른쪽에 보이게 (넓은 화면은 그대로)
 * 3) 다 밀린 뒤 '지급완료' 버튼 테두리가 한 번 퍼짐 (0.3초 · globals.css [data-pay-land] · 움직임 줄이기면 노란 테두리만 잠깐)
 */
// ✏️ 정기 개선 2026-12-28 03:35: to 추가 — 'paid'면 문의 대화 '지급 전 n일 · 정산 ›'에서 온 경우: 글자만 '↑ 눌러서 지급 완료로' (data-pay-paid-hint)
//   데려가는 움직임(가운데로 → 옆으로 밀기 → 테두리 한 번)은 똑같음 · 기본값 'unpaid'는 예전 그대로 (예전: export default function PayLand() {)
export default function PayLand({ to = 'unpaid' }: { to?: 'unpaid' | 'paid' }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const cell = ref.current?.closest('td')
    const row = cell?.closest('tr')
    const wrap = row?.closest<HTMLElement>('[data-pay-table]')
    const btn = cell?.querySelector<HTMLElement>('button')
    if (!cell || !row || !wrap || !btn) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    const side = window.setTimeout(
      () => {
        const pin = row.querySelector('td')?.getBoundingClientRect().right ?? wrap.getBoundingClientRect().left
        const left = wrap.scrollLeft + cell.getBoundingClientRect().left - pin - 12
        wrap.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' })
      },
      reduce ? 0 : 350,
    )
    const ring = window.setTimeout(() => btn.setAttribute('data-pay-land', ''), reduce ? 0 : 700)
    const off = window.setTimeout(() => btn.removeAttribute('data-pay-land'), reduce ? 1500 : 1100)
    return () => {
      window.clearTimeout(side)
      window.clearTimeout(ring)
      window.clearTimeout(off)
      btn.removeAttribute('data-pay-land')
    }
  }, [])
  return (
    <span
      ref={ref}
      {...(to === 'paid' ? { 'data-pay-paid-hint': '' } : { 'data-pay-unpay-hint': '' })}
      className="mt-1 block w-fit animate-pop whitespace-nowrap rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 [animation-duration:250ms] motion-reduce:animate-none"
    >
      {to === 'paid' ? '↑ 눌러서 지급 완료로' : '↑ 눌러서 미지급으로'}
    </span>
  )
}
