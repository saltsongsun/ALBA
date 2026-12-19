// ✏️ 정기 개선 2026-12-19 11:35 — 새 파일: 정산 화면 '내 다른 회사 · 지급 전'
//   여러 회사를 맡은 관리자가 정산 화면에서 회사를 하나씩 바꿔 보지 않아도, 다른 회사에 끝난 행사 중 아직 지급 안 한 근무가 있는지 한눈에
//   - 내가 대표·관리자로 있는 다른 회사만 (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 · '행사 달력'·'같은 날 다른 행사'와 같은 기준)
//   - 숫자는 회사마다 unpaidByJob(그 회사 company_id만 읽음 · 정산 화면 '지금 정산할 일'과 같은 기준) — 행사 수 · 지급 전 인원(행사별) · 정산일 지남 · 가장 가까운 정산일
//   - 이름·금액·계좌는 안 보여 줌 · 줄을 누르면 그 회사로 바꾸고 그 회사 정산 화면으로 (switchCompany가 내 회사인지 다시 확인)
//   - 다른 회사에 지급 전이 없으면 칸 자체를 안 띄움 · 못 읽은 회사는 조용히 뺌 · 읽기만 (지급 처리·계산 규칙은 그대로)
//   - 카드 0.25초 올라옴 · 정산일 지남 글자 0.25초 톡 · 움직임 줄이기면 없음
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { unpaidByJob } from '@/lib/data'
import type { AdminUser } from '@/lib/session'

const SHOW = 5
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

export default async function OtherCoUnpaid({ admin, today }: { admin: AdminUser; today: string }) {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 12)
  if (!mine.length) return null
  const all = await Promise.all(
    mine.map(async (c) => {
      const u = await unpaidByJob(c.id, today).catch(() => null)
      if (!u) return null
      const list = Object.values(u)
      if (!list.length) return null
      const people = list.reduce((t, j) => t + j.n, 0)
      const late = list.reduce((t, j) => t + (j.payday && j.payday <= today ? j.n : 0), 0)
      const next = list
        .map((j) => j.payday)
        .filter((d): d is string => !!d && d > today)
        .sort()[0]
      return { id: c.id, name: c.name, jobs: list.length, people, late, next: next ?? null }
    }),
  )
  const rows = all
    .filter((r): r is NonNullable<typeof r> => !!r && r.people > 0)
    .sort((a, b) => b.late - a.late || b.people - a.people || a.name.localeCompare(b.name, 'ko'))
  if (!rows.length) return null
  const shown = rows.slice(0, SHOW)
  const people = rows.reduce((t, r) => t + r.people, 0)
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" aria-labelledby="other-unpaid-h" data-other-unpaid>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="other-unpaid-h" className="min-w-0 truncate font-bold">
          <Icon name="building" /> 내 다른 회사 · 지급 전
        </h2>
        <span className="shrink-0 text-xs text-sub" data-other-unpaid-sum>
          회사 {rows.length}곳 · <b className="text-ink">{people}명</b>
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((r) => {
          const p = companyParts(r.name)
          return (
            <li key={r.id} data-other-unpaid-row={p.core.trim()}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={r.id} />
                <input type="hidden" name="back" value="/admin/reports" />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 정산으로 바꾸는 중…"
                  track="다른 회사 정산으로 바꾸기"
                >
                  <CompanyMark name={r.name} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" title={r.name}>
                      {p.pre && <span className={legal}>{p.pre}</span>}
                      {p.core}
                      {p.post && <span className={legal}>{p.post}</span>}
                    </span>
                    <span className="block truncate text-xs text-sub" data-other-unpaid-sub>
                      행사 {r.jobs}개 ·{' '}
                      {r.late > 0 ? (
                        <b className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-rose-600 motion-reduce:animate-none" data-other-unpaid-late>
                          정산일 지남 {r.late}명
                        </b>
                      ) : r.next ? (
                        <span data-other-unpaid-next>{md(r.next)} 지급 예정</span>
                      ) : (
                        <span className="text-mute">정산일 안 정함</span>
                      )}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${r.late > 0 ? 'text-rose-600' : 'text-ink'}`} data-other-unpaid-n>
                    {r.people}명
                  </span>
                  <span aria-hidden className="shrink-0 text-mute">
                    ›
                  </span>
                </SubmitButton>
              </form>
            </li>
          )
        })}
      </ul>
      {rows.length > SHOW && <p className="text-xs text-mute">외 {rows.length - SHOW}곳</p>}
    </section>
  )
}
