import type { Metadata } from 'next'
import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import LiveNumber from '@/components/LiveNumber'
import Flash from '@/components/Flash'
import { ConfirmSubmit } from '@/components/ui'
import { setCompanyVerified } from '@/app/actions/company'
import { ago } from '@/lib/community'
import { allPages, db } from '@/lib/db'
import { requireOpsOwner } from '@/lib/session'
import { kstDate } from '@/lib/time'
import { isBizNo } from '@/lib/validate' // ✏️ 정기 개선 2026-12-01 05:36: 확인 기다리는 회사의 사업자등록번호 형식 확인 (회사 관리 화면과 같은 검사)
import { ROLE_LABEL, screenName } from '@/lib/usage'

export const metadata: Metadata = { title: '전체 현황' }

type Ev = {
  session: string
  role: string
  path: string
  kind: string
  label: string | null
  at: string
}
type Co = {
  id: string
  company_name: string
  ceo_name: string | null
  business_no: string | null
  verified?: boolean | null
  active: boolean
  created_at: string
  /** ✏️ 정기 개선 2026-12-01 07:36: 문의 연락처 (확인 기다리는 회사에 바로 전화) */
  contact_phone?: string | null
}

const DAY = 86_400_000
const WEEK = ['일', '월', '화', '수', '목', '금', '토']

/** 숫자 칸 (이름 한 줄 · 큰 숫자 · 작은 설명) — 누르면 자세한 화면으로 */
function Tile({ label, value, sub, href, icon, tone }: { label: string; value: number; sub?: string; href: string; icon: IconName; tone: string }) {
  return (
    <Link href={href} className="card-link block min-w-0 px-4 py-3" data-ops-tile>
      <p className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold text-mute">{label}</span>
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-sm ${tone}`}>
          <Icon name={icon} />
        </span>
      </p>
      {/* 숫자가 0에서 올라감 (움직임 줄이기 설정이면 바로) */}
      {/* ✏️ 정기 개선 2026-11-30 23:36: 0이면 숫자를 흐리게 (값은 그대로 · 예전: 0도 진한 검정) */}
      <p className={`mt-0.5 text-[26px] leading-tight font-extrabold tabular-nums ${value === 0 ? 'text-mute' : ''}`} data-ops-zero={value === 0 ? '' : undefined}>
        <LiveNumber value={value} countUp />
      </p>
      {sub && <p className="truncate text-xs text-sub">{sub}</p>}
    </Link>
  )
}

/**
 * 운영센터 (/ops · 관리자 화면 밖 따로 · 최상위 관리자 한 사람만 — lib/owner · 사용자 요청 2026-11-07 "회사들 관리하는 별도 메뉴 · 이용통계 · 오류", 2026-11-09 "아예 다른 페이지 · 송순민에게만").
 * 회사 현황(확인 전·새 회사·회사별 활동) · 이용 통계(7일 방문·가입·지원·출근) · 화면 오류와 답답한 곳 · 처리할 신고를 한 화면에.
 * 자세한 것은 회사 관리·인사이트·커뮤니티 관리로 이어짐 · 이름·연락처는 보여 주지 않음
 */
export default async function OpsPage(props: PageProps<'/ops'>) {
  await requireOpsOwner()
  const sp = await props.searchParams
  const now = Date.now()
  const today = kstDate()
  const since7 = new Date(now - 7 * DAY).toISOString()
  const days = Array.from({ length: 7 }, (_, i) => kstDate(new Date(now - (6 - i) * DAY)))
  const count = (q: PromiseLike<{ count: number | null; error: unknown }>) => Promise.resolve(q).then((r) => (r.error ? 0 : (r.count ?? 0)))
  const rows = <T,>(q: PromiseLike<{ data: unknown; error: unknown }>) => Promise.resolve(q).then((r) => (r.error ? [] : ((r.data ?? []) as T[])))

  const [companies, members, signups, apps, atts, openJobs, reports, events, everJobs] = await Promise.all([
    // ✏️ 정기 개선 2026-12-01 07:36: 문의 연락처도 (확인 기다리는 회사에 번호를 물어볼 때 바로 전화)
    rows<Co>(db().from('companies').select('id, company_name, ceo_name, business_no, verified, active, created_at, contact_phone').order('created_at')),
    count(db().from('users').select('id', { count: 'exact', head: true }).eq('role', 'worker').eq('active', true)),
    rows<{ created_at: string; member_type: string | null }>(db().from('users').select('created_at, member_type').eq('role', 'worker').gte('created_at', since7).limit(5000)),
    // 1000줄이 넘으면 DB가 말없이 잘라서 끝까지 나눠 받음 (바쁜 주에 지원·근무 숫자가 적게 보이지 않게)
    allPages<{ company_id: string; created_at: string }>((a, b) => db().from('applications').select('company_id, created_at').gte('created_at', since7).order('id').range(a, b)).catch(() => []),
    allPages<{ company_id: string; work_date: string; user_id: string }>((a, b) => db().from('attendance').select('company_id, work_date, user_id').gte('work_date', days[0]).order('id').range(a, b)).catch(() => []),
    rows<{ company_id: string; end_date: string; status: string }>(db().from('jobs').select('company_id, end_date, status').eq('status', 'open').gte('end_date', today).limit(5000)),
    count(db().from('community_reports').select('id', { count: 'exact', head: true }).is('resolved_at', null)),
    allPages<Ev>((a, b) => db().from('usage_events').select('session, role, path, kind, label, at').gte('at', since7).order('at', { ascending: false }).order('id', { ascending: false }).range(a, b)).catch(() => [] as Ev[]),
    // ✏️ 정기 개선 2026-11-30 23:36: 공고를 한 번이라도 올린 회사 (회사 id만 · 아래 '공고를 아직 안 올린 회사'용)
    allPages<{ company_id: string }>((a, b) => db().from('jobs').select('company_id').order('id').range(a, b)).catch(() => [] as { company_id: string }[]),
  ])

  // ── 회사 ── (사용 중인 회사만)
  const cos = companies.filter((c) => c.active)
  const waiting = cos.filter((c) => c.verified === false)
  const fresh = cos.filter((c) => c.created_at >= since7)
  const by = <T extends { company_id: string }>(list: T[]) => list.reduce((m, x) => m.set(x.company_id, (m.get(x.company_id) ?? 0) + 1), new Map<string, number>())
  const appsBy = by(apps.filter((a) => a.created_at >= since7))
  const attsBy = by(atts.filter((a) => a.work_date >= days[0]))
  const jobsBy = by(openJobs.filter((j) => j.status === 'open' && j.end_date >= today))
  const busy = cos
    .map((c) => ({
      c,
      jobs: jobsBy.get(c.id) ?? 0,
      apps: appsBy.get(c.id) ?? 0,
      shifts: attsBy.get(c.id) ?? 0,
    }))
    .filter((x) => x.jobs + x.apps + x.shifts > 0)
    .sort((a, b) => b.shifts + b.apps - (a.shifts + a.apps) || b.jobs - a.jobs)
    .slice(0, 8)
  const idle = cos.length - cos.filter((c) => (jobsBy.get(c.id) ?? 0) + (appsBy.get(c.id) ?? 0) + (attsBy.get(c.id) ?? 0) > 0).length
  // ✏️ 정기 개선 2026-11-30 23:36: 가입하고 하루가 지났는데 공고를 한 번도 안 올린 회사 — 새 회사가 어디서 멈췄는지 운영자가 바로 보고 연락하게
  // (오래 기다린 회사 먼저 · 5곳까지 이름 · 나머지는 수만)
  const posted = new Set(everJobs.map((j) => j.company_id))
  const unstarted = cos.filter((c) => !posted.has(c.id) && now - Date.parse(c.created_at) >= DAY).sort((a, b) => a.created_at.localeCompare(b.created_at))

  // ── 이용 ── (탭마다 바뀌는 무작위 값 = 방문 1번)
  const ev = events.filter((e) => e.at >= since7)
  const views = ev.filter((e) => e.kind === 'view')
  const dayOf = (iso: string) => kstDate(new Date(iso))
  const perDay = days.map((d) => new Set(views.filter((v) => dayOf(v.at) === d).map((v) => v.session)).size)
  const peak = Math.max(1, ...perDay)
  const visits7 = new Set(views.map((v) => v.session)).size
  const roleVisits = [...views.reduce((m, v) => m.set(v.role, (m.get(v.role) ?? new Set<string>()).add(v.session)), new Map<string, Set<string>>())]
    .map(([role, s]) => ({ role, n: s.size }))
    .sort((a, b) => b.n - a.n)
  const todayShifts = atts.filter((a) => a.work_date === today)
  const signupToday = signups.filter((u) => dayOf(u.created_at) === today).length

  // ── 문제 ── 화면에 뜬 오류 · 같은 곳을 연달아 누른 곳 (답답함)
  const spots = (kind: 'error' | 'rage') => {
    const m = new Map<
      string,
      {
        label: string
        path: string
        n: number
        sessions: Set<string>
        last: string
      }
    >()
    for (const e of ev) {
      if (e.kind !== kind || !e.label) continue
      const k = `${e.path}|${e.label}`
      const r = m.get(k) ?? {
        label: e.label,
        path: e.path,
        n: 0,
        sessions: new Set<string>(),
        last: e.at,
      }
      r.n++
      r.sessions.add(e.session)
      if (e.at > r.last) r.last = e.at
      m.set(k, r)
    }
    return [...m.values()].sort((a, b) => b.sessions.size - a.sessions.size || b.n - a.n)
  }
  const errors = spots('error')
  const rage = spots('rage')
  const errorsToday = ev.filter((e) => e.kind === 'error' && dayOf(e.at) === today).length

  const todo = [
    waiting.length > 0 && {
      href: '#ops-waiting',
      text: `확인 기다리는 회사 ${waiting.length}곳`,
      tone: 'amber',
    },
    reports > 0 && {
      href: '/admin/community',
      text: `처리 안 한 커뮤니티 신고 ${reports}건`,
      tone: 'rose',
    },
    errors.length > 0 && {
      href: '#ops-errors',
      text: `7일 동안 화면 오류 ${errors.length}가지`,
      tone: 'rose',
    },
  ].filter((x): x is { href: string; text: string; tone: string } => !!x)

  return (
    <div className="space-y-4" data-ops>
      <div>
        {/* 머리줄이 '운영센터'라 제목은 내용만 (같은 말 반복 안 함) */}
        <h1 className="text-2xl font-extrabold">전체 현황</h1>
        <p className="text-sm text-sub">모든 회사 · 최근 7일</p>
      </div>

      <Flash m={sp.m} />

      {/* 지금 할 일 (없으면 '괜찮아요') */}
      <section className="card p-0" data-ops-todo>
        {todo.length ? (
          <ul className="divide-y divide-line">
            {todo.map((t) => (
              <li key={t.text}>
                <Link href={t.href} className="flex items-center gap-2.5 px-4 py-3 text-sm font-semibold active:bg-bg">
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${t.tone === 'rose' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                  <span className="min-w-0 flex-1 truncate">{t.text}</span>
                  <span className="shrink-0 text-xs text-mute">보기 →</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-emerald-700">
            <Icon name="check" /> 지금 처리할 일이 없어요
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-ops-tiles>
        <Tile
          label="회사"
          value={cos.length}
          sub={waiting.length ? `확인 전 ${waiting.length} · 새 회사 ${fresh.length}` : `새 회사 ${fresh.length}곳 (7일)`}
          href="/admin/companies"
          icon="building"
          tone="bg-brand-50 text-brand-600"
        />
        <Tile label="방문 (7일)" value={visits7} sub={`오늘 ${perDay[6].toLocaleString('ko-KR')}번`} href="/admin/insights?d=7" icon="eye" tone="bg-sky-50 text-sky-600" />
        <Tile label="근무자 회원" value={members} sub={`새 가입 ${signups.length}명 · 오늘 ${signupToday}`} href="/admin/workers" icon="users" tone="bg-emerald-50 text-emerald-600" />
        <Tile label="오늘 출근" value={todayShifts.length} sub={`지원 ${apps.length.toLocaleString('ko-KR')}건 (7일)`} href="/admin/insights?d=7" icon="clock" tone="bg-amber-50 text-amber-600" />
      </div>

      {/* 날마다 방문 (막대) */}
      <section className="card space-y-3 p-4" data-ops-visits>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-bold">날마다 방문</h2>
          <Link href="/admin/insights?d=7" className="shrink-0 text-xs font-semibold text-brand-600">
            인사이트 →
          </Link>
        </div>
        <ol className="grid h-28 grid-cols-7 items-end gap-1.5" aria-label="최근 7일 방문 수">
          {days.map((d, i) => (
            <li key={d} className="flex h-full min-w-0 flex-col items-center justify-end gap-1">
              {/* ✏️ 정기 개선 2026-12-01 07:36: 0인 날은 숫자를 흐리게 (값은 그대로 · 예전: 0도 같은 진하기) */}
              <span className={`text-[11px] font-semibold tabular-nums ${perDay[i] === 0 ? 'text-mute' : 'text-sub'}`} data-ops-day={perDay[i]}>
                {perDay[i]}
              </span>
              {/* 막대가 아래에서 차례로 자람 (움직임 줄이기 설정이면 바로) */}
              <span
                className={`w-full origin-bottom animate-grow-up rounded-t-md ${i === 6 ? 'bg-brand-500' : 'bg-brand-200'}`}
                style={{ height: `${Math.max(4, Math.round((perDay[i] / peak) * 72))}px`, animationDelay: `${120 + i * 40}ms` }}
              />
              <span className={`text-[11px] ${i === 6 ? 'font-bold text-ink' : 'text-mute'}`}>{i === 6 ? '오늘' : WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}</span>
            </li>
          ))}
        </ol>
        {roleVisits.length > 0 && (
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-sub" data-ops-roles>
            {roleVisits.map((r) => (
              <span key={r.role} className="whitespace-nowrap">
                {ROLE_LABEL[r.role] ?? r.role} <b className="text-ink tabular-nums">{r.n}</b>
              </span>
            ))}
          </p>
        )}
      </section>

      {/* 화면 오류 · 답답한 곳 */}
      <section id="ops-errors" className="card scroll-mt-20 p-0" data-ops-errors>
        <div className="flex items-baseline justify-between gap-2 px-4 pt-3.5 pb-2">
          <h2 className="font-bold">화면 오류</h2>
          <span className="shrink-0 text-xs text-mute">오늘 {errorsToday}번</span>
        </div>
        {errors.length === 0 ? (
          <p className="px-4 pb-3.5 text-sm text-sub">7일 동안 화면에 뜬 오류가 없어요</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {errors.slice(0, 8).map((e) => (
              <li key={`${e.path}|${e.label}`} className="px-4 py-2.5 text-sm" data-ops-error>
                <p className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 font-semibold break-words select-all">{e.label}</span>
                  <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums">{e.sessions.size}명</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-mute">
                  {screenName(e.path)} · {e.n}번 · 마지막 {ago(e.last, now)}
                </p>
              </li>
            ))}
          </ul>
        )}
        {rage.length > 0 && (
          <div className="border-t border-line px-4 py-3" data-ops-rage>
            <p className="text-xs font-semibold text-sub">답답한 곳 (같은 곳을 연달아 누름)</p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {rage.slice(0, 5).map((r) => (
                <li key={`${r.path}|${r.label}`} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">
                    {r.label} <span className="text-xs text-mute">· {screenName(r.path)}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-amber-700 tabular-nums">{r.sessions.size}명</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 확인 기다리는 회사: 회사 관리까지 가지 않고 여기서 바로 확인 (확인하면 전체 회원 명단·번호로 추가가 열림) */}
      {waiting.length > 0 && (
        <section id="ops-waiting" className="card scroll-mt-20 p-0" data-ops-waiting>
          <div className="flex items-baseline justify-between gap-2 px-4 pt-3.5 pb-2">
            <h2 className="font-bold">확인 기다리는 회사</h2>
            <Link href="/admin/companies" className="shrink-0 text-xs font-semibold text-brand-600">
              자세히 →
            </Link>
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {waiting.slice(0, 5).map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-2.5" data-ops-waiting-row>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{c.company_name}</b>
                  <span className="block truncate text-xs text-sub">{[c.business_no, c.ceo_name && `대표 ${c.ceo_name}`, `${ago(c.created_at, now)} 가입`].filter(Boolean).join(' · ')}</span>
                  {/* ✏️ 정기 개선 2026-12-01 05:36: 번호 형식 한 줄 (회사 관리 화면과 같은 말 · 0.25초 톡 · 움직임 줄이기면 없음) — 여기서 바로 '확인'을 누르기 전에 */}
                  <span
                    className={`block w-fit animate-pop truncate text-xs font-semibold [animation-duration:250ms] motion-reduce:animate-none ${
                      !c.business_no ? 'text-amber-700' : isBizNo(c.business_no) ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                    data-ops-bizno={!c.business_no ? 'none' : isBizNo(c.business_no) ? 'ok' : 'bad'}
                  >
                    {!c.business_no ? '사업자등록번호 없음' : isBizNo(c.business_no) ? '✓ 번호 형식 맞음' : '번호 형식이 달라요'}
                  </span>
                  {/* ✏️ 정기 개선 2026-12-01 07:36: 번호가 없거나 다르면 그 회사 문의 연락처로 바로 전화 (회사 관리 화면까지 가지 않게 · 0.25초 톡 · 움직임 줄이기면 없음) */}
                  {c.contact_phone && !(c.business_no && isBizNo(c.business_no)) && (
                    <a
                      href={`tel:${c.contact_phone.replace(/[^\d+]/g, '')}`}
                      className="mt-1 inline-flex w-fit animate-pop items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 transition [animation-duration:250ms] active:scale-95 motion-reduce:animate-none"
                      data-ops-call
                    >
                      <Icon name="phone" /> 전화해서 번호 받기
                    </a>
                  )}
                </span>
                <form action={setCompanyVerified.bind(null, c.id, true)} className="shrink-0">
                  <input type="hidden" name="back" value="/ops" />
                  {/* ✏️ 정기 개선 2026-12-01 05:36: 번호가 없거나 형식이 다르면 한 번 더 누를 때 그 까닭을 말함 (맞으면 예전 문구 그대로) */}
                  <ConfirmSubmit
                    className="chip-primary whitespace-nowrap"
                    confirmText={!c.business_no ? '번호 없음 · 한 번 더' : isBizNo(c.business_no) ? '한 번 더 누르면 확인' : '번호 다름 · 한 번 더'}
                    track="운영 센터 회사 확인"
                  >
                    확인
                  </ConfirmSubmit>
                </form>
              </li>
            ))}
          </ul>
          {waiting.length > 5 && <p className="border-t border-line px-4 py-2.5 text-xs text-mute">나머지 {waiting.length - 5}곳은 회사 관리에서</p>}
        </section>
      )}

      {/* 회사별 활동 */}
      <section className="card p-0" data-ops-companies>
        <div className="flex items-baseline justify-between gap-2 px-4 pt-3.5 pb-2">
          <h2 className="font-bold">회사별 활동</h2>
          <Link href="/admin/companies" className="shrink-0 text-xs font-semibold text-brand-600">
            회사 관리 →
          </Link>
        </div>
        {busy.length === 0 ? (
          <p className="px-4 pb-3.5 text-sm text-sub">7일 동안 활동한 회사가 없어요</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {busy.map(({ c, jobs, apps: n, shifts }) => (
              <li key={c.id} className="flex items-center gap-2 px-4 py-2.5 text-sm" data-ops-company>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {c.company_name}
                  {c.verified === false && <span className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 align-[1px] text-[10px] font-bold text-amber-700">확인 전</span>}
                </span>
                <span className="shrink-0 text-xs text-sub tabular-nums">
                  모집 <b className="text-ink">{jobs}</b> · 지원 <b className="text-ink">{n}</b> · 출근 <b className="text-ink">{shifts}</b>
                </span>
              </li>
            ))}
          </ul>
        )}
        {idle > 0 && <p className="border-t border-line px-4 py-2.5 text-xs text-mute">7일 동안 조용한 회사 {idle}곳</p>}
        {/* ✏️ 정기 개선 2026-11-30 23:36: 공고를 아직 안 올린 회사 (이름 · 확인 전 · 며칠 전 가입) — 줄마다 0.25초 떠오름 (40ms씩 늦게 · 움직임 줄이기면 없음) */}
        {unstarted.length > 0 && (
          <div className="border-t border-line px-4 py-2.5" data-ops-unstarted>
            <p className="text-xs font-semibold text-amber-700">공고를 아직 안 올린 회사 {unstarted.length}곳</p>
            <ul className="mt-1.5 space-y-1">
              {unstarted.slice(0, 5).map((c, i) => (
                <li
                  key={c.id}
                  className="flex animate-rise items-center gap-2 text-sm [animation-duration:250ms] motion-reduce:animate-none"
                  style={{ animationDelay: `${i * 40}ms` }}
                  data-ops-unstarted-row
                >
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {c.company_name}
                    {c.verified === false && <span className="ml-1.5 rounded-full bg-amber-50 px-1.5 py-0.5 align-[1px] text-[10px] font-bold text-amber-700">확인 전</span>}
                  </span>
                  {/* ✏️ 정기 개선 2026-12-01 10:36: 가입하고 일주일이 넘었으면 날짜를 주황으로 (오래 멈춘 회사부터 눈에 띄게 · 예전: 늘 흐린 회색) */}
                  <span
                    className={`shrink-0 text-xs tabular-nums ${now - Date.parse(c.created_at) >= 7 * DAY ? 'font-semibold text-amber-700' : 'text-mute'}`}
                    data-ops-unstarted-age={Math.floor((now - Date.parse(c.created_at)) / DAY)}
                  >
                    {Math.floor((now - Date.parse(c.created_at)) / DAY)}일 전 가입
                  </span>
                  {/* ✏️ 정기 개선 2026-12-01 10:36: 그 회사 문의 연락처로 바로 전화 (첫 공고 올리기를 도와주게 · 연락처가 있을 때만 · 아이콘만 · 0.25초 톡 · 움직임 줄이기면 없음) */}
                  {c.contact_phone && (
                    <a
                      href={`tel:${c.contact_phone.replace(/[^\d+]/g, '')}`}
                      aria-label={`${c.company_name}에 전화`}
                      className="grid size-7 shrink-0 animate-pop place-items-center rounded-full bg-emerald-50 text-emerald-700 transition [animation-duration:250ms] active:scale-90 motion-reduce:animate-none"
                      data-ops-unstarted-call
                    >
                      <Icon name="phone" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {unstarted.length > 5 && <p className="mt-1 text-xs text-mute">외 {unstarted.length - 5}곳 · 회사 관리에서 볼 수 있어요</p>}
          </div>
        )}
      </section>

      <nav className="grid grid-cols-3 gap-2" aria-label="운영 메뉴" data-ops-links>
        {(
          [
            ['/admin/companies', 'building', '회사 관리'],
            ['/admin/insights', 'eye', '인사이트'],
            ['/admin/community', 'shield', '커뮤니티'],
          ] as const
        ).map(([href, icon, label]) => (
          <Link key={href} href={href} className="flex min-w-0 flex-col items-center gap-1 rounded-xl bg-white px-1 py-2.5 text-xs font-semibold text-sub ring-1 ring-line active:scale-95">
            <Icon name={icon} className="text-lg text-ink" />
            <span className="max-w-full truncate">{label}</span>
          </Link>
        ))}
      </nav>
      <p className="text-xs text-mute">방문은 탭을 연 횟수예요 (이름·연락처 없이 모은 기록). 운영자 본인의 이동은 세지 않아요.</p>
    </div>
  )
}
