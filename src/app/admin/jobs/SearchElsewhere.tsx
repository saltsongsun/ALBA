// ✏️ 정기 개선 2026-12-28 10:35 — 새 파일: 공고 목록 찾기 '다른 곳에도 있어요'
//   공고를 이름으로 찾았는데 지금 탭에 없거나 일부만 있을 때 — 탭을 하나씩 눌러 보거나 회사를 바꿔 가며 다시 찾지 않아도 되게
//   1) tabHits(): 이 회사 공고만 (company_id 확인) 제목·행사명·장소로 목록과 같은 기준(대소문자 무시) → 탭마다 몇 개인지
//      (진행·예정 / 임시저장 / 지난 공고 — 목록 탭과 같은 나눔) · 탭 글자 옆 숫자와 빈 화면 '지난 공고에서 n개 보기'에 씀
//   2) otherCoHits() + SearchOtherCo: 내가 대표·관리자로 있는 다른 회사 공고에서도 같은 말로 찾음
//      (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 — '내 다른 회사 · 행사' 카드와 같은 기준)
//      · 공고 제목·날짜·상태·회사 이름만 (근무자 이름·번호 없음) · 진행·예정 → 임시저장 → 지난 공고 순, 3개까지 + '외 n개'
//      · 줄을 누르면 그 회사로 바꾸고 그 공고를 바로 엶 (switchCompany가 내 회사인지·그 회사 공고인지 다시 확인)
//      · 못 읽거나 없으면 칸을 안 띄움 · 읽기만 (저장·확정·출퇴근 규칙은 그대로)
//   · 카드 0.25초 올라옴 · 상태 칩 0.2초 톡 · 움직임 줄이기면 모두 없음
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { db } from '@/lib/db'
import type { AdminUser } from '@/lib/session'
import { fmtDateRange } from '@/lib/time'
import type { Job } from '@/lib/types'

export type JobsTab = 'active' | 'draft' | 'past'
export const TAB_LABEL: Record<JobsTab, string> = { active: '진행·예정', draft: '임시저장', past: '지난 공고' }
const TAB_ORDER: Record<JobsTab, number> = { active: 0, draft: 1, past: 2 }
const SHOW = 3

type Lite = Pick<Job, 'id' | 'title' | 'event_name' | 'location_name' | 'status' | 'start_date' | 'end_date'> & { company_id: string }

/** 공고 목록 탭과 같은 나눔 (진행·예정: 모집 중·마감이고 마지막 날이 오늘 이후 · 임시저장 · 지난 공고: 종료·취소이거나 마지막 날이 지남) */
export function tabOf(j: Pick<Lite, 'status' | 'end_date'>, today: string): JobsTab | null {
  if (j.status === 'draft') return 'draft'
  if ((j.status === 'open' || j.status === 'closed') && j.end_date && j.end_date >= today) return 'active'
  if (j.status === 'done' || j.status === 'cancelled' || (j.end_date && j.end_date < today)) return 'past'
  return null
}

/** 목록 찾기와 같은 기준 (제목·행사명·장소 · 대소문자 무시) */
function hits(j: Pick<Lite, 'title' | 'event_name' | 'location_name'>, term: string) {
  const t = term.toLowerCase()
  return [j.title, j.event_name, j.location_name].some((v) => v?.toLowerCase().includes(t))
}

/** 이 회사 공고 중 찾는 말에 맞는 수 (탭마다) · 못 읽으면 null (탭 숫자를 안 띄움) */
export async function tabHits(companyId: string, term: string, today: string): Promise<Record<JobsTab, number> | null> {
  if (!term) return null
  try {
    const r = await db().from('jobs').select('id, company_id, title, event_name, location_name, status, end_date').eq('company_id', companyId).limit(5000)
    if (r.error) return null
    const out: Record<JobsTab, number> = { active: 0, draft: 0, past: 0 }
    for (const j of (r.data ?? []) as Lite[]) {
      // 한 번 더 확인 (이 회사 공고만)
      if (j.company_id !== companyId || !hits(j, term)) continue
      const t = tabOf(j, today)
      if (t) out[t]++
    }
    return out
  } catch {
    return null
  }
}

export type OtherCoHit = { j: Lite; tab: JobsTab; name: string }

/** 내 다른 회사 공고 중 찾는 말에 맞는 것 (진행·예정 → 임시저장 → 지난 공고) · 다른 회사가 없거나 못 읽으면 null */
export async function otherCoHits(admin: AdminUser, term: string, today: string): Promise<{ rows: OtherCoHit[]; cos: number } | null> {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 8)
  if (!term || !mine.length) return null
  const ids = mine.map((c) => c.id)
  try {
    const r = await db()
      .from('jobs')
      .select('id, company_id, title, event_name, location_name, status, start_date, end_date')
      .in('company_id', ids)
      .limit(3000)
    if (r.error) return null
    const rows = ((r.data ?? []) as Lite[])
      // 한 번 더 확인 (내 다른 회사 공고만 · 지금 보는 회사 빼고)
      .filter((j) => ids.includes(j.company_id) && j.company_id !== admin.companyId && hits(j, term))
      .map((j) => ({ j, tab: tabOf(j, today), name: mine.find((c) => c.id === j.company_id)?.name ?? '' }))
      .filter((x): x is OtherCoHit => !!x.tab)
      // 진행·예정은 가까운 날 먼저 · 임시저장은 날짜순 · 지난 공고는 최근 것 먼저
      .sort((a, b) =>
        TAB_ORDER[a.tab] - TAB_ORDER[b.tab] || (a.tab === 'past' ? b.j.start_date.localeCompare(a.j.start_date) : a.j.start_date.localeCompare(b.j.start_date)),
      )
    if (!rows.length) return null
    return { rows, cos: new Set(rows.map((x) => x.j.company_id)).size }
  } catch {
    return null
  }
}

/** 찾은 글자를 옅은 노란 바탕으로 (목록 카드와 같은 모양) */
function Mark({ text, term }: { text: string; term: string }) {
  const i = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-amber-100 px-px text-inherit" data-hit>
        {text.slice(i, i + term.length)}
      </mark>
      {text.slice(i + term.length)}
    </>
  )
}

/** 상태 칩 (목록 배지와 같은 색 · 끝난 모집 중 공고는 '지난 공고') */
function stateChip(x: OtherCoHit): [string, string] {
  if (x.tab === 'draft') return ['임시저장', 'bg-gray-100 text-mute']
  if (x.tab === 'active') return x.j.status === 'closed' ? ['모집마감', 'bg-amber-50 text-amber-700'] : ['모집중', 'bg-brand-50 text-brand-700']
  return x.j.status === 'cancelled' ? ['행사 취소', 'bg-rose-50 text-rose-600'] : ['지난 공고', 'bg-gray-100 text-sub']
}

/** 공고 목록 찾기 아래 '내 다른 회사에서도 찾았어요' 카드 */
export default function SearchOtherCo({ data, term }: { data: { rows: OtherCoHit[]; cos: number }; term: string }) {
  const shown = data.rows.slice(0, SHOW)
  const more = data.rows.length - shown.length
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section
      id="search-other-co"
      className="card animate-[rise_0.25s_var(--ease-spring)_both] scroll-mt-20 space-y-1 motion-reduce:animate-none"
      aria-labelledby="search-other-co-h"
      data-search-other-co
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="search-other-co-h" className="min-w-0 truncate font-bold">
          <Icon name="building" /> 내 다른 회사에서도 찾았어요
        </h2>
        <span className="shrink-0 text-xs text-sub tabular-nums" data-search-other-co-sum>
          <b className="text-ink">{data.rows.length}</b>개{data.cos > 1 && ` · 회사 ${data.cos}곳`}
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((x, i) => {
          const p = companyParts(x.name)
          const [label, tone] = stateChip(x)
          return (
            <li key={x.j.id} data-search-other-co-row={x.tab}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={x.j.company_id} />
                <input type="hidden" name="open" value={`/admin/jobs/${x.j.id}`} />
                <input type="hidden" name="back" value="/admin/jobs" />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 공고로 바꾸는 중…"
                  track="찾기 · 다른 회사 공고 열기"
                >
                  <CompanyMark name={x.name} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" title={x.j.title}>
                      <Mark text={x.j.title} term={term} />
                    </span>
                    {/* 행사명·장소로 찾은 경우: 제목에 없으면 어디서 맞았는지 한 줄 (짧게 잘림) */}
                    {!x.j.title.toLowerCase().includes(term.toLowerCase()) && (x.j.event_name || x.j.location_name) && (
                      <span className="block truncate text-xs text-sub" data-search-other-co-why>
                        <Mark text={[x.j.event_name, x.j.location_name].filter(Boolean).join(' · ')} term={term} />
                      </span>
                    )}
                    <span className="flex min-w-0 items-baseline gap-1 text-xs text-sub" data-search-other-co-sub>
                      <span className="min-w-0 truncate font-semibold text-ink" title={x.name}>
                        {p.pre && <span className={legal}>{p.pre}</span>}
                        {p.core}
                        {p.post && <span className={legal}>{p.post}</span>}
                      </span>
                      <span className="shrink-0">·</span>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">{fmtDateRange(x.j.start_date, x.j.end_date ?? x.j.start_date)}</span>
                    </span>
                  </span>
                  <span
                    className={`shrink-0 animate-[pop_0.2s_ease-out_both] rounded-full px-2 py-0.5 text-[11px] font-semibold motion-reduce:animate-none ${tone}`}
                    style={{ animationDelay: `${i * 50}ms` }}
                    data-search-other-co-state
                  >
                    {label}
                  </span>
                </SubmitButton>
              </form>
            </li>
          )
        })}
      </ul>
      {more > 0 && (
        <p className="text-center text-xs text-mute" data-search-other-co-more>
          외 {more}개 · 더 좁게 찾으면 맞는 공고만 보여요
        </p>
      )}
    </section>
  )
}
