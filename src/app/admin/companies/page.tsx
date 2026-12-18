import type { Metadata } from 'next'
import { removeCompanyAdmin, setCompanyActive, setCompanyVerified, switchCompany } from '@/app/actions/company'
import { AddAdminForm, CreateCompanyForm, ScrollToNewCompany } from '@/components/company' // ✏️ 정기 개선 2026-12-03 16:36: ScrollToNewCompany
import CompanyFinder, { JumpToNewCompany } from '@/components/CompanyFinder' // ✏️ 정기 개선 2026-12-18 14:35: 새로 추가 (회사 찾기 · 상태 칩 · '+ 새 회사')
import { phoneFmt } from '@/lib/format'
import { ContactButtons } from '@/components/Contact'
import Flash from '@/components/Flash'
import { ConfirmSubmit } from '@/components/ui'
import { platformCompanyId } from '@/lib/data'
import { db, must } from '@/lib/db'
import { requireSuper } from '@/lib/session'
import { companyRatings } from '@/lib/community'
import { kstDate } from '@/lib/time'
import { isBizNo, isUuid } from '@/lib/validate' // ✏️ 정기 개선 2026-11-29 04:36 · 2026-12-03 16:36: isUuid (?new= 확인)

export const metadata: Metadata = { title: '회사 관리' }

/** 최고 관리자: 회사 만들기 · 회사별 관리자 초대·빼기 · 회사 사용 중지 */
export default async function CompaniesPage(props: PageProps<'/admin/companies'>) {
  const admin = await requireSuper()
  const sp = await props.searchParams
  const [companies, memberRows, platformId] = await Promise.all([
    db()
      .from('companies')
      .select('id, company_name, ceo_name, business_no, contact_name, contact_phone, active, verified, created_at')
      .order('created_at')
      .then(
        (r) =>
          must(r) as {
            id: string
            company_name: string
            ceo_name: string | null
            business_no: string | null
            contact_name: string | null
            contact_phone: string | null
            active: boolean
            verified?: boolean | null
            created_at: string
          }[],
      ),
    db()
      .from('company_members')
      .select('company_id, user_id, role')
      .then((r) => must(r) as { company_id: string; user_id: string; role: string }[]),
    platformCompanyId(),
  ])
  const ids = [...new Set(memberRows.map((m) => m.user_id))]
  const people = new Map(
    (ids.length ? (must(await db().from('users').select('id, name, phone').in('id', ids)) as { id: string; name: string; phone: string }[]) : []).map(
      (u) => [u.id, u],
    ),
  )
  const members = memberRows.map((m) => ({ ...m, user: people.get(m.user_id) ?? null }))
  // 회사별 한눈에: 모집 중 공고 · 이번 달 출근한 근무자 · 근무자 후기 (못 읽으면 칸만 비움)
  const today = kstDate()
  const monthStart = `${today.slice(0, 7)}-01`
  const [openJobs, monthAtt, ratings] = await Promise.all([
    db()
      .from('jobs')
      .select('company_id, status, end_date')
      .eq('status', 'open')
      .gte('end_date', today)
      .limit(5000)
      .then((r) => (r.data ?? []) as { company_id: string; status: string; end_date: string }[], () => []),
    db()
      .from('attendance')
      .select('company_id, user_id, work_date, clock_in')
      .gte('work_date', monthStart)
      .not('clock_in', 'is', null)
      .limit(20000)
      .then((r) => (r.data ?? []) as { company_id: string; user_id: string; work_date: string; clock_in: string | null }[], () => []),
    companyRatings(companies.map((c) => c.id)),
  ])
  const stats = (id: string) => ({
    open: openJobs.filter((j) => j.company_id === id && j.status === 'open' && j.end_date >= today).length,
    worked: new Set(monthAtt.filter((a) => a.company_id === id && a.clock_in && a.work_date >= monthStart && a.work_date <= today).map((a) => a.user_id)).size,
    rating: ratings[id] ?? null,
  })
  // 확인을 기다리는 회사를 맨 위로 (오래 기다린 순) → 쓰는 회사 → 사용 중지 — 새로 가입한 회사가 맨 아래에 묻히지 않게 (정기 개선 2026-11-21 17:35)
  const rank = (c: (typeof companies)[number]) => (c.active && c.verified === false ? 0 : c.active ? 1 : 2)
  companies.sort((a, b) => rank(a) - rank(b) || a.created_at.localeCompare(b.created_at))
  // 직접 가입해 확인을 기다리는 회사 (확인 전에는 해피워크 전체 회원 명단을 못 봄)
  const waiting = companies.filter((c) => c.active && c.verified === false)
  // ✏️ 정기 개선 2026-12-03 16:36: 방금 만든 회사 (?new=id · 목록에 있는 회사만) — 그 카드로 내려가 '방금 만듦' + 테두리 한 번 · 안내는 떠 있는 알림으로 (내려가도 보이게)
  const newId = typeof sp.new === 'string' && isUuid(sp.new) && companies.some((c) => c.id === sp.new) ? sp.new : undefined
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Flash m={sp.m} floating={!!newId /* ✏️ 정기 개선 2026-12-03 16:36 */} />
      {newId && <ScrollToNewCompany id={`company-${newId}`} />}
      <div>
        {/* ✏️ 정기 개선 2026-12-18 14:35: 회사가 2곳 이상이면 제목 오른쪽에 '+ 새 회사' (맨 아래 만들기 칸으로 내려가 이름 칸에 커서)
            예전: <h1 className="text-2xl font-extrabold">회사 관리</h1> (제목만) */}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold">회사 관리</h1>
          {companies.length >= 2 && <JumpToNewCompany />}
        </div>
        <p className="mt-1 text-sm text-sub">
          회사마다 공고·근무자 기록·서류·문의·외주가 따로 관리돼요. 근무자는 한 번 가입하면 모든 회사 공고에 지원할 수 있어요.
        </p>
      </div>

      {waiting.length > 0 && (
        <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" data-companies-waiting={waiting.length}>
          <p>
            🏢 직접 가입해 <b>확인을 기다리는 회사 {waiting.length}곳</b>이 있어요. 담당자에게 연락해 실제 회사인지 확인한 뒤 &lsquo;확인 완료&rsquo;를 눌러 주세요. 확인 전에도 공고·지원자 관리는 쓸 수 있고, 전체 회원 명단만 확인 뒤에 열려요.
          </p>
          {/* 확인할 회사(맨 위)로 바로 · 그 카드 테두리가 한 번 반짝 */}
          <a href={`#company-${waiting[0].id}`} className="tap mt-1.5 inline-block font-bold text-amber-800 underline underline-offset-2" data-companies-waiting-go>
            확인할 회사 보기 ↓
          </a>
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-18 14:35: 회사 카드 목록을 '회사 찾기 · 상태 칩'으로 감쌈 (4곳 이상일 때만 칸이 보이고, 적으면 예전 그대로)
          찾는 말은 이 화면 카드에 이미 보이는 것만 (상호 · 대표 · 사업자번호 · 문의 담당자) · 예전: <div className="space-y-3">{companies.map(…)}</div> 그대로 */}
      <CompanyFinder
        list={companies.map((c) => ({
          id: c.id,
          state: c.verified === false && c.active ? ('waiting' as const) : c.active ? ('active' as const) : ('off' as const),
          q: [c.company_name, c.ceo_name, c.business_no, c.business_no?.replace(/\D/g, ''), c.contact_name]
            .filter(Boolean)
            .join('|')
            .toLowerCase()
            .replace(/[\s-]/g, ''),
        }))}
      >
      <div className="space-y-3">
        {companies.map((c) => {
          const list = members.filter((m) => m.company_id === c.id)
          const st = stats(c.id)
          return (
            <section
              key={c.id}
              id={`company-${c.id}`}
              className={`card scroll-mt-24 space-y-3 ${c.active ? '' : 'opacity-60'}`}
              data-target-flash
              data-company-card={c.verified === false && c.active ? 'waiting' : c.active ? 'active' : 'off'}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold">
                    {c.company_name}
                    {c.id === platformId && <span className="badge ml-1.5 bg-brand-50 align-middle text-brand-700">기본 회사</span>}
                    {/* ✏️ 정기 개선 2026-12-03 16:36: 방금 만든 회사 — 이름 옆 '방금 만듦' (0.25초 톡 · 움직임 줄이기면 없음) */}
                    {c.id === newId && (
                      <span className="badge ml-1.5 animate-pop bg-emerald-50 align-middle text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-company-new>
                        방금 만듦
                      </span>
                    )}
                    {!c.active && <span className="badge ml-1.5 bg-gray-100 align-middle text-mute">사용 중지</span>}
                    {c.verified === false && <span className="badge ml-1.5 bg-amber-50 align-middle text-amber-700">확인 전</span>}
                  </h2>
                  <p className="text-sm text-sub">{[c.ceo_name && `대표 ${c.ceo_name}`, c.business_no].filter(Boolean).join(' · ') || '회사 정보는 회사 설정에서'}</p>
                  {/* ✏️ 정기 개선 2026-11-29 04:36: 확인 전 회사는 사업자등록번호를 국세청 계산법으로 미리 점검 (회사 설정 칸과 같은 기준)
                      '확인 완료' 전에 잘못 친 번호·지어낸 번호가 눈에 띄게 — 맞으면 초록 한 마디, 다르면 빨강, 없으면 노랑 (0.25초 톡 · 움직임 줄이기면 없음) */}
                  {c.verified === false && c.active && (
                    <p
                      className={`mt-0.5 inline-block animate-pop text-xs font-semibold [animation-duration:250ms] motion-reduce:animate-none ${
                        !c.business_no ? 'text-amber-700' : isBizNo(c.business_no) ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                      data-company-bizno={!c.business_no ? 'none' : isBizNo(c.business_no) ? 'ok' : 'bad'}
                    >
                      {!c.business_no ? '사업자등록번호 없음 · 연락해서 받아 주세요' : isBizNo(c.business_no) ? '✓ 번호 형식 맞음' : '번호 형식이 달라요 · 사업자등록증과 맞춰 보세요'}
                    </p>
                  )}
                  {c.verified === false && (c.contact_name || c.contact_phone) && (
                    <>
                      <p className="text-sm text-sub">{[c.contact_name && `담당 ${c.contact_name}`, `가입 ${c.created_at.slice(0, 10)}`].filter(Boolean).join(' · ')}</p>
                      {/* 확인하려면 전화가 먼저 — 번호 옆에 바로 전화·문자 */}
                      {c.contact_phone && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm" data-company-contact>
                          <ContactButtons phone={c.contact_phone} name={c.contact_name ?? undefined} />
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {c.active && (
                    <form action={switchCompany}>
                      <input type="hidden" name="company" value={c.id} />
                      <button className={c.id === admin.companyId ? 'chip-primary' : 'chip'}>{c.id === admin.companyId ? '보는 중' : '이 회사로'}</button>
                    </form>
                  )}
                  {c.verified === false && c.active && (
                    <form action={setCompanyVerified.bind(null, c.id, true)}>
                      {/* ✏️ 정기 개선 2026-11-29 04:36: 번호가 없거나 형식이 다르면 누를 때 한 번 더 그 말을 (맞으면 예전 문구 그대로) */}
                      <ConfirmSubmit
                        className="chip-primary"
                        confirmText={c.business_no && isBizNo(c.business_no) ? '확인할까요? 전체 회원 명단이 열려요' : c.business_no ? '번호 형식이 달라요 · 그래도 확인할까요?' : '번호가 없어요 · 그래도 확인할까요?'}
                      >
                        확인 완료
                      </ConfirmSubmit>
                    </form>
                  )}
                  {c.id !== platformId && (
                    <form action={setCompanyActive.bind(null, c.id, !c.active)}>
                      <ConfirmSubmit className="chip" confirmText={c.active ? '중지할까요? 모집 중 공고는 마감돼요' : '다시 사용할까요?'}>
                        {c.active ? '사용 중지' : '다시 사용'}
                      </ConfirmSubmit>
                    </form>
                  )}
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-1.5 rounded-xl bg-bg p-2 text-center" data-company-stats>
                {(
                  [
                    ['모집 중', `${st.open}건`],
                    [`${Number(today.slice(5, 7))}월 근무`, `${st.worked}명`],
                    ['후기', st.rating ? `★${st.rating.avg.toFixed(1)} (${st.rating.count})` : '-'],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-xs text-mute">{k}</dt>
                    {/* ✏️ 정기 개선 2026-11-29 04:36: 0건·0명·'-'은 흐리게 (꼭 필요한 숫자만 진하게 · 새 회사 카드가 0으로 가득해 보이지 않게) */}
                    <dd className={`truncate font-bold tabular-nums ${/^(0(건|명)|-)$/.test(v) ? 'text-mute' : ''}`} data-company-stat-zero={/^(0(건|명)|-)$/.test(v) || undefined}>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
              <div>
                <h3 className="mb-1 text-sm font-semibold text-sub">관리자 {list.length}명</h3>
                {list.length === 0 ? (
                  <p className="text-sm text-mute">아직 관리자가 없어요. 아래에서 초대해 주세요.</p>
                ) : (
                  <ul className="divide-y divide-line rounded-xl bg-bg px-3">
                    {list.map((m) => (
                      <li key={m.user_id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <span className="min-w-0">
                          <b>{m.user?.name ?? '알 수 없음'}</b>{' '}
                          <span className="whitespace-nowrap text-mute">{m.user ? phoneFmt(m.user.phone) : ''}</span>
                          {m.role === 'owner' && <span className="badge ml-1 bg-ink text-white">대표</span>}
                        </span>
                        {m.user_id !== admin.id && (
                          <form action={removeCompanyAdmin.bind(null, c.id, m.user_id)} className="shrink-0">
                            <ConfirmSubmit className="text-xs font-semibold text-rose-600" confirmText="뺄까요?">
                              빼기
                            </ConfirmSubmit>
                          </form>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {c.active && <AddAdminForm companyId={c.id} />}
            </section>
          )
        })}
      </div>
      </CompanyFinder>

      {/* ✏️ 정기 개선 2026-12-18 14:35: id·scroll-mt·data-target-flash 더함 ('+ 새 회사'로 내려올 곳 · 테두리 한 번) — 예전: <section className="card space-y-3"> */}
      <section id="new-company" className="card scroll-mt-24 space-y-3" data-target-flash>
        <h2 className="section-title mb-0">새 회사 만들기</h2>
        {/* ✏️ 정기 개선 2026-12-03 16:36: 이미 있는 회사 이름을 넘겨 같은 이름이면 알려 줌 (최고 관리자 화면에 이미 보이는 목록만) */}
        <CreateCompanyForm existing={companies.map((c) => ({ id: c.id, name: c.company_name, active: c.active }))} />
      </section>
    </div>
  )
}
