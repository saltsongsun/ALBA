'use client'

import { useActionState } from 'react'
import { saveCareers } from '@/app/actions/worker'
import type { Career } from '@/lib/careers'
import CareerEditor from './CareerEditor'
import Fold from './Fold'
import { FormMessage, SubmitButton } from './ui'

/** 내 정보: 행사 경력 고치기 */
// ✏️ 정기 개선 2026-12-18 10:35: suggest 추가 — 이 앱에서 일한 행사 (내 기록만 · 아직 안 넣은 것이 있으면 접힌 줄에 '일한 행사 n개 넣기')
//   예전: { initial }만 · 접힌 줄은 '아직 없음 · 적으면 확정에 도움이 돼요' / 'n개 · 첫 경력'
export default function CareerForm({ initial, suggest = [] }: { initial: Career[]; suggest?: (Career & { id: string })[] }) {
  const [state, action] = useActionState(saveCareers, null)
  const have = new Set(initial.map((c) => `${c.event.replace(/\s+/g, '')}|${c.period.slice(0, 7)}`))
  const left = suggest.filter((s) => !have.has(`${s.event.replace(/\s+/g, '')}|${s.period.slice(0, 7)}`)).length
  const base = initial.length ? `${initial.length}개 · ${initial[0].event || initial[0].role}` : '아직 없음 · 적으면 확정에 도움이 돼요'
  return (
    <Fold
      title="행사 경력"
      summary={left > 0 ? <span className="font-semibold text-brand-700" data-career-left>{initial.length ? `${initial.length}개 · ` : ''}이 앱에서 일한 행사 {left}개 넣기</span> : base}
    >
      <form action={action} className="space-y-3">
        {/* ✏️ 정기 개선 2026-12-18 10:35: suggest 넘김 (예전: <CareerEditor initial={initial} />) */}
        <CareerEditor initial={initial} suggest={suggest} />
        <FormMessage state={state} />
        <SubmitButton className="btn-soft">경력 저장</SubmitButton>
      </form>
    </Fold>
  )
}
