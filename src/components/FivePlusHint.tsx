'use client'

/**
 * ✏️ 정기 개선 2026-12-11 18:35: 회사 설정 '상시 근로자 5인 이상 사업장' 체크 아래 — 지난 30일 실제 기록 (새로 추가)
 * - 날짜마다 일한 사람 수를 작은 막대 30개로 (5명 이상인 날은 파란 막대 · 점선이 5명 높이) — 눌러 보지 않아도 한눈에
 * - '지난 30일 일한 날 n일 · 5명 이상 n일' 한 줄 · 앱 출근 기록만 셈 (사무실 직원 등은 빠져 있어 판단은 회사가)
 * - 5명 이상인 날이 일한 날의 절반을 넘는데 체크가 꺼져 있으면 주황 줄 '5인 이상 사업장일 수 있어요 · 체크하기'
 *   → 누르면 체크만 켜짐 (저장은 '설정 저장' · 저장 바가 뜸) + '✓ 체크했어요 · 저장해야 바뀌어요' 0.25초 톡
 * - 막대는 0.25초에 아래에서 자라남 (조금씩 차례로) · 체크 칸 테두리 0.25초 반짝 · 움직임 줄이기면 모두 없음
 * - 급여·가산수당 계산 규칙은 그대로 (체크는 새 공고의 기본값일 뿐)
 */
import { useEffect, useState } from 'react'
import { haptic } from '@/components/ui'
import { fivePlusSummary, type StaffDay } from '@/lib/fivePlus'

const md = (d: string) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`
const findBox = (formId: string) => {
  const el = (document.getElementById(formId) as HTMLFormElement | null)?.elements.namedItem('workplace_5plus')
  return el instanceof HTMLInputElement ? el : null
}

export default function FivePlusHint({ formId, days, initialOn }: { formId: string; days: StaffDay[]; initialOn: boolean }) {
  const [on, setOn] = useState(initialOn)
  const [picked, setPicked] = useState(0)
  const { worked, five, likely } = fivePlusSummary(days)
  useEffect(() => {
    const el = findBox(formId)
    if (!el) return
    const sync = () => setOn(el.checked)
    sync()
    el.addEventListener('change', sync)
    return () => el.removeEventListener('change', sync)
  }, [formId])
  if (!worked) return null
  const max = Math.max(6, ...days.map((x) => x.n))
  const check = () => {
    const el = findBox(formId)
    if (!el) return
    el.checked = true
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate?.([{ boxShadow: '0 0 0 4px rgb(16 185 129 / 0.5)' }, { boxShadow: '0 0 0 4px rgb(16 185 129 / 0)' }], { duration: 250, easing: 'ease-out' })
    }
    haptic()
    setPicked((n) => n + 1)
  }
  return (
    <div className="space-y-1.5 pl-[1.875rem]" data-five-plus data-worked={worked} data-five={five} data-likely={likely ? '' : undefined}>
      <div className="relative flex h-6 items-end gap-px" role="img" aria-label={`지난 30일 일한 날 ${worked}일 중 5명 이상 ${five}일`} data-five-bars>
        {/* 5명 높이 점선 */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-brand-300" style={{ bottom: `${(5 / max) * 100}%` }} data-five-line />
        {days.map((x, i) => (
          <span
            key={x.d}
            title={`${md(x.d)} ${x.n}명`}
            className={`min-w-0 flex-1 origin-bottom animate-[grow-up_0.25s_ease-out_both] rounded-[2px] motion-reduce:animate-none ${x.n >= 5 ? 'bg-brand-500' : x.n > 0 ? 'bg-gray-300' : 'bg-line'}`}
            style={{ height: x.n ? `${Math.max(14, (x.n / max) * 100)}%` : '2px', animationDelay: `${i * 3}ms` }}
            data-day={x.d}
            data-n={x.n}
          />
        ))}
      </div>
      <p className="text-xs text-sub tabular-nums" data-five-plus-line>
        <span className="inline-block">
          지난 30일 일한 날 <b className="font-semibold text-ink">{worked}일</b>
        </span>{' '}
        <span className="inline-block">
          · 5명 이상 <b className={`font-semibold ${five ? 'text-brand-700' : 'text-ink'}`}>{five}일</b>
        </span>{' '}
        <span className="inline-block text-mute">· 앱 출근 기록만</span>
      </p>
      {likely && !on && (
        <div className="flex animate-pop items-center gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 ring-1 ring-amber-200 [animation-duration:250ms] motion-reduce:animate-none" data-five-plus-warn>
          <p className="min-w-0 flex-1 text-xs font-semibold break-keep text-amber-800">5인 이상 사업장일 수 있어요</p>
          <button
            type="button"
            onClick={check}
            className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-300 transition duration-150 active:scale-95 motion-reduce:transition-none"
            data-five-plus-check
          >
            체크하기
          </button>
        </div>
      )}
      {picked > 0 && on && (
        <p key={picked} className="animate-pop text-xs font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-five-plus-done>
          ✓ 체크했어요 · 저장해야 바뀌어요
        </p>
      )}
    </div>
  )
}
