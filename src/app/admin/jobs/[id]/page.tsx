import { headcountTbd, shows } from '@/lib/jobFields'
import HeadcountSwitch from '@/components/HeadcountSwitch'
import { pushEnabledIds } from '@/lib/push'
import Icon from '@/components/Icon'
import type { Metadata } from 'next'
import Link from 'next/link'
import RevealTabs from '@/components/RevealTabs'
// ✏️ 정기 개선 2026-12-04 16:36: 탭 밑줄 미끄러짐
import TabSlide from '@/components/TabSlide'
import { notFound } from 'next/navigation'
import { cancelEvent, copyJobToCompany, deleteJob, duplicateJob, nudgeComing, setJobStatus } from '@/app/actions/admin'
import Announce from '@/components/Announce'
import Flash from '@/components/Flash'
import { wageBadge } from '@/components/JobCard'
import JobActions from '@/components/JobActions'
import JobTools from '@/components/JobTools'
import { ConfirmSubmit, CopyButton, SubmitButton } from '@/components/ui'
import { approvedCounts, docsAutoAt, docsDue, getSettings, hasSeal, wageTotal } from '@/lib/data' // ✏️ 사용자 요청 2026-12-22 (#187): approvedCounts 추가 · 예전: docsAutoAt, docsDue, getSettings, hasSeal, wageTotal
import { missingSetup } from '@/lib/setup'
import { roJosa, won } from '@/lib/format'
import { companyJob, jobInMyOtherCompany } from '@/lib/company'
import OtherCompanyJob from '@/components/OtherCompanyJob'
import { copiedToOf } from '@/lib/copiedTo' // ✏️ 정기 개선 2027-01-01 12:35: 이미 복사한 회사 (새로 더함)
import { CopiedRows, CopyToPick } from '@/components/CopiedTo' // ✏️ 정기 개선 2027-01-01 12:35 (새로 더함)
import { noticeLeftOn } from '@/lib/noticeNext' // ✏️ 정기 개선 2027-01-01 22:35 (새로 더함): 공지 다음 공고로 이어 보내기
import { db, must } from '@/lib/db'
import { withWeeklyPay } from '@/lib/weekly'
import { workOver } from '@/lib/pay'
import { docUsesAddress, recruitText, scheduleText, templateNeeds } from '@/lib/docs' // ✏️ 정기 개선 2026-12-09 14:35: templateNeeds 추가 · 예전: recruitText, scheduleText · ✏️ 정기 개선 2026-12-31 17:35: docUsesAddress 추가
import { requireAdmin, siteOrigin } from '@/lib/session'
import { dateList, fmtDate, fmtDateRange, kstDate, kstDateTime, kstTime } from '@/lib/time'
import { jobPhase } from '@/lib/jobPhase'
import { isComing, SIGN_NUDGE, SIGNAL } from '@/lib/signals'
import { lastChangesByWorker, lastNudge, lastNudgeAt, nudgeAgo } from '@/lib/nudge'
import { phoneFmt } from '@/lib/format'
import type { Application, Attendance, DocKind, Job, SignedDoc, MemberType } from '@/lib/types' // ✏️ 정기 개선 2026-12-09 14:35: DocKind 추가
import { isDate, isUuid } from '@/lib/validate'
import AppsTab from './AppsTab'
import AttTab from './AttTab'
import TimeSheetTab from './TimeSheetTab' // ✏️ 사용자 요청 2026-12-28: 근무 시간 한 번에 고치기 (새로 추가)
import DocsTab from './DocsTab'
import PayTab from './PayTab'
import RosterLock from '@/components/RosterLock'
import { ROSTER_MINUTES, rosterUnlockedFor } from '@/lib/rosterLock'
import JobViewStats from '@/components/JobViewStats'
import ViewerInvite from '@/components/ViewerInvite'
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-12-02 10:36
import LandOn from '@/components/LandOn' // ✏️ 정기 개선 2027-01-02 01:35: 회사를 바꿔 넘어오면 공지 칸으로 (새 파일)
// ✏️ 정기 개선 2026-12-10 21:35: '일정 변경 확인 n/m' 칸 · 바뀐 것 읽기 · 문자 머리 · 급여 줄 짧게 — 새로 추가
import ChangeReads from '@/components/ChangeReads'
import { parseChanges } from '@/lib/signals'
import { smsHead } from '@/lib/format'
import { payShort } from '@/components/NoticeAck'
import { memberViewers, viewStats } from '@/lib/views'
// ✏️ 정기 개선 2026-12-20 08:35: 오늘 근무 시간 막대 (새로 추가 · 관리자 홈 오늘 행사 카드와 같은 막대)
import DayTrack from '@/components/DayTrack'
import { breakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함)
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): 근무 시간 막대 '예정 종료'
import RoleStrip from '@/components/RoleStrip' // ✏️ 사용자 요청 2026-12-22 (#187)
import { siblingJobs } from '@/lib/roleData' // ✏️ 사용자 요청 2026-12-22 (#187)
import { eventRoles, roleOf } from '@/lib/roles' // ✏️ 사용자 요청 2026-12-22 (#187)
import { scheduledEnd } from '@/lib/pay'
import { hhmm, kstAt } from '@/lib/time'
import { dayStart, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { DayTimesRows } from '@/components/DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간 목록 (새 부품)

export const metadata: Metadata = { title: '공고 관리' }

export type WorkerLite = {
  id: string
  name: string
  phone: string
  birth_date: string | null
  bank_name: string | null
  bank_account_enc: string | null
  account_holder: string | null
  photo_at: string | null
  careers?: { event: string; period: string; role: string }[] | null
  /** 비상연락처 (근무자가 내 정보에 넣었을 때만) */
  emergency_phone?: string | null
  /** 가입 유형 · 전문 분야 */
  member_type?: MemberType
  specialty?: string | null
  /** ✏️ 정기 개선 2026-12-04 19:36: 급여 계좌를 마지막으로 넣거나 바꾼 때 (정산 탭 '새 계좌' 표시용 · 예전엔 읽지 않았음) */
  bank_changed_at?: string | null
}
export type AppRow = Application & { user: WorkerLite }

/** 더보기 안의 한 줄 메뉴 */
const MENU_ROW = 'flex w-full items-center gap-2 px-3.5 py-3 text-left text-sm font-semibold transition hover:bg-bg active:bg-bg'

const STATUS_LABEL: Record<Job['status'], string> = { open: '모집중', closed: '모집마감', draft: '임시저장', done: '종료', cancelled: '행사 취소' }

export default async function AdminJobPage(props: PageProps<'/admin/jobs/[id]'>) {
  const admin = await requireAdmin()
  const { id } = await props.params
  const sp = await props.searchParams
  if (!isUuid(id)) notFound()

  // 공고와 지원·출퇴근·서류를 한 번에 읽음
  // ✏️ 정기 개선 2026-12-04 19:36: bank_changed_at 추가 (정산 탭 '새 계좌' · 예전: …, member_type, specialty 까지)
  const userCols = 'id, name, phone, birth_date, bank_name, bank_account_enc, account_holder, bank_changed_at, photo_at, careers, emergency_phone, address, member_type, specialty'
  // 조회 현황·후기는 공고 내용과 상관없이 먼저 출발 (기다리는 횟수를 줄임). 못 읽으면 빈 값
  const viewP = Promise.all([viewStats([id]), admin.companyVerified ? memberViewers(id) : Promise.resolve([] as Awaited<ReturnType<typeof memberViewers>>)])
    .then(async ([vstats, mviewers]) => ({
      vstats,
      mviewers,
      viewerNames: mviewers.length
        ? new Map((must(await db().from('users').select('id, name').in('id', mviewers.map((v) => v.user_id))) as { id: string; name: string }[]).map((u) => [u.id, u.name]))
        : new Map<string, string>(),
    }))
  // 이 공고에서 일한 근무자 후기 (이 회사 것만, 가려진 것 빼고). 못 읽어도 화면은 그대로
  const reviewsP = db()
    .from('company_reviews')
    .select('id, rating, body, created_at, hidden_at, job_id, company_id')
    .eq('job_id', id)
    .eq('company_id', admin.companyId)
    .is('hidden_at', null)
    .then(
      (r) => ((r.data ?? []) as { id: string; rating: number; body: string; created_at: string; hidden_at: string | null; job_id: string; company_id: string }[]).filter((x) => !x.hidden_at && x.job_id === id && x.company_id === admin.companyId),
      () => [] as { id: string; rating: number; body: string; created_at: string; hidden_at: string | null; job_id: string; company_id: string }[],
    )
  viewP.catch(() => {})
  const [job, settings, origin, apps, atts, docs, allTemplates, myRatings] = await Promise.all([
    companyJob(admin, id),
    getSettings(admin.companyId),
    siteOrigin(),
    db()
      .from('applications')
      .select(`*, user:users(${userCols})`).eq('company_id', admin.companyId)
      .eq('job_id', id)
      .order('created_at')
      .then((r) => must(r) as AppRow[]),
    db()
      .from('attendance')
      .select('*').eq('company_id', admin.companyId)
      .eq('job_id', id)
      .order('work_date')
      .then((r) => must(r) as Attendance[]),
    db()
      .from('signed_docs')
      .select('id, user_id, template_id, title, status, signed_at, created_at').eq('company_id', admin.companyId)
      .eq('job_id', id)
      .order('created_at')
      .then((r) => must(r) as Pick<SignedDoc, 'id' | 'user_id' | 'template_id' | 'title' | 'status' | 'signed_at' | 'created_at'>[]),
    // ✏️ 정기 개선 2026-12-09 14:35: body도 읽음 (서식에 꼭 넣을 칸이 빠졌는지 서류 탭에 알림) · 예전: select('id, title, kind')
    db().from('doc_templates').select('id, title, kind, body').eq('company_id', admin.companyId).then((r) => must(r) as { id: string; title: string; kind: string; body: string }[]),
    // 내가 이 공고 근무자들에게 매긴 별점 (출퇴근 화면의 빠른 평가)
    db()
      .from('worker_ratings')
      .select('user_id, score').eq('company_id', admin.companyId)
      .eq('job_id', id)
      .eq('rater_id', admin.id)
      .then((r) => must(r) as { user_id: string; score: number }[]),
  ])
  if (!job) {
    // 내가 맡은 다른 회사의 공고면 (알림·공유 링크): 없는 화면 대신 그 회사로 바꿔서 열기 — 보려던 탭·날짜 그대로
    const other = await jobInMyOtherCompany(admin, id)
    if (!other) notFound()
    const q = new URLSearchParams()
    if (sp.tab === 'apps' || sp.tab === 'att' || sp.tab === 'pay' || sp.tab === 'docs') q.set('tab', sp.tab)
    if (typeof sp.date === 'string' && isDate(sp.date)) q.set('date', sp.date)
    return <OtherCompanyJob title="다른 회사 공고예요" company={other} now={admin.companyName} open={`/admin/jobs/${id}${q.size ? `?${q}` : ''}`} />
  }
  // 조회 현황 (관리자만): 확인한 인원·지금 보는 인원·본 가입자
  // 확인 전 회사에는 '본 가입자' 이름을 보여 주지 않음 (공고를 미끼로 회원 이름을 모으지 못하게)
  // 근로계약서를 종이·다른 서비스로 받으면 앱 서명 서류에서 계약서 서식은 뺌
  const templates = allTemplates.filter((t) => job.required_docs.includes(t.id) && (job.contract_method === 'app' || t.kind !== 'contract'))
  // ✏️ 정기 개선 2026-12-09 14:35: 이 공고가 앱으로 받는 계약서(근로·용역) 서식 중 꼭 넣을 칸이 빠진 것 (서류 탭 안내 · 이 회사 서식만) · 새로 추가
  const tplGaps = templates
    .filter((t) => t.kind === 'contract' || t.kind === 'service')
    .map((t) => ({ id: t.id, kind: t.kind, missing: templateNeeds(t.kind as DocKind, t.body ?? '').missing.map((m) => m.label) }))
    .filter((g) => g.missing.length > 0)
  const today = kstDate()
  // 이 공고를 복사해 갈 수 있는 내 다른 회사 (대표·관리자로 있는 곳만 · 최고 관리자 권한으로만 보이는 회사는 빼고)
  const copyTo = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  // ✏️ 정기 개선 2027-01-01 12:35: 이 공고를 이미 복사해 간 위 회사들 (복사 기록 + 복사본이 아직 그 회사에 있을 때만 · 읽기에 실패하면 없음 · 새로 더함)
  //   '더보기'의 복사 줄 아래 '✓ ‘둘째’에 복사함 · 보기 ›' + 같은 회사로 또 복사할 때 두 번 눌러 확인 (복사 규칙·권한은 그대로)
  const copiedTo = copyTo.length ? await copiedToOf(job.id, copyTo).catch(() => []) : []
  // 아직 모집 중인 공고 (마감·종료·취소·지난 행사가 아님)
  // 단톡방 모집 문구는 모집 중일 때만: 마지막 날 근무 시간이 지나면(모집중으로 남아 있어도) 숨김 — 끝난 공고를 다시 올리는 실수 막기
  const recruiting = job.status === 'open' && job.end_date >= today && !workOver(job, job.end_date)
  // 근로계약서를 받지 않는 공고는 위에 경고 (지난 공고·종료한 공고는 제외)
  // 전문가 의뢰는 근로계약서가 아니라 용역계약서(service)로 계약 (저장할 때 근로계약서는 빠지고 용역계약서가 들어감)
  const expertJob = job.audience === 'expert'
  const contractKind = expertJob ? 'service' : 'contract'
  const contractName = expertJob ? '용역계약서' : '근로계약서'
  const noContract = job.contract_method === 'app' && !['done', 'cancelled'].includes(job.status) && job.end_date >= today && !templates.some((t) => t.kind === contractKind)

  // 출퇴근 기록은 있는데 지원 내역이 없는 사람(관리자 직접 등록 등)도 정산에 포함
  const known = new Set(apps.map((a) => a.user_id))
  const extraIds = [...new Set(atts.map((a) => a.user_id))].filter((u) => !known.has(u))
  const extraUsersP = extraIds.length ? db().from('users').select(userCols).in('id', extraIds).then((r) => must(r) as WorkerLite[]) : Promise.resolve([] as WorkerLite[])
  // ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 같은 행사의 다른 역할 공고 (같은 회사만) + 역할마다 확정 인원
  const rolesP = siblingJobs(job).then(async (sibs) => {
    const roles = eventRoles(job, sibs)
    return { roles, counts: roles.length > 1 ? await approvedCounts(roles.map((r) => r.id)) : {} }
  })

  const dates = dateList(job.start_date, job.end_date)
  const date = typeof sp.date === 'string' && isDate(sp.date) && dates.includes(sp.date)
    ? sp.date
    : dates.includes(today) ? today : dates[0]
  // ✏️ 사용자 요청 2026-12-02: 끝난 행사(종료 · 마지막 날이 지남)는 정산 탭이 기본 · 행사 날은 출퇴근 · 그 밖엔 지원자 (주소에 탭이 있으면 그대로)
  //   예전: 행사 날만 출퇴근, 끝난 행사도 지원자 탭이 먼저 떴음
  const endedJob = ['done', 'after'].includes(jobPhase(job, today))
  const tab = (['apps', 'att', 'pay', 'docs'] as const).find((t) => t === sp.tab) ?? (endedJob ? 'pay' : dates.includes(today) ? 'att' : 'apps')
  // 정산 탭 파일(정산표 엑셀·이체 목록)은 명단 잠금을 푼 10분 안에만 (보안 점검 2026-11-25)
  const payFilesLeft = tab === 'pay' ? await rosterUnlockedFor(admin.id) : 0
  const payFilesOpen = payFilesLeft > 0
  const approved = apps.filter((a) => a.status === 'approved')
  // 모집을 마감하면 서명 서류가 갈 확정자 (앱 서명 서식이 있고 아직 서류가 없는 사람) — '모집 마감' 버튼에서 미리 알려 줌 (정기 개선 2026-11-24 20:36)
  const hasLiveDoc = new Set(docs.filter((d) => d.status !== 'void').map((d) => d.user_id))
  const docsTo = job.status === 'open' && templates.length > 0 ? approved.filter((a) => !hasLiveDoc.has(a.user_id)).length : 0
  // 보류한 지원자는 '대기'에서 빼고 (지원자 탭 '보류'에 따로)
  const waiting = apps.filter((a) => a.status === 'applied' && !a.held_at)
  const pendingDocs = docs.filter((d) => d.status === 'pending').length
  // 서류 탭: 이 공고에 마지막으로 보낸 '서명 요청' 앱 알림 (금방 또 보내 같은 알림이 겹치지 않게) · 우리 회사 문의함에서만
  // 서류 탭: 계약서에 들어갈 회사 정보(사업자번호·주소·직인·연락처) 중 빈 것 — 서명 전에 채우게 (서명된 서류는 그때 정보 그대로)
  // 서류 탭: 근무자마다 마지막 '🔔 일정 변경' 알림 — 그보다 먼저 서명한 서류는 바뀌기 전 내용 (재서명 확인 · 서명한 서류가 있을 때만)
  const docsP: Promise<[Awaited<ReturnType<typeof lastNudgeAt>> | null, readonly { key: string; label: string }[], Map<string, { at: string; body: string }>]> =
    tab === 'docs'
      ? Promise.all([
          pendingDocs > 0 ? lastNudgeAt(admin.companyId, job.id, SIGN_NUDGE) : null,
          job.contract_method === 'external' ? [] : hasSeal(admin.companyId).then((seal) => missingSetup(settings, seal), () => []),
          docs.some((d) => d.status === 'signed') ? lastChangesByWorker(admin.companyId, job.id).catch(() => new Map<string, { at: string; body: string }>()) : new Map<string, { at: string; body: string }>(),
        ])
      : Promise.resolve([null, [], new Map<string, { at: string; body: string }>()])
  // 확정자 공지 칸: 마지막으로 보낸 공지 (같은 공지를 또 보내지 않게 · 고쳐서 다시 보낼 때 불러오기) — 공지 칸이 보일 때만
  const showAnnounce = approved.length > 0 && !['done', 'cancelled'].includes(job.status)
  // 그 공지를 지금 확정자 중 몇 명이 읽었는지 · 안 읽은 사람 (문자로 한 번 더 보낼 수 있게)
  const approvedIds = new Set(approved.map((a) => a.user_id))
  // 안 읽은 사람 중 휴대폰 알림을 꺼 둔 사람 (앱 공지를 못 봤을 수 있음 → 문자·전화로) — 먼저 보이게
  const noticeP = showAnnounce
    ? lastNudge(admin.companyId, job.id, '📢 공지').then(async (n) => {
        const to = (n?.to ?? []).filter((t) => approvedIds.has(t.uid))
        const unread = to.filter((t) => !t.read).map((t) => t.uid)
        return { n, to, unread, pushOn: unread.length ? await pushEnabledIds(unread) : new Set<string>() }
      })
    : Promise.resolve({ n: null, to: [] as { uid: string; read: boolean }[], unread: [] as string[], pushOn: new Set<string>() })
  // ✏️ 정기 개선 2026-12-10 21:35: 마지막 '🔔 일정 변경' 알림을 지금 확정자 중 몇 명이 확인했는지 · 안 읽은 사람 중 알림을 꺼 둔 사람 — 새로 추가
  //   (우리 회사 문의함 · 이 공고 것만 — lastNudge가 company_id·job_id로 좁힘 · 근무가 다 끝났거나 끝낸·취소한·임시저장 공고는 안 읽음 · 못 읽으면 칸 없음)
  const changeReadP =
    approved.length > 0 && ['open', 'closed'].includes(job.status) && job.end_date >= today && !workOver(job, job.end_date)
      ? lastNudge(admin.companyId, job.id, SIGNAL.change).then(
          async (n) => {
            const to = (n?.to ?? []).filter((t) => approvedIds.has(t.uid))
            const unread = to.filter((t) => !t.read).map((t) => t.uid)
            return n && to.length ? { n, to, unread, pushOn: unread.length ? await pushEnabledIds(unread).catch(() => new Set<string>(unread)) : new Set<string>() } : null
          },
          () => null,
        )
      : Promise.resolve(null)
  changeReadP.catch(() => {})
  // 아직 근무 기록이 없고 끝나지 않은 행사만 '행사 취소' 가능
  const canCancel = !['done', 'cancelled', 'draft'].includes(job.status) && job.end_date >= today && atts.length === 0
  // 공고 지급총액 (세전 · 정산 탭과 같은 계산)
  // (주휴수당 포함 · 같은 회사 여러 공고를 합쳐 주마다 확인)
  const weeklyP = withWeeklyPay(atts, job.company_id)
  const link = `${origin}/jobs/${job.id}`
  const text = recruitText(job, link, settings.company_name)

  const TABS = [
    ['apps', `지원자 ${apps.filter((a) => a.status !== 'cancelled').length}`],
    ['att', '출퇴근'],
    ['pay', '정산'],
    ['docs', `서류${pendingDocs ? ` (대기 ${pendingDocs})` : ''}`],
  ] as const

  // 시나리오: 행사 전날 밤 '확정자가 진짜 올까?' → 전날 안내(⏰ 내일 근무 안내)를 읽었는지, 안 읽은 사람에게 바로 전화
  const tomorrowKst = kstDate(new Date(Date.now() + 86_400_000))
  // ✏️ 정기 개선 2027-01-01 22:35 — 새로 추가: 대시보드 '공지 안 보냄 · 내일 근무'(fill=1)에서 내일 시작 공고로 왔을 때만
  //   같은 날 시작하는 이 회사 다른 공고 중 확정자 있고 '📢 공지' 안 보낸 것 (보낸 뒤 '다음 공고' 링크 · 못 읽으면 줄 없음)
  const noticeLeftP = showAnnounce && sp.fill === '1' && job.start_date === tomorrowKst ? noticeLeftOn(admin.companyId, tomorrowKst, job.id) : Promise.resolve(undefined)
  noticeLeftP.catch(() => {})
  // ✏️ 정기 개선 2027-01-02 01:35 — 새로 추가: 같은 때 '내 다른 회사'(최고 관리자 권한으로만 보이는 회사·지금 회사 제외 · 앞에서 4곳까지)도
  //   내일 시작 · 확정자 있음 · '📢 공지' 안 보낸 공고를 회사마다 확인 (noticeLeftOn 그대로 · 그 회사 company_id로만) → 이 회사를 다 보냈을 때 '그 회사로' 줄
  const sibNoticeCos = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 4)
  const sibNoticeP = showAnnounce && sp.fill === '1' && job.start_date === tomorrowKst && sibNoticeCos.length
    ? Promise.all(sibNoticeCos.map(async (c) => ({ c, r: await noticeLeftOn(c.id, tomorrowKst, '') })))
    : Promise.resolve([])
  sibNoticeP.catch(() => {})
  const remindReadP =
    ['open', 'closed'].includes(job.status) && (job.start_date === today || job.start_date === tomorrowKst)
      ? db()
          .from('messages')
          .select('thread_user_id, read_at, body, sender_id, created_at')
          .eq('company_id', admin.companyId)
          .eq('job_id', id)
          .eq('from_admin', true)
          .like('body', `${SIGNAL.remind}%`)
          .then(
            (r) => {
              const rows = ((r.data ?? []) as { thread_user_id: string; read_at: string | null; body: string; sender_id: string | null; created_at: string }[]).filter((m) => m.body.startsWith(SIGNAL.remind))
              const by = new Map<string, boolean>()
              for (const m of rows) by.set(m.thread_user_id, (by.get(m.thread_user_id) ?? false) || !!m.read_at)
              // 관리자가 '다시 알리기'로 보낸 마지막 시각 (자동 안내는 보낸 사람이 없음)
              const nudgedAt = rows.filter((m) => m.sender_id).map((m) => m.created_at).sort().at(-1) ?? null
              return by.size ? { total: by.size, unread: [...by.entries()].filter(([, read]) => !read).map(([uid]) => uid), nudgedAt } : null
            },
            () => null,
          )
      : null
  // 근무자가 전날 '내일 갈게요'를 누른 사람 (첫날 근무 기준) — 전날 안내가 가기 전에 눌러도 셈
  const firstDayIds = approved.filter((a) => !a.available_dates || a.available_dates.includes(job.start_date)).map((a) => a.user_id)
  const comingP =
    ['open', 'closed'].includes(job.status) && (job.start_date === today || job.start_date === tomorrowKst) && firstDayIds.length
      ? db()
          .from('messages')
          .select('thread_user_id, body')
          .eq('company_id', admin.companyId)
          .eq('job_id', id)
          .eq('from_admin', false)
          .like('body', `${SIGNAL.coming}%`)
          .then(
            (r) => new Set(((r.data ?? []) as { thread_user_id: string; body: string }[]).filter((m) => isComing(m.body, job.start_date) && firstDayIds.includes(m.thread_user_id)).map((m) => m.thread_user_id)),
            () => new Set<string>(),
          )
      : Promise.resolve(new Set<string>())
  // 위에서 출발시킨 조회를 한 번에 기다림 (예전에는 하나씩 차례로 기다려 화면이 늦게 떴음)
  const [{ vstats, mviewers, viewerNames }, extraUsers, jobReviews, [lastSignNudge, docsMissing, docChanges], notice, weeklyAtts, remindRead, coming] = await Promise.all([
    viewP,
    extraUsersP,
    reviewsP,
    docsP,
    noticeP,
    weeklyP,
    remindReadP,
    comingP,
  ])
  const roleSet = await rolesP // ✏️ 사용자 요청 2026-12-22 (#187)
  const users = new Map<string, WorkerLite>([...apps.map((a) => [a.user_id, a.user] as const), ...extraUsers.map((u) => [u.id, u] as const)])
  // ✏️ 정기 개선 2026-12-31 17:35 (새로 추가): 서식에 {{주소}} 칸이 있는 서명 전 서류인데 근무자 주소가 비어 있는 사람 (서류 탭 '서명 안 한' 칸 한 줄)
  //   이 회사·이 공고 서류와 이 회사 서식만 봄 (위 조회 그대로) · 주소 값은 넘기지 않고 비었는지만 (사람 id 목록)
  const addrTpl = new Set(allTemplates.filter((t) => docUsesAddress(t.body ?? '')).map((t) => t.id))
  const addrBlank = [
    ...new Set(
      docs
        .filter((d) => d.status === 'pending' && !!d.template_id && addrTpl.has(d.template_id) && users.has(d.user_id) && !((users.get(d.user_id) as { address?: string | null }).address ?? '').trim())
        .map((d) => d.user_id),
    ),
  ]
  // ✏️ 정기 개선 2026-12-10 21:35: '일정 변경 확인 n/m' 칸 (위에서 함께 출발한 조회) — 새로 추가
  //   안 읽은 사람이 있거나, 모두 읽었어도 보낸 지 하루 안이면 보임 · 바뀐 것 이름은 알림 글에서 ('장소: 광장 → 체육관' 줄)
  const changeRead = await changeReadP
  const noticeLeft = await noticeLeftP // ✏️ 정기 개선 2027-01-01 22:35 (새로 더함)
  // ✏️ 정기 개선 2027-01-02 01:35 — 새로 추가: 이 회사에 남은 공고가 없을 때만 · 못 읽은 회사는 뺌 · 첫 회사 + 나머지 회사 수
  const sibNotice = noticeLeft && !noticeLeft.left.length ? (await sibNoticeP.catch(() => [])).filter((x) => x.r && x.r.left.length) : []
  const nextCo = sibNotice[0]?.r?.left[0]
    ? { companyId: sibNotice[0].c.id, companyName: sibNotice[0].c.name, jobId: sibNotice[0].r.left[0].id, left: sibNotice[0].r.left.length, more: sibNotice.length - 1 }
    : null
  const changeAgo = nudgeAgo(changeRead?.n.at)
  const changeBox =
    changeRead && changeAgo && (changeRead.unread.length > 0 || Date.now() - Date.parse(changeRead.n.at) < 24 * 3600_000)
      ? (() => {
          const ch = parseChanges(changeRead.n.body).filter((c, i, all) => all.findIndex((x) => x.label === c.label) === i)
          return {
            when: changeAgo.when,
            fresh: Date.now() - Date.parse(changeRead.n.at) < 10 * 60_000,
            labels: ch.map((c) => c.label),
            read: changeRead.to.length - changeRead.unread.length,
            total: changeRead.to.length,
            unread: changeRead.unread
              .map((uid) => ({ name: users.get(uid)?.name ?? '근무자', phone: users.get(uid)?.phone ?? '', pushOff: !changeRead.pushOn.has(uid) }))
              .sort((a, b) => Number(b.pushOff) - Number(a.pushOff)),
            // 문자: '[회사 · 공고] 일정이 바뀌었어요 · 장소 체육관 · 집결 후문 B게이트 · 앱에서 확인해 주세요' (바뀐 것을 못 읽으면 알림 둘째 줄)
            sms: `${smsHead(admin.companyName, job.title)} 일정이 바뀌었어요 · ${ch.length ? ch.map((c) => `${c.label} ${payShort(c.to)}`).join(' · ') : (changeRead.n.body.split('\n')[1] ?? '').trim()} · 앱에서 확인해 주세요`,
          }
        })()
      : null
  const lastNotice = notice.n
  const lastNoticeAgo = nudgeAgo(lastNotice?.at)
  const noticeReads = notice.to.length
    ? {
        read: notice.to.filter((t) => t.read).length,
        total: notice.to.length,
        unread: notice.unread
          .map((uid) => ({ name: users.get(uid)?.name ?? '근무자', phone: users.get(uid)?.phone ?? '', pushOff: !notice.pushOn.has(uid) }))
          .sort((a, b) => Number(b.pushOff) - Number(a.pushOff)),
      }
    : null
  const wage = wageTotal(job, weeklyAtts)
  // 전화해 볼 사람: 누가 '갈게요'를 누르기 시작했으면 아직 답 없는 사람 전부(안 읽은 사람 표시), 아무도 안 눌렀으면 예전처럼 안내를 안 읽은 사람만
  const unreadSet = new Set(remindRead?.unread ?? [])
  const toCall = coming.size ? firstDayIds.filter((uid) => !coming.has(uid)) : [...unreadSet]
  // 지금 할 일 큰 버튼의 숫자: 오늘(행사가 지났으면 남은 기록 전체) 근무 중·퇴근·미출근
  const phase = jobPhase(job, today)
  const dayAtts = atts.filter((a) => a.work_date === today)
  const actWorking = phase === 'after' ? atts.filter((a) => !a.clock_out).length : dayAtts.filter((a) => !a.clock_out).length
  const actFinished = dayAtts.filter((a) => a.clock_out).length
  const cameToday = new Set(dayAtts.map((a) => a.user_id))
  const actAbsent = dates.includes(today) ? approved.filter((a) => (!a.available_dates || a.available_dates.includes(today)) && !cameToday.has(a.user_id)).length : 0
  const reviewAvg = jobReviews.length ? Math.round((jobReviews.reduce((n, r) => n + r.rating, 0) / jobReviews.length) * 10) / 10 : 0
  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      <Link href="/admin/jobs" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 공고 목록
      </Link>

      {/* 모집 문구 칸은 모집 중일 때만 (마감·종료·취소된 공고를 단톡방에 다시 올리는 실수를 막고 화면도 짧게) */}
      <div className={`grid gap-4 ${recruiting ? 'lg:grid-cols-[1fr_380px]' : ''}`}>
        {/* min-w-0: 긴 행사 이름이 칸을 넓혀 좁은 휴대폰(320px)에서 화면이 밀리지 않게 */}
        <div className="card min-w-0">
          <div className="flex items-center gap-2">
            <span className={`badge shrink-0 ${job.status === 'cancelled' ? 'bg-rose-600 text-white' : 'bg-ink text-white'}`}>{job.status === 'open' && workOver(job, job.end_date) ? '근무 끝' : STATUS_LABEL[job.status]}</span>
            {job.event_name && <span className="w-0 min-w-0 flex-1 truncate text-sm font-semibold text-mute">{job.event_name}</span>}
            <Link href={`/admin/jobs/${job.id}/edit`} className={`btn-soft btn-sm shrink-0 ${job.event_name ? '' : 'ml-auto'}`} data-job-edit>
              <Icon name="pen" /> 수정
            </Link>
          </div>
          {job.audience === 'expert' && <span className="badge mt-1 bg-violet-50 text-violet-700">🎛️ 전문가 의뢰 · 용역계약 · 사업소득 3.3%</span>}
          <h1 className="mt-1 text-2xl font-extrabold">{job.title}</h1>
          <p className="mt-1 text-sub">
            {fmtDateRange(job.start_date, job.end_date)} {scheduleText(job)}
            {job.location_name && ` · ${job.location_name}`}
          </p>
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 그 날 목록 (위 시간은 기본 시간) — 새로 추가 */}
          <DayTimesRows job={job} className="max-w-md" />
          {/* ✏️ 정기 개선 2026-12-20 08:35 — 새로 추가: 오늘이 근무 날이고 근무가 시작한 뒤에만 시간 막대 (09:00 ─ 지금 점 ─ '종료까지 n시간 n분 · 18:00' / 끝나면 '18:00 끝')
              공고 기본 시간 기준 (사람마다 바꾼 시간은 출퇴근 탭에서) · 30초마다 점이 움직임 · 처음 0.25초 차오름 · 움직임 줄이기면 없음 · 취소·임시 저장 공고엔 없음 (예전: 날짜·시간 글자만) */}
          {dates.includes(today) && job.status !== 'cancelled' && job.status !== 'draft' && dayStart(job, today).getTime() <= Date.now() && (
            <DayTrack
              // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, job.start_time))
              startAt={dayStart(job, today).toISOString()}
              endAt={scheduledEnd(job, today).toISOString()}
              // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: hhmm(job.start_time) · hhmm(job.end_time))
              start={hhmm(jobDay(job, today).start_time)}
              end={hhmm(jobDay(job, today).end_time)}
              serverNow={Date.now()}
              className="mt-2"
              // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 공고에 적힌 휴게 시간 칸 + 쉬는 중이면 '☕ 쉬는 시간 · 13:00까지'
              brk={breakAt(job.conditions, today, dayStart(job, today), scheduledEnd(job, today))} // ✏️ 정기 개선 2026-12-26 20:35: 휴게 칸도 그날 시작 시각 기준 (예전: kstAt(today, job.start_time))
              endOpen={isEndOpen(job)} // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): '행사 끝날 때까지' 공고면 '예정 종료까지' · 지나면 '⏳ 예정 HH:MM 지남'
            />
          )}
          {/* ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 한 행사 역할 칩 (설치 · 운영 …) + '＋ 역할 추가' — 시간 줄 바로 아래 */}
          <RoleStrip
            job={job}
            roles={roleSet.roles}
            counts={roleSet.counts}
            canAdd={!['done', 'cancelled'].includes(job.status) && job.end_date >= today && !workOver(job, job.end_date)}
          />
          <p className="mt-1 text-sm">
            {wageBadge(job)} · 확정 <b>{approved.length}</b>
            {headcountTbd(job) ? '명 · 인원 미정' : `/${job.headcount}명`} · 대기 {waiting.length}명
            {job.gps_required && <span className="badge ml-2 bg-emerald-50 text-emerald-700">현장 위치 확인</span>}
            {job.auto_approve && <span className="badge ml-1 bg-brand-50 text-brand-700">자동 확정</span>}
          </p>
          {/* 근무자에게 인원(남은 자리)을 보일지 바로 켜고 끄기 (기본 꺼짐 · 고치기 화면까지 안 가도 되게) — 근무가 끝났거나 취소한 공고엔 없음 */}
          {job.status !== 'cancelled' && job.status !== 'done' && !workOver(job, job.end_date) && <HeadcountSwitch jobId={job.id} initial={shows(job, 'headcount')} />}
          {/* 지급총액 (세전, 정산 탭과 같은 계산) → 정산 탭으로 */}
          {wage.gross > 0 && (
            <Link href={`/admin/jobs/${job.id}?tab=pay`} className="mt-1.5 inline-flex flex-wrap items-center gap-x-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-sm text-emerald-900 tabular-nums" data-job-wage>
              <span>
                지급총액 <b>{won(wage.gross)}</b>
              </span>
              <span className="text-xs text-emerald-700">
                세전 · {wage.people}명{wage.net > 0 && wage.paidNet >= wage.net ? ' · 지급 완료' : ''}
              </span>
            </Link>
          )}
          <JobViewStats jobId={job.id} initial={vstats[job.id]} />
          {mviewers.length > 0 && (
            <ViewerInvite
              jobId={job.id}
              canInvite={job.status === 'open' && job.end_date >= today}
              viewers={mviewers.map((v) => ({
                id: v.user_id,
                name: viewerNames.get(v.user_id) ?? '알 수 없음',
                seen: kstDateTime(v.last_seen),
                visits: v.visits,
                live: v.live,
                applied: apps.some((a) => a.user_id === v.user_id && a.status !== 'cancelled'),
              }))}
            />
          )}
          {job.contract_method !== 'app' && approved.length > 0 && (
            <Link href={`/admin/jobs/${job.id}?tab=docs`} className="mt-1.5 inline-block text-sm">
              📝 {contractName} {job.contract_method === 'paper' ? '종이' : '모두싸인 등'} · 받음{' '}
              <b className={approved.some((a) => !a.contract_received_at) ? 'text-rose-600' : 'text-emerald-600'}>
                {approved.filter((a) => a.contract_received_at).length}/{approved.length}
              </b>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-02 10:36: 확정된 사람이 있는 다가오는 공고인데 집결 장소가 비어 있으면 한 줄 — 적어 두면
              근무자 문의 화면('공고에 적힌 내 다음 근무')과 관리자 답장 제안('공고에 적힌 대로')에 바로 쓰여 '어디로 가요?' 문의가 줄어요 · 누르면 그 칸으로 */}
          {approved.length > 0 && !job.meeting_point?.trim() && job.end_date >= today && !['done', 'cancelled'].includes(job.status) && (
            <Link
              href={`/admin/jobs/${job.id}/edit#meeting_point`}
              className="mt-2 flex animate-pop items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm ring-1 ring-amber-200/70 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none"
              data-meeting-empty
            >
              <Icon name="pin" className="shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1 truncate font-semibold text-amber-900">집결 장소가 아직 없어요</span>
              <span className="shrink-0 font-bold whitespace-nowrap text-brand-600">적기 →</span>
            </Link>
          )}
          {noContract && (
            <div className="mt-4 animate-pop rounded-2xl bg-amber-50/50 p-4 ring-1 ring-amber-200/70">
              <p className="font-bold">✍️ {contractName}를 받지 않는 {expertJob ? '의뢰' : '공고'}예요</p>
              <p className="mt-1 text-sm text-sub" data-no-contract-when={docsDue(job) ? 'now' : 'later'}>
                {expertJob ? '전문가 의뢰는 용역계약서로 계약해요.' : '근로계약서는 근로기준법 제17조에 따라 서면(전자문서)으로 꼭 줘야 해요.'} 지정하면
                {/* 서류는 모집이 끝나면 감 (사용자 요청 2026-11-24) — 아직 보낼 때가 아니면 '바로'라고 하지 않고 언제 가는지 (정기 개선 2026-11-25 08:35) */}
                {docsDue(job)
                  ? approved.length > 0
                    ? ` 이미 확정된 ${approved.length}명에게도 바로 `
                    : ' 확정되는 사람에게 '
                  : ` 모집을 마감할 때(늦어도 ${docsAutoAt(job) ?? '근무 전날 저녁'}) 확정${approved.length > 0 ? `된 ${approved.length}명` : '자'}에게 `}
                서명 요청이 가고, 서명 전에는 근무 시작 버튼이 잠겨요.
              </p>
              <Link href={`/admin/jobs/${job.id}/edit#docs`} className="btn-primary btn-sm mt-3">
                {contractName} 지정하기
              </Link>
            </div>
          )}
          {/* 지금 할 일: 전날 안내 확인 → 큰 버튼 → 도구 줄 (정보와 줄로 나눔) */}
          <div className="mt-4 space-y-3 border-t border-line pt-4" data-job-now>
            {/* ✏️ 정기 개선 2026-12-10 21:35: 공고를 고쳐 보낸 '🔔 일정 변경'을 확정자가 확인했는지 — 안 읽은 사람 전화·문자 (대시보드 '일정 변경 안 읽음'으로 오면 여기로) — 새로 추가 */}
            {changeBox && (
              <>
                <HashFocus prefix="change-reads" />
                <ChangeReads {...changeBox} />
              </>
            )}
            {/* 시나리오: 행사 전날 밤 '확정자가 진짜 올까?' → 전날 안내를 읽었는지, 안 읽은 사람에게 바로 전화 */}
            {(remindRead || coming.size > 0) && (
              <div
                className={`space-y-1.5 rounded-2xl px-3.5 py-3 text-sm transition-colors duration-300 ${coming.size >= firstDayIds.length && firstDayIds.length ? 'bg-emerald-50' : 'bg-bg'}`}
                data-remind-read
                data-coming-all={coming.size >= firstDayIds.length && firstDayIds.length ? '' : undefined}
              >
                {remindRead && (
                <p className="flex items-center justify-between gap-2">
                  <span className="min-w-0 font-semibold">
                    <Icon name="bell" className="text-mute" /> 전날 안내 확인{' '}
                    <b className={`tabular-nums ${remindRead.unread.length ? 'text-amber-600' : 'text-emerald-600'}`}>{remindRead.total - remindRead.unread.length}</b>/{remindRead.total}명
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${remindRead.unread.length ? 'text-sub' : 'text-emerald-600'}`}>
                    {remindRead.unread.length ? `안 읽음 ${remindRead.unread.length}명` : '모두 읽었어요'}
                  </span>
                </p>
                )}
                {/* 근무자가 '내일 갈게요'를 누른 수 — 한 명이라도 눌렀거나 안내가 나간 뒤에 */}
                <p className="flex items-center justify-between gap-2" data-coming-count>
                  <span className="min-w-0 font-semibold">
                    <Icon name="check" className="text-mute" /> ‘갈게요’ 누름{' '}
                    <b className={`tabular-nums ${coming.size >= firstDayIds.length ? 'text-emerald-600' : coming.size ? 'text-amber-600' : 'text-sub'}`}>{coming.size}</b>/{firstDayIds.length}명
                  </span>
                  <span className={`shrink-0 text-xs font-semibold ${coming.size >= firstDayIds.length ? 'text-emerald-600' : 'text-sub'}`}>
                    {coming.size >= firstDayIds.length ? '모두 온대요' : coming.size ? `답 없음 ${firstDayIds.length - coming.size}명` : '아직 없어요'}
                  </span>
                </p>
                {toCall.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {toCall.map((uid) => {
                      const u = users.get(uid)
                      const tel = (u?.phone ?? '').replace(/\D/g, '')
                      return tel ? (
                        <a
                          key={uid}
                          href={`tel:${tel}`}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink ring-1 ring-line transition active:scale-95"
                          aria-label={`${u?.name} ${phoneFmt(u?.phone)} 전화`}
                          data-unread-person
                        >
                          <Icon name="phone" className="text-emerald-600" /> {u?.name}
                          {coming.size > 0 && unreadSet.has(uid) && <span className="text-xs font-medium text-amber-700">안 읽음</span>}
                        </a>
                      ) : null
                    })}
                  </div>
                )}
                {/* 전화 돌리기 전에 한 번에: 아직 안 누른 확정자에게 다시 알림 (근무 전날에만 · 두 번 눌러야 보냄) */}
                {job.start_date === tomorrowKst && firstDayIds.length > coming.size && (
                  <form action={nudgeComing.bind(null, job.id)} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1" data-nudge>
                    <ConfirmSubmit className="chip h-9 bg-brand-50 px-3.5 text-brand-700 ring-0" confirmText={`${firstDayIds.length - coming.size}명에게 보낼까요?`} track="답 없는 사람에게 다시 알리기">
                      <Icon name="bell" /> 답 없는 {firstDayIds.length - coming.size}명에게 다시 알리기
                    </ConfirmSubmit>
                    {remindRead?.nudgedAt && (
                      <span className="text-xs whitespace-nowrap text-mute" data-nudged-at>
                        {kstTime(remindRead.nudgedAt)}에 다시 알림
                      </span>
                    )}
                  </form>
                )}
              </div>
            )}
            <JobActions job={job} today={today} working={actWorking} finished={actFinished} absent={actAbsent} waiting={waiting.length} approved={approved.length} headcount={job.headcount} docsTo={docsTo} />
            {/* 같은 크기 칸 한 줄 · 자주 안 쓰는 것(복사·모집·행사 취소·삭제)은 더보기 안에 · 행사 종료는 위의 큰 버튼 */}
            <JobTools
              tools={[
                ...(job.status !== 'draft' ? [{ href: `/admin/chat/room/${job.id}`, icon: 'users' as const, label: '단체방' }] : []),
                ...(!['done', 'cancelled', 'draft'].includes(job.status) && job.end_date >= today ? [{ href: `/admin/jobs/${job.id}?tab=att&date=${date}&shift=1#shift`, icon: 'clock' as const, label: '시간 변경' }] : []),
                // 행사 당일: 새 인력이 QR만 찍으면 가입·로그인 후 바로 확정
                ...(['open', 'closed'].includes(job.status) && dates.includes(today) ? [{ href: `/admin/jobs/${job.id}/qr`, icon: 'qr' as const, label: '긴급 QR', tone: 'rose' as const }] : []),
              ]}
              more={
                // ✏️ 정기 개선 2027-01-01 12:35: 펼칠 때 줄이 차례로 떠오름 (.stagger .stagger-fast 0.22초 · 30ms 간격 · 움직임 줄이기면 없음) · 예전: className="divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line"
                <div className="stagger stagger-fast divide-y divide-line overflow-hidden rounded-xl ring-1 ring-line" data-more-list>
                  <form action={duplicateJob.bind(null, job.id)}>
                    <SubmitButton className={MENU_ROW} pendingText="복사하는 중…">
                      <Icon name="copy" className="text-mute" /> 복사해서 새 공고
                    </SubmitButton>
                  </form>
                  {/* 내가 맡은 다른 회사로 복사 (정기 개선 2026-11-24 11:35 · 대표·관리자로 있는 회사만 · 서버가 다시 확인) */}
                  {copyTo.length === 1 && (
                    // ✏️ 정기 개선 2027-01-01 13:35: data-copy-one 더함 (회사 한 곳일 때 '또 복사'를 한 번 누르면 복사함 줄 강조 · globals.css) · 예전: <form action={…} data-copy-to>
                    <form action={copyJobToCompany.bind(null, job.id)} data-copy-to data-copy-one>
                      <input type="hidden" name="company" value={copyTo[0].id} />
                      {/* ✏️ 정기 개선 2027-01-01 12:35: 이미 이 회사로 복사했으면 두 번 눌러 확인 (한 번 더 누르면 예전처럼 복사) · 아니면 예전 버튼 그대로
                          예전: <SubmitButton className={MENU_ROW} pendingText="복사하는 중…">…</SubmitButton> 만 */}
                      {copiedTo.some((c) => c.companyId === copyTo[0].id) ? (
                        <ConfirmSubmit className={MENU_ROW} confirmText="이미 복사했어요 · 한 번 더 누르면 또 복사">
                          <Icon name="building" className="text-mute" />
                          <span className="min-w-0 truncate">
                            {copyTo[0].name}
                            {roJosa(copyTo[0].name)} 복사
                          </span>
                        </ConfirmSubmit>
                      ) : (
                        <SubmitButton className={MENU_ROW} pendingText="복사하는 중…">
                          <Icon name="building" className="text-mute" />
                          <span className="min-w-0 truncate">
                            {copyTo[0].name}
                            {roJosa(copyTo[0].name)} 복사
                          </span>
                        </SubmitButton>
                      )}
                    </form>
                  )}
                  {copyTo.length > 1 && (
                    <form action={copyJobToCompany.bind(null, job.id)} className="flex items-center gap-2 px-3.5 py-2" data-copy-to>
                      <Icon name="building" className="shrink-0 text-mute" />
                      {/* ✏️ 정기 개선 2027-01-01 12:35: 고르는 칸 + 버튼을 CopyToPick으로 (이미 복사한 회사는 ' · 복사함' · 처음엔 아직 안 한 회사 · 이미 한 회사면 두 번 눌러 확인)
                          예전: <select name="company" … defaultValue={copyTo[0].id}>{copyTo.map((c) => <option …>{c.name}</option>)}</select>
                                <SubmitButton className="btn-soft btn-sm shrink-0 whitespace-nowrap" pendingText="복사 중…">복사</SubmitButton> */}
                      <CopyToPick companies={copyTo.map((c) => ({ id: c.id, name: c.name }))} copied={copiedTo.map((c) => c.companyId)} />
                    </form>
                  )}
                  {/* ✏️ 정기 개선 2027-01-01 12:35: 이미 복사한 회사 줄 '✓ ‘둘째’에 복사함 · 1/1 · 임시 저장 · 보기 ›' (없으면 아무것도 없음 · 새로 더함) */}
                  <CopiedRows rows={copiedTo} />
                  {job.status !== 'open' && job.status !== 'cancelled' && (
                    <form action={setJobStatus.bind(null, job.id, 'open')}>
                      <SubmitButton className={MENU_ROW}>
                        <Icon name="megaphone" className="text-mute" /> 모집 열기
                      </SubmitButton>
                    </form>
                  )}
                  {job.status === 'open' && (
                    <form action={setJobStatus.bind(null, job.id, 'closed')}>
                      <SubmitButton className={MENU_ROW}>
                        <Icon name="check" className="text-mute" /> 모집 마감
                        {/* 마감하면 확정자에게 서명 서류가 감 (미리 알려 줌) */}
                        {docsTo > 0 && (
                          <span className="ml-auto text-xs font-normal whitespace-nowrap text-mute" data-close-docs>
                            확정 {docsTo}명에게 서류
                          </span>
                        )}
                      </SubmitButton>
                    </form>
                  )}
                  {/* 비·주최측 사정 등으로 행사가 열리지 않을 때: 사유와 함께 확정·지원자 모두에게 알림 (아직 근무 기록이 없을 때만) */}
                  {canCancel && (
                    <details className="px-3.5 py-3">
                      <summary className="cursor-pointer text-sm font-semibold text-rose-600">행사가 취소됐나요? (우천·주최측 사정 등)</summary>
                      <form action={cancelEvent.bind(null, job.id)} className="mt-2.5 space-y-2.5">
                        <textarea
                          name="reason"
                          required
                          maxLength={200}
                          rows={2}
                          className="input text-sm"
                          placeholder="취소 사유 (근무자에게 그대로 전달돼요) 예: 태풍 예보로 주최측이 행사를 취소했습니다."
                        />
                        <p className="hint">
                          확정 {approved.length}명 · 대기 {waiting.length}명에게 앱 문의함과 휴대폰 알림으로 알리고, 지원은 모두 취소돼요. 되돌릴 수 없어요.
                        </p>
                        <ConfirmSubmit className="btn-danger btn-sm" confirmText="정말 취소하고 알릴까요?">
                          행사 취소하고 알리기
                        </ConfirmSubmit>
                      </form>
                    </details>
                  )}
                  <form action={deleteJob.bind(null, job.id)}>
                    <ConfirmSubmit className={`${MENU_ROW} text-rose-600`} confirmText="정말 삭제?">
                      <Icon name="trash" /> 삭제
                    </ConfirmSubmit>
                  </form>
                </div>
              }
            />
          </div>
          {job.status === 'cancelled' && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              취소한 행사예요. 지원·확정은 모두 취소됐고 근무자에게 알렸어요. 다시 모집하려면 ‘더보기 → 복사해서 새 공고’를 눌러 주세요.
            </p>
          )}
        </div>

        {recruiting && (
        <div className="card min-w-0 space-y-2" data-recruit-text>
          <div className="flex items-center justify-between">
            <h2 className="font-bold">단톡방 모집 문구</h2>
            <div className="flex gap-1">
              <CopyButton text={link} label="링크만" />
              <CopyButton text={text} label="문구 복사" className="btn-primary btn-sm" />
            </div>
          </div>
          {/* 문구는 복사 버튼으로 바로 쓰고, 내용은 필요할 때만 펼쳐 봄 */}
          <details className="text-sm">
            <summary className="cursor-pointer py-1 font-semibold text-sub">문구 미리보기</summary>
            <textarea readOnly value={text} rows={9} className="input mt-2 resize-none bg-bg text-[13px] leading-relaxed" />
          </details>
        </div>
        )}
      </div>

      {/* ✏️ 정기 개선 2026-12-02 10:36: 대시보드 '공지 안 읽음'(#announce)으로 오면 공지 칸을 화면 가운데로 (기존 HashFocus · 앱 안에서 넘어오면 브라우저가 내려 주지 않아
          위쪽 줄이 늘면 칸이 화면 밖에 있었음) */}
      {showAnnounce && <HashFocus prefix="announce" />}
      {/* ✏️ 정기 개선 2027-01-02 01:35 (새로 추가): 다른 회사에서 '그 회사로'로 넘어오면 공지 칸까지 내려가 한 번 반짝임 (회사 바꾸기는 #이름을 못 넘겨 ?land=announce) */}
      {showAnnounce && sp.land === 'announce' && <LandOn id="announce" />}
      {showAnnounce && (
        <Announce
          jobId={job.id}
          jobTitle={job.title}
          company={admin.companyName}
          open={sp.notice === '1'}
          fill={sp.fill === '1'} // ✏️ 정기 개선 2027-01-01 21:35 (새로 더함): 대시보드 '공지 안 보냄 · 내일 근무'에서 오면 '📋 공고 내용 넣기'를 짚어 줌
          next={noticeLeft ? { to: noticeLeft.left[0] ? { id: noticeLeft.left[0].id, title: noticeLeft.left[0].title } : null, left: noticeLeft.left.length, total: noticeLeft.total } : undefined} // ✏️ 정기 개선 2027-01-01 22:35 (새로 더함): 보낸 뒤 다음 공고 + 진행 점 (못 읽었거나 대시보드에서 안 왔으면 줄 없음)
          nextCo={nextCo} // ✏️ 정기 개선 2027-01-02 01:35 (새로 더함): 다 보낸 뒤 '내 다른 회사 ‘둘째’도 공지 안 보냄 n개 · 그 회사로 ›'
          last={lastNotice && lastNoticeAgo ? { body: lastNotice.body, when: lastNoticeAgo.when, recent: lastNoticeAgo.recent, reads: noticeReads } : null}
          recipients={approved.map((a) => ({ phone: a.user.phone, dates: a.available_dates, position: a.position, name: a.user.name }))} // ✏️ 정기 개선 2026-12-10 12:35: name 추가 (받는 사람 이름 한 줄) · 예전: phone, dates, position
          dates={dates.map((d) => ({ value: d, label: fmtDate(d) }))}
          // ✏️ 정기 개선 2026-12-10 12:35: '📋 공고 내용 넣기' — 공고에 적힌 시간·집결·복장·준비물·현장 담당 (빈 칸은 빼고) · 오늘 (첫 줄에 '오늘'·'내일')
          facts={{
            time: scheduleText(job),
            meeting: job.meeting_point?.trim() || null,
            dress: job.dress_code?.trim() || null,
            supplies: job.supplies?.trim() || null,
            manager: [job.manager_name?.trim(), phoneFmt(job.manager_phone)].filter(Boolean).join(' ') || null,
          }}
          today={today}
        />
      )}

      {jobReviews.length > 0 && (
        <details className="card p-4" data-job-reviews>
          <summary className="flex cursor-pointer items-center gap-2 font-bold">
            ⭐ 근무자 후기 <b className="text-amber-500 tabular-nums">{reviewAvg.toFixed(1)}</b>
            <span className="font-normal text-mute">· {jobReviews.length}개</span>
          </summary>
          <ul className="mt-3 space-y-1.5">
            {jobReviews
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
              .map((r) => (
                <li key={r.id} className="rounded-xl bg-bg px-3 py-2 text-sm">
                  <b className="text-amber-500">{'★'.repeat(r.rating)}</b> {r.body}
                </li>
              ))}
          </ul>
          <p className="mt-2 text-xs text-mute">실제로 일한 근무자가 별명으로 남긴 후기예요. 누가 썼는지는 보이지 않아요.</p>
        </details>
      )}

      {/* 탭을 바꾸면 맨 위(큰 제목 카드)로 올라가 매번 다시 내려야 하던 것 → 탭 줄로 바로 (#tabs) */}
      {/* 한참 내려가 있어도 위로 살짝 올리면 머리글 아래에 다시 나타남 (탭을 바꾸려고 맨 위까지 올라가지 않게) */}
      <RevealTabs id="tabs" className="flex scroll-mt-16 gap-1 overflow-x-auto border-b border-line text-sm font-semibold" data-job-tabs>
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={`/admin/jobs/${job.id}?tab=${k}${k === 'att' ? `&date=${date}` : ''}#tabs`}
            // ✏️ 정기 개선 2026-12-04 16:36: 고른 탭 표시(aria-current) 더함 — 아래 TabSlide가 밑줄을 그 탭으로 미끄러뜨림 (예전: 표시 없음 · 모양은 그대로)
            aria-current={tab === k ? 'page' : undefined}
            className={`shrink-0 border-b-2 px-4 py-2.5 transition-colors duration-200 ${tab === k ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-sub'}`}
          >
            {label}
          </Link>
        ))}
        {/* ✏️ 정기 개선 2026-12-04 16:36: 탭을 바꾸면 밑줄이 옛 탭에서 새 탭으로 0.25초 미끄러짐 (움직임 줄이기면 그대로 바뀜) */}
        <TabSlide group="job-tabs" active={tab} />
      </RevealTabs>

      {tab === 'apps' && (
        <AppsTab
          company={admin.companyName}
          job={job}
          apps={apps}
          origin={origin}
          sort={typeof sp.sort === 'string' ? sp.sort : 'time'}
          day={typeof sp.day === 'string' && isDate(sp.day) ? sp.day : null}
          canAddDirect={admin.companyVerified}
          // ✏️ 정기 개선 2026-12-18 17:35: 내가 함께 맡은 다른 회사 (소속된 곳만 · 근무자 명단과 같은 기준 · 예전: 없음)
          sibCos={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => ({ id: c.id, name: c.name }))}
          // ✏️ 사용자 요청 2026-12-22 (#187): 제안할 수 있는 같은 행사의 다른 역할 (모집 중·마감 · 끝나지 않은 공고만)
          roleOffers={roleSet.roles
            .filter((r) => r.id !== job.id && ['open', 'closed'].includes(r.status) && r.end_date >= today)
            .map((r) => ({ id: r.id, role: roleOf(r) ?? '', label: `${hhmm(r.start_time)}~${hhmm(r.end_time)} · ${r.pay_type === 'daily' ? `일급 ${won(r.daily_wage)}` : `시급 ${won(r.hourly_wage)}`}` }))}
          // ✏️ 정기 개선 2026-12-23 11:35: 같은 행사의 다른 역할 공고 모두 (같은 회사 · 취소 뺌 — siblingJobs 그대로) → 역할 바꿔 옮겨 오고 간 사람 (예전: 없음)
          roleSibs={roleSet.roles.filter((r) => r.id !== job.id).map((r) => ({ id: r.id, role: roleOf(r) ?? '' }))}
        />
      )}
      {/* ✏️ 정기 개선 2026-11-27 11:36: bulk·in — 정산 탭 '일찍 찍힌 출근 · 한 번에 고치기'로 왔을 때 '여러 명 시간 한 번에 고치기'를 그 사람들·시작 시각으로 엶 */}
      {/* ✏️ 정기 개선 2026-12-23 20:35: AttTab에 sibCos(내가 소속된 다른 회사 · 최고 관리자 둘러보기 빼고) 넘김 — 오늘 미출근자가 거기서 근무 중인지 (예전: 없음) */}
      {/* ✏️ 사용자 요청 2026-12-28: ?view=sheet → '근무 시간 한 번에 고치기' 표 (여러 날·여러 명 · 예전: 출석 체크 탭은 늘 AttTab) */}
      {tab === 'att' && sp.view === 'sheet' && <TimeSheetTab job={job} atts={atts} users={users} date={date} />}
      {/* ✏️ 정기 개선 2026-12-31 09:35: AttTab에 fivePlus(이 회사 설정 '5인 이상 사업장') 넘김 — 공휴일 근무 휴일 가산 안내 (예전: 없음) */}
      {tab === 'att' && sp.view !== 'sheet' && <AttTab fivePlus={!!settings.workplace_5plus} sibCos={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => ({ id: c.id, name: c.name }))} company={admin.companyName} job={job} apps={approved} waiting={waiting} atts={atts} users={users} date={date} dates={dates} myScores={Object.fromEntries(myRatings.map((r) => [r.user_id, r.score]))} pos={typeof sp.pos === 'string' ? sp.pos : null} st={sp.st === 'working' || sp.st === 'done' || sp.st === 'absent' || sp.st === 'late' ? sp.st : null} openShift={sp.shift === '1'} faces={sp.view === 'faces'} check={sp.view === 'check'} fix={typeof sp.fix === 'string' ? sp.fix : null} fromPay={sp.from === 'pay'} bulk={typeof sp.bulk === 'string' ? sp.bulk.split(',').filter(isUuid).slice(0, 100) : null} bulkIn={typeof sp.in === 'string' && /^\d\d:\d\d$/.test(sp.in) ? sp.in : null} reopened={typeof sp.reopened === 'string' && isUuid(sp.reopened) ? sp.reopened : null} />}{/* ✏️ 사용자 요청 2026-12-12: reopened (방금 '다시 근무 중으로' 되돌린 사람) 더함 */}
      {/* 정산표 엑셀·이체 목록(계좌번호)은 명단 잠금을 푼 10분 안에만 · 잠긴 채 누르면 ?unlock → 이 탭 자리에 잠금 화면 (풀면 다시 정산 탭 · 보안 점검 2026-11-25) */}
      {tab === 'pay' &&
        (sp.unlock && !payFilesOpen ? (
          <RosterLock next={`/admin/jobs/${job.id}?tab=pay`} minutes={ROSTER_MINUTES} /* ✏️ 정기 개선 2026-12-31 04:35: others — 내가 관리자인 다른 회사도 같이 열린다는 줄 (예전: others 없음) */ others={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => c.name)} title="정산 파일 잠금" desc="계좌번호가 있어 한 번 더 확인해요." button="잠금 풀기" />
        ) : (
          // ✏️ 정기 개선 2026-12-04 22:36: ?acc=근무자 → 그 사람 '새 계좌' 칩을 저절로 한 번 (예전: peekUser 없음)
          // ✏️ 정기 개선 2026-12-28 02:35: ?unpay=근무자&date=날 → 그 사람 '지급완료' 칸으로 데려감 (출석 체크 탭 '🔒 지급 완료 · 정산 탭 ›') · 예전: unpay 없음
          // ✏️ 정기 개선 2026-12-28 03:35: ?pay=근무자 → 그 사람 '미지급' 버튼으로 데려감 (문의 대화 '지급 전 n일 · 정산 ›') · 예전: pay 없음 (나머지 그대로)
          // ✏️ 정기 개선 2026-12-31 10:35: fivePlus(회사 '5인 이상') → 정산 탭 '공휴일 근무 · 가산 안 넣음' 확인 줄 (출퇴근 탭과 같은 값) · 예전: fivePlus 없음 (나머지 그대로)
          <PayTab company={admin.companyName} job={job} atts={atts} users={users} origin={origin} filesOpen={payFilesOpen} filesLeft={payFilesLeft} peekUser={typeof sp.acc === 'string' && isUuid(sp.acc) ? sp.acc : undefined} unpay={typeof sp.unpay === 'string' && isUuid(sp.unpay) ? { uid: sp.unpay, date: typeof sp.date === 'string' && isDate(sp.date) ? sp.date : undefined } : undefined} pay={typeof sp.pay === 'string' && isUuid(sp.pay) ? sp.pay : undefined} fivePlus={!!settings.workplace_5plus} />
        ))}
      {/* worked: 이 공고에 출근 기록이 있는 사람 (서명 안 하고 일한 사람을 서류 탭에서 빨갛게 — 정기 개선 2026-11-23 20:35) */}
      {/* ✏️ 정기 개선 2026-12-31 17:35: addrBlank(계약서 주소 칸 빈 사람) 넘김 추가 (예전: addrBlank 없음) */}
      {tab === 'docs' && <DocsTab company={admin.companyName} job={job} approved={approved} docs={docs} templates={templates} users={users} origin={origin} lastNudge={lastSignNudge} missing={docsMissing} gaps={tplGaps} changes={docChanges} flashKey={typeof sp.m === 'string' ? sp.m : ''} worked={new Set(atts.map((a) => a.user_id))} addrBlank={addrBlank} />}
    </div>
  )
}
