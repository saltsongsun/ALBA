import type { Metadata } from 'next'
import Link from 'next/link'
import { ASK_CONFIRM, ASK_DOCS, ASK_INVOICE, ASK_MISSED, ASK_NOEND, ASK_PAYDUE, ASK_PAYLATE, invoiceTag } from '@/lib/signals'
import { ASK_LATEIN } from '@/lib/signals' // ✏️ 정기 개선 2027-01-02 14:35: '늦게 시작했어요 · 담당자에게 알리기'로 왔을 때 첫 빠른 답 (새로 추가)
import { ASK_PAYWAIT } from '@/lib/signals' // ✏️ 정기 개선 2026-12-27 21:35: 새로 추가 ('평소보다 늦어요 · 물어보기')
import { isInviteNo } from '@/lib/signals' // ✏️ 정기 개선 2027-01-01 07:35: 모집 알림에 '이번엔 어려워요' 답했는지 (새로 추가)
import { partnerCompanyIds, partnerPayments } from '@/lib/partners' // ✏️ 정기 개선 2026-12-11 12:35: partnerCompanyIds (회사 번호로 견줌) · 예전: import { partnerCompanies, partnerPayments } from '@/lib/partners'
import { won } from '@/lib/format'
import { sendInquiry } from '@/app/actions/chat'
import AutoRefresh from '@/components/AutoRefresh'
import Icon from '@/components/Icon'
import { companyInitial, companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-07 23:35: companyParts 추가 (예전: companyInitial만)
import { CHAT_MESSAGE_COLS, ChatMessages, type ChatMessage, type InviteState } from '@/components/Chat' // ✏️ 정기 개선 2027-01-01 05:35: InviteState 추가 (예전: CHAT_MESSAGE_COLS, ChatMessages, type ChatMessage)
import ChatComposer, { ScrollToEnd } from '@/components/ChatComposer'
import { ContactButtons } from '@/components/Contact'
import Empty from '@/components/Empty'
import { getJob, getSettings, platformCompanyId, SUPPORT_NAME } from '@/lib/data'
import ReadSync from '@/components/ReadSync'
import { db, must } from '@/lib/db'
import { chatDoneKeys } from '@/lib/chatDone' // ✏️ 정기 개선 2026-12-18 06:35 (새로 추가)
import { companyPaidAsk } from '@/lib/paidAck' // ✏️ 정기 개선 2026-12-28 05:35: 대화방 '💸 급여를 보냈대요 · 들어왔나요?' 카드 (새로 추가)
import { paidAskByCompany } from '@/lib/paidAck' // ✏️ 정기 개선 2026-12-28 06:35: 대화 목록 회사 줄 '💸 받았나요?' (새로 추가)
import { ackPaid } from '@/app/actions/worker' // ✏️ 정기 개선 2026-12-28 05:35 (새로 추가)
import { SubmitButton } from '@/components/ui' // ✏️ 정기 개선 2026-12-28 05:35 (새로 추가)
import { requireUser } from '@/lib/session'
import { roomEnded, workerRooms, type RoomJob, type RoomLast } from '@/lib/room'
import { pinnedUnseenFor } from '@/lib/room' // ✏️ 정기 개선 2027-01-02 11:35: 대화 목록 단체방 줄 '📌 공지' — 안 본 고정 공지 (새로 추가)
import { isDate, isUuid } from '@/lib/validate'
import { plainBody } from '@/lib/stickers'
import { dateList, fmtDate, hhmm, kstDate, kstTime } from '@/lib/time' // ✏️ 정기 개선 2026-12-27 04:35: dateList·hhmm 추가 (예전: fmtDate, kstDate, kstTime)
import { jobDay, workOver } from '@/lib/pay' // ✏️ 정기 개선 2026-12-27 04:35: 다음 근무 날의 시간 (새로 추가)
import type { DayTimes } from '@/lib/types' // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)
import ChatClock from '@/components/ChatClock'
import { isPro } from '@/lib/members'
// ✏️ 정기 개선 2026-12-06 14:35: 빠른 질문 답 (공고에 적힌 쉬는 시간·식사·주차·집결·현장 담당·정산 예정일)
import type { QuickAnswer } from '@/components/ChatComposer'
import type { JobCondition } from '@/lib/types'
import { siteConditions } from '@/lib/conditions'
import { paydayLabel } from '@/lib/payday'
import { workerPaydays } from '@/lib/worker-payday'
import { shows } from '@/lib/jobFields'

export const metadata: Metadata = { title: '문의' }

// 휴대폰으로 자주 보내는 문의 (누르면 입력칸에 채워짐, 고쳐서 보낼 수 있음)
/** 내 정보에서 '문의하기'로 왔을 때 맨 앞 빠른 답장 */
const ASK_INFO = '이름·주민번호·휴대폰 번호를 바꾸고 싶어요.'
const QUICK_DAY = ['조금 늦을 것 같아요. 죄송합니다.', '집결 장소가 어디인가요?', '근무 시작 버튼이 안 눌려요.', '급여 지급일이 언제인가요?']
/** 오늘 이 회사에서 근무 중이면 (이미 출근했는데 '늦어요'·'시작 버튼'은 맞지 않으니) */
const QUICK_WORKING = ['근무 종료 버튼이 안 눌려요.', '쉬는 시간이 언제인가요?', '현장 담당자를 못 찾겠어요.', '급여 지급일이 언제인가요?']
/** 오늘 이 회사 근무를 마쳤으면 */
const QUICK_DONE = ['급여 지급일이 언제인가요?', '두고 온 물건이 있어요.', '다음 근무도 할 수 있나요?']
const QUICK_JOB = ['아직 지원할 수 있나요?', '근무 시간 중 일부만 가능해요.', '식사가 제공되나요?', '주차할 수 있나요?']
// 해피워크 고객센터(아직 지원한 회사가 없을 때): 근무 날 문의 대신 앱 사용 문의
/** 지원하고 확정을 기다리는 사람 (늦어요·출근 버튼 같은 근무 날 문구 대신) */
const QUICK_WAIT = [ASK_CONFIRM, ...QUICK_JOB.filter((q) => q !== '아직 지원할 수 있나요?')]
const QUICK_SUPPORT = ['지원은 어떻게 하나요?', '급여는 언제 받나요?', '계좌·전화번호를 바꾸고 싶어요.', '회원 탈퇴는 어떻게 하나요?']

/** 이름 + 와/과 (받침이 있으면 '과') · 한글이 아니면 '와(과)' */
function withWa(name: string) {
  const c = name.trim().charCodeAt(name.trim().length - 1)
  if (c >= 0xac00 && c <= 0xd7a3) return `${name}${(c - 0xac00) % 28 ? '과' : '와'}`
  return `${name}와(과)`
}

export default async function ChatPage(props: PageProps<'/me/chat'>) {
  const sp = await props.searchParams
  const user = await requireUser('/me/chat')
  const jobId = typeof sp.job === 'string' && isUuid(sp.job) ? sp.job : null
  const wantCo = typeof sp.co === 'string' && isUuid(sp.co) ? sp.co : null
  // 내 정보에서 '이름·번호 바꾸기' 문의로 왔는지 (회사를 고르는 동안에도 이어짐)
  const askInfo = sp.ask === 'info'
  const askMissed = sp.ask === 'missed'
  // ✏️ 정기 개선 2027-01-02 14:35 (새로 추가): '내 근무' 근무 중 카드 '예정보다 늦게 시작했어요 · 담당자에게 알리기' → 첫 빠른 답이 '근무 시작을 늦게 눌렀어요…'
  const askLateIn = sp.ask === 'latein'
  const askConfirm = sp.ask === 'confirm'
  // 공고 화면 '서명할 서류를 곧 보내 드려요 · 담당자에게 알리기' → 첫 빠른 답이 '확정됐는데 서명할 서류를 아직 못 받았어요…' (그 공고 회사 문의함)
  const askDocs = sp.ask === 'docs'
  // '지난 근무'에서 정산일이 지난 입금 대기 → 첫 빠른 답이 '정산일이 지났는데 급여가 아직…'
  const askPayLate = sp.ask === 'paylate'
  // ✏️ 정기 개선 2026-12-27 21:35 (새로 추가): '지난 근무'에서 정산일 안내 없이 평소보다 늦은 입금 → 첫 빠른 답이 '급여가 아직 안 들어왔어요…'
  const askPayWait = sp.ask === 'paywait'
  // 명세서·확인서의 '종료 기록 없음 · 담당자에게 알리기' → 첫 빠른 답이 '근무 종료 기록이 빠진 날이 있어요… (11/20(목))' (날짜는 형식이 맞는 것만 · 5개까지)
  const noEndDays = sp.ask === 'noend' && typeof sp.d === 'string' ? sp.d.split(',').filter(isDate).slice(0, 5) : []
  const noEndAsk = sp.ask === 'noend' ? `${ASK_NOEND}${noEndDays.length ? ` (${noEndDays.map(fmtDate).join(', ')})` : ''}` : null
  // 외주 업체 '견적·대금'에서 '세금계산서 보냈으면 알리기' (어느 대금인지 · 내 대금일 때만 글을 채움)
  // · '지급일 지남 · 물어보기'도 같은 방식 (ask=paydue)
  const payId = (sp.ask === 'invoice' || sp.ask === 'paydue') && typeof sp.pay === 'string' && isUuid(sp.pay) ? sp.pay : null
  // 문의함은 회사마다 따로: 지원했거나 문의를 주고받은 회사들 (처음이면 기본 회사)
  // 단체방 목록(여러 번 읽음)은 먼저 출발시키고, 회사 이름 읽기와 함께 기다림
  const roomsP = workerRooms(user.id)
  roomsP.catch(() => {})
  // ✏️ 정기 개선 2026-12-11 03:35: 지금 출근해 있는 근무 (내 기록만 · 오늘 출근했고 아직 종료 안 함) — 대화 목록에서 그 회사·단체방을 맨 위에 '근무 중'으로
  //   목록이 나올 수 있을 때만 읽음 (공고·회사를 골라 들어온 대화 화면에서는 안 읽음) · 못 읽으면 없는 것으로
  const liveP: Promise<{ job_id: string; company_id: string }[]> =
    !jobId && !wantCo
      ? Promise.resolve(
          db()
            .from('attendance')
            .select('job_id, company_id, clock_out')
            .eq('user_id', user.id)
            .eq('work_date', kstDate())
            .not('clock_in', 'is', null)
            .is('clock_out', null)
            .limit(20)
            .then((r) => ((r.data ?? []) as { job_id: string; company_id: string; clock_out: string | null }[]).filter((a) => !a.clock_out)),
        ).catch(() => [])
      : Promise.resolve([])
  const [job, apps, recentMsgs, platformId, unreadRows] = await Promise.all([
    jobId ? getJob(jobId) : null,
    db()
      .from('applications')
      // ✏️ 정기 개선 2026-12-06 17:35: 목록 회사 줄 '오늘 근무 · 내일 근무'에 쓰려고 시작일·고른 근무일도 읽음
      //   (예전: 'company_id, status, job:jobs(end_date, status)')
      // ✏️ 정기 개선 2026-12-11 03:35: 오늘 근무하는 단체방을 목록 맨 위로 올리려고 공고 id도 읽음
      //   (예전: 'company_id, status, available_dates, job:jobs(start_date, end_date, status)')
      .select('job_id, company_id, status, available_dates, job:jobs(start_date, end_date, status)')
      .eq('user_id', user.id)
      .then(
        (r) =>
          must(r) as unknown as {
            job_id: string // ✏️ 정기 개선 2026-12-11 03:35
            company_id: string
            status: string
            available_dates: string[] | null // ✏️ 정기 개선 2026-12-06 17:35
            job: { start_date: string; end_date: string; status: string } | null // ✏️ (예전: { end_date: string; status: string })
          }[],
      ),
    db()
      .from('messages')
      .select('company_id, from_admin, read_at, created_at, body')
      .eq('thread_user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(500)
      .then((r) => (must(r) as Thread[]).slice(0, 500)),
    platformCompanyId(),
    // 회사별 안 읽은 답장은 따로 셈 (위 최근 500개만 세면, 다른 회사 글이 많을 때 숫자가 줄거나 그 회사가 목록에서 빠졌음)
    db()
      .from('messages')
      .select('company_id')
      .eq('thread_user_id', user.id)
      .eq('from_admin', true)
      .is('read_at', null)
      .limit(1000)
      .then((r) => (r.data ?? []) as { company_id: string }[], () => [] as { company_id: string }[]),
  ])
  // 안 읽은 답장이 있는데 최근 500개 밖이라 빠진 회사: 그 회사의 마지막 글 하나씩 더 읽어 목록에 (미리보기용 · 드묾)
  const lostCos = [...new Set(unreadRows.map((u) => u.company_id))].filter((co) => !recentMsgs.some((t) => t.company_id === co))
  const lostLast = lostCos.length
    ? (
        await Promise.all(
          lostCos.slice(0, 20).map((co) =>
            db()
              .from('messages')
              .select('company_id, from_admin, read_at, created_at, body')
              .eq('thread_user_id', user.id)
              .eq('company_id', co)
              .order('created_at', { ascending: false })
              .limit(1)
              .then((r) => ((r.data ?? []) as Thread[]).filter((t) => t.company_id === co).slice(0, 1), () => [] as Thread[]),
          ),
        )
      ).flat()
    : []
  const threads = [...recentMsgs, ...lostLast].sort((a, b) => b.created_at.localeCompare(a.created_at))
  // 나를 외주사로 등록한 회사 (대화가 아직 없어도 그 회사 문의함을 열 수 있게 — 계산서 알리기 · 고른 회사일 때만 읽음)
  // ✏️ 정기 개선 2026-12-11 12:35: 회사 이름 목록이 아니라 회사 번호 목록과 견줌 (예전엔 늘 아니라서, 대화가 없던 거래 회사의 '계산서 알리기'가 다른 회사 문의함으로 열림)
  //   예전: …? ((await partnerCompanies(user.id)).includes(wantCo) ? wantCo : null) : null — 여전히 나를 외주사로 등록한 회사일 때만
  const partnerCo = wantCo && payId && !threads.some((t) => t.company_id === wantCo) && !apps.some((a) => a.company_id === wantCo) ? ((await partnerCompanyIds(user.id)).includes(wantCo) ? wantCo : null) : null
  const related = [...new Set([...threads.map((t) => t.company_id), ...apps.map((a) => a.company_id), ...(partnerCo ? [partnerCo] : [])])]
  const companyId = job?.company_id ?? (wantCo && related.includes(wantCo) ? wantCo : null) ?? threads[0]?.company_id ?? related[0] ?? platformId
  const ids = [...new Set([...related, ...(companyId ? [companyId] : [])])]
  // 목록 화면 회사 줄의 '모집 n'(모집 중 알바 공고 수): 회사·단체방 읽기와 함께 미리 출발 (속도 개선 2026-11-22) · 고객센터·전문가는 없음
  const openIds = !jobId && !wantCo && !isPro(user.memberType) ? ids.filter((id) => !(id === platformId && !apps.some((a) => a.company_id === id))) : []
  const openRowsP: Promise<{ company_id: string }[]> = openIds.length
    ? Promise.resolve(
        db()
          .from('jobs')
          .select('company_id')
          .in('company_id', openIds)
          .eq('audience', 'worker')
          .eq('status', 'open')
          .gte('end_date', kstDate())
          .limit(2000)
          .then((r) => (r.data ?? []) as { company_id: string }[]),
      ).catch(() => [])
    : Promise.resolve([])
  const [{ data: companyRows }, rooms] = await Promise.all([
    ids.length ? db().from('companies').select('id, company_name').in('id', ids) : Promise.resolve({ data: [] }),
    // 같은 근무 단체방 (확정된 공고)
    roomsP,
  ])
  const companies = ((companyRows ?? []) as { id: string; company_name: string }[]).sort(
    (a, b) => ids.indexOf(a.id) - ids.indexOf(b.id),
  )
  // 이 회사에 확정을 기다리는 지원만 있는지 (확정된 근무가 없고 지원만 해 둔 사람): 빠른 답을 '확정 여부가 궁금해요'부터
  const liveHere = apps.filter((x) => x.company_id === companyId && x.job && x.job.end_date >= kstDate() && x.job.status !== 'cancelled')
  const onlyWaiting = liveHere.some((x) => x.status === 'applied') && !liveHere.some((x) => x.status === 'approved')
  // 운영 회사(해피워크)에 그 회사 공고로 지원한 적이 없으면 '해피워크 고객센터'로 보여 줌
  const support = (id: string | null) => !!id && id === platformId && !apps.some((a) => a.company_id === id)
  const nameOf = (c: { id: string; company_name: string }) => (support(c.id) ? SUPPORT_NAME : c.company_name)
  const unreadBy = new Map<string, number>()
  for (const u of unreadRows) unreadBy.set(u.company_id, (unreadBy.get(u.company_id) ?? 0) + 1)
  // ✏️ 정기 개선 2026-12-06 17:35: 회사마다 그 회사에서 확정된 내 다음 근무 날 (목록 회사 줄 '오늘 근무'·'내일 근무'·'12/9(수) 근무')
  //   내 확정 지원만 · 취소·끝난 공고 빼고 · 근무일을 고른 사람은 고른 날 중 오늘부터 가장 가까운 날
  const todayKst = kstDate()
  const nextWorkBy = new Map<string, string>()
  for (const a of apps) {
    const j = a.job
    if (a.status !== 'approved' || !j || j.status === 'cancelled' || j.end_date < todayKst) continue
    const d = a.available_dates?.length
      ? a.available_dates.filter((x) => x >= todayKst && x >= j.start_date && x <= j.end_date).sort()[0]
      : j.start_date > todayKst
        ? j.start_date
        : todayKst
    if (d && (!nextWorkBy.has(a.company_id) || d < nextWorkBy.get(a.company_id)!)) nextWorkBy.set(a.company_id, d)
  }
  // ✏️ 정기 개선 2026-12-11 03:35: 오늘이 내 근무 날인 공고 (단체방 줄 '오늘' · 맨 위로) — 위와 같은 기준 (내 확정 지원 · 취소 빼고 · 고른 근무일이 있으면 그 날만)
  const todayJobs = new Set(
    apps
      .filter((a) => a.status === 'approved' && a.job && a.job.status !== 'cancelled' && a.job.start_date <= todayKst && a.job.end_date >= todayKst)
      .filter((a) => (a.available_dates?.length ? a.available_dates.includes(todayKst) : true))
      .map((a) => a.job_id),
  )
  // 대화가 둘 이상이면 (회사 문의 여러 곳 · 단체방) 문의 탭은 대화 목록부터
  const many = companies.length + rooms.length >= 2
  if (many && !jobId && !wantCo) {
    // ✏️ 정기 개선 2026-12-11 03:35: 지금 출근해 있는 회사·공고 (예전: 바로 return (<ChatList …/>))
    const live = await liveP
    return (
      <ChatList
        todayJobs={todayJobs}
        liveCos={new Set(live.map((a) => a.company_id))}
        liveJobs={new Set(live.map((a) => a.job_id))}
        userId={user.id}
        companies={companies.map((c) => ({ id: c.id, name: nameOf(c), support: support(c.id) }))}
        threads={threads}
        unreadBy={unreadBy}
        rooms={rooms}
        askInfo={askInfo}
        pro={isPro(user.memberType)}
        openRows={openRowsP}
        nextWork={nextWorkBy /* ✏️ 정기 개선 2026-12-06 17:35 */}
      />
    )
  }
  const [messages, settings] = companyId
    ? await Promise.all([
        // 최근 300개 (오래된 것부터 보여 줌)
        db()
          .from('messages')
          .select(CHAT_MESSAGE_COLS)
          .eq('company_id', companyId)
          .eq('thread_user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(300)
          .then((r) => (must(r) as unknown as ChatMessage[]).sort((a, b) => a.created_at.localeCompare(b.created_at))),
        getSettings(companyId),
        // 이 회사 담당자 답장을 읽음으로 (보는 동안 새로 온 것도 자동 갱신 때 읽음 처리)
        db()
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .eq('company_id', companyId)
          .eq('thread_user_id', user.id)
          .eq('from_admin', true)
          .is('read_at', null),
      ])
    : [[], null]
  // ✏️ 정기 개선 2026-12-18 06:35 (새로 추가): 담당자가 보낸 버튼 중 내가 이미 한 일 (계좌·사진·서명·근무시간 답 · 서명·답은 이 회사 것만) — 아래에서 기다리지 않고 미리 출발
  // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: '📣 새 모집' 말풍선 아래 버튼에 쓸 그 공고의 지금 상태
  //   이 회사 공고만 (company_id 확인) · 내 지원 상태는 내 지원서에서 · 못 읽으면 버튼 없이 예전 그대로 (주소 줄)
  const inviteJobIds = [...new Set(messages.filter((m) => m.from_admin && m.job && m.body.startsWith('📣 새 모집')).map((m) => m.job!.id))]
  const inviteJobsP: PromiseLike<{ id: string; status: string; end_date: string; company_id: string }[]> =
    companyId && inviteJobIds.length
      ? db()
          .from('jobs')
          .select('id, status, end_date, company_id')
          .eq('company_id', companyId)
          .in('id', inviteJobIds)
          .then(
            (r) => (r.error ? [] : ((r.data ?? []) as { id: string; status: string; end_date: string; company_id: string }[]).filter((j) => j.company_id === companyId)),
            () => [],
          )
      : Promise.resolve([])
  const chatDoneP = companyId
    ? chatDoneKeys(user.id, companyId, messages.filter((m) => m.from_admin).flatMap((m) => [...m.body.matchAll(/::b:([a-z-]+)::/g)].map((x) => x[1]))).catch(() => undefined)
    : Promise.resolve(undefined)
  // ✏️ 정기 개선 2026-12-28 05:35 (새로 추가): 이 회사가 '💸 급여 지급'을 알린 공고 중 아직 '받았어요'를 안 보낸 것 ('지난 근무'와 같은 기준)
  //   이 회사 대화방에서만 · 고객센터·전문가·외주 업체 대화엔 없음 · '아직 안 들어왔어요'로 들어온 화면(?ask=paywait)엔 안 보임
  const paidAskP =
    companyId && !support(companyId) && !isPro(user.memberType) && !askPayWait ? companyPaidAsk(user.id, companyId).catch(() => null) : Promise.resolve(null)
  // 오늘 이 회사에서: 근무 중 · 마침 · 아직 (빠른 답장을 지금 상황에 맞게) — 이 회사 기록만
  const todayAtts =
    companyId && !support(companyId)
      ? ((
          await db().from('attendance').select('clock_in, clock_out').eq('company_id', companyId).eq('user_id', user.id).eq('work_date', kstDate())
        ).data ?? []) as { clock_in: string | null; clock_out: string | null }[]
      : []
  const dayNow = todayAtts.some((a) => a.clock_in && !a.clock_out) ? 'working' : todayAtts.some((a) => a.clock_out) ? 'done' : null
  // 이 회사의 지금 모집 중인 알바 공고 수 → 대화 위 '공고 n개 →' (담당자가 '새 공고 올렸어요' 해도 바로 가서 봄)
  // 고객센터 대화 · 전문가·외주 업체(알바 공고를 보지 않음)에게는 없음
  const coOpen =
    companyId && !support(companyId) && !isPro(user.memberType)
      ? await db()
          .from('jobs')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', companyId)
          .eq('audience', 'worker')
          .eq('status', 'open')
          .gte('end_date', kstDate())
          .then(
            (r) => r.count ?? 0,
            () => 0,
          )
      : 0
  // ✏️ 정기 개선 2026-12-02 05:36: 이 회사에서 확정된 내 다음 근무에 집결·복장·준비물이 적혀 있으면 대화 위에 한 줄로 (묻기 전에 바로 보게)
  //   내 확정 근무만 읽음 · 이 회사 공고만 · 취소·끝난 근무는 빼고 · 적힌 게 없으면 없음 (관리자 쪽 '공고에 적힌 대로' 답장과 같은 내용)
  const nextHere =
    companyId && !support(companyId)
      ? await db()
          .from('applications')
          // ✏️ 정기 개선 2026-12-06 14:35: 빠른 질문 답(아래 quickAnswers)에 쓰려고 근무 조건·지급일·현장 담당 칸을 함께 읽음
          //   (예전: 'job:jobs(id, title, company_id, start_date, end_date, start_time, status, meeting_point, dress_code, supplies)')
          // ✏️ 정기 개선 2026-12-27 04:35: 내가 고른 근무 날(available_dates)·끝 시각(end_time)도 읽음 — 진짜 다음 근무 날을 찾으려고
          //   (예전: 'job:jobs(id, title, company_id, start_date, end_date, start_time, day_times, status, meeting_point, dress_code, supplies, conditions, pay_day, manager_name, manager_phone)')
          .select('available_dates, job:jobs(id, title, company_id, start_date, end_date, start_time, end_time, day_times, status, meeting_point, dress_code, supplies, conditions, pay_day, manager_name, manager_phone)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
          .eq('user_id', user.id)
          .eq('status', 'approved')
          .then(
            (r) =>
              ((r.data ?? []) as unknown as {
                available_dates: string[] | null // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)
                job: {
                  id: string
                  title: string
                  company_id: string
                  start_date: string
                  end_date: string
                  start_time: string
                  end_time: string // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)
                  day_times?: DayTimes | null // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)
                  status: string
                  meeting_point: string | null
                  dress_code: string | null
                  supplies: string | null
                  // ✏️ 정기 개선 2026-12-06 14:35 (예전: 위 열 칸만)
                  conditions: JobCondition[] | null
                  pay_day: string | null
                  manager_name: string | null
                  manager_phone: string | null
                } | null
              }[])
                // ✏️ 정기 개선 2026-12-27 04:35: 공고 첫날이 아니라 '오늘부터 남은 내 근무 날' 중 첫날 (내가 고른 날만 · 오늘 근무가 끝났으면 다음 날)
                //   그날 시간(날짜별 시간)으로 줄 세움 · 남은 날이 오늘(끝남)뿐이면 맨 뒤로 · 고른 날이 다 지났으면 뺌
                //   (예전: .map((a) => a.job).filter(이 회사 · 취소 아님 · end_date ≥ 오늘).sort(start_date → start_time) — 여러 날 근무 중이면 지난 첫날이 보였음)
                .flatMap((a) => {
                  const j = a.job
                  const today = kstDate()
                  if (!j || j.company_id !== companyId || j.status === 'cancelled' || j.end_date < today) return []
                  const days = dateList(j.start_date < today ? today : j.start_date, j.end_date).filter((d) => !a.available_dates?.length || a.available_dates.includes(d))
                  if (!days.length) return []
                  const live = days.find((d) => d !== today || !workOver(jobDay(j, d), d))
                  return [{ ...j, next_day: live ?? days[0], next_over: !live }]
                })
                .sort(
                  (a, b) =>
                    Number(a.next_over) - Number(b.next_over) ||
                    a.next_day.localeCompare(b.next_day) ||
                    jobDay(a, a.next_day).start_time.localeCompare(jobDay(b, b.next_day).start_time),
                )[0] ?? null,
            () => null,
          )
      : null
  const nextFacts = nextHere
    ? [
        nextHere.meeting_point?.trim() && { k: '집결', v: nextHere.meeting_point.trim() },
        nextHere.dress_code?.trim() && { k: '복장', v: nextHere.dress_code.trim() },
        nextHere.supplies?.trim() && { k: '준비물', v: nextHere.supplies.trim() },
      ].filter((x): x is { k: string; v: string } => !!x)
    : []
  const quickDay = dayNow === 'working' ? QUICK_WORKING : dayNow === 'done' ? QUICK_DONE : QUICK_DAY
  // ✏️ 정기 개선 2026-12-06 14:35: 빠른 질문 중 공고에 답이 적힌 것 → 누르면 입력칸 위에 그 답을 먼저 보여 줌 (알았으면 안 보내도 되게)
  //   이 대화 회사의 공고만: 문의하려고 연 공고(job · 공고 화면에 보이는 칸만) 또는 이 회사에서 확정된 내 다음 근무(nextHere)
  //   담당자가 적은 글 그대로 (계산하지 않음) · 정산 예정일은 담당자가 알린 날이 있으면 그 날 (이 회사 문의함 글만 읽음)
  const factJob = job && companyId && job.company_id === companyId ? job : nextHere
  const quickAnswers: Record<string, QuickAnswer> = {}
  if (factJob && companyId && !support(companyId)) {
    const at = factJob === nextHere ? `${fmtDate(nextHere.next_day)} 근무` : undefined // ✏️ 정기 개선 2026-12-27 04:35: 다음 근무 날 (예전: fmtDate(factJob.start_date))
    const { brk, meal } = siteConditions(factJob.conditions)
    const park = (factJob.conditions ?? []).find((c) => /주차/.test(c.label ?? '') && c.value?.trim())
    if (brk) quickAnswers['쉬는 시간이 언제인가요?'] = { k: '쉬는 시간', v: brk.value.trim(), at }
    if (meal) quickAnswers['식사가 제공되나요?'] = { k: meal.label.trim(), v: meal.value.trim(), at }
    if (park) quickAnswers['주차할 수 있나요?'] = { k: '주차', v: park.value.trim(), at }
    if (factJob.meeting_point?.trim()) quickAnswers['집결 장소가 어디인가요?'] = { k: '집결 장소', v: factJob.meeting_point.trim(), at }
    if (factJob.manager_phone) quickAnswers['현장 담당자를 못 찾겠어요.'] = { k: '현장 담당', v: factJob.manager_name?.trim() || '담당자', tel: factJob.manager_phone, at }
    // 내 근무(확정)는 내 근무 홈과 같은 말 · 보고 있는 공고는 공고 화면처럼 '지급일'을 숨긴 공고면 답하지 않음 (jobs.hidden_fields)
    const payLabel =
      factJob === nextHere
        ? (await workerPaydays(user.id, companyId).catch(() => null))?.label(factJob)
        : job && shows(job, 'pay_day')
          ? paydayLabel(factJob.pay_day, factJob.end_date)
          : null
    if (payLabel) quickAnswers['급여 지급일이 언제인가요?'] = { k: '정산 예정일', v: payLabel, at }
  }
  // 이 회사에서 받을 내 대금이면: '세금계산서를 보냈어요. 개막식 음향 · 1,500,000원'을 첫 빠른 답장으로
  const askPay = payId && companyId ? (await partnerPayments(user.id).catch(() => [])).find((x) => x.id === payId && x.company_id === companyId) : null
  const invoiceAsk = askPay && sp.ask === 'invoice' && !askPay.invoice_at ? `${ASK_INVOICE} ${invoiceTag(askPay.title, won(askPay.amount))}` : null
  // 지급일이 지난 내 대금이면: '대금 지급일이 지났어요. 확인 부탁드려요. 개막식 음향 · 1,500,000원 (지급 예정 11/16(월))'
  const paydueAsk =
    askPay && sp.ask === 'paydue' && !askPay.paid_at && askPay.due_date && askPay.due_date < kstDate()
      ? `${ASK_PAYDUE} ${invoiceTag(askPay.title, won(askPay.amount))} (지급 예정 ${fmtDate(askPay.due_date)})`
      : null
  const chatDone = await chatDoneP // ✏️ 정기 개선 2026-12-18 06:35 (새로 추가)
  // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 공고 id → 지원하러 가기 / 지원함 / 확정 / 이번엔 안 됨 / 모집 끝
  const inviteStates: Record<string, InviteState> = {}
  for (const j of await inviteJobsP) {
    const st = apps.find((a) => a.job_id === j.id)?.status
    inviteStates[j.id] =
      st === 'approved' ? 'approved' : st === 'applied' ? 'applied' : st === 'rejected' ? 'rejected' : j.status !== 'open' || j.end_date < kstDate() ? 'closed' : 'apply'
    // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 지원 전인데 마지막 '📣 새 모집' 뒤에 내가 '이번엔 어려워요'로 답했으면 → 'declined' (이 대화방 = 이 회사 글만)
    if (inviteStates[j.id] === 'apply') {
      const lastInvite = messages.filter((m) => m.from_admin && m.job?.id === j.id && m.body.startsWith('📣 새 모집')).reduce((a, m) => (m.created_at > a ? m.created_at : a), '')
      if (messages.some((m) => !m.from_admin && m.sender_id === user.id && m.job?.id === j.id && isInviteNo(m.body) && m.created_at >= lastInvite)) inviteStates[j.id] = 'declined'
    }
  }
  const paidAsk = await paidAskP // ✏️ 정기 개선 2026-12-28 05:35 (새로 추가)

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={5} quiet pulse="/api/pulse?s=me-chat" />
      <ScrollToEnd count={messages.length} />
      {/* 열자마자 위·아래 문의 숫자를 맞추고 이 대화의 알림도 지움 */}
      {companyId && <ReadSync tag={`chat-${companyId}`} />}
      <div>
        {many && (
          <Link href="/me/chat" className="tap mb-2 inline-flex items-center gap-1 text-sm font-semibold text-sub" data-chat-back transitionTypes={['nav-back']}>
            ← 대화 목록
          </Link>
        )}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold">문의</h1>
          {companyId && messages.length > 0 && (
            <a href={`/me/chat/export?co=${companyId}`} download className="chip h-8 px-3 text-xs" data-chat-export>
              <Icon name="download" className="text-mute" /> 대화 저장
            </a>
          )}
        </div>
        {/* 대화가 이어지는 중이면 설명 대신 누구와의 대화인지만 한 줄 (설명은 첫 문의 때만 · 화면을 덜 차지하게) */}
        <div className="mt-1 flex items-center gap-2">
          {/* 첫 문의 설명은 휴대폰에서 끝이 잘리지 않게 두 줄까지 (대화 중 한 줄 이름은 그대로 한 줄) — 정기 개선 2026-11-21 09:35 */}
          <p className={`min-w-0 flex-1 text-sm text-sub ${messages.length === 0 ? 'break-keep text-pretty' : 'truncate'}`} data-chat-intro>
            {messages.length === 0 ? (
              <>궁금한 점을 남기면 {support(companyId) ? SUPPORT_NAME : (settings?.company_name ?? '담당자')}에서 확인하고 답장해 드려요.</>
            ) : (
              <>{withWa(support(companyId) ? SUPPORT_NAME : (settings?.company_name ?? '담당자'))}의 대화</>
            )}
          </p>
          {/* 이 회사 공고 모음으로 (모집 중인 공고가 있을 때만) */}
          {coOpen > 0 && (
            <Link href={`/?co=${companyId}`} className="tap shrink-0 animate-pop text-sm font-semibold whitespace-nowrap text-brand-600" data-chat-co-jobs>
              공고 {coOpen}개 →
            </Link>
          )}
        </div>
        {settings?.contact_phone && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-mute">급한 일은</span>
            <ContactButtons phone={settings.contact_phone} name={support(companyId) ? SUPPORT_NAME : (settings.contact_name ?? '담당자')} />
          </div>
        )}
      </div>

      {/* ✏️ 정기 개선 2026-12-02 05:36: 공고에 적힌 내 다음 근무 (집결·복장·준비물) — 누르면 그 공고 · 0.25초 올라옴 · 움직임 줄이기면 없음 */}
      {nextHere && nextFacts.length > 0 && (
        <Link
          href={`/jobs/${nextHere.id}`}
          // ✏️ 정기 개선 2026-12-27 04:35: relative 추가 — 오른쪽 위 모서리 '오늘·내일·D-n' 칩 자리 (예전: 'mt-3 block animate-… rounded-2xl …' 그대로)
          className="relative mt-3 block animate-[rise_0.25s_var(--ease-spring)_both] rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-line transition active:scale-[0.99] motion-reduce:animate-none"
          data-chat-next-facts
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-mute">
            <Icon name="pin" className="text-brand-600" />
            <span className="min-w-0 truncate">
              {/* ✏️ 정기 개선 2026-12-27 04:35: 다음 근무 날 · 그날 시작 (예전: fmtDate(nextHere.start_date) nextHere.start_time.slice(0, 5)) */}
              공고에 적힌 내 다음 근무 · {fmtDate(nextHere.next_day)} {hhmm(jobDay(nextHere, nextHere.next_day).start_time)}
            </span>
            <span className="ml-auto shrink-0 text-brand-600">공고 →</span>
          </span>
          {nextFacts.map((f) => (
            <span key={f.k} className="mt-1 flex min-w-0 gap-2" data-chat-next-fact={f.k}>
              <b className="w-11 shrink-0 font-semibold text-sub">{f.k}</b>
              <span className="min-w-0 truncate">{f.v}</span>
            </span>
          ))}
          {/* ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 테두리 오른쪽 위에 얹는 '오늘·내일·D-n' 칩 (줄 자리를 안 차지해 360px에서도 날짜·시간이 안 잘림) · 0.25초 톡 · 움직임 줄이기면 그냥 보임 */}
          <NextWhen day={nextHere.next_day} over={nextHere.next_over} />
        </Link>
      )}

      {messages.length === 0 ? (
        <Empty icon="💬" sticker="hi" title="아직 주고받은 메시지가 없어요">
          아래 칸에 궁금한 점을 적어 보내 주세요.
        </Empty>
      ) : (
        // 담당자가 '근무 시작·종료' 버튼을 보냈으면 그 자리에 진짜 근무 버튼 (채팅에서 바로 누름)
        <ChatMessages
          messages={messages}
          viewer="worker"
          viewerId={user.id}
          clock={companyId && messages.some((m) => m.from_admin && /::b:clock-(in|out)::/.test(m.body)) ? <ChatClock userId={user.id} companyId={companyId} /> : undefined}
          done={chatDone /* ✏️ 정기 개선 2026-12-18 06:35: 이미 한 일 '✓' (새로 추가) */}
          invites={inviteStates /* ✏️ 정기 개선 2027-01-01 05:35: '📣 새 모집' 아래 버튼 (새로 추가) */}
          coHref={companyId ? `/?co=${companyId}#jobs` : '/' /* ✏️ 정기 개선 2027-01-01 05:35 (새로 추가) */}
        />
      )}

      {/* ✏️ 정기 개선 2026-12-28 05:35 (새로 추가): 담당자가 '💸 급여 지급'을 보낸 공고 → 대화 맨 아래에 '들어왔나요?' + [✓ 받았어요] / [아직 안 들어왔어요]
          (예전: 대화방에선 지급 알림 말풍선만 보이고, 받았다고 알리려면 '지난 근무'로 가야 했음)
          · 이 회사 공고 · 모든 날 지급 완료 · 같은 회사에 더 있으면 '외 n건 ›'(지난 근무로) · 누르면 그 자리에 '✓ 알렸어요'(10분)
          · 0.25초 떠오름 · 버튼 눌림 0.15초 · 체크 그려짐 (움직임 줄이기면 모두 없음) */}
      {/* ✏️ 정기 개선 2026-12-28 06:35: key · just 추가 — '받았어요'를 누르고 같은 회사 다음 공고로 넘어가면 카드가 새로 떠오르고(0.25초) 위에 '✓ ○○ 알렸어요' 줄
          (예전: <PaidAskCard ask={paidAsk.ask} more={paidAsk.more} companyId={companyId!} /> — 공고 이름만 바뀌어 눌린 건지 알기 어려웠음) */}
      {paidAsk?.ask && <PaidAskCard key={paidAsk.ask.jobId} ask={paidAsk.ask} more={paidAsk.more} companyId={companyId!} just={paidAsk.just?.jobId !== paidAsk.ask.jobId ? paidAsk.just : null} />}
      {!paidAsk?.ask && paidAsk?.acked && (
        <p
          className="-mt-1 flex animate-[pop_0.25s_var(--ease-spring)_both] items-center justify-center gap-1 text-xs font-semibold text-emerald-700 motion-reduce:animate-none"
          data-chat-paid-acked={paidAsk.acked.jobId}
        >
          <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
          </svg>
          받았다고 담당자에게 알렸어요
        </p>
      )}

      {/* 휴대폰은 아래 탭 위에, 넓은 화면은 화면 아래에 붙어 있음 */}
      <div data-vv="end" className="sticky bottom-[calc(var(--tabbar-space)+6px-var(--vv,0px))] z-10 pt-2 sm:bottom-4">
        <ChatComposer
          action={sendInquiry.bind(null, companyId ?? '', job?.id ?? null)}
          placeholder={support(companyId) ? '고객센터에 보낼 내용' : '담당자에게 보낼 내용'}
          answers={quickAnswers /* ✏️ 정기 개선 2026-12-06 14:35 */}
          // ✏️ 정기 개선 2026-12-27 21:35: 아래 줄에 'askPayWait ? [ASK_PAYWAIT, …]' 한 갈래 더함 (askPayLate 바로 뒤 · 나머지는 그대로)
          quickReplies={paydueAsk ? [paydueAsk] : invoiceAsk ? [invoiceAsk] : noEndAsk ? [noEndAsk, ...QUICK_DONE] : askInfo ? [ASK_INFO, ...(support(companyId) ? QUICK_SUPPORT : QUICK_DAY).filter((q) => !q.startsWith('계좌·전화번호'))] : askMissed ? [ASK_MISSED, ...QUICK_DAY] : askLateIn ? [ASK_LATEIN, ...QUICK_DAY] /* ✏️ 정기 개선 2027-01-02 14:35: 새로 더함 (예전: 이 갈래 없음) */ : askDocs && job ? [ASK_DOCS, ...QUICK_JOB.filter((q) => q !== '아직 지원할 수 있나요?')] : askPayLate ? [ASK_PAYLATE, ...QUICK_DONE.filter((q) => !q.startsWith('급여'))] : askPayWait ? [ASK_PAYWAIT, ...QUICK_DONE.filter((q) => !q.startsWith('급여'))] : askConfirm && job ? QUICK_WAIT : job ? QUICK_JOB : support(companyId) ? QUICK_SUPPORT : onlyWaiting ? QUICK_WAIT : quickDay}
          context={
            job && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-sub">
                <span className="min-w-0 truncate rounded-md bg-white px-2 py-0.5 ring-1 ring-line">📌 {job.title}</span>
                <span className="shrink-0 whitespace-nowrap">문의</span>
                <Link href={`/me/chat?co=${job.company_id}`} className="ml-auto shrink-0 whitespace-nowrap text-mute underline">
                  공고 빼기
                </Link>
              </p>
            )
          }
        />
      </div>
    </div>
  )
}

type Thread = { company_id: string; from_admin: boolean; read_at: string | null; created_at: string; body: string }

/** ✏️ 정기 개선 2026-12-28 05:35 (새로 추가): 대화방 '💸 급여를 보냈대요 · 들어왔나요?' 카드
 *  '지난 근무'의 같은 줄과 같은 버튼 (ackPaid · ?ask=paywait) · 공고 이름 한 줄 (길면 … ) · 같은 회사에 더 있으면 '외 n건 ›' */
// ✏️ 정기 개선 2026-12-28 06:35: just 추가 (방금 '받았어요'를 보낸 다른 공고 · 없으면 null) — 예전: ({ ask, more, companyId }: { …; companyId: string })
function PaidAskCard({ ask, more, companyId, just = null }: { ask: { jobId: string; title: string; paidAt: string }; more: number; companyId: string; just?: { jobId: string; title: string } | null }) {
  const today = kstDate()
  const pdate = kstDate(ask.paidAt)
  const yday = kstDate(new Date(Date.now() - 86_400_000))
  const when = pdate === today ? '오늘' : pdate === yday ? '어제' : fmtDate(pdate).replace(/\(.\)$/, '')
  return (
    <div className="animate-rise space-y-2 rounded-2xl bg-emerald-50/70 p-3 ring-1 ring-emerald-200 [animation-duration:250ms] motion-reduce:animate-none" data-chat-paid-ask={ask.jobId}>
      {/* ✏️ 정기 개선 2026-12-28 06:35 (새로 추가): 방금 알린 공고 — '✓ ○○ 알렸어요 · 다음 근무예요' (체크 그려짐 · 0.25초 톡 · 움직임 줄이기면 없음 · 10분 동안) */}
      {just && (
        <p
          className="-mt-0.5 flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 border-b border-emerald-200/70 pb-2 text-xs font-semibold text-emerald-700 motion-reduce:animate-none"
          data-chat-paid-just={just.jobId}
        >
          <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
          </svg>
          <span className="min-w-0 truncate">{just.title}</span>
          <span className="shrink-0 whitespace-nowrap">알렸어요 · 다음 근무예요</span>
        </p>
      )}
      <div className="min-w-0">
        <p className="text-sm font-bold text-emerald-900">
          💸 {when} 급여를 보냈대요 <span className="font-semibold text-emerald-700">· 들어왔나요?</span>
        </p>
        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-emerald-800/80">
          <span className="min-w-0 truncate" data-chat-paid-title>
            {ask.title}
          </span>
          {more > 0 && (
            <Link href={`/me/history?co=${companyId}`} className="tap shrink-0 font-semibold whitespace-nowrap text-emerald-700" data-chat-paid-more={more}>
              외 {more}건 ›
            </Link>
          )}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <form action={ackPaid.bind(null, ask.jobId)}>
          <SubmitButton
            className="flex h-10 w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 text-sm font-bold whitespace-nowrap text-white transition-transform duration-150 active:scale-[0.97] disabled:opacity-70 motion-reduce:transition-none"
            pendingText="알리는 중…"
            track="문의 · 급여 받았어요"
          >
            ✓ 받았어요
          </SubmitButton>
        </form>
        <Link
          href={`/me/chat?job=${ask.jobId}&ask=paywait`}
          data-track="문의 · 급여 아직 안 들어옴"
          className="flex h-10 items-center justify-center rounded-lg bg-white text-sm font-bold whitespace-nowrap text-emerald-800 ring-1 ring-emerald-200 transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
          data-chat-paid-notyet
        >
          아직 안 들어왔어요
        </Link>
      </div>
    </div>
  )
}

/** ✏️ 정기 개선 2026-12-11 03:35: 초록 점 (live = 지금 근무 중 → 점 둘레가 퍼짐 · 움직임 줄이기면 점만)
 *  점 자체가 첫 aria-hidden span (예전 '오늘 근무' 점과 같은 모양·색) */
function LiveDot({ live }: { live: boolean }) {
  return (
    <span aria-hidden className="relative size-1.5 rounded-full bg-emerald-500" data-live-dot={live ? 'live' : 'today'}>
      {live && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />}
    </span>
  )
}

/** 대화 목록 (카톡처럼): 회사 1:1 문의 + 같은 근무 단체방, 최근 대화 순 · 마지막 말 미리보기 · 안 읽은 수
 *  ✏️ 정기 개선 2026-12-11 03:35: 오늘 일하는 회사·단체방은 맨 위 (지금 근무 중 → 오늘 근무 날 → 최근 대화 순) */
async function ChatList({
  userId,
  companies,
  threads,
  unreadBy,
  rooms,
  askInfo = false,
  pro = false,
  openRows,
  nextWork,
  todayJobs,
  liveCos,
  liveJobs,
}: {
  /** ✏️ 정기 개선 2026-12-06 17:35: 회사별 내 다음 확정 근무 날 (YYYY-MM-DD) */
  nextWork?: Map<string, string>
  /** ✏️ 정기 개선 2026-12-11 03:35: 오늘이 내 근무 날인 공고 id (단체방 줄 '오늘' · 맨 위로) */
  todayJobs?: Set<string>
  /** ✏️ 정기 개선 2026-12-11 03:35: 지금 출근해 있는 회사 id · 공고 id (내 기록만 · '근무 중' · 맨 위로) */
  liveCos?: Set<string>
  liveJobs?: Set<string>
  /** 회사별 모집 중 알바 공고 (화면 처음에 출발한 것) */
  openRows: Promise<{ company_id: string }[]>
  userId: string
  askInfo?: boolean
  /** 전문가·외주 업체 (알바 공고를 보지 않음 → 회사 줄에 '모집 n' 없음) */
  pro?: boolean
  companies: { id: string; name: string; support: boolean }[]
  threads: Thread[]
  unreadBy: Map<string, number>
  rooms: { id: string; title: string; company_id: string; start_date: string; end_date: string; status: RoomJob['status']; unread: number; last: RoomLast | null }[]
}) {
  // 단체방 마지막 말은 안 읽은 수를 셀 때 함께 읽어 옴 (workerRooms)
  const lastRoom = new Map<string, RoomLast>(rooms.filter((r) => r.last).map((r) => [r.id, r.last!]))
  // 단체방 마지막 말을 쓴 다른 근무자 이름 (단체방 안에서도 이름으로 보임)
  const others = [...new Set([...lastRoom.values()].filter((m) => !m.from_admin && m.sender_id && m.sender_id !== userId).map((m) => m.sender_id!))]
  // 회사 줄 '모집 n': 그 회사에 지금 모집 중인 알바 공고 수 (대화 위 '공고 n개 →'와 같은 기준 · 고객센터·전문가엔 없음)
  //   공고 수는 화면 처음에 출발한 것을 받음 (차례로 기다리지 않게 · 속도 개선 2026-11-22)
  const coIds = companies.filter((c) => !c.support).map((c) => c.id)
  // ✏️ 정기 개선 2026-12-28 06:35: paidBy 추가 (예전: const [nameRows, open] = await Promise.all([ 이름, 모집 공고 ]) · 두 줄은 그대로)
  // ✏️ 정기 개선 2027-01-02 11:35: roomPins 추가 (예전: const [nameRows, open, paidBy] = await Promise.all([ … ]) · 세 줄은 그대로)
  const [nameRows, open, paidBy, roomPins] = await Promise.all([
    others.length ? db().from('users').select('id, name').in('id', others).then((r) => (r.data ?? []) as { id: string; name: string }[]) : Promise.resolve([] as { id: string; name: string }[]),
    coIds.length && !pro ? openRows.then((r) => r.filter((j) => coIds.includes(j.company_id))) : Promise.resolve([] as { company_id: string }[]),
    // 회사별 '받았어요'를 물어볼 공고 수 (대화방 카드와 같은 기준 · 내 대화·내 기록만 · 전문가·외주 업체는 없음)
    coIds.length && !pro ? paidAskByCompany(userId).catch(() => new Map<string, number>()) : Promise.resolve(new Map<string, number>()),
    // ✏️ 정기 개선 2027-01-02 11:35 (새로 추가): 진행 중 단체방마다 내가 아직 안 본 고정 공지 (내 확정 방만 · 그 방 회사 = 공고 회사 · 내가 쓴 공지는 뺌 · 못 읽으면 없음)
    //   끝난 방('종료된 행사')은 묻지 않음 — 지난 공지까지 눈에 띄면 지금 볼 공지가 묻힘
    pinnedUnseenFor(
      userId,
      rooms.filter((r) => !roomEnded(r)).map((r) => ({ id: r.id, company_id: r.company_id })),
    ).catch(() => new Map<string, { body: string; pinned_at: string }>()),
  ])
  const names = new Map(nameRows.map((u) => [u.id, u.name]))
  const openBy = new Map<string, number>()
  for (const j of open) openBy.set(j.company_id, (openBy.get(j.company_id) ?? 0) + 1)
  const lastCo = new Map<string, Thread>()
  for (const t of threads) {
    const prev = lastCo.get(t.company_id)
    if (!prev || t.created_at > prev.created_at) lastCo.set(t.company_id, t)
  }
  // ✏️ 정기 개선 2026-12-11 03:35: today — 오늘 이 회사·단체방에서 일함 ('live' 지금 근무 중 · 'work' 오늘 근무 날) → 목록 맨 위
  //   (예전 Row 끝: … work?: string)
  // ✏️ 정기 개선 2026-12-28 06:35: paid 추가 — 그 회사에서 '받았어요'를 물어볼 공고 수 (예전 Row 끝: … today?: 'live' | 'work' })
  // ✏️ 정기 개선 2027-01-02 11:35: pin 추가 — 단체방에 아직 안 본 고정 공지의 첫 줄 (예전 Row 끝: … paid?: number })
  type Row = { key: string; href: string; kind: 'room' | 'company'; title: string; icon: 'room' | 'company' | 'support'; who: string; body: string | null; at: string | null; unread: number; ended?: boolean; co?: string; open?: number; work?: string /* ✏️ 정기 개선 2026-12-06 17:35 */; today?: 'live' | 'work'; paid?: number; pin?: string }
  const todayKst = kstDate() // ✏️ 정기 개선 2026-12-11 03:35
  const pinRank = (r: Row) => (r.today === 'live' ? 0 : r.today === 'work' ? 1 : 2) // ✏️ 정기 개선 2026-12-11 03:35
  // 여러 회사 일을 하면 단체방 줄에 어느 회사 방인지 (공고 이름만으로는 헷갈리지 않게 · 한 회사면 그대로)
  const coName = new Map(companies.map((c) => [c.id, c.name]))
  const roomCos = new Set(rooms.map((r) => r.company_id))
  const multiCo = new Set([...roomCos, ...companies.filter((c) => !c.support).map((c) => c.id)]).size >= 2
  const all: Row[] = [
    ...rooms.map((r): Row => {
      const m = lastRoom.get(r.id)
      // ✏️ 정기 개선 2027-01-02 11:35 (새로 추가): 안 본 고정 공지의 첫 줄 (이모티콘이면 '[이모티콘] 이름') — 있으면 줄을 눌렀을 때 방 위 공지가 한 번 반짝 (?pin=1)
      const pinBody = roomPins.get(r.id)?.body
      const pin = pinBody ? (plainBody(pinBody).split('\n').map((x) => x.trim()).find(Boolean) ?? '').replace(/\s+/g, ' ') : ''
      return {
        key: `r-${r.id}`,
        // ✏️ 정기 개선 2027-01-02 11:35: 안 본 공지가 있으면 ?pin=1 (예전: href: `/me/chat/room/${r.id}`,)
        href: `/me/chat/room/${r.id}${pin ? '?pin=1' : ''}`,
        kind: 'room',
        title: r.title,
        icon: 'room',
        who: !m ? '' : m.from_admin ? '담당자' : m.sender_id === userId ? '나' : (names.get(m.sender_id ?? '') ?? '근무자'),
        body: m ? plainBody(m.body) : null,
        at: m?.created_at ?? null,
        unread: r.unread,
        ended: roomEnded(r),
        co: multiCo ? coName.get(r.company_id) : undefined,
        // ✏️ 정기 개선 2026-12-11 03:35: 오늘 내 근무 날인 방 (끝난 방은 아래 '종료된 행사'로 가므로 빼고)
        today: todayJobs?.has(r.id) && !roomEnded(r) ? (liveJobs?.has(r.id) ? 'live' : 'work') : undefined,
        pin: pin || undefined, // ✏️ 정기 개선 2027-01-02 11:35 (새로 추가)
      }
    }),
    ...companies.map((c): Row => {
      const m = lastCo.get(c.id)
      return {
        key: `c-${c.id}`,
        href: `/me/chat?co=${c.id}${askInfo ? '&ask=info' : ''}`,
        kind: 'company',
        title: c.name,
        icon: c.support ? 'support' : 'company',
        who: m && !m.from_admin ? '나' : '',
        body: m ? plainBody(m.body) : null,
        at: m?.created_at ?? null,
        unread: unreadBy.get(c.id) ?? 0,
        open: openBy.get(c.id) ?? 0,
        // ✏️ 정기 개선 2026-12-06 17:35 · 2026-12-11 03:35: 지금 이 회사에서 근무 중이면 오늘 (고른 근무일 밖이어도 실제로 출근해 있으면)
        //   예전: work: c.support ? undefined : nextWork?.get(c.id),
        work: c.support ? undefined : liveCos?.has(c.id) ? todayKst : nextWork?.get(c.id),
        // ✏️ 정기 개선 2026-12-11 03:35: 지금 이 회사에서 근무 중 / 오늘 이 회사 근무 날 (고객센터 줄은 없음)
        today: c.support ? undefined : liveCos?.has(c.id) ? 'live' : nextWork?.get(c.id) === todayKst ? 'work' : undefined,
        // ✏️ 정기 개선 2026-12-28 06:35 (새로 추가): 이 회사가 급여를 보냈다는데 아직 '받았어요'를 안 누른 공고 수 (고객센터 줄은 없음)
        paid: c.support ? undefined : paidBy.get(c.id),
      }
    }),
    // ✏️ 정기 개선 2026-12-11 03:35: 오늘 일하는 회사·단체방을 맨 위에 (지금 근무 중 → 오늘 근무 날 → 나머지 · 그 안에서는 최근 대화 순)
    //   — 다른 회사가 최근에 말을 걸어도 현장에서 연락할 곳을 잘못 누르지 않게
    //   예전: ].sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
  ].sort((a, b) => pinRank(a) - pinRank(b) || (b.at ?? '').localeCompare(a.at ?? ''))
  // 행사가 끝난 단체방은 아래 '종료된 행사'로 따로 모아 접어 둠 (진행 중인 대화가 위에)
  const live = all.filter((r) => !r.ended)
  const past = all.filter((r) => r.ended)
  const pastUnread = past.reduce((n, r) => n + r.unread, 0)
  const pinned = live.filter((r) => r.today).length // ✏️ 정기 개선 2026-12-11 03:35
  const today = kstDate()
  const when = (iso: string) => (kstDate(iso) === today ? kstTime(iso) : fmtDate(kstDate(iso)))
  // ✏️ 정기 개선 2026-12-06 17:35: 회사 줄 근무 날 말 ('오늘 근무' 초록 · '내일 근무' · 그 뒤는 날짜)
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  const workText = (d: string) => (d === today ? '오늘 근무' : d === tomorrow ? '내일 근무' : `${fmtDate(d)} 근무`)
  const unreadAll = all.reduce((n, r) => n + r.unread, 0)
  const row = (r: Row) => (
    <li key={r.key}>
      {/* ✏️ 정기 개선 2026-12-11 03:35: 오늘 일하는 줄(맨 위로 올라온 줄)은 왼쪽에 얇은 초록 띠 — 왜 위에 있는지 한눈에 (바탕색은 그대로)
          예전: className="flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-bg" (data-chat-pin 없음) */}
      <Link
        href={r.href}
        className={`flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-bg ${r.today ? 'shadow-[inset_3px_0_0_var(--color-emerald-500)]' : ''}`}
        data-chat-row={r.kind}
        data-chat-pin={r.today}
        transitionTypes={['nav-forward']}
      >
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-[18px] text-xl ${
            r.icon === 'room' ? 'bg-[linear-gradient(135deg,var(--color-brand-500),#22d3ee)] text-white' : r.icon === 'support' ? 'bg-amber-50' : 'bg-brand-50'
          }`}
        >
          {r.icon === 'room' ? (
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="8" r="3.2" />
              <path d="M3 19.5a6 6 0 0 1 12 0M15.5 5.2a3.2 3.2 0 0 1 0 5.6M17.5 13.6a6 6 0 0 1 3.5 5.9" />
            </svg>
          ) : r.icon === 'support' ? (
            <Icon name="help" className="!size-6 text-amber-600" />
          ) : (
            // 회사 문의: 회사 이름 첫 글자 (같은 건물 아이콘이 여러 줄이면 어느 회사인지 한눈에 안 보임)
            <span data-company-mark className="text-lg font-extrabold text-brand-700">
              {companyInitial(r.title)}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap-row — 글자 크게 보기에서 '주식회…'처럼 회사 이름이 칩에 밀려 잘리면 칩(모집·근무·시각)이 아랫줄로 (보통 글자는 그대로 한 줄) */}
          <span className="flex items-center gap-1.5" data-lg-wrap-row>
            {/* ✏️ 정기 개선 2026-12-07 23:35: 회사 문의 줄은 부르는 이름만 화면에 (360px에서 칩(모집·오늘 근무·시각)에 밀려 '주식회사 테...'처럼 정작 이름이 잘리던 것)
                · 주식회사·㈜ 같은 법인 표시는 1px 안쪽에 숨김 (읽어 주기·복사는 '주식회사 테스트' 그대로) · 길게 누르면 전체 이름 · 고객센터·단체방 줄은 그대로
                예전: <b className="min-w-0 truncate">{r.title}</b> */}
            {r.icon === 'company' ? (
              (() => {
                const p = companyParts(r.title)
                const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                return (
                  <b className="min-w-0 truncate" title={r.title} data-chat-co-name={p.core.trim()}>
                    {p.pre && (
                      <span className={legal} data-legal>
                        {p.pre}
                      </span>
                    )}
                    {p.core}
                    {p.post && (
                      <span className={legal} data-legal>
                        {p.post}
                      </span>
                    )}
                  </b>
                )
              })()
            ) : (
              <b className="min-w-0 truncate">{r.title}</b>
            )}
            {r.kind === 'room' && <span className="badge shrink-0 bg-brand-50 text-brand-700">단체방</span>}
            {/* ✏️ 정기 개선 2026-12-11 03:35: 오늘 내 근무 날인 단체방 '오늘' (초록 점 · 지금 근무 중이면 점이 퍼짐) — 긴 행사 이름이 덜 밀리게 짧게 */}
            {r.kind === 'room' && r.today && (
              <span
                className="flex shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 text-xs font-semibold text-emerald-600 motion-reduce:animate-none"
                data-chat-room-today={r.today}
                title={r.today === 'live' ? '지금 근무 중' : '오늘 근무'}
              >
                <LiveDot live={r.today === 'live'} />
                오늘
              </span>
            )}
            {/* 그 회사에 지금 모집 중인 공고가 있으면 '모집 n' (들어가면 대화 위 '공고 n개 →'로 바로) */}
            {!!r.open && (
              <span className="shrink-0 animate-pop text-xs font-semibold text-brand-600 tabular-nums" data-chat-co-open>
                모집 {r.open}
              </span>
            )}
            {/* ✏️ 정기 개선 2026-12-06 17:35: 이 회사에서 확정된 내 다음 근무 날 — 회사가 여럿이어도 오늘 일하는 회사가 한눈에 (오늘이면 초록 점) */}
            {r.work && (
              <span
                className={`flex shrink-0 animate-pop items-center gap-1 text-xs font-semibold tabular-nums motion-reduce:animate-none ${r.work === today ? 'text-emerald-600' : 'text-sub'}`}
                data-chat-co-work={r.work === today ? 'today' : r.work}
                data-chat-co-live={r.today === 'live' ? '' : undefined}
                title={r.today === 'live' ? '지금 근무 중' : undefined}
              >
                {/* ✏️ 정기 개선 2026-12-11 03:35: 지금 이 회사에서 근무 중이면 초록 점이 퍼짐 (움직임 줄이기면 점만)
                    예전: {r.work === today && <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />} */}
                {r.work === today && <LiveDot live={r.today === 'live'} />}
                {workText(r.work)}
              </span>
            )}
            {r.at && <span className="ml-auto shrink-0 pl-1 text-xs text-mute tabular-nums">{when(r.at)}</span>}
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className={`flex min-w-0 flex-1 items-center text-sm ${r.unread > 0 ? 'font-semibold text-ink' : 'text-sub'}`}>
              {/* ✏️ 정기 개선 2026-12-28 06:35 (새로 추가): '💸 받았나요?' — 이 회사가 급여를 보냈다는데 아직 답하지 않음 (들어가면 대화 아래 '✓ 받았어요' 카드)
                  · 2건 이상이면 '2건' · 마지막 말 미리보기 앞에 짧게 (긴 글은 … 로 줄어듦) · 0.25초 톡 (움직임 줄이기면 없음) */}
              {!!r.paid && (
                <>
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] font-semibold whitespace-nowrap text-emerald-700 motion-reduce:animate-none"
                    data-chat-co-paid={r.paid}
                  >
                    💸 받았나요?{r.paid > 1 && <span className="tabular-nums"> {r.paid}건</span>}
                  </span>
                  <span aria-hidden className="shrink-0 px-1 text-mute">
                    ·
                  </span>
                </>
              )}
              {/* ✏️ 정기 개선 2027-01-02 11:35 (새로 추가): 안 본 단체방 고정 공지 — '📌 공지' 짧은 딱지 + 마지막 말 대신 공지 첫 줄 (방을 열면 읽음 → 다음부터 예전 미리보기)
                  · 딱지는 0.25초 톡 (움직임 줄이기면 그냥 보임) · 공지 글은 긴 글이면 … 로 줄어듦 */}
              {r.pin && (
                <>
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] font-semibold whitespace-nowrap text-amber-700 motion-reduce:animate-none"
                    data-chat-room-pin
                  >
                    📌 공지
                  </span>
                  <span aria-hidden className="shrink-0 px-1 text-mute">
                    ·
                  </span>
                </>
              )}
              {/* 어느 회사 단체방인지 (여러 회사일 때만 · 긴 이름은 줄임) */}
              {r.co && (
                <>
                  <span className="max-w-[45%] shrink-0 truncate font-medium text-mute" data-room-co>
                    {r.co}
                  </span>
                  <span aria-hidden className="shrink-0 px-1 text-mute">
                    ·
                  </span>
                </>
              )}
              {/* ✏️ 정기 개선 2027-01-02 11:35: 안 본 공지가 있으면 공지 첫 줄 · 없으면 아래 예전 미리보기 그대로 (예전: 바로 <span className="min-w-0 flex-1 truncate">…) */}
              {r.pin ? (
                <span className="min-w-0 flex-1 truncate text-ink" data-chat-room-pin-body>
                  {r.pin}
                </span>
              ) : (
              <span className="min-w-0 flex-1 truncate">
                {r.body ? (
                  <>
                    {r.who && <span className="text-mute">{r.who}: </span>}
                    {r.body.replace(/\s+/g, ' ')}
                  </>
                ) : (
                  /* ✏️ 정기 개선 2027-01-02 14:35: 빈 단체방 줄을 짧게 — '👋 첫 인사 남기기' (손 한 번 살짝 흔듦 0.25초 · 움직임 줄이기면 그냥 보임 · 360px에서 안 잘림)
                      예전: <span className="text-mute">{r.kind === 'room' ? '아직 대화가 없어요. 먼저 인사해 보세요' : '궁금한 점을 남겨 보세요'}</span> */
                  r.kind === 'room' ? (
                    <span className="text-mute" data-room-hi>
                      <span aria-hidden className="inline-block origin-[70%_70%] animate-[hop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
                        👋
                      </span>{' '}
                      아직 대화 없음 · 첫 인사 남기기
                    </span>
                  ) : (
                    <span className="text-mute">궁금한 점을 남겨 보세요</span>
                  )
                )}
              </span>
              )}
            </span>
            {r.unread > 0 && (
              <span data-unread className="grid h-5 min-w-5 shrink-0 animate-pop place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white tabular-nums">
                {r.unread > 99 ? '99+' : r.unread}
              </span>
            )}
          </span>
        </span>
      </Link>
    </li>
  )

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={10} quiet pulse="/api/pulse?s=me-chat" />
      <div>
        <h1 className="text-2xl font-extrabold">문의</h1>
        <p className="mt-1 text-sm text-sub">
          {unreadAll > 0 ? (
            <>
              안 읽은 메시지 <b className="text-rose-600">{unreadAll}개</b>가 있어요.
            </>
          ) : pinned > 0 && live.length >= 2 ? (
            // ✏️ 정기 개선 2026-12-11 03:35: 맨 위 줄이 최근 대화가 아닌 이유 (안 읽은 글이 있으면 그 안내가 먼저)
            <span data-chat-pin-note>오늘 근무하는 곳을 맨 위에 두었어요.</span>
          ) : (
            '담당자 1:1 문의와 같은 근무 단체방이 여기 모여요.'
          )}
        </p>
      </div>
      {/* 내 정보에서 '이름·번호 바꾸기'로 왔으면: 회사가 여럿이니 어느 담당자에게 보낼지 먼저 */}
      {askInfo && (
        <p className="animate-pop rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-semibold text-brand-700" data-ask-hint>
          이름·번호를 바꿔 달라고 할 회사를 골라 주세요
        </p>
      )}
      {live.length > 0 && (
        <ul className="card stagger divide-y divide-line overflow-hidden p-0" data-chat-list>
          {live.map(row)}
        </ul>
      )}
      {past.length > 0 && (
        <details className="group" data-chat-ended open={live.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl before:hidden bg-white px-4 py-3 text-sm font-semibold text-sub ring-1 ring-line [&::-webkit-details-marker]:hidden">
            <Icon name="clock" className="text-mute" />
            종료된 행사 단체방 {past.length}
            {pastUnread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white tabular-nums">{pastUnread}</span>}
            <svg viewBox="0 0 24 24" className="ml-auto size-4 text-mute transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <ul className="card mt-2 divide-y divide-line overflow-hidden p-0 opacity-90" data-chat-list-ended>
            {past.map(row)}
          </ul>
        </details>
      )}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 다음 근무가 언제인지 한눈에 — '오늘' · '내일' · 'D-3' · 오늘 근무가 끝났으면 '오늘 끝남'
 * 카드 테두리 오른쪽 위 모서리에 얹음 (absolute) · 0.25초 톡 · 움직임 줄이기면 그냥 보임
 */
function NextWhen({ day, over }: { day: string; over: boolean }) {
  const today = kstDate()
  const n = Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86_400_000)
  const [text, tone] = over
    ? ['오늘 끝남', 'bg-white text-mute ring-1 ring-line']
    : n <= 0
      ? ['오늘', 'bg-brand-600 text-white']
      : n === 1
        ? ['내일', 'bg-brand-50 text-brand-700 ring-1 ring-brand-200']
        : [`D-${n}`, 'bg-white text-sub ring-1 ring-line']
  return (
    <span
      className={`absolute -top-2 right-3 animate-[pop_0.25s_ease-out_both] rounded-full px-1.5 text-[10px] font-bold leading-[16px] tabular-nums motion-reduce:animate-none ${tone}`}
      data-chat-next-when={over ? 'over' : n <= 0 ? 'today' : n === 1 ? 'tomorrow' : 'later'}
    >
      {text}
    </span>
  )
}
