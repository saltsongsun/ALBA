'use client'

// ✏️ 정기 개선 2027-01-01 12:35 새 파일: 공고 화면 '더보기'의 '다른 회사로 복사' 옆 — 이미 복사한 회사 표시 (같은 공고를 두 번 복사하는 실수 막기)
// · CopiedRows: '✓ ‘둘째’에 복사함 · 1/1 · 임시 저장 · 보기 ›' 한 줄씩 (회사마다 최근 복사본 · 3곳까지 + '외 n곳')
//   누르면 예전 회사 고르기와 같은 switchCompany 폼 — 서버가 들어갈 수 있는 회사인지·그 공고가 그 회사 것인지(open) 다시 확인 (아니면 그 회사 공고 목록)
// · CopyToPick: 회사가 여러 곳일 때 고르는 칸 — 이미 복사한 회사는 ' · 복사함'을 붙이고, 처음엔 아직 안 한 회사를 고름
//   이미 복사한 회사를 고르면 '복사' 버튼이 두 번 눌러 확인으로 (한 번 더 누르면 예전처럼 복사 · 서버의 복사 규칙은 그대로)
// · 움직임: 줄은 더보기 목록과 함께 차례로 떠오름(.stagger) · 버튼 0.15초 눌림 · 바꾸는 중 도는 고리 · 움직임 줄이기면 모두 없음
import { useEffect, useRef, useState } from 'react' // ✏️ 정기 개선 2027-01-01 13:35: useEffect·useRef 더함 · 예전: import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import { companyParts } from './CompanyMark'
import { ConfirmSubmit, SubmitButton } from './ui'
import type { CopiedJob } from '@/lib/copiedTo'

const short = (name: string) => companyParts(name).core.trim() || name
const STATUS: Record<string, string> = { draft: '임시 저장', open: '모집 중', closed: '마감', done: '끝남', cancelled: '취소' }

export function CopiedRows({ rows }: { rows: CopiedJob[] }) {
  if (!rows.length) return null
  const shown = rows.slice(0, 3)
  const more = rows.length - shown.length
  return (
    <>
      {shown.map((c) => (
        <form key={c.companyId} action={switchCompany} data-copied-to={c.companyId} data-copied-job={c.jobId}>
          <input type="hidden" name="company" value={c.companyId} />
          {/* 임시 저장이면 고치기 화면, 아니면 공고 화면 (둘 다 서버가 그 회사 공고인지 다시 확인) */}
          <input type="hidden" name="open" value={c.status === 'draft' ? `/admin/jobs/${c.jobId}/edit` : `/admin/jobs/${c.jobId}`} />
          <input type="hidden" name="back" value="/admin/jobs" />
          <Go c={c} />
        </form>
      ))}
      {more > 0 && (
        <p className="px-3.5 py-2 text-xs text-mute" title={rows.slice(3).map((c) => c.companyName).join(', ')} data-copied-more>
          외 {more}곳에도 복사했어요
        </p>
      )}
    </>
  )
}

function Go({ c }: { c: CopiedJob }) {
  const { pending } = useFormStatus()
  const label = `${c.companyName} 회사로 바꿔서 복사한 공고 보기`
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      className="flex w-full min-w-0 items-center gap-2 bg-emerald-50/60 px-3.5 py-2.5 text-left text-[13px] transition duration-150 hover:bg-emerald-50 active:scale-[0.99] disabled:opacity-70 motion-reduce:transition-none"
      data-copied-go
    >
      <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">
        ✓
      </span>
      <span className="min-w-0 flex-1 truncate text-sub" data-copied-line>
        <b className="font-semibold text-ink">‘{short(c.companyName)}’</b>에 복사함 · {c.md}
        {c.count > 1 ? ` · ${c.count}개` : ''}
      </span>
      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-mute ring-1 ring-line" data-copied-status={c.status}>
        {STATUS[c.status] ?? c.status}
      </span>
      <span className="relative shrink-0 text-xs font-bold whitespace-nowrap text-brand-700">
        보기 ›
        {pending && (
          <span aria-hidden className="pointer-events-none absolute -inset-1 animate-spin rounded-full border-2 border-transparent border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />
        )}
      </span>
    </button>
  )
}

/** 회사가 여러 곳일 때의 고르는 칸 + 복사 버튼 (예전 select·SubmitButton과 같은 이름·모양 · 이미 복사한 회사만 두 번 눌러 확인) */
export function CopyToPick({ companies, copied }: { companies: { id: string; name: string }[]; copied: string[] }) {
  const done = new Set(copied)
  const [pick, setPick] = useState(() => (companies.find((c) => !done.has(c.id)) ?? companies[0]).id)
  const again = done.has(pick)
  // ✏️ 정기 개선 2027-01-01 13:35 (새로 추가): 고른 회사의 '‘둘째’에 복사함' 줄에 표시(data-again-pick)를 달아 둠 — '또 복사?'를 한 번 누르면 그 줄만 테두리 + 짧게 흔들림(globals.css)
  //   같은 더보기 목록 안의 줄만 · 회사 번호는 위 companies(서버가 준 내 다른 회사)에서 고른 값 그대로 비교 · 움직임 줄이기면 테두리만
  const selRef = useRef<HTMLSelectElement>(null)
  useEffect(() => {
    const list = selRef.current?.closest('[data-more-list]')
    list?.querySelectorAll('form[data-copied-to]').forEach((f) => f.toggleAttribute('data-again-pick', f.getAttribute('data-copied-to') === pick))
  }, [pick])
  return (
    <>
      {/* ✏️ 정기 개선 2027-01-01 13:35: ref={selRef} 더함 (나머지 그대로) */}
      <select ref={selRef} name="company" className="input min-w-0 flex-1 py-2 text-sm" aria-label="복사할 회사" value={pick} onChange={(e) => setPick(e.target.value)}>
        {companies.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
            {done.has(c.id) ? ' · 복사함' : ''}
          </option>
        ))}
      </select>
      {again ? (
        <ConfirmSubmit key="again" className="btn-soft btn-sm shrink-0 whitespace-nowrap" confirmText="또 복사?">
          복사
        </ConfirmSubmit>
      ) : (
        <SubmitButton className="btn-soft btn-sm shrink-0 whitespace-nowrap" pendingText="복사 중…">
          복사
        </SubmitButton>
      )}
    </>
  )
}
