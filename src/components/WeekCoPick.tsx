'use client'
// ✏️ 정기 개선 2026-12-30 23:35 새 파일: /me '이번 주 내 근무' 아래 회사 칩 (이번 주 확정 근무가 두 회사 이상일 때만)
//   칩 = 회사 첫 글자 표시 + 짧은 이름 + 그 회사 근무 날 수 ('테스트 2일') → 칸에 찍힌 첫 글자가 어느 회사인지 바로 앎
//   칩을 누르면 그 회사 근무가 없는 날 칸이 흐려짐 (0.2초 · 움직임 줄이기면 바로) · 다시 누르거나 '전체'를 누르면 원래대로
//   화면에서만 바뀜 (서버·저장 없음) · 이름은 내 확정 근무의 회사만 (서버가 넘겨 준 목록 그대로)
import { useEffect, useRef, useState } from 'react'
import { CompanyLabel } from '@/components/CompanyMark'

export function WeekCoPick({ cos }: { cos: { id: string; name: string; days: number }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pick, setPick] = useState<string | null>(null)
  useEffect(() => {
    const sec = ref.current?.closest('[data-week]')
    if (!sec) return
    sec.querySelectorAll<HTMLElement>('li[data-week-day]').forEach((li) => {
      const has = (li.dataset.weekCos ?? '').split(' ').includes(pick ?? '')
      if (pick && !has) li.setAttribute('data-week-dim', '')
      else li.removeAttribute('data-week-dim')
    })
    if (pick) sec.setAttribute('data-week-pick', pick)
    else sec.removeAttribute('data-week-pick')
  }, [pick])
  return (
    <div ref={ref} role="group" aria-label="회사별로 보기" className="mt-2 flex flex-wrap items-center gap-1.5" data-week-co-pick={cos.length}>
      {cos.map((c) => {
        const on = pick === c.id
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => setPick(on ? null : c.id)}
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full py-1 pr-2.5 pl-1.5 text-xs font-semibold transition-[background-color,color,transform] duration-200 active:scale-95 motion-reduce:transition-none ${
              on ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'
            }`}
            data-week-co-chip={c.id}
          >
            <CompanyLabel name={c.name} className="max-w-[9rem]" />
            <span className={`shrink-0 tabular-nums ${on ? 'animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none' : ''}`} key={on ? 'on' : 'off'}>
              {c.days}일
            </span>
          </button>
        )
      })}
      {pick && (
        <button
          type="button"
          onClick={() => setPick(null)}
          className="inline-flex animate-[pop_0.2s_var(--ease-spring)_both] items-center rounded-full px-2 py-1 text-xs font-semibold text-brand-700 active:scale-95 motion-reduce:animate-none"
          data-week-co-all
        >
          전체 보기
        </button>
      )}
    </div>
  )
}
