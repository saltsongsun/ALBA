// ✏️ 정기 개선 2026-12-31 09:35 새 파일
'use client'

import { useRef, useState } from 'react'

/**
 * 출석 체크 탭 '한 사람씩 고치기' 칸 안: 공휴일에 일한 기록 (5인 이상 회사만)
 * '🎌 신정 근무 · 휴일 가산 50% ≈ 12,345원 · 추가지급에 넣기' — 누르면 같은 칸의 '추가지급'에 더하기만 (저장은 아래 '저장' 그대로)
 * 넣은 뒤 '✓ 넣었어요 · 저장해야 바뀌어요 · 되돌리기' (한 번만 · 두 번 눌러 두 배가 되지 않게)
 * 급여 계산 규칙은 그대로 (앱이 자동으로 더하지 않음 · 관리자가 정함) · 움직임: 칩 0.2초 톡 + 입력칸 반짝 0.3초 (움직임 줄이기면 없음)
 */
export default function HolidayFill({ name, amount, current }: { name: string; amount: number; current: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [prev, setPrev] = useState<number | null>(null)
  const field = () => box.current?.closest('form')?.querySelector<HTMLInputElement>('input[name="extra_pay"]') ?? null
  const set = (v: number) => {
    const el = field()
    if (!el) return
    el.value = String(v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    el.removeAttribute('data-filled')
    void el.offsetWidth
    el.setAttribute('data-filled', '')
  }
  const fill = () => {
    const el = field()
    if (!el) return
    const now = Number(el.value) || 0
    setPrev(now)
    set(now + amount)
  }
  const undo = () => {
    if (prev == null) return
    set(prev)
    setPrev(null)
  }
  const has = amount > 0 && current >= amount
  return (
    <div
      ref={box}
      className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:col-span-6"
      data-holiday-fill={prev != null ? 'done' : has ? 'has' : amount > 0 ? 'ready' : 'daily'}
    >
      <span className="min-w-0 break-keep">
        <b className="font-bold">🎌 {name} 근무</b> · 5인 이상은 휴일 가산 50%
        {amount > 0 && (
          <>
            {' '}
            <span className="whitespace-nowrap tabular-nums">≈ {amount.toLocaleString('ko-KR')}원</span>
          </>
        )}
      </span>
      {amount === 0 ? (
        <span className="text-amber-800/80">일당은 가산을 직접 정해 주세요</span>
      ) : prev != null ? (
        <span className="ml-auto flex items-center gap-2 animate-[pop_0.2s_ease-out_both] motion-reduce:animate-none" data-holiday-done>
          <span className="whitespace-nowrap font-semibold text-emerald-700">✓ 넣었어요 · 저장해야 바뀌어요</span>
          <button type="button" onClick={undo} className="whitespace-nowrap font-semibold text-amber-800 underline underline-offset-2">
            되돌리기
          </button>
        </span>
      ) : has ? (
        <span className="ml-auto whitespace-nowrap text-amber-800/80" data-holiday-has>
          추가지급에 {current.toLocaleString('ko-KR')}원 있어요
        </span>
      ) : (
        <button
          type="button"
          onClick={fill}
          className="ml-auto h-8 shrink-0 rounded-lg bg-white px-2.5 font-semibold text-amber-800 ring-1 ring-amber-200 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
          data-holiday-add
        >
          추가지급에 넣기
        </button>
      )}
    </div>
  )
}
