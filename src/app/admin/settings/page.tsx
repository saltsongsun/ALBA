import type { Metadata } from 'next'
import { SettingsForm } from '@/components/admin'
import { getSettings } from '@/lib/data'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/session'
import Flash from '@/components/Flash'
import Team from './Team'
import ThemeToggle from '@/components/ThemeToggle'
import Icon from '@/components/Icon'
import { isUuid } from '@/lib/validate'
import { LedgerLink } from '../LedgerPanel'
import { ledgerStatusIfOn } from '@/lib/ledger'
import { staffDays, type StaffDay } from '@/lib/fivePlus' // ✏️ 정기 개선 2026-12-11 18:35: 새로 추가
import { dateList, kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-11 18:35: 새로 추가
import { isBizNo } from '@/lib/validate' // ✏️ 정기 개선 2026-12-13 10:35: 새로 추가 (내 회사 한눈에 · 번호 숫자 확인)
import MyCompanies, { needOf, type CoState } from './MyCompanies' // ✏️ 정기 개선 2026-12-13 10:35: 새로 추가
import WorkerView, { type CoView } from './WorkerView' // ✏️ 정기 개선 2026-12-27 21:35: 새로 추가 (근무자에게 이렇게 보여요)
import { payDays, replyMinutes } from '@/lib/data' // ✏️ 정기 개선 2026-12-27 21:35: 새로 추가
import { addrLacksNumber } from '@/lib/addrNum' // ✏️ 정기 개선 2026-12-30 13:35: 새로 추가 (번지 없는 주소 칩)
import { holidayWork } from '@/lib/data' // ✏️ 정기 개선 2026-12-31 13:35: 새로 추가 ('5인 이상' 체크 아래 가까운 공휴일 근무)

export const metadata: Metadata = { title: '회사 설정' }

/**
 * ✏️ 정기 개선 2026-12-11 18:35: 지난 30일(어제까지) 날짜마다 이 회사에서 일한 사람 수 — '5인 이상 사업장' 체크 아래 참고 막대 (새로 추가)
 * 이 회사 출근 기록만 (company_id로 읽고 한 번 더 확인) · 사람 id·날짜만 읽음 · 기록이 없거나 못 읽으면 null (아무것도 안 보임)
 */
async function staffLast30(companyId: string): Promise<StaffDay[] | null> {
  const days = dateList(kstDate(Date.now() - 30 * 864e5), kstDate(Date.now() - 864e5))
  const r = await db()
    .from('attendance')
    .select('user_id, work_date, company_id')
    .eq('company_id', companyId)
    .gte('work_date', days[0])
    .lte('work_date', days[days.length - 1])
    .limit(20000)
    .then(
      (x) => x,
      () => null,
    )
  if (!r || r.error) return null
  const rows = ((r.data ?? []) as { user_id: string; work_date: string; company_id: string }[]).filter((x) => x.company_id === companyId)
  const out = staffDays(rows, days)
  return out.some((x) => x.n > 0) ? out : null
}

/**
 * ✏️ 정기 개선 2026-12-13 10:35: 내가 대표·관리자로 있는 다른 회사들의 설정 상태 — '내 회사 n곳 한눈에' (새로 추가)
 * 내 소속 회사 id로만 읽고 한 번 더 확인 · 번호는 숫자가 맞는지만, 주소·연락처·직인은 있는지만 (글자·그림은 화면으로 보내지 않음)
 * 하나라도 못 읽으면 null (카드가 안 보임)
 */
async function myCompanyStates(cos: { id: string; name: string }[]): Promise<CoState[] | null> {
  if (!cos.length) return []
  const ids = cos.map((c) => c.id)
  const [rows, seals] = await Promise.all([
    db()
      .from('companies')
      .select('id, business_no, company_address, contact_phone, default_hourly_wage, workplace_5plus')
      .in('id', ids)
      .then(
        (r) => (r.error ? null : ((r.data ?? []) as { id: string; business_no: string | null; company_address: string | null; contact_phone: string | null; default_hourly_wage: number | null; workplace_5plus: boolean | null }[])),
        () => null,
      ),
    // 직인은 그림을 읽지 않고 있는 회사 id만
    db()
      .from('companies')
      .select('id')
      .in('id', ids)
      .not('seal_image', 'is', null)
      .then(
        (r) => (r.error ? null : ((r.data ?? []) as { id: string }[])),
        () => null,
      ),
  ])
  if (!rows || !seals) return null
  const sealed = new Set(seals.map((x) => x.id).filter((id) => ids.includes(id)))
  return cos.flatMap((c) => {
    const r = rows.find((x) => x.id === c.id)
    if (!r) return []
    const b = r.business_no?.trim() ?? ''
    return [
      {
        id: c.id,
        name: c.name,
        current: false,
        biz: !b ? 'none' : isBizNo(b) ? 'ok' : 'bad',
        address: !!r.company_address?.trim(),
        addrNoNum: addrLacksNumber(r.company_address), // ✏️ 정기 개선 2026-12-30 13:35: 번지 없는 주소 칩 (예/아니오만)
        seal: sealed.has(c.id),
        contact: !!r.contact_phone,
        wage: r.default_hourly_wage && r.default_hourly_wage > 0 ? r.default_hourly_wage : null,
        fivePlus: !!r.workplace_5plus,
      } satisfies CoState,
    ]
  })
}

export default async function SettingsPage(props: PageProps<'/admin/settings'>) {
  const sp = await props.searchParams
  const admin = await requireAdmin()
  const multi = admin.companies.length > 1
  // 내가 대표·관리자로 있는 다른 회사 (최고 관리자 권한으로만 보이는 회사는 빼고) — 운영 기본값을 그 회사 값으로 채울 수 있게 (정기 개선 2026-11-24 15:35)
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  // ✏️ 정기 개선 2026-12-11 18:35: 지난 30일 일한 사람 수 (아래 Promise.all과 함께 읽음 · 새로 추가)
  const staffP = staffLast30(admin.companyId)
  // ✏️ 정기 개선 2026-12-31 13:35 (새로 추가): 앞으로 14일 안 공휴일에 이 회사 확정자가 근무하는지 ('5인 이상' 체크 아래 한 줄 · 이 회사만 · 못 읽으면 줄 없음)
  const holP = holidayWork(admin.companyId, kstDate()).catch(() => null)
  // ✏️ 정기 개선 2026-12-13 10:35: 내 회사 한눈에 — 지금 회사가 내 소속(대표·관리자)이고 다른 소속 회사가 있을 때만 (최고 관리자로 들러 본 회사에서는 안 보임 · 새로 추가)
  const hereRole = admin.companies.find((c) => c.id === admin.companyId)?.role
  const cosP = hereRole && hereRole !== 'super' && mine.length ? myCompanyStates(mine.slice(0, 9)) : Promise.resolve(null)
  // ✏️ 정기 개선 2026-12-27 21:35 (새로 추가): '👀 근무자에게 이렇게 보여요' — 이 회사의 답변 속도·입금까지 걸린 날 (근무자 회사 화면과 같은 계산)
  //   + 내가 대표·관리자인 다른 회사 값 (지금 회사가 내 소속일 때만 · 최고 관리자로 들러 본 회사에서는 이 회사 값만) · 못 읽으면 그 칸만 '기록 쌓는 중'
  const viewP = Promise.all([
    replyMinutes(admin.companyId).catch(() => null),
    payDays(admin.companyId).catch(() => null),
    hereRole && hereRole !== 'super'
      ? Promise.all(
          mine.slice(0, 6).map(async (c): Promise<CoView> => {
            const [reply, pay] = await Promise.all([replyMinutes(c.id).catch(() => null), payDays(c.id).catch(() => null)])
            return { id: c.id, name: c.name, reply, pay }
          }),
        )
      : Promise.resolve([] as CoView[]),
  ])
  // jobsEver: 이 회사가 올린 공고 수 (0이면 새 회사 → 저장 뒤 '첫 공고 올리기'로 이어 줌)
  const [s, jobsEver, ledger, otherRows] = await Promise.all([
    getSettings(admin.companyId, { seal: true }),
    db()
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', admin.companyId)
      .then(
        (r) => r.count ?? 0,
        () => 1,
      ),
    // 대금 시트(거래장부) 연동: 장부 회사의 관리자만
    ledgerStatusIfOn(admin.companyId), // 회사 확인·기록 읽기를 함께 (속도 개선 2026-11-22)
    // 그 회사들의 운영 기본값만 (문의 담당자·연락처·기본 시급 · 상호·사업자번호·주소·직인 같은 회사 고유 정보는 읽지 않음)
    mine.length
      ? db()
          .from('companies')
          .select('id, contact_name, contact_phone, default_hourly_wage')
          .in('id', mine.map((c) => c.id))
          .then(
            (r) => (r.data ?? []) as { id: string; contact_name: string | null; contact_phone: string | null; default_hourly_wage: number | null }[],
            () => [],
          )
      : Promise.resolve([] as { id: string; contact_name: string | null; contact_phone: string | null; default_hourly_wage: number | null }[]),
  ])
  // 지금 회사와 값이 하나라도 다르고, 채울 값이 있는 회사만 (최대 3곳 · 이름은 내 회사 목록의 이름)
  const others = otherRows
    .filter((o) => mine.some((c) => c.id === o.id))
    .map((o) => ({
      id: o.id,
      name: mine.find((c) => c.id === o.id)!.name,
      contact_name: o.contact_name?.trim() || null,
      contact_phone: o.contact_phone || null,
      default_hourly_wage: o.default_hourly_wage && o.default_hourly_wage > 0 ? o.default_hourly_wage : null,
    }))
    .filter(
      (o) =>
        (o.contact_name && o.contact_name !== (s.contact_name ?? '').trim()) ||
        (o.contact_phone && o.contact_phone !== s.contact_phone) ||
        (o.default_hourly_wage && o.default_hourly_wage !== s.default_hourly_wage),
    )
    .slice(0, 3)
  // ✏️ 정기 개선 2026-12-03 10:36: 문의 담당자·연락처가 빈 회사 — 이 회사 대표·관리자 본인의 이름·번호로 한 번에 채우기 (칸만 채우고 저장은 '설정 저장')
  // 최고 관리자 권한으로 들러 본 회사(소속 아님)는 빼고 (운영자 번호가 다른 회사 연락처로 들어가지 않게)
  const myRole = admin.companies.find((c) => c.id === admin.companyId)?.role
  const fillMe = (!s.contact_name?.trim() || !s.contact_phone) && myRole && myRole !== 'super' && admin.phone ? { name: admin.name, phone: admin.phone } : undefined
  const staff = await staffP // ✏️ 정기 개선 2026-12-11 18:35: 새로 추가
  const hol = await holP // ✏️ 정기 개선 2026-12-31 13:35: 새로 추가
  const [viewReply, viewPay, viewOthers] = await viewP // ✏️ 정기 개선 2026-12-27 21:35: 새로 추가
  // ✏️ 정기 개선 2026-12-13 10:35: 지금 회사(저장된 값) 맨 위 + 다른 회사는 확인할 게 많은 순 (새로 추가)
  const otherStates = await cosP
  const cos: CoState[] | null = otherStates?.length
    ? [
        {
          id: admin.companyId,
          name: admin.companyName,
          current: true,
          biz: !s.business_no?.trim() ? 'none' : isBizNo(s.business_no) ? 'ok' : 'bad',
          address: !!s.company_address?.trim(),
          addrNoNum: addrLacksNumber(s.company_address), // ✏️ 정기 개선 2026-12-30 13:35: 번지 없는 주소 칩 (예/아니오만)
          seal: !!s.seal_image,
          contact: !!s.contact_phone,
          wage: s.default_hourly_wage && s.default_hourly_wage > 0 ? s.default_hourly_wage : null,
          fivePlus: !!s.workplace_5plus,
        },
        ...otherStates.map((c, i) => ({ c, i })).sort((a, b) => needOf(b.c) - needOf(a.c) || a.i - b.i).map((x) => x.c),
      ]
    : null
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Flash m={sp.m} />
      <div>
        <h1 className="text-2xl font-extrabold">회사 설정</h1>
        {/* 여러 회사를 맡은 관리자: 지금 어느 회사 설정을 고치는지 (직인·사업자번호를 다른 회사에 잘못 넣지 않게) */}
        {multi && (
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-sub" data-settings-company>
            <Icon name="building" className="shrink-0 text-brand-600" />
            <b className="min-w-0 truncate font-semibold text-ink">{admin.companyName}</b>
            <span className="shrink-0">설정이에요</span>
          </p>
        )}
      </div>
      {/* ✏️ 정기 개선 2026-12-13 10:35: 여러 회사를 맡은 대표·관리자 — 내 회사마다 계약서 정보·기본 시급·5인 이상 한눈에 + 그 회사 설정으로 (새로 추가) */}
      {cos && <MyCompanies list={cos} today={kstDate() /* ✏️ 정기 개선 2027-01-02 02:35: today 더함 — 2027년엔 칩 글자를 올해 기준으로 (예전: list만) */} />}
      {/* ✏️ 정기 개선 2026-12-27 21:35: 근무자가 회사 화면에서 보는 답변 속도·입금까지 걸린 날을 같은 칩으로 (기록이 없으면 안 보임 · 새로 추가) */}
      <WorkerView reply={viewReply} pay={viewPay} others={viewOthers} />
      {/* 관리자 초대 코드·가입 신청 승인·관리자 목록 */}
      <Team admin={admin} />
      <SettingsForm
        s={s}
        firstJob={jobsEver === 0}
        company={multi ? admin.companyName : undefined}
        companyId={admin.companyId}
        backJob={typeof sp.job === 'string' && isUuid(sp.job) ? sp.job : undefined}
        others={others}
        me={fillMe /* ✏️ 정기 개선 2026-12-03 10:36 */}
        staff={staff /* ✏️ 정기 개선 2026-12-11 18:35: 새로 추가 */}
        hol={hol /* ✏️ 정기 개선 2026-12-31 13:35: 새로 추가 */}
        today={kstDate() /* ✏️ 정기 개선 2027-01-02 02:35: 새로 추가 — 기본 시급 안내를 올해 최저 기준으로 */}
      />
      {/* 대금 시트(거래장부) 연동: 장부 회사 관리자에게만 한 줄 → 연동 화면 */}
      {ledger && <LedgerLink status={ledger} />}
      {/* 이 휴대폰 화면 설정 (회사 설정과 별개) */}
      <div className="card p-4">
        <ThemeToggle />
      </div>
    </div>
  )
}
