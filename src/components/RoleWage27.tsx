'use client'

// ✏️ 정기 개선 2026-12-30 21:35 새 파일
// '＋ 역할 추가' 칸에서 2027년 최저임금 미리 알림 (만들기를 누르기 전에)
//   · 2027년 근무일이 있는 공고에서 적은 시급·일급이 2027년 최저임금보다 낮으면 바로 노란 줄 + '…원으로 맞추기'
//   · 셈법은 서버(addRole)와 같은 low2027 (역할 시작·끝 시간 + 이 공고의 휴게·날짜별 시간) — 서버 확인·저장 규칙은 그대로, 미리 알려 주기만
//   · '맞추기'를 누르면 칸에 값만 넣고 0.7초 초록 테두리 → '✓ 2027년 최저임금에 맞췄어요' (pop 0.25초)
//   · 줄이 나올 때 pop 0.2초 · 움직임 줄이기면 움직임 없이 · 2027년 근무일이 없는 공고에선 아무것도 안 그림
import { useEffect, useRef, useState } from 'react'
import { low2027, MIN_WAGE_2027, reaches2027 } from '@/lib/wage2027'
import type { PayRule } from '@/lib/pay'
import type { Job } from '@/lib/types'

export type RoleWageRule = PayRule & Pick<Job, 'start_date' | 'end_date'>

export default function RoleWage27({ rule }: { rule: RoleWageRule }) {
  const ref = useRef<HTMLDivElement>(null)
  const [low, setLow] = useState<ReturnType<typeof low2027>>(null)
  const [fixed, setFixed] = useState(false)
  const on = reaches2027(rule.end_date)
  useEffect(() => {
    if (!on) return
    const form = ref.current?.closest('form')
    if (!form) return
    const check = () => {
      const val = (n: string) => {
        const el = form.elements.namedItem(n)
        return el instanceof HTMLInputElement ? el.value : ''
      }
      const wage = Number(val('role_wage')) || 0
      const pay = rule.pay_type === 'daily' ? { daily_wage: wage } : { hourly_wage: wage }
      const next = low2027({ ...rule, ...pay, start_time: val('role_start') || rule.start_time, end_time: val('role_end') || rule.end_time })
      setLow(next)
      if (next) setFixed(false)
    }
    check()
    form.addEventListener('input', check)
    form.addEventListener('change', check)
    return () => {
      form.removeEventListener('input', check)
      form.removeEventListener('change', check)
    }
  }, [on, rule])
  if (!on) return null
  const to = low ? (low.kind === 'daily' ? Math.ceil(low.min / 1000) * 1000 : MIN_WAGE_2027) : 0
  const label = low ? `${low.kind === 'daily' ? '일급' : '시급'} ${to.toLocaleString()}원` : ''
  const fix = () => {
    const el = ref.current?.closest('form')?.elements.namedItem('role_wage')
    if (!(el instanceof HTMLInputElement) || !to) return
    el.value = String(to)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate?.([{ boxShadow: '0 0 0 3px rgb(16 185 129 / 0.5)' }, { boxShadow: '0 0 0 3px rgb(16 185 129 / 0)' }], { duration: 700, easing: 'ease-out' })
    }
    setFixed(true)
  }
  // 빈 칸이 격자(gap)에 자리를 차지하지 않게: 보여 줄 게 없으면 hidden (ref는 그대로라 폼을 계속 지켜봄)
  return (
    <div ref={ref} className="sm:col-span-2" hidden={!low && !fixed} data-role-wage27={low ? 'low' : fixed ? 'ok' : ''}>
      {low ? (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-800 ring-1 ring-amber-200 animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none"
        >
          {/* 글은 한 줄을 다 쓰고 버튼은 아래 줄로 (360px에서 짧게 쪼개지지 않게) */}
          <span className="min-w-0 basis-full break-keep">
            📅 2027년 근무일이 있어요 ·{' '}
            {low.kind === 'daily' ? (
              <span className="whitespace-nowrap">
                이 시간이면 일급 <b className="font-bold">{low.min.toLocaleString()}원</b> 이상
              </span>
            ) : (
              <span className="whitespace-nowrap">
                1/1부터 최저 시급 <b className="font-bold">{MIN_WAGE_2027.toLocaleString()}원</b>
              </span>
            )}{' '}
            <span data-role-wage27-must className="whitespace-nowrap font-semibold text-amber-900">
              · 맞춰야 만들어져요
            </span>
          </span>
          <button
            type="button"
            data-role-wage27-fix
            onClick={fix}
            className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-300 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
          >
            {label}으로 맞추기
          </button>
        </div>
      ) : fixed ? (
        <p role="status" className="text-xs font-semibold text-emerald-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
          ✓ 2027년 최저임금에 맞췄어요
        </p>
      ) : null}
    </div>
  )
}
