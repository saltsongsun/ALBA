'use client'

// ✏️ 정기 개선 2027-01-01 11:35 새 파일: 공고를 '다른 회사로 복사'한 뒤 도착한 공고 수정 화면 맨 위 한 줄
//   '[둘] 지금 ‘둘째’ 화면 · [‹ 본사 원래 공고]' (360px 한 줄에 다 보이게 짧게 · 전체 문장은 title)
// · 복사하면 회사가 말없이 받은 회사로 바뀜 → 어느 회사 화면인지 바로 보이게 + 원래 회사 공고로 한 번에 돌아가게 (회사 고르기까지 올라가지 않음)
// · 줄은 서버가 확인해서 준 값만 그림: 주소의 from(원래 공고 번호)을 서버가 다시 읽어 '내가 대표·관리자인 다른 회사'(최고 관리자 권한으로만 보이는 회사·지금 회사 제외) 공고일 때만
// · '원래 공고'는 예전 회사 고르기와 같은 switchCompany 폼 — 서버가 들어갈 수 있는 회사인지·그 공고가 그 회사 것인지(open) 다시 확인
// · 쓰던 내용이 있으면 첫 번째 누름은 멈추고 아래 저장 막대가 알려 줌 (4초 안에 다시 누르면 바꿈 — 회사 고르기·방금 본 회사와 같음)
// · 움직임: 줄 0.2초 내려옴 · 회사 동그라미 0.25초 톡 · 버튼 0.15초 눌림 · 바꾸는 중 도는 고리 · 움직임 줄이기면 모두 없음
import { useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from './CompanyMark'

const short = (name: string) => companyParts(name).core.trim() || name

export default function CopyOrigin({ now, from }: { now: string; from: { jobId: string; companyId: string; companyName: string } }) {
  const armedUntil = useRef(0)
  const nowShort = short(now)
  const fromShort = short(from.companyName)
  return (
    <form
      action={switchCompany}
      role="status"
      className="mt-3 flex min-w-0 animate-[slide-down_0.2s_ease-out_both] items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50 py-1.5 pr-1.5 pl-2.5 motion-reduce:animate-none"
      data-copy-origin={from.jobId}
    >
      <input type="hidden" name="company" value={from.companyId} />
      <input type="hidden" name="open" value={`/admin/jobs/${from.jobId}`} />
      <input type="hidden" name="back" value="/admin/jobs" />
      <CompanyMark name={now} className="size-6 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full text-[11px] motion-reduce:animate-none" />
      <span className="min-w-0 flex-1 truncate text-sm text-sub" title={`지금은 ${now} 화면이에요`} data-copy-origin-now>
        지금 <b className="font-semibold text-ink">‘{nowShort}’</b> 화면
      </span>
      <GoBack
        label={`‹ ${fromShort} 원래 공고`}
        aria={`${from.companyName} 회사로 바꿔서 원래 공고 보기`}
        onPress={(e) => {
          // 쓰던 내용이 있으면 한 번 멈춤 (UnsavedBar가 'unsaved:switch'를 듣고 알려 줌)
          if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
            e.preventDefault()
            armedUntil.current = Date.now() + 4000
            window.dispatchEvent(new Event('unsaved:switch'))
          }
        }}
      />
    </form>
  )
}

/** 돌아가기 버튼 (useFormStatus는 폼 안의 부품에서만 읽혀서 따로 둠) */
function GoBack({ label, aria, onPress }: { label: string; aria: string; onPress: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={aria}
      title={aria}
      onClick={onPress}
      className="relative inline-flex max-w-[9.5rem] shrink-0 items-center rounded-full bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-brand-700 ring-1 ring-brand-200 transition duration-150 hover:ring-brand-500 active:scale-95 disabled:opacity-70 motion-reduce:transition-none"
      data-copy-origin-go
      data-pending={pending || undefined}
    >
      <span className="truncate">{label}</span>
      {pending && (
        <span aria-hidden className="pointer-events-none absolute -inset-0.5 animate-spin rounded-full border-2 border-transparent border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />
      )}
    </button>
  )
}
