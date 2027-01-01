'use client'

// ✏️ 정기 개선 2027-01-02 01:35 새 파일: 공지를 이 회사 내일 근무 공고에 다 보낸 뒤 '내 다른 회사'에도 안 보낸 공고가 있으면 이어서
//   '[둘] 내 다른 회사 ‘둘째’도 공지 안 보냄 n개 · [그 회사로 ›]' (360px 한 줄 · 전체 문장은 title)
// · 줄은 서버가 확인해서 준 값만 그림: 내가 대표·관리자인 다른 회사(최고 관리자 권한으로만 보이는 회사·지금 회사 제외) 중
//   내일 시작 · 확정자 있음 · '📢 공지' 한 번도 안 보냄 (대시보드 '공지 안 보냄' 할 일과 같은 규칙 · noticeLeftOn 그대로)
// · '그 회사로'는 예전 회사 고르기와 같은 switchCompany 폼 — 서버가 들어갈 수 있는 회사인지 · 그 공고가 그 회사 것인지(open) 다시 확인
//   도착하면 land=announce로 공지 칸까지 내려감 (LandOn)
// · 움직임: 줄 0.25초 올라옴 · 회사 동그라미 0.25초 톡 · 버튼 0.15초 눌림 · 바꾸는 중 도는 고리 · 움직임 줄이기면 모두 없음
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from './CompanyMark'

const short = (name: string) => companyParts(name).core.trim() || name

export type NextCo = { companyId: string; companyName: string; jobId: string; left: number; more: number }

export default function NoticeNextCo({ to }: { to: NextCo }) {
  const name = short(to.companyName)
  const whole = `내 다른 회사 ${to.companyName}에도 내일 근무 공지를 안 보낸 공고가 ${to.left}개 있어요${to.more ? ` (다른 회사 ${to.more}곳 더)` : ''}`
  return (
    <form
      action={switchCompany}
      className="mt-2 flex min-w-0 animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2 rounded-lg bg-white py-1.5 pr-1.5 pl-2.5 ring-1 ring-amber-200 [animation-delay:0.15s] motion-reduce:animate-none"
      data-notice-next-co={to.companyId}
      title={whole}
    >
      <input type="hidden" name="company" value={to.companyId} />
      <input type="hidden" name="open" value={`/admin/jobs/${to.jobId}?tab=apps&notice=1&fill=1&land=announce`} />
      <input type="hidden" name="back" value="/admin" />
      <CompanyMark name={to.companyName} className="size-6 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full text-[11px] [animation-delay:0.2s] motion-reduce:animate-none" />
      {/* 두 줄: 360px에서 한 줄이면 개수(n개)가 '…'로 잘려서 회사 이름 / 개수를 나눠 둠 */}
      <span className="flex min-w-0 flex-1 flex-col text-xs leading-tight text-amber-900" data-notice-next-co-text>
        <span className="truncate">
          <b className="font-semibold">‘{name}’</b>도{' '}
        </span>
        <span className="truncate">
          공지 안 보냄 <b className="font-semibold tabular-nums">{to.left}개</b>
          {to.more > 0 && <span className="text-amber-700"> · 외 {to.more}곳</span>}
        </span>
      </span>
      <Go aria={`${to.companyName} 회사로 바꿔서 공지 안 보낸 공고 열기`} />
    </form>
  )
}

/** 그 회사로 버튼 (useFormStatus는 폼 안의 부품에서만 읽혀서 따로 둠) */
function Go({ aria }: { aria: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={aria}
      className="relative inline-flex shrink-0 items-center rounded-full bg-amber-500 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white transition duration-150 active:scale-95 disabled:opacity-70 motion-reduce:transition-none"
      data-notice-next-co-go
      data-pending={pending || undefined}
    >
      그 회사로 ›
      {pending && (
        <span aria-hidden className="pointer-events-none absolute -inset-0.5 animate-spin rounded-full border-2 border-transparent border-t-amber-700 [animation-duration:700ms] motion-reduce:animate-none" />
      )}
    </button>
  )
}
