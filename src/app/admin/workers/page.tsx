import { pushEnabledIds } from '@/lib/push'
import Icon from '@/components/Icon'
import RosterLock, { RosterOpenBar, RosterTooMany } from '@/components/RosterLock'
import { ROSTER_MINUTES, rosterUnlockedFor, rosterViewAllowed } from '@/lib/rosterLock'
import type { Metadata } from 'next'
import Link from 'next/link'
import Avatar from '@/components/Avatar'
import { ContactButtons } from '@/components/Contact'
import { StarAvg } from '@/components/Stars'
import { allPages, byIds, db, must } from '@/lib/db' // ✏️ 정기 개선 2026-12-18 12:35: allPages 더함 (예전: { byIds, db, must })
import { requireAdmin, siteOrigin } from '@/lib/session'
import { GroupContact } from '@/components/GroupContact'
import { companyWorkerIds } from '@/lib/company'
import { isMemberType, MEMBER_TYPES } from '@/lib/members'
import type { MemberType } from '@/lib/types'
import { ageOn, fmtDate, kstDate } from '@/lib/time'
import Flash from '@/components/Flash'
import { ONLINE_MS, phoneFmt } from '@/lib/format'
import Presence from '@/components/Presence'
import SearchInput from '@/components/SearchInput'
import SortSelect from '@/components/SortSelect'
// ✏️ 정기 개선 2026-12-04 10:36: 고른 거르기 칩이 줄 밖에 숨지 않게
import ChipInView from '@/components/ChipInView'
import LevelBadge from '@/components/LevelBadge'
import { companyLevels } from '@/lib/xpCompany'
import { SIGNAL } from '@/lib/signals'
import { newAccountDate } from '@/lib/newAccount' // ✏️ 정기 개선 2026-12-05 01:36: 명단 '새 계좌 M/D'
// ✏️ 정기 개선 2026-11-29 12:36: 명단이 비었을 때 공고 모음 링크 공유 · 지원받는 공고 수 (공고 화면과 같은 기준)
import { ShareButton } from '@/components/ui'
import { workOver } from '@/lib/pay'
// ✏️ 정기 개선 2026-11-29 14:36: 관리자 명부에서 대표 관리자가 바로 초대 (회사 설정과 같은 초대 코드)
import { fmtJoinCode, joinCodeOf } from '@/lib/joinCode'
// ✏️ 정기 개선 2026-12-18 12:35: '내 다른 회사에서 일함' 칩 · 줄 배지 (회사 이름은 짧은 이름)
import { companyParts } from '@/components/CompanyMark'

export const metadata: Metadata = { title: '근무자' }

/** 정렬 기준인 값: 진한 글자 (나머지는 흐린 그대로) */
function SortHit({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? (
    <b className="font-semibold text-ink" data-sort-hit>
      {children}
    </b>
  ) : (
    <>{children}</>
  )
}

/** 명단에 더하는 우리 회사 근무자 최대 수 (100명씩 나눠 읽음) */
const MINE_MAX = 2000

type Row = {
  id: string
  name: string
  phone: string
  role: string
  member_type?: MemberType
  birth_date: string | null
  active: boolean
  bank_account_enc: string | null
  bank_changed_at?: string | null // ✏️ 정기 개선 2026-12-05 01:36: '새 계좌 M/D' 표시용
  photo_at: string | null
  created_at: string
  attendance: { work_date: string }[] | null
  ratings: { score: number }[] | null
  last_seen_at?: string | null
  // 레벨의 '내 정보 다 채우기' 점수만 봄 (화면에 그리지 않음)
  emergency_phone?: string | null
  address?: string | null
  careers?: unknown
}

/** 명단 정렬 (사용자 요청 2026-11-13 "명단도 정렬 여러가지로") · 처음은 최근 가입순 */
const SORTS = [
  { value: 'new', label: '최근 가입순' },
  { value: 'level', label: '레벨 높은 순' },
  // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수 높은 순 (이 회사 기록만 · 점수 없는 사람은 뒤) — 새로 추가
  { value: 'score', label: '성실 점수 높은 순' },
  { value: 'days', label: '근무 많은 순' },
  { value: 'recent', label: '최근 근무순' },
  { value: 'rating', label: '평점 높은 순' },
  { value: 'name', label: '이름순' },
] as const
type SortKey = (typeof SORTS)[number]['value']

export default async function WorkersPage(props: PageProps<'/admin/workers'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  // 관리자는 근무자(알바) 명단과 따로: '관리자 명부'
  // 명단 잠금 확인과 함께 미리 출발 (화면에는 잠금이 풀린 뒤에만 씀 — 예전에는 잠금 확인 → 관리자 목록 → 명단을 차례로 기다렸음)
  const membersP = db()
    .from('company_members')
    .select('user_id, role, created_at')
    .eq('company_id', admin.companyId)
    .order('created_at')
    .then((r) => (r.data ?? []) as { user_id: string; role: 'owner' | 'admin'; created_at: string }[])
  const workerIdsP = sp.view === 'admins' ? Promise.resolve([] as string[]) : companyWorkerIds(admin.companyId)
  membersP.then(undefined, () => {})
  workerIdsP.catch(() => {})
  // 보안: 명단은 관리자 본인 비밀번호를 한 번 더 넣어야 열림 (10분)
  const rosterLeft = await rosterUnlockedFor(admin.id)
  if (!rosterLeft) {
    const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === 'string' && k !== 'unlock' ? [[k, v]] : []))).toString()
    return <RosterLock next={`/admin/workers${qs ? `?${qs}` : ''}`} minutes={ROSTER_MINUTES} /* ✏️ 정기 개선 2026-12-31 04:35: others — 내가 관리자인 다른 회사도 같이 열린다는 줄 (예전: others 없음) */ others={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => c.name)} />
  }
  if (!(await rosterViewAllowed(admin, 'list'))) return <RosterTooMany />
  const members = await membersP
  // ✏️ 정기 개선 2026-11-29 14:36: 대표 관리자인지 · 회사 (관리자 명부의 초대·가입 신청 줄은 대표 관리자에게만 — 회사 설정 '관리자' 칸과 같은 기준)
  if (sp.view === 'admins')
    return (
      <AdminRoster
        me={admin.id}
        members={members}
        m={typeof sp.m === 'string' ? sp.m : undefined}
        seconds={rosterLeft}
        owner={admin.isSuper || admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner'}
        companyId={admin.companyId}
        companyName={admin.companyName}
      />
    )
  // ✏️ 정기 개선 2026-12-18 12:35: 내가 함께 맡은 다른 회사에서 일한 사람 (출근한 날 · 오늘까지) — 거르기 칩 + 줄 배지
  //   내가 소속된 회사만 (최고 관리자로 둘러보는 회사·지금 보는 회사는 빼고) → 이 회사만 맡은 관리자에겐 아무것도 안 감
  //   근무자 정보 화면의 '내 다른 회사' 칩과 같은 기준 · 명단에 누가 보이는지(확인 전 회사·탈퇴 회원 규칙)는 그대로 — 예전: 없음
  const sibCos = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const sibToday = kstDate()
  const sibP: Promise<Map<string, Map<string, Set<string>>>> = sibCos.length
    ? allPages<{ user_id: string; company_id: string; work_date: string; clock_in: string | null }>((from, to) =>
        db()
          .from('attendance')
          .select('user_id, company_id, work_date, clock_in')
          .in('company_id', sibCos.map((c) => c.id))
          .lte('work_date', sibToday)
          .order('id')
          .range(from, to),
      )
        .then((rows) => {
          const by = new Map<string, Map<string, Set<string>>>()
          for (const a of rows) {
            // 한 번 더 확인: 내가 맡은 다른 회사 · 출근한 날만
            if (!a.clock_in || a.work_date > sibToday || !sibCos.some((c) => c.id === a.company_id)) continue
            const m = by.get(a.user_id) ?? new Map<string, Set<string>>()
            m.set(a.company_id, (m.get(a.company_id) ?? new Set<string>()).add(a.work_date))
            by.set(a.user_id, m)
          }
          return by
        })
        .catch(() => new Map())
    : Promise.resolve(new Map())
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 30) : ''
  // 가입한 근무자는 모든 회사 공용 → 목록은 가입 회원 전체 (다른 회사 관리자·외주 업체 계정은 빼고).
  // 근무일수·평가는 이 회사 기록만, 주민번호·계좌 같은 민감 정보는 이 회사에 지원한 사람만 (근무자 화면에서)
  // '접속 중'(최근 5분 안에 앱을 보고 있던 사람)은 최고 관리자만 거르고 봄
  // ✏️ 정기 개선 2026-12-18 12:35: 'sib'(내 다른 회사에서 일함)은 다른 회사를 함께 맡은 관리자만 — 주소에 직접 넣어도 다른 관리자에겐 무시
  //   예전: sp.f === 'nophoto' || ... || (sp.f === 'online' && admin.isSuper) ? sp.f : null
  const f =
    sp.f === 'nophoto' || sp.f === 'noaccount' || sp.f === 'nopush' || sp.f === 'mine' || sp.f === 'new' || (sp.f === 'online' && admin.isSuper) || (sp.f === 'sib' && sibCos.length > 0) ? sp.f : null
  // 최근 2일 안에 가입한 회원 (단체로 가입했을 때 사진·계좌 확인하고 공고에 확정하기 쉽게 · 오래 남으면 눈에 안 띄어서 2일만)
  const NEW_DAYS = 2
  const newSince = new Date(Date.now() - NEW_DAYS * 86_400_000).toISOString()
  const isNew = (u: { created_at: string }) => u.created_at >= newSince
  // 가입 유형으로 거르기: 아르바이트 / 전문가
  const t = isMemberType(sp.t) ? sp.t : null
  const sort: SortKey = SORTS.find((o) => o.value === sp.s)?.value ?? 'new'
  // 거르기·검색·정렬을 서로 지우지 않게 주소를 함께 만듦
  const listHref = (o: { t?: string | null; f?: string | null; q?: string; s?: SortKey }) => {
    const qs = new URLSearchParams()
    if (o.t) qs.set('t', o.t)
    if (o.f) qs.set('f', o.f)
    if (o.q) qs.set('q', o.q)
    if (o.s && o.s !== 'new') qs.set('s', o.s)
    const str = qs.toString()
    return `/admin/workers${str ? `?${str}` : ''}`
  }
  const onlineSince = new Date(Date.now() - ONLINE_MS).toISOString()
  // 명단 읽기 (검색·빠른 거르기를 같이 씀): 가입 회원 최근 500명 + 아래에서 우리 회사 근무자를 더함
  const mk = () => {
    let query = db()
      .from('users')
      .select(
        `id, name, phone, role, member_type, birth_date, active, bank_account_enc, bank_changed_at, photo_at, created_at, emergency_phone, address, careers, attendance(work_date), ratings:worker_ratings!worker_ratings_user_id_fkey(score)${admin.isSuper ? ', last_seen_at' : ''}`,
      )
      .eq('attendance.company_id', admin.companyId)
      .eq('ratings.company_id', admin.companyId)
    if (q) {
      const digits = q.replace(/\D/g, '')
      const safe = q.replace(/[%,()]/g, '')
      query = digits.length >= 3 ? query.like('phone', `%${digits}%`) : query.ilike('name', `%${safe}%`)
    }
    // 빠른 거르기: 사진 없음 · 계좌 없음
    if (f === 'nophoto') query = query.is('photo_at', null)
    if (f === 'noaccount') query = query.is('bank_account_enc', null)
    if (f === 'online') query = query.gte('last_seen_at', onlineSince)
    return query
  }
  // 명단·우리 회사 지원자·관리자 목록을 한꺼번에 읽음 (차례로 기다리지 않게)
  // ✏️ 정기 개선 2026-12-18 12:35: 다른 회사 근무 기록도 함께 기다림 (예전: [workerIdsP, mk()...] 두 개)
  const [workerIds, rowsRes, sib] = await Promise.all([workerIdsP, mk().order('created_at', { ascending: false }).limit(500), sibP])
  const applied = new Set(workerIds)
  // 우리 회사 근무자가 보여야 하는 화면 ('우리 회사' 거르기 · 확인 전인 회사 · 근무일·최근 근무·레벨·평가 순)에서는
  // 가입 순서와 상관없이 우리 회사 근무자를 빠짐없이 더함 (전체 회원이 500명을 넘으면 오래 일한 사람이 명단에서 빠졌음)
  const base = (must(rowsRes) as unknown as Row[]).slice(0, 500)
  // ✏️ 사용자 요청 2027-01-01: '성실 점수 높은 순'도 우리 회사 사람만 (예전: … || sort === 'level' || sort === 'rating')
  const needMine = f === 'mine' || !admin.companyVerified || sort === 'days' || sort === 'recent' || sort === 'level' || sort === 'score' || sort === 'rating'
  const seen = new Set(base.map((u) => u.id))
  // ✏️ 정기 개선 2026-12-18 12:35: '내 다른 회사에서 일함'으로 거르면 그 사람들도 빠짐없이 더함 (최근 가입 500명 밖이어도)
  //   예전: const missing = needMine ? workerIds.filter((id) => !seen.has(id)).slice(0, MINE_MAX) : []
  const missing = [...new Set([...(needMine ? workerIds : []), ...(f === 'sib' ? [...sib.keys()] : [])])].filter((id) => !seen.has(id)).slice(0, MINE_MAX)
  const extra = missing.length ? must(await byIds<Row>(missing, (part) => mk().in('id', part))) : []
  const memberIds = new Set(members.map((m) => m.user_id))
  const listed = [...base, ...extra]
    // 관리자·외주 업체 계정은 근무자 목록에서 뺌 — 우리 회사 관리자는 '관리자 명부'에서.
    // 다른 회사 관리자 계정이 우리 회사에 근무자로 지원했으면 근무자로 보임 (한 계정으로 두 역할)
    .filter((u) => (u.role !== 'admin' || applied.has(u.id)) && !memberIds.has(u.id) && u.member_type !== 'vendor')
    // 직접 가입해 확인 전인 회사는 우리 회사에 지원한 회원만 (전체 회원 명단은 확인 뒤)
    .filter((u) => admin.companyVerified || applied.has(u.id))
    // 탈퇴·정지한 회원은 우리 회사와 관계있을 때만 (기록 보관 의무는 함께 일한 회사에만)
    .filter((u) => u.active || applied.has(u.id))
    .filter((u) =>
      f === 'nophoto' ? !u.photo_at : f === 'noaccount' ? !u.bank_account_enc : f === 'mine' ? applied.has(u.id) : f === 'new' ? isNew(u) : f === 'online' ? !!u.last_seen_at && u.last_seen_at >= onlineSince : true,
    )
    .filter((u) => !t || (u.member_type ?? 'worker') === t)
    // ✏️ 정기 개선 2026-12-18 12:35: '내 다른 회사에서 일함' (위 규칙을 모두 거친 뒤에 · 예전: 없음)
    .filter((u) => f !== 'sib' || sib.has(u.id))
  // 휴대폰 알림을 켰는지 (확정·전날 안내·단체방 알림을 받는지) → 꺼진 사람 표시 · '알림 꺼짐'으로 모아 보기
  // (알림 꺼짐으로 거를 때만 먼저 기다림 — 아니면 아래 레벨 계산과 함께 기다림)
  const pushP = pushEnabledIds(listed.map((u) => u.id))
  const pushFirst = f === 'nopush' ? await pushP : null
  const shown = pushFirst ? listed.filter((u) => !pushFirst.has(u.id)) : listed
  // 근무일수·최근 근무 (이 회사 기록만 · 위 읽기에서 이 회사 출퇴근만 붙여 옴)
  const stat: Record<string, { days: number; last: string }> = {}
  for (const u of shown) {
    for (const a of u.attendance ?? []) {
      const st = (stat[u.id] ??= { days: 0, last: '' })
      st.days++
      if (a.work_date > st.last) st.last = a.work_date
    }
  }
  // 레벨은 아르바이트만 (전문가는 레벨이 없음 · 근무자 본인 화면과 같게)
  const hasLevel = (u: Row) => (u.member_type ?? 'worker') === 'worker'
  const avg = (u: Row) => (u.ratings?.length ? u.ratings.reduce((n, r) => n + r.score, 0) / u.ratings.length : -1)
  const byName = (a: Row, b: Row) => a.name.localeCompare(b.name, 'ko')
  // 레벨 순이면 거른 사람 전체의 레벨을 먼저 셈 (아니면 화면에 보일 사람만)
  // ✏️ 사용자 요청 2027-01-01: 성실 점수 순도 거른 사람 전체를 먼저 셈 (예전: sort === 'level' 일 때만)
  const levelsAll = sort === 'level' || sort === 'score' ? await companyLevels(admin.companyId, shown.filter(hasLevel)) : null
  const lv = (u: Row) => levelsAll?.get(u.id)?.xp ?? -1
  const sc = (u: Row) => levelsAll?.get(u.id)?.score?.score ?? -1 // ✏️ 사용자 요청 2027-01-01: 점수 없으면 맨 뒤
  const users = [...shown]
    .sort((a, b) =>
      sort === 'name'
        ? byName(a, b)
        : sort === 'level'
          ? lv(b) - lv(a) || byName(a, b)
          : sort === 'score' // ✏️ 사용자 요청 2027-01-01: 성실 점수 높은 순 → 같으면 레벨 → 이름
            ? sc(b) - sc(a) || lv(b) - lv(a) || byName(a, b)
          : sort === 'days'
            ? (stat[b.id]?.days ?? 0) - (stat[a.id]?.days ?? 0) || byName(a, b)
            : sort === 'recent'
              ? (stat[b.id]?.last ?? '').localeCompare(stat[a.id]?.last ?? '') || byName(a, b)
              : sort === 'rating'
                ? avg(b) - avg(a) || byName(a, b)
                : b.created_at.localeCompare(a.created_at),
    )
    .slice(0, 300)
  // 계좌가 없는 우리 회사 지원자 가운데 우리 회사가 이미 '계좌 등록 요청'을 보낸 사람 (최근 60일 · 이 회사 문의함만)
  // → '미등록 ›' 대신 '요청함 ›' (같은 요청을 또 보내지 않게 · 정기 개선 2026-11-26 07:35)
  const askSince = new Date(Date.now() - 60 * 864e5).toISOString()
  const askIds = users.filter((u) => !u.bank_account_enc && u.active && applied.has(u.id)).map((u) => u.id)
  const askedP = askIds.length
    ? byIds<{ thread_user_id: string; body: string; created_at: string }>(askIds, (part) =>
        db()
          .from('messages')
          .select('thread_user_id, body, created_at')
          .eq('company_id', admin.companyId)
          .eq('from_admin', true)
          .like('body', `${SIGNAL.account}%`)
          .gte('created_at', askSince)
          .in('thread_user_id', part),
      )
        .then((r) => new Set(r.data.filter((m) => m.body.startsWith(SIGNAL.account) && m.created_at >= askSince).map((m) => m.thread_user_id)))
        .catch(() => new Set<string>())
    : Promise.resolve(new Set<string>())
  // 화면에 보일 사람의 레벨 · 휴대폰 알림 여부를 함께 기다림
  const [pushOn, levels, asked] = await Promise.all([pushP, levelsAll ?? companyLevels(admin.companyId, users.filter(hasLevel)), askedP])
  const levelBadge = (u: Row) => (hasLevel(u) ? <LevelBadge x={levels.get(u.id)} /> : null)
  // 할 일로 거른 목록(계좌·사진·알림)이면: 우리 회사 지원자에게 한 번에 문자로 요청 (해피워크 전체 회원에게 마구 보내지 않게 우리 회사 지원자만)
  const co = admin.companyName
  const ASK = {
    noaccount: { label: '계좌 등록 요청', body: `[${co}] 급여를 보내 드리려면 계좌가 필요해요. 앱의 내 정보에서 급여 계좌를 등록해 주세요.` },
    nophoto: { label: '사진 요청', body: `[${co}] 현장에서 알아볼 수 있게 얼굴 사진을 올려 주세요. 담당자만 볼 수 있어요.` },
    nopush: { label: '알림 켜기 요청', body: `[${co}] 확정·전날 안내를 놓치지 않게 앱 알림을 켜 주세요. 내 정보의 휴대폰 알림에서 켤 수 있어요.` },
  } as const
  const ask = f === 'noaccount' || f === 'nophoto' || f === 'nopush' ? ASK[f] : null
  const askTo = ask ? users.filter((u) => applied.has(u.id) && u.active && u.phone) : []
  const origin = ask && askTo.length > 0 ? await siteOrigin() : ''
  const today = kstDate()
  // ✏️ 정기 개선 2026-11-29 12:36: 명단이 비었을 때 다음 할 일 (예전: 거르기 줄 아래가 그냥 빈 칸)
  // 검색 결과 없음 → '검색 지우기' · 거르기 결과 없음 → '전체 보기' · 아직 아무도 없음(새 회사 · '우리 회사 지원자') → 공고 모음 링크 공유 / 첫 공고 올리기
  const emptyKind = users.length ? null : q ? 'search' : (f === null || f === 'mine') && t === null ? 'start' : 'filter'
  const startJobs =
    emptyKind === 'start'
      ? await db()
          .from('jobs')
          .select('status, audience, end_date, start_time, end_time, day_times') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
          .eq('company_id', admin.companyId)
          .limit(500)
          .then((r) => (r.data ?? []) as { status: string; audience: string | null; end_date: string; start_time: string; end_time: string }[])
      : []
  // 공고 모음 링크에 지금 보이는 '지원받는' 공고 수 (공고 화면 '링크에 지금 n개'와 같은 기준: 모집 중 · 근무자 공고 · 오늘 근무까지 끝난 공고는 빼고)
  const linkCount = startJobs.filter((j) => j.status === 'open' && j.audience === 'worker' && j.end_date >= today && !(j.end_date === today && workOver(j, j.end_date))).length

  const ageBadges = (u: Row) => {
    if (!u.birth_date) return null
    const age = ageOn(u.birth_date, today)
    return (
      <>
        <span className="text-sm text-mute">{age}세</span>
        {age < 18 && <span className="badge bg-rose-50 text-rose-600">연소자</span>}
      </>
    )
  }
  // ✏️ 정기 개선 2026-12-18 12:35: 줄 배지 '다른 회사 둘째 3일' / '내 다른 회사 2곳 · 5일' (근무자 정보 화면 칩과 같은 말 · 회사는 짧은 이름)
  //   좁은 카드에선 회사 이름만 줄여서(…) 한 줄 유지 · 0.25초 톡 · 움직임 줄이기면 없음 — 예전: 없음
  const sibBadge = (id: string) => {
    const m = sib.get(id)
    if (!m) return null
    const rows = sibCos
      .filter((c) => m.has(c.id))
      .map((c) => ({ name: c.name, days: m.get(c.id)!.size }))
      .sort((a, b) => b.days - a.days)
    if (!rows.length) return null
    const total = rows.reduce((n, r) => n + r.days, 0)
    const one = rows.length === 1 ? rows[0] : null
    return (
      <span
        className="badge max-w-full animate-pop gap-1 bg-brand-50 text-brand-700 [animation-duration:250ms] motion-reduce:animate-none"
        title={`내가 함께 맡은 다른 회사에서 일한 날 · ${rows.map((r) => `${r.name} ${r.days}일`).join(' · ')}`}
        data-roster-sib={rows.length}
      >
        {one ? (
          <>
            {/* 칸 사이 띄어쓰기: 화면 읽기·복사할 때 '다른 회사 둘째 3일'로 (보이는 간격은 gap) */}
            <span className="shrink-0">다른 회사</span>{' '}
            <b className="min-w-0 truncate font-bold">{companyParts(one.name).core}</b>{' '}
            <span className="shrink-0">{one.days}일</span>
          </>
        ) : (
          <>
            내 다른 회사 {rows.length}곳 · {total}일
          </>
        )}
      </span>
    )
  }
  const roleBadges = (u: Row) => (
    <>
      {admin.isSuper && <Presence iso={u.last_seen_at} />}
      {isNew(u) && (
        <span className="badge bg-emerald-50 text-emerald-700">
          <Icon name="sparkle" /> 새 가입
        </span>
      )}
      <StarAvg scores={(u.ratings ?? []).map((r) => r.score)} />
      {sibBadge(u.id) /* ✏️ 정기 개선 2026-12-18 12:35: 내 다른 회사에서 일한 날 (예전: 없음) */}
      {/* 알림을 안 켠 사람: 확정·전날 안내가 휴대폰으로 안 가서 문자·전화로 챙겨야 함 */}
      {!pushOn.has(u.id) && (
        <span className="badge bg-gray-100 text-mute" title="휴대폰 알림을 켜지 않았어요 (확정·전날 안내는 문자로 챙겨 주세요)" data-push-off>
          <Icon name="bell" /> 알림 꺼짐
        </span>
      )}
      {u.member_type && u.member_type !== 'worker' && (
        <span className={`badge ${MEMBER_TYPES[u.member_type].badge}`}>
          {MEMBER_TYPES[u.member_type].emoji} {MEMBER_TYPES[u.member_type].short}
        </span>
      )}
      {!u.active && <span className="badge bg-gray-100 text-mute">탈퇴·정지</span>}
    </>
  )

  return (
    <div className="space-y-4">
      <Flash m={sp.m} />
      <RosterOpenBar seconds={rosterLeft} total={ROSTER_MINUTES * 60} />
      <RosterTabs view="workers" admins={members.length} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start">
          <h1 className="text-2xl font-extrabold">근무자 {users.length}명</h1>
          {/* 정렬: 최근 가입 · 레벨 · 근무 많은 · 최근 근무 · 평점 · 이름 (거르기·검색은 그대로) */}
          <SortSelect value={sort} options={SORTS.map((o) => ({ value: o.value, label: o.label, href: listHref({ t, f, q, s: o.value }) }))} label="근무자 정렬" />
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <form className="flex min-w-0 flex-1 gap-1 sm:flex-none">
            {sort !== 'new' && <input type="hidden" name="s" value={sort} />}
            <SearchInput name="q" enterKeyHint="search" defaultValue={q} wrapClassName="min-w-0 flex-1 sm:w-56 sm:flex-none" className="input py-2 text-sm" placeholder="이름 또는 번호 검색" aria-label="근무자 찾기" />
          </form>
          <a href="/admin/export/workers" className="btn-soft btn-sm">
            명부 CSV
          </a>
        </div>
      </div>

      {!admin.companyVerified && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          🔒 지금은 <b>우리 회사에 지원한 회원</b>만 보여요. 해피워크 전체 회원 명단은 회사 확인을 마친 뒤에 열려요. 그동안은 공고 링크를 보내 지원을 받아 주세요.
        </p>
      )}
      <div className="fade-x flex gap-1.5 overflow-x-auto pb-1" data-filter-row>
        {/* ✏️ 정기 개선 2026-12-04 10:36: '알림 꺼짐'처럼 뒤쪽 칩을 고르면 360px에선 오른쪽 밖에 숨어 무엇을 골랐는지 안 보였음 → 보이는 곳까지 밀어 줌 */}
        <ChipInView active={`${t ?? ''}|${f ?? ''}`} />
        {(
          [
            [null, null, '전체'],
            [null, 'new', '새로 가입'],
            [null, 'mine', '우리 회사 지원자'],
            // ✏️ 정기 개선 2026-12-18 12:35: 내가 함께 맡은 다른 회사에서 일한 사람 (그런 사람이 있을 때만 · 다른 회사를 맡은 관리자만) — 예전: 없음
            ...(sibCos.length > 0 && (sib.size > 0 || f === 'sib') ? ([[null, 'sib', '내 다른 회사에서 일함']] as const) : []),
            ['worker', null, '알바'],
            ['expert', null, '전문가'],
            [null, 'nophoto', '사진 없음'],
            [null, 'noaccount', '계좌 없음'],
            [null, 'nopush', '알림 꺼짐'],
            ...(admin.isSuper ? ([[null, 'online', '접속 중']] as const) : []),
          ] as const
        ).map(([tk, fk, label]) => (
          <Link
            key={label}
            href={listHref({ t: tk, f: fk, s: sort })}
            // ✏️ 정기 개선 2026-12-04 10:36: 고른 칩 표시(aria-current) 추가 — 화면 읽기와 ChipInView용 (모양은 그대로 · 예전: 표시 없음)
            aria-current={t === tk && f === fk ? 'page' : undefined}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ${t === tk && f === fk ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'}`}
          >
            {label}
          </Link>
        ))}
      </div>

      {ask && askTo.length > 0 && (
        // 한 줄: '우리 회사 지원자 n명' + 문자로 요청 (받는 사람·문구를 채운 채 문자 앱이 열림)
        <div className="flex items-center gap-2 rounded-2xl bg-white py-1.5 pr-1.5 pl-3.5 ring-1 ring-line" data-bulk-ask={f}>
          <p className="min-w-0 flex-1 truncate text-sm text-sub">
            우리 회사 지원자 <b className="text-ink">{askTo.length}명</b>
          </p>
          <GroupContact copy={false} className="chip-primary shrink-0 whitespace-nowrap" phones={askTo.map((u) => u.phone)} label={`문자로 ${ask.label}`} body={`${ask.body}\n${origin}/me/profile`} />
        </div>
      )}

      {/* ✏️ 정기 개선 2026-11-29 12:36: 명단이 비었을 때 — 왜 비었는지 한 줄 + 다음 할 일 버튼 하나 (톡 0.25초 · 움직임 줄이기면 없음) */}
      {emptyKind && (
        <div className="card animate-rise px-5 py-7 text-center [animation-duration:250ms] motion-reduce:animate-none" data-roster-empty={emptyKind}>
          {emptyKind === 'search' ? (
            <>
              <p className="font-bold break-keep">‘{q}’ 검색 결과가 없어요</p>
              <p className="mt-1 text-sm text-sub">이름 두 글자나 번호 끝 네 자리로 찾아보세요</p>
              <Link href={listHref({ t, f, s: sort })} className="btn-soft btn-sm mt-4" data-roster-empty-go>
                검색 지우기
              </Link>
            </>
          ) : emptyKind === 'filter' ? (
            <>
              <p className="font-bold">이 조건에 맞는 사람이 없어요</p>
              <Link href={listHref({ s: sort })} className="btn-soft btn-sm mt-4" data-roster-empty-go>
                전체 보기
              </Link>
            </>
          ) : (
            <>
              <Icon name="users" className="block! mx-auto text-3xl text-mute" />
              <p className="mt-2 font-bold">{admin.companyVerified && f !== 'mine' ? '아직 명단이 비어 있어요' : '아직 우리 회사에 지원한 사람이 없어요'}</p>
              <p className="mt-1 text-sm text-sub" data-roster-empty-jobs={linkCount}>
                {linkCount > 0 ? (
                  <>
                    공고 모음 링크에 지금 <b className="text-ink tabular-nums">{linkCount}</b>개 · 단톡방에 올려 보세요
                  </>
                ) : startJobs.length === 0 ? (
                  '공고를 올리면 지원한 사람이 여기 모여요'
                ) : (
                  '지금 지원받는 공고가 없어요'
                )}
              </p>
              <div className="mt-4 flex justify-center" data-roster-empty-go>
                {linkCount > 0 ? (
                  <ShareButton className="chip-primary" title={`${admin.companyName} 모집 공고`} text={`${admin.companyName} 모집 공고 모음`} path={`/?co=${admin.companyId}`} label="공고 모음 링크 공유" />
                ) : startJobs.length === 0 ? (
                  <Link href="/admin/jobs/new" className="btn-primary btn-sm">
                    + 첫 공고 올리기
                  </Link>
                ) : (
                  <Link href="/admin/jobs" className="btn-soft btn-sm">
                    공고 보기
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* 휴대폰·태블릿: 카드 목록 (표는 칸이 많아 좁은 화면에서 오른쪽이 잘림 · 사용자 요청 2026-11-17) */}
      <div className="stagger space-y-2 lg:hidden">
        {users.map((u) => (
          <div key={u.id} className={`card p-4 ${u.active ? '' : 'opacity-50'}`}>
            <div className="flex items-center gap-3">
              <Avatar id={u.id} name={u.name} photoAt={u.photo_at} size="lg" />
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                <Link href={`/admin/workers/${u.id}`} className="text-[17px] font-bold">
                  {u.name}
                </Link>
                {levelBadge(u)}
                {ageBadges(u)}
                {roleBadges(u)}
              </div>
            </div>
            <div className="mt-2">
              <ContactButtons phone={u.phone} name={u.name} />
            </div>
            {/* 지금 정렬 기준인 값은 진하게 (왜 이 순서인지 바로 보이게: 근무 많은 순 → '근무 n일', 최근 근무 순 → '최근', 새로 가입 순 → '가입') */}
            <p className="mt-2 text-xs text-mute">
              <SortHit on={sort === 'days'}>근무 {stat[u.id]?.days ?? 0}일</SortHit>
              {stat[u.id]?.last && (
                <>
                  {' · '}
                  <SortHit on={sort === 'recent'}>최근 {fmtDate(stat[u.id].last)}</SortHit>
                </>
              )}{' '}
              ·{' '}
              {/* ✏️ 정기 개선 2026-12-05 01:36: '새 계좌 M/D'일 땐 앞의 '계좌'를 빼서 같은 말이 두 번 나오지 않게 (예전: 늘 '· 계좌 ') */}
              {/* ✏️ 정기 개선 2026-12-05 04:36: '새 계좌'는 우리 회사 지원자에게만 → 그 밖의 회원은 예전처럼 '계좌 등록' (예전 조건: 계좌 있음 + 14일 안) */}
              {!(u.bank_account_enc && applied.has(u.id) && newAccountDate(u.bank_changed_at)) && <>계좌{' '}</>}
              {u.bank_account_enc ? (
                // ✏️ 정기 개선 2026-12-05 01:36: 최근 14일 안에 넣거나 바꾼 계좌면 '등록' 대신 노란 '새 계좌 M/D' (0.25초 톡 · 움직임 줄이기면 없음)
                //   보내기 전에 새 계좌인지 한눈에 · 예전: 늘 '등록'
                <NewAcc u={u} mine={applied.has(u.id)} /* ✏️ 정기 개선 2026-12-05 04:36: 우리 회사 지원자만 (예전: <NewAcc u={u} />) */ />
              ) : u.active && applied.has(u.id) ? (
                // 우리 회사 지원자면: 누르면 근무자 화면의 '계좌 등록 요청' 버튼으로 바로 (가운데로 오고 번쩍임 · 정기 개선 2026-11-26 03:35)
                <Link
                  href={`/admin/workers/${u.id}#account-ask`}
                  className={`tap font-semibold whitespace-nowrap underline-offset-2 hover:underline ${asked.has(u.id) ? 'text-amber-700' : 'text-rose-500'}`}
                  data-roster-noaccount={asked.has(u.id) ? 'asked' : ''}
                >
                  {asked.has(u.id) ? '요청함 ›' : '미등록 ›'}
                </Link>
              ) : (
                <span className="text-rose-500">미등록</span>
              )}{' '}
              ·{' '}
              <SortHit on={sort === 'new'}>가입 {fmtDate(kstDate(u.created_at))}</SortHit>
            </p>
          </div>
        ))}
      </div>

      {/* 넓은 화면(1024px~): 표 */}
      {/* ✏️ 정기 개선 2026-11-29 12:36: 명단이 비었으면 넓은 화면의 빈 표 머리줄도 숨김 (위 안내 하나만) */}
      <div className={`card hidden overflow-x-auto p-0 ${emptyKind ? '' : 'lg:block'}`}>
        <table className="table">
          <thead>
            <tr>
              {/* 넓은 화면: 칸 제목을 누르면 그 순서로 (휴대폰은 위 정렬 고르기) */}
              {(
                [
                  ['이름', 'name'],
                  ['레벨', 'level'],
                  ['나이', null],
                  ['연락처', null],
                  ['근무일수', 'days'],
                  ['최근 근무', 'recent'],
                  ['계좌', null],
                  ['가입일', 'new'],
                ] as const
              ).map(([label, key]) => (
                <th key={label} aria-sort={key && sort === key ? (key === 'name' ? 'ascending' : 'descending') : undefined}>
                  {key ? (
                    <Link href={listHref({ t, f, q, s: key })} scroll={false} className={`inline-flex items-center gap-0.5 transition-colors hover:text-ink ${sort === key ? 'text-ink' : ''}`} data-sort-head={key}>
                      {label}
                      <span aria-hidden className={`text-[10px] ${sort === key ? 'text-brand-600' : 'text-transparent'}`}>
                        {key === 'name' ? '▲' : '▼'}
                      </span>
                    </Link>
                  ) : (
                    label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.active ? '' : 'opacity-50'}>
                <td className="whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span className="mr-1">
                      <Avatar id={u.id} name={u.name} photoAt={u.photo_at} size="sm" />
                    </span>
                    <Link href={`/admin/workers/${u.id}`} className="font-semibold hover:text-brand-600">
                      {u.name}
                    </Link>
                    {roleBadges(u)}
                  </div>
                </td>
                <td className="whitespace-nowrap">{levelBadge(u) ?? '-'}</td>
                <td>
                  <div className="flex items-center gap-1 whitespace-nowrap">{ageBadges(u) ?? '-'}</div>
                </td>
                <td className="whitespace-nowrap">
                  <ContactButtons phone={u.phone} name={u.name} stack />
                </td>
                <td className="whitespace-nowrap">{stat[u.id]?.days ?? 0}일</td>
                <td className="whitespace-nowrap">{stat[u.id]?.last ? fmtDate(stat[u.id].last) : '-'}</td>
                <td className="whitespace-nowrap">
                  {u.bank_account_enc ? (
                    <NewAcc u={u} mine={applied.has(u.id)} /* ✏️ 정기 개선 2026-12-05 01:36: 넓은 화면 표도 같게 (예전: 늘 '등록') · 04:36: 우리 회사 지원자만 */ />
                  ) : u.active && applied.has(u.id) ? (
                    // 넓은 화면 표도 같게: 누르면 '계좌 등록 요청' 버튼으로 (정기 개선 2026-11-26 03:35)
                    <Link
                      href={`/admin/workers/${u.id}#account-ask`}
                      className={`tap font-semibold underline-offset-2 hover:underline ${asked.has(u.id) ? 'text-amber-700' : 'text-rose-500'}`}
                      data-roster-noaccount={asked.has(u.id) ? 'asked' : ''}
                    >
                      {asked.has(u.id) ? '요청함 ›' : '미등록 ›'}
                    </Link>
                  ) : (
                    <span className="text-rose-500">미등록</span>
                  )}
                </td>
                <td className="whitespace-nowrap text-mute">{fmtDate(kstDate(u.created_at))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** 근무자 명단 / 관리자 명부 고르기 (관리자는 알바 명단과 따로 관리) */
function RosterTabs({ view, admins }: { view: 'workers' | 'admins'; admins: number }) {
  return (
    <nav aria-label="명단 고르기" className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 ring-1 ring-line" data-roster-tabs>
      {(
        [
          ['workers', '/admin/workers', '근무자 명단'],
          ['admins', '/admin/workers?view=admins', `관리자 명부 ${admins}`],
        ] as const
      ).map(([k, href, label]) => (
        <Link
          key={k}
          href={href}
          aria-current={view === k ? 'page' : undefined}
          className={`rounded-xl py-2 text-center text-sm font-bold transition active:scale-95 ${view === k ? 'bg-ink text-white' : 'text-sub'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** 관리자 명부: 이 회사 관리자만 (대표 관리자 먼저) · 초대·빼기는 회사 설정에서 */
async function AdminRoster({
  me,
  members,
  m,
  seconds,
  owner = false,
  companyId,
  companyName,
}: {
  me: string
  members: { user_id: string; role: 'owner' | 'admin'; created_at: string }[]
  m?: string
  seconds: number
  owner?: boolean
  companyId: string
  companyName: string
}) {
  // ✏️ 정기 개선 2026-11-29 14:36: 대표 관리자에게만 — 혼자 관리 중이면 초대 코드 공유 · 관리자 가입 신청이 기다리면 승인하러 가기
  // (예전: 아래 '관리자 초대·빼기는 회사 설정에서 →' 링크만 · 그 링크는 그대로)
  const [code, reqCount] = owner
    ? await Promise.all([
        members.length === 1 ? joinCodeOf(companyId) : Promise.resolve(null),
        db()
          .from('company_join_requests')
          .select('user_id', { count: 'exact', head: true })
          .eq('company_id', companyId)
          .then((r) => (r.error ? 0 : (r.count ?? 0)), () => 0),
      ])
    : [null, 0]
  const ids = members.map((x) => x.user_id)
  const people = new Map(
    ids.length
      ? (
          ((await db().from('users').select('id, name, phone, photo_at, active').in('id', ids)).data ?? []) as {
            id: string
            name: string
            phone: string
            photo_at: string | null
            active: boolean
          }[]
        ).map((p) => [p.id, p])
      : [],
  )
  const list = [...members].sort((a, b) => (a.role === b.role ? a.created_at.localeCompare(b.created_at) : a.role === 'owner' ? -1 : 1))
  return (
    <div className="space-y-4">
      <Flash m={m} />
      <RosterOpenBar seconds={seconds} total={ROSTER_MINUTES * 60} />
      <RosterTabs view="admins" admins={members.length} />
      <div>
        <h1 className="text-2xl font-extrabold">관리자 {members.length}명</h1>
        <p className="mt-1 text-sm text-sub">우리 회사 관리자만 따로 모았어요. 근무자 명단·명부 CSV에는 들어가지 않아요.</p>
      </div>
      {/* ✏️ 정기 개선 2026-11-29 14:36: 가입 신청이 기다리면 한 줄 (누르면 회사 설정 관리자 칸에서 승인 · 톡 0.25초 · 움직임 줄이기면 없음) */}
      {reqCount > 0 && (
        <Link
          href="/admin/settings#admins"
          className="flex animate-pop items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200 [animation-duration:250ms] motion-reduce:animate-none"
          data-admin-roster-requests={reqCount}
        >
          <span className="min-w-0 flex-1 truncate">
            관리자 가입 신청 <b className="tabular-nums">{reqCount}명</b>이 기다려요
          </span>
          <span className="shrink-0 font-semibold whitespace-nowrap">승인하기 ›</span>
        </Link>
      )}
      <div className="stagger space-y-2" data-admin-roster>
        {list.map((x) => {
          const p = people.get(x.user_id)
          if (!p) return null
          return (
            <div key={x.user_id} className={`card p-4 ${p.active ? '' : 'opacity-50'}`} data-admin-row={x.user_id}>
              <div className="flex items-center gap-3">
                <Avatar id={p.id} name={p.name} photoAt={p.photo_at} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5">
                    <b className="text-[17px]">{p.name}</b>
                    {x.user_id === me && <span className="text-sm text-mute">(나)</span>}
                    <span className={`badge ${x.role === 'owner' ? 'bg-ink text-white' : 'bg-brand-50 text-brand-700'}`}>{x.role === 'owner' ? '대표 관리자' : '관리자'}</span>
                  </p>
                  <p className="text-xs text-mute">합류 {fmtDate(kstDate(x.created_at))}</p>
                </div>
              </div>
              <div className="mt-2 space-y-1.5">
                <span className="block text-sm text-sub tabular-nums">{phoneFmt(p.phone)}</span>
                {x.user_id !== me && <ContactButtons phone={p.phone} name={p.name} showNumber={false} />}
              </div>
            </div>
          )
        })}
      </div>
      {/* ✏️ 정기 개선 2026-11-29 14:36: 혼자 관리 중인 대표 관리자 — 초대 코드를 여기서 바로 보내기 (회사 설정의 '공유하기'와 같은 글·링크 · 떠오름 0.25초) */}
      {code && (
        <div className="card flex animate-rise items-center gap-3 px-4 py-3 [animation-duration:250ms] motion-reduce:animate-none" data-admin-roster-invite>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">혼자 관리하고 있어요</p>
            <p className="truncate text-xs text-sub">
              초대 코드 <b className="font-mono tracking-wider text-ink">{fmtJoinCode(code)}</b>
            </p>
          </div>
          <ShareButton
            className="chip-primary shrink-0 whitespace-nowrap"
            title={`${companyName} 관리자 초대`}
            text={`해피워크에서 ${companyName} 관리자로 가입해 주세요.\n회사 코드: ${fmtJoinCode(code)}`}
            path={`/start?tab=join&code=${code}`}
            label="직원 초대하기"
          />
        </div>
      )}
      <Link href="/admin/settings#admins" className="block text-center text-sm font-semibold text-brand-600">
        관리자 초대·빼기는 회사 설정에서 →
      </Link>
    </div>
  )
}

/** ✏️ 정기 개선 2026-12-05 01:36: 명단의 계좌 칸 — 최근 14일 안에 넣거나 바꾼 계좌면 노란 '새 계좌 M/D', 아니면 '등록' (계좌번호는 보이지 않음) */
// ✏️ 정기 개선 2026-12-05 04:36 (회사 간 자료 분리): '새 계좌 M/D'(바꾼 날)는 우리 회사에 지원한 사람에게만 (mine) — 그 밖의 해피워크 회원은 예전처럼 '등록'만
//   (근무자 상세 화면도 계좌 칸·'최근 변경'은 우리 회사와 관계있는 사람에게만 보임 · 예전: 명단에 있는 모든 회원에게 바꾼 날이 보였음)
// ✏️ 정기 개선 2026-12-05 04:36 (인터랙션): 누르면 그 사람 화면의 계좌 줄로 바로 (가운데로 오고 '전체 보기'가 번쩍 · 움직임 줄이기면 테두리만)
//   보내기 전에 새 번호를 바로 확인하게 · 예전: 글자만 (누를 수 없음) · '미등록 ›'(→ 계좌 등록 요청)과 같은 방식
function NewAcc({ u, mine }: { u: { id: string; bank_changed_at?: string | null }; mine: boolean }) {
  const d = mine ? newAccountDate(u.bank_changed_at) : null
  if (!d) return <>등록</>
  return (
    <Link href={`/admin/workers/${u.id}#account-new`} className="tap whitespace-nowrap text-amber-700 underline-offset-2 hover:underline" data-roster-newacc-link>
      <b
        className="inline-block animate-pop font-semibold whitespace-nowrap text-amber-700 [animation-duration:250ms] motion-reduce:animate-none"
        title={`${d}에 계좌를 넣거나 바꿨어요`}
        data-roster-newacc={d}
      >
        새 계좌 {d}
      </b>{' '}
      ›
    </Link>
  )
}
