'use client'

/**
 * ✏️ 정기 개선 2026-12-06 11:35 (새로 만든 파일 · 예전: 없음)
 * 근무자 정보(관리자): 내가 함께 맡은 다른 회사에서 이 사람이 일한 날 — 칩 하나로 짧게, 누르면 회사별로 펼침
 * - 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사는 빼고) · 이 회사만 맡은 관리자에겐 안 보임 (서버에서 거름)
 * - 회사 한 곳: '다른 회사 둘째 3일' · 여러 곳: '내 다른 회사 2곳 · 5일'
 * - 펼친 목록은 사진 아래 카드 전체 너비 (OtherCompanyWorkList)
 * - 펼칠 때 0.2초 아래로 · 화살표 0.2초 돌기 · 움직임 줄이기면 없음
 */
import { useEffect, useRef, useSyncExternalStore } from 'react' // ✏️ 정기 개선 2026-12-31 00:35: useRef 더함 (예전: useEffect, useSyncExternalStore)
import { useFormStatus } from 'react-dom' // ✏️ 정기 개선 2026-12-31 00:35: 줄 누른 뒤 바꾸는 중 표시 (새로 더함)
import { switchCompany } from '@/app/actions/company' // ✏️ 정기 개선 2026-12-31 00:35: 줄 누르면 그 회사로 (서버가 내가 맡은 회사인지·그 회사 근무자인지 다시 확인 · 새로 더함)
import { companyParts } from './CompanyMark'
import { roJosa } from '@/lib/format' // ✏️ 정기 개선 2026-12-31 00:35: '○○로/으로' (새로 더함)

export type OtherWork = { id: string; name: string; days: number; last: string }

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

// 칩(사진 옆 좁은 칸)과 펼친 목록(카드 전체 너비 · 사진 아래)이 같은 열림 상태를 씀 — 360px에서 목록이 좁은 칸에 끼어 잘리지 않게
let openNow = false
const subs = new Set<() => void>()
const setOpen = (v: boolean) => {
  openNow = v
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
const useOpen = () => useSyncExternalStore(subscribe, () => openNow, () => false)

export default function OtherCompanyWork({ rows }: { rows: OtherWork[] }) {
  const open = useOpen()
  // 다른 화면으로 갔다 오면 접힌 채로
  useEffect(() => () => setOpen(false), [])
  if (!rows.length) return null
  const total = rows.reduce((n, r) => n + r.days, 0)
  const one = rows.length === 1 ? rows[0] : null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!openNow)}
        aria-expanded={open}
        aria-controls="other-company-work"
        className="tap inline-flex max-w-full animate-pop items-center gap-1 rounded-lg bg-brand-50 px-2 py-0.5 text-brand-700 [animation-duration:250ms] motion-reduce:animate-none"
        data-worker-other={rows.length}
      >
        {one ? (
          <>
            <span className="shrink-0">다른 회사</span>
            <b className="min-w-0 truncate font-bold">{companyParts(one.name).core}</b>
            <span className="shrink-0">{one.days}일</span>
          </>
        ) : (
          <span className="whitespace-nowrap">
            내 다른 회사 {rows.length}곳 · {total}일
          </span>
        )}
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className={`size-3 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
    </>
  )
}

/**
 * ✏️ 정기 개선 2026-12-31 00:35 (새로 더함): 줄을 누르면 그 회사로 바꾸고 같은 사람의 근무자 정보로 — 그 회사 기록(근무·서류·정산)을 바로 보게
 * - 원래 있던 회사 이름·'근무 n일 · 마지막 M/D' 글자와 줄 모양은 그대로 · 줄 위에 투명한 누르는 칸 + 오른쪽 끝 '›'만 더함
 * - 회사 바꾸기는 위 회사 고르기와 같은 switchCompany (서버가 내가 맡은 회사인지 다시 확인 · 그 회사에 지원·소속된 사람일 때만 이 사람 화면 · 아니면 그 회사 근무자 목록)
 * - 저장하지 않은 내용이 있으면 회사 고르기처럼 한 번 멈추고 알림 → 4초 안에 다시 누르면 바꿈
 * - 누를 때 0.15초 옅은 파란 바탕 · 바꾸는 중엔 '›' 대신 도는 표시 (움직임 줄이기면 색만 바로 · 돌지 않음)
 */
// ✏️ 정기 개선 2026-12-31 01:35: export 더함 + 글자·기록 이름을 바꿀 수 있게 what·track (주면 '○○로 바꿔서 {what}' · 안 주면 예전 그대로 '이 사람 보기')
//   '앞으로 14일 근무' 줄(OtherCompanyNext)에서도 같은 버튼을 씀 · 예전: function RowGo({ name }: { name: string }) · label = `${short}${roJosa(short)} 바꿔서 이 사람 보기` · data-track="다른 회사에서 근무자 보기"
//   next: '앞으로 14일 근무' 줄이면 data-worker-other-next-go (예전 줄의 data-worker-other-go는 그대로)
export function RowGo({ name, what = '이 사람 보기', track = '다른 회사에서 근무자 보기', next = false }: { name: string; what?: string; track?: string; next?: boolean }) {
  const { pending } = useFormStatus()
  const armedUntil = useRef(0)
  const short = companyParts(name).core
  const label = `${short}${roJosa(short)} 바꿔서 ${what}`
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={label}
      title={label}
      data-track={track}
      onClick={(e) => {
        if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
          e.preventDefault()
          armedUntil.current = Date.now() + 4000
          window.dispatchEvent(new Event('unsaved:switch'))
        }
      }}
      className="absolute -inset-x-1.5 -top-0.5 bottom-0 flex items-center justify-end rounded-md pr-1 text-mute transition-colors duration-150 hover:bg-brand-500/5 hover:text-brand-600 active:bg-brand-500/10 disabled:bg-brand-500/10 disabled:text-brand-600 motion-reduce:transition-none"
      data-worker-other-go={next ? undefined : ''} // ✏️ 정기 개선 2026-12-31 01:35: next면 아래 이름으로 (예전: data-worker-other-go)
      data-worker-other-next-go={next ? '' : undefined}
    >
      {pending ? (
        <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 animate-spin motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
          <path d="M10 3a7 7 0 1 1-7 7" />
        </svg>
      ) : (
        <svg aria-hidden viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 5 5 5-5 5" />
        </svg>
      )}
    </button>
  )
}

/** 펼친 목록: 카드 전체 너비 (사진 아래) · 회사 · 근무 n일 · 마지막 M/D */
// ✏️ 정기 개선 2026-12-31 00:35: workerId 더함 (주면 줄마다 '그 회사에서 이 사람 보기' · 예전: rows만)
export function OtherCompanyWorkList({ rows, workerId }: { rows: OtherWork[]; workerId?: string }) {
  const open = useOpen()
  if (!open || !rows.length) return null
  return (
    <div
      id="other-company-work"
      className="animate-slide-down rounded-xl bg-bg px-3.5 py-2.5 [animation-duration:200ms] motion-reduce:animate-none"
      data-worker-other-list
    >
      {/* ✏️ 정기 개선 2026-12-30 01:35: 줄마다 밑에 얇은 막대 (가장 많이 일한 회사 = 꽉 참 · 일한 날 비율) — 0.25초 왼쪽부터 자람 · 움직임 줄이기면 바로
          예전: <ul className="space-y-1"> · <li className="flex items-baseline gap-2 text-sm"> (막대 없음 · 글자·순서는 그대로) */}
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          // ✏️ 정기 개선 2026-12-31 00:35: workerId 있을 때 오른쪽 '›' 자리만큼 pr-5 (예전: pr 없음 · 나머지 그대로)
          <li key={r.id} className={`relative flex items-baseline gap-2 pb-1 text-sm ${workerId ? 'pr-5' : ''}`} data-worker-other-row>
            <b className="min-w-0 flex-1 truncate font-semibold">{r.name}</b>
            <span className="shrink-0 whitespace-nowrap text-sub tabular-nums">
              근무 <b className="font-semibold text-emerald-700">{r.days}일</b> · 마지막 {md(r.last)}
            </span>
            <i aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-line" />
            <i
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 origin-left animate-grow rounded-full bg-emerald-500/70 [animation-duration:250ms] motion-reduce:animate-none"
              style={{ width: `${Math.max(6, Math.round((r.days / Math.max(...rows.map((x) => x.days), 1)) * 100))}%`, animationDelay: `${i * 40}ms` }}
              data-worker-other-bar
            />
            {/* ✏️ 정기 개선 2026-12-31 00:35: 줄 전체를 누르면 그 회사로 바꾸고 이 사람 화면으로 (위 RowGo · 새로 더함) */}
            {workerId && (
              <form action={switchCompany} className="contents">
                <input type="hidden" name="company" value={r.id} />
                <input type="hidden" name="open" value={`/admin/workers/${workerId}`} />
                <input type="hidden" name="back" value={`/admin/workers/${workerId}`} />
                <RowGo name={r.name} />
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-mute">내가 함께 맡은 회사 기록만 보여요 · 이 회사만 맡은 관리자에겐 안 보여요</p>
    </div>
  )
}
