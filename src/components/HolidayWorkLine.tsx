// ✏️ 정기 개선 2026-12-31 13:35 새 파일
'use client'

/**
 * 회사 설정 '상시 근로자 5인 이상 사업장' 체크 바로 아래 — 이 회사의 가장 가까운 공휴일 근무 한 줄 (앞으로 14일)
 * - '🎌 1/1(금) 신정 · 근무 확정 3명' + 체크에 따라 바뀌는 짧은 말
 *   켜짐 → '휴일 가산 50%는 근무 뒤 직접 넣어요' (주황) · 꺼짐 → '5인 이상이면 휴일 가산 50%가 붙어요' (회색)
 * - 체크 칸을 누르면 저장 전이어도 바로 바뀜 (말만 0.2초 톡 · 움직임 줄이기면 없음)
 * - 저장된 값이 '5인 이상'이고 그날 공고가 하나면 '보기 ›' → 그 공고 출석 체크 탭 '🎌' 줄 (#holiday-note)
 * - 관리자 설정 화면에서만 씀 (근무자 화면에는 가산 말 없음) · 급여 계산·저장 규칙은 그대로
 */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { fmtDate } from '@/lib/time'

type Hol = { n: number; date: string; name: string; job: string | null }

const findBox = (formId: string) => {
  const el = (document.getElementById(formId) as HTMLFormElement | null)?.elements.namedItem('workplace_5plus')
  return el instanceof HTMLInputElement ? el : null
}

export default function HolidayWorkLine({ formId, hol, savedOn }: { formId: string; hol: Hol; savedOn: boolean }) {
  const [on, setOn] = useState(savedOn)
  const [flips, setFlips] = useState(0)
  useEffect(() => {
    const el = findBox(formId)
    if (!el) return
    setOn(el.checked)
    const sync = () => {
      setOn(el.checked)
      setFlips((n) => n + 1)
    }
    el.addEventListener('change', sync)
    return () => el.removeEventListener('change', sync)
  }, [formId])
  const go = savedOn && on && hol.job ? `/admin/jobs/${hol.job}?tab=att&date=${hol.date}#holiday-note` : null
  return (
    <p
      className={`ml-[1.875rem] flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors duration-200 motion-reduce:transition-none ${on ? 'bg-amber-50 text-amber-900' : 'bg-gray-50 text-sub'}`}
      data-holiday-work={on ? 'on' : 'off'}
      data-date={hol.date}
      data-n={hol.n}
    >
      <span className="whitespace-nowrap">
        🎌 <b className="font-bold">{fmtDate(hol.date)} {hol.name}</b> · 근무 확정 <b className="font-bold tabular-nums">{hol.n}명</b>
      </span>
      {/* 두 번째 줄은 처음부터 따로 (360px에서 '·'로 시작하는 어색한 줄바꿈 없음) — 짧은 말 + 보기 › */}
      <span className="flex basis-full flex-wrap items-baseline gap-x-1.5">
        <span
          key={flips}
          className={`whitespace-nowrap ${on ? 'text-amber-800' : 'text-mute'} ${flips ? 'animate-[pop_0.2s_ease-out_both] motion-reduce:animate-none' : ''}`}
          data-holiday-work-hint
        >
          {on ? '휴일 가산 50%는 근무 뒤 직접 넣어요' : '5인 이상이면 휴일 가산 50%가 붙어요'}
        </span>
        {go && (
          <Link href={go} className="whitespace-nowrap font-semibold text-amber-800 underline-offset-2 hover:underline" data-holiday-work-go>
            보기 ›
          </Link>
        )}
      </span>
    </p>
  )
}
