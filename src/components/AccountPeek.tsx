'use client'

// ✏️ 정기 개선 2026-12-04 19:36: 새 파일 — 정산 표 이름 칸의 '새 계좌 M/D' 칩
// ✏️ 정기 개선 2026-12-04 22:36: auto 추가 — 문의함 '💳 계좌 변경'의 '정산 탭에서 새 계좌 보기 →'로 들어오면
//    그 사람 줄로 내려가 같은 동작을 저절로 한 번 (예전: 누를 때만 · 누르는 동작 내용은 그대로 peek로 옮김)
import { useEffect, useRef } from 'react'

/** 누른 칩(또는 저절로)의 줄에서: 표를 밀어 계좌 칸을 이름 칸 바로 오른쪽으로 + 1.2초 노란 빛남 */
function peek(btn: HTMLElement) {
  const row = btn.closest('tr')
  const cell = row?.querySelector<HTMLElement>('[data-pay-acc]')
  const wrap = row?.closest<HTMLElement>('[data-pay-table]')
  if (!row || !cell || !wrap) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // 이름 칸은 왼쪽에 붙어 있으므로(표 고정 칸) 계좌 칸을 이름 칸 바로 오른쪽으로 (가려지지 않게)
  const pin = row.querySelector('td')?.getBoundingClientRect().right ?? wrap.getBoundingClientRect().left
  const left = wrap.scrollLeft + cell.getBoundingClientRect().left - pin - 12
  wrap.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' })
  cell.removeAttribute('data-acc-flash')
  void cell.offsetWidth
  cell.setAttribute('data-acc-flash', '')
  window.setTimeout(() => cell.removeAttribute('data-acc-flash'), 1300)
}

/**
 * 근무자가 최근 14일 안에 급여 계좌를 넣거나 바꿨으면 (지급 전인 사람만) 이름 아래 노란 칩.
 * 누르면 표가 옆으로 밀려 그 사람의 계좌 칸이 보이고, 계좌 칸이 1.2초 동안 노랗게 빛났다 사라짐
 * (휴대폰에서 계좌 칸은 표 오른쪽 끝이라 밀어야 보임 · 예전 계좌로 잘못 보내는 실수 막기).
 * 움직임 줄이기면 미끄러지지 않고 바로 · 빛남 대신 잠깐 노란 바탕만.
 * auto: 화면을 열 때 그 줄을 가운데로 (0.3초) → 계좌 칸 보기를 저절로 한 번 (움직임 줄이기면 바로)
 */
export default function AccountPeek({ date, auto = false }: { date: string; auto?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const btn = ref.current
    if (!auto || !btn) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    btn.closest('tr')?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    // 위아래로 내려간 뒤에 옆으로 (두 움직임이 겹치지 않게)
    const t = window.setTimeout(() => peek(btn), reduce ? 0 : 350)
    return () => window.clearTimeout(t)
  }, [auto])
  return (
    <button
      ref={ref}
      type="button"
      data-pay-newacc={date}
      data-pay-newacc-auto={auto ? '' : undefined}
      aria-label={`${date}에 넣은 새 계좌 · 계좌 칸 보기`}
      onClick={(e) => peek(e.currentTarget)}
      className="mt-0.5 flex w-fit animate-pop items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 transition-transform [animation-duration:250ms] duration-150 active:scale-95 motion-reduce:animate-none motion-reduce:transition-none"
    >
      새 계좌 {date} →
    </button>
  )
}
