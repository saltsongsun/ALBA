'use client'

// ✏️ 정기 개선 2027-01-01 10:35 새 파일: 회사 여러 곳 관리자 — 새 공고 화면 '○○ 공고로 올라가요' 줄 바로 아래 '다른 회사에 올리나요? [둘째 ›]' 칩
// · 다른 회사 공고를 이 회사로 잘못 올리기 전에, 위 줄 회사 고르기까지 올라가지 않고 그 자리에서 바꿈 → 새 공고 화면 그대로 (switchTarget이 '/admin/jobs/new'는 그대로 둠)
// · 칩은 서버가 준 '내가 대표·관리자인 다른 회사'만 (최고 관리자 권한으로만 보이는 회사·지금 회사는 빼고 · 페이지에서 고름)
//   바꾸는 건 예전 회사 고르기와 같은 switchCompany — 서버가 들어갈 수 있는 회사인지 다시 확인
// · 쓰던 내용이 있으면 첫 번째 누름은 멈추고 아래 저장 막대가 알려 줌 (4초 안에 다시 누르면 바꿈 — 회사 고르기·방금 본 회사와 같음)
// · 칩은 3개까지 + '외 n곳' · 나타날 때 0.2초 톡 (차례로 40ms) · 누르면 살짝 작아짐 0.15초 · 바꾸는 중 첫 글자 둘레가 도는 고리 · 움직임 줄이기면 모두 없음
import { useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import { CompanyLabel, companyParts } from './CompanyMark'

export default function NewJobCoSwitch({ companies }: { companies: { id: string; name: string }[] }) {
  const armedUntil = useRef(0)
  if (!companies.length) return null
  const shown = companies.slice(0, 3)
  const more = companies.length - shown.length
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-mute" data-job-co-switch>
      <span className="shrink-0">다른 회사에 올리나요?</span>
      {shown.map((c, i) => (
        <form key={c.id} action={switchCompany} className="min-w-0" data-job-co-switch-form={c.id}>
          <input type="hidden" name="company" value={c.id} />
          <input type="hidden" name="back" value="/admin/jobs/new" />
          <CoChip
            name={c.name}
            delay={i * 40}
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
      ))}
      {more > 0 && <span className="shrink-0">외 {more}곳</span>}
    </div>
  )
}

/** 칩 버튼 (useFormStatus는 폼 안의 부품에서만 읽혀서 따로 둠) */
function CoChip({ name, delay, onPress }: { name: string; delay: number; onPress: (e: React.MouseEvent<HTMLButtonElement>) => void }) {
  const { pending } = useFormStatus()
  const short = companyParts(name).core.trim() || name
  const label = `${short} 공고로 바꾸기 · 새 공고 화면 그대로`
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      onClick={onPress}
      style={{ animationDelay: `${delay}ms` }}
      className="inline-flex min-w-0 max-w-[10rem] animate-[pop_0.2s_ease-out_both] items-center gap-0.5 rounded-full border border-line bg-white py-0.5 pr-2 pl-0.5 font-semibold text-ink transition duration-150 hover:border-brand-200 active:scale-[0.97] disabled:opacity-70 motion-reduce:animate-none motion-reduce:transition-none"
      data-job-co-switch-go
      data-pending={pending || undefined}
    >
      <span className="relative flex min-w-0 items-center">
        <CompanyLabel name={name} markClass="size-5 rounded-full text-[10px]" />
        {pending && (
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-0 size-[26px] -translate-x-[3px] -translate-y-1/2 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />
        )}
      </span>
      <span aria-hidden className="shrink-0 text-mute">
        ›
      </span>
    </button>
  )
}
