'use client'

// ✏️ 정기 개선 2027-01-02 16:35 새 파일: 회사 여러 곳 관리자 — '모집 QR' 화면 아래 '내 다른 회사 QR [둘째 · 모집 2 ›]' 칩
// · 예전: 다른 회사 모집 QR을 띄우려면 위 회사 고르기 → 공고 목록 → 모집 QR까지 다시 들어가야 했음 (현장에서 회사 QR을 번갈아 보여 줄 때 번거로움)
// · 칩은 서버가 준 '내가 대표·관리자인 다른 회사'만 (최고 관리자 권한으로만 보이는 회사·지금 회사는 빼고 · 페이지에서 고름)
//   바꾸는 건 회사 고르기와 같은 switchCompany — 서버가 들어갈 수 있는 회사인지 다시 확인하고, 그 회사 '모집 QR' 화면으로 (switchTarget이 '/admin/jobs/poster'는 그대로 둠)
// · 칩 글자: 회사 짧은 이름 + '모집 n' (그 회사에서 지금 모집 중인 공고 수 · 0이면 흐리게) — 공고 제목·사람 정보는 안 보냄
// · 모집 많은 순 3개까지 + '외 n곳' · 나타날 때 0.2초 톡 (차례로 40ms) · 누르면 살짝 작아짐 0.15초 · 바꾸는 중 첫 글자 둘레가 도는 고리 · 움직임 줄이기면 모두 없음
// · 인쇄에는 안 나옴 (no-print)
import { useFormStatus } from 'react-dom'
import { switchCompany } from '@/app/actions/company'
import { CompanyLabel, companyParts } from './CompanyMark'

export default function PosterCoQr({ companies }: { companies: { id: string; name: string; open: number }[] }) {
  if (!companies.length) return null
  const shown = companies.slice(0, 3)
  const more = companies.length - shown.length
  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1.5 text-xs text-mute" data-poster-co>
      <span className="shrink-0">내 다른 회사 QR</span>
      {shown.map((c, i) => (
        <form key={c.id} action={switchCompany} className="min-w-0" data-poster-co-form={c.id}>
          <input type="hidden" name="company" value={c.id} />
          <input type="hidden" name="back" value="/admin/jobs/poster" />
          <CoChip name={c.name} open={c.open} delay={i * 40} />
        </form>
      ))}
      {more > 0 && <span className="shrink-0">외 {more}곳</span>}
    </div>
  )
}

/** 칩 버튼 (useFormStatus는 폼 안의 부품에서만 읽혀서 따로 둠) */
function CoChip({ name, open, delay }: { name: string; open: number; delay: number }) {
  const { pending } = useFormStatus()
  const short = companyParts(name).core.trim() || name
  const label = `${short} 모집 QR 보기 · 지금 모집 중 ${open}개`
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      style={{ animationDelay: `${delay}ms` }}
      className="inline-flex min-w-0 max-w-[12rem] animate-[pop_0.2s_ease-out_both] items-center gap-1 rounded-full border border-line bg-white py-0.5 pr-2 pl-0.5 font-semibold text-ink transition duration-150 hover:border-brand-200 active:scale-[0.97] disabled:opacity-70 motion-reduce:animate-none motion-reduce:transition-none"
      data-poster-co-go
      data-pending={pending || undefined}
    >
      <span className="relative flex min-w-0 items-center">
        <CompanyLabel name={name} markClass="size-5 rounded-full text-[10px]" />
        {pending && (
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-0 size-[26px] -translate-x-[3px] -translate-y-1/2 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600 [animation-duration:700ms] motion-reduce:animate-none" />
        )}
      </span>
      <span className={`shrink-0 font-bold ${open > 0 ? 'text-emerald-700' : 'text-mute opacity-60'}`} data-poster-co-open={open}>
        모집 {open}
      </span>
      <span aria-hidden className="shrink-0 text-mute">
        ›
      </span>
    </button>
  )
}
