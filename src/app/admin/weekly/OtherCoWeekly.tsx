// ✏️ 정기 개선 2026-12-19 16:35 — 새 파일: 주간 근무·주휴 화면 '내 다른 회사 · 주휴'
//   여러 회사를 맡은 관리자가 회사를 하나씩 바꿔 보지 않아도, 보고 있는 주에 다른 회사의 주휴 대상·개근하면 대상·근무 종료 안 찍힌 사람이 있는지 한눈에
//   - 내가 대표·관리자로 있는 다른 회사만 (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 · 정산 화면 '내 다른 회사 · 지급 전'과 같은 기준)
//   - 숫자는 회사마다 weeklyChecks(그 회사 company_id만 읽음 · 이 화면 위 '주휴수당' 칸과 같은 계산 · 주휴 규칙은 그대로) — 사람 수 · 주휴수당 합계만
//   - 이름·시급은 안 보여 줌 · 줄을 누르면 그 회사로 바꾸고 그 회사의 같은 주 주휴 화면으로 (switchCompany가 내 회사인지 다시 확인)
//   - 다른 회사에 대상·개근하면 대상·종료 안 찍힘이 하나도 없으면 칸 자체를 안 띄움 · 못 읽은 회사는 조용히 뺌 · 읽기만
//   - 카드 0.25초 올라옴 · '종료 안 찍힘' 글자 0.25초 톡 · 움직임 줄이기면 없음 · 관리자 화면에만 (주휴 정보는 관리자에게만)
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { won } from '@/lib/format'
import type { AdminUser } from '@/lib/session'
import { weeklyChecks } from '@/lib/weekly'

const SHOW = 5

export default async function OtherCoWeekly({ admin, ws, we, today }: { admin: AdminUser; ws: string; we: string; today: string }) {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 8)
  if (!mine.length) return null
  const all = await Promise.all(
    mine.map(async (c) => {
      const checks = await weeklyChecks(c.id, ws, we).catch(() => null)
      if (!checks) return null
      const eligible = checks.filter((x) => x.status === 'eligible').length
      const pending = checks.filter((x) => x.status === 'pending').length
      const amount = checks.filter((x) => x.status === 'eligible' || x.status === 'pending').reduce((t, x) => t + x.amount, 0)
      // 지난 날인데 근무 시작만 찍히고 종료가 없는 사람 (이 화면 '고치기 ›' 줄과 같은 기준 · 그날 급여·주휴가 계산되지 않음)
      const open = checks.filter((x) => x.days.some((d) => !d.done && !d.missed && d.attId && d.date < today)).length
      return { id: c.id, name: c.name, eligible, pending, amount, open }
    }),
  )
  const rows = all
    .filter((r): r is NonNullable<typeof r> => !!r && (r.eligible + r.pending > 0 || r.open > 0))
    // 종료 안 찍힘이 있는 회사 먼저 (그날 급여·주휴가 계산되지 않음) → 주휴수당 많은 순 → 짧은 이름 가나다 ('(주)' 같은 법인 표시는 순서에 안 씀)
    .sort((a, b) => b.open - a.open || b.amount - a.amount || companyParts(a.name).core.localeCompare(companyParts(b.name).core, 'ko'))
  if (!rows.length) return null
  const shown = rows.slice(0, SHOW)
  const total = rows.reduce((t, r) => t + r.amount, 0)
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" aria-labelledby="other-weekly-h" data-other-weekly>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="other-weekly-h" className="min-w-0 truncate font-bold">
          <Icon name="building" /> 내 다른 회사 · 주휴
        </h2>
        <span className="shrink-0 text-xs text-sub" data-other-weekly-sum>
          회사 {rows.length}곳 · <b className={total > 0 ? 'text-emerald-700' : 'text-mute'}>{won(total)}</b>
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((r) => {
          const p = companyParts(r.name)
          const people = r.eligible + r.pending
          return (
            <li key={r.id} data-other-weekly-row={p.core.trim()}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={r.id} />
                <input type="hidden" name="back" value={`/admin/weekly?w=${ws}`} />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 주휴로 바꾸는 중…"
                  track="다른 회사 주휴로 바꾸기"
                >
                  <CompanyMark name={r.name} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" title={r.name}>
                      {p.pre && <span className={legal}>{p.pre}</span>}
                      {p.core}
                      {p.post && <span className={legal}>{p.post}</span>}
                    </span>
                    <span className="block truncate text-xs text-sub" data-other-weekly-sub>
                      {/* '대상 n명' (요건 채움) · '개근하면 n명' (남은 근무 다 나오면) — 0명인 쪽은 안 씀 */}
                      {people > 0 ? (
                        [r.eligible > 0 && `대상 ${r.eligible}명`, r.pending > 0 && `개근하면 ${r.pending}명`].filter(Boolean).join(' · ')
                      ) : (
                        <span className="text-mute">주휴 대상 없음</span>
                      )}
                      {r.open > 0 && (
                        <>
                          {' · '}
                          <b className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-amber-700 motion-reduce:animate-none" data-other-weekly-open>
                            종료 안 찍힘 {r.open}명
                          </b>
                        </>
                      )}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${r.amount > 0 ? 'text-emerald-700' : 'text-mute'}`} data-other-weekly-amount>
                    {won(r.amount)}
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
