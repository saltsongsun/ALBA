import type { Metadata } from 'next'
import Link from 'next/link'
import Empty from '@/components/Empty'
import LiveNumber from '@/components/LiveNumber'
import { db, must } from '@/lib/db'
import { withWeeklyPay } from '@/lib/weekly'
import { won } from '@/lib/format'
import { calcDay, effectiveTimes, scheduledEnd, settle, shiftOf, workingToday, roundCut } from '@/lib/pay'
import { requireUser } from '@/lib/session'
import { fmtDate, fmtDateRange, kstDate, kstTime, minutesText } from '@/lib/time'
import { hhmm, kstAt } from '@/lib/time' // ✏️ 정기 개선 2026-12-20 17:35: 일찍 끝난 날 막대 (새로 추가)
import type { Attendance, Job, SignedDoc } from '@/lib/types'
import { canOpenJobDocs, docInquiryHref } from '@/lib/doc-access'
import { canWrite, myReviewedJobs } from '@/lib/community'
import { workerPaydays } from '@/lib/worker-payday'
import { workerPaidAcks } from '@/lib/paidAck' // ✏️ 정기 개선 2026-12-28 04:35: '💸 급여 지급' 알림 받은 공고 · '받았어요' 보냈는지 (새로 추가)
import { ackPaid } from '@/app/actions/worker' // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가)
import { SubmitButton } from '@/components/ui' // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가)
import { payDays } from '@/lib/data' // ✏️ 정기 개선 2026-12-27 17:35: 정산일 안내 전 근무 '이 회사는 보통 근무 n일 뒤 입금해요' (새로 추가)
import PaydayLine from '@/components/PaydayLine'
import { FIX_DAYS, parseFix, pendingFix } from '@/lib/signals'
import { DISMISS_NOTE, sickOf } from '@/lib/signals' // ✏️ 정기 개선 2026-12-20 17:35: 아파서 쉼·귀가 조치 날은 '일찍 끝남'에서 뺌 (새로 추가)
import { EMERGENCY_MEMO } from '@/lib/emergency' // ✏️ 정기 개선 2026-12-22 00:35: 긴급 QR 합류 날은 '늦게 시작'에서 뺌 (새로 추가)
import { FixRequest } from '@/components/worker'
import LiveFor from '@/components/LiveFor' // ✏️ 정기 개선 2026-12-29 15:35: 오늘 근무 중 카드 'n시간 n분째' (새 부품 · 새로 추가)
import { isEndOpen, endOpenCalm } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 22:35: '행사 끝날 때까지' 공고는 예정 종료가 지나도 홈과 같은 기준으로 '근무 중' (새로 추가)
import { OUT_ASK_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-12-29 22:35 (새로 추가)
import { farPunch } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 14:35
import { CopyButton } from '@/components/ui'
// ✏️ 정기 개선 2026-12-04 10:36: 고른 회사 칩이 줄 밖에 숨지 않게
import ChipInView from '@/components/ChipInView'
// ✏️ 정기 개선 2026-12-08 05:35: 회사 칩·올해 회사별 합계에서 회사 이름을 '부르는 이름'만 화면에 (법인 표시는 1px 안쪽)
import { companyParts, CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-09 02:35: CompanyLabel 추가
import RoleChip from '@/components/RoleChip' // ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 제목 뒤에 역할 칩 (새로 추가)
import { roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-12-21 20:35: 앱 안에서 #review-todo로 넘어와도 테두리 (기존 부품 · 새로 추가)
import { certYears, defaultCertYear } from '@/lib/certYear' // ✏️ 정기 개선 2026-12-25 02:35: 회사별 근무확인서 묶음 줄 (새로 추가)

export const metadata: Metadata = { title: '지난 근무' }

/** 공고 + 낸 회사 이름 (여러 회사 일을 하면 어느 회사 급여인지 보이게) */
type JobCo = Job & { company?: { company_name: string } | null }

/** 막대 위 짧은 금액 (123.4만) */
const short = (n: number) => (n >= 10_000 ? `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR')}만` : n > 0 ? `${n.toLocaleString('ko-KR')}원` : '')

export default async function HistoryPage(props: PageProps<'/me/history'>) {
  const user = await requireUser('/me/history')
  const pro = user.memberType === 'expert' && user.role !== 'admin'
  const sp = await props.searchParams
  const [atts, docs, apps, reviewed] = await Promise.all([
    db()
      .from('attendance')
      .select('*, job:jobs(*, company:companies(company_name))')
      .eq('user_id', user.id)
      .order('work_date', { ascending: false })
      .then((r) => must(r) as (Attendance & { job: JobCo | null })[]),
    db()
      .from('signed_docs')
      .select('id, job_id, title')
      .eq('user_id', user.id)
      .eq('status', 'signed')
      .then((r) => must(r) as Pick<SignedDoc, 'id' | 'job_id' | 'title'>[]),
    // ✏️ 정기 개선 2026-12-22 00:35: admin_memo 더함 (긴급 QR로 그날 중간에 합류한 지원은 '늦게 시작'에서 빼려고 · 내 지원만)
    //   예전: .select('job_id, status, job:jobs(start_date, end_date, status)') · 타입에 admin_memo 없음
    db()
      .from('applications')
      .select('job_id, status, admin_memo, job:jobs(start_date, end_date, status)')
      .eq('user_id', user.id)
      .then((r) => must(r) as unknown as { job_id: string; status: string; admin_memo: string | null; job: { start_date: string; end_date: string; status: string } | null }[]),
    // 후기를 이미 쓴 공고 (못 읽어도 화면은 그대로)
    myReviewedJobs(user.id).catch(() => new Set<string>()),
  ])
  // 최근 며칠 근무의 기록 정정 요청과 그 답 (날짜별 기록에서 이미 보낸 요청은 '담당자 확인 중'으로)
  const today = kstDate()
  const fixFrom = kstDate(new Date(Date.now() - (FIX_DAYS - 1) * 86_400_000))
  const fixMsgsP = db()
    .from('messages')
    .select('job_id, body, created_at, from_admin')
    .eq('thread_user_id', user.id)
    .like('body', '%기록 정정%')
    .gte('created_at', new Date(Date.now() - FIX_DAYS * 86_400_000).toISOString())
    .order('created_at', { ascending: false })
    .limit(100)
    .then(
      (r) => (r.data ?? []) as { job_id: string | null; body: string; created_at: string; from_admin: boolean }[],
      () => [],
    )
  // 공고별 정산일 (담당자가 알린 날 · 없으면 공고 지급일로) · 정산일 지나 물어봤는지 — 내 근무 홈과 같은 계산
  const pdP = workerPaydays(user.id)
  // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가): 공고별 마지막 '💸 급여 지급' 알림과 그 뒤 '받았어요' (내 대화만 · 못 읽어도 화면은 그대로)
  const paidAcksP = workerPaidAcks(user.id).catch(() => new Map<string, import('@/lib/paidAck').PaidAck>())
  const pd = await pdP
  const paidAcks = await paidAcksP // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가)
  // 이날 보낸 정정 요청 중 담당자가 아직 답하지 않은 것 (공고 · 근무 날)
  const fixMsgs = await fixMsgsP
  const fixSentOf = (jobId: string, date: string) => {
    const req = pendingFix(
      fixMsgs.filter((m) => m.job_id === jobId),
      date,
    )
    const f = req && parseFix(req.body)
    return req && f ? { ...f, at: kstTime(req.created_at) } : null
  }
  const reviewer = canWrite(user)
  // 서류는 근무가 확정된 동안만 열 수 있음 (지원 취소·확정 되돌림이면 관리자 문의)
  const appStatus = new Map(apps.map((a) => [a.job_id, a.status]))
  // ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 긴급 QR로 합류한 공고 (그날 중간에 들어온 게 원래 계획이라 '늦게 시작' 줄을 안 보임)
  const qrJoined = new Set(apps.filter((a) => a.admin_memo === EMERGENCY_MEMO).map((a) => a.job_id))
  const docOpen = (jobId: string) => canOpenJobDocs(appStatus.get(jobId))

  // 공고별로 묶어 정산 (가장 최근에 일한 공고부터)
  const byJob = new Map<string, { job: JobCo; rows: Attendance[] }>()
  // 주휴수당 포함 (회사가 정산할 금액과 같게)
  for (const a of await withWeeklyPay(atts)) {
    if (!a.job) continue
    const g = byJob.get(a.job_id) ?? { job: a.job, rows: [] }
    g.rows.push(a)
    byJob.set(a.job_id, g)
  }
  // ✏️ 정기 개선 2026-12-29 22:35 (새로 추가): '행사 끝날 때까지' 공고는 예정 종료가 지나도 홈(overdueShiftFor)과 같은 기준으로
  //   3시간 안이고, 출근한 뒤 그 공고 담당자가 내 대화에 '🏁 근무 종료 확인'을 안 보냈으면 아직 '근무 중'(초록)으로 둠
  //   내 대화·그 공고 메시지만 읽음 · 못 읽으면 예전처럼 '근무 종료 전'(노랑)
  const eoCalm = new Set<string>()
  {
    const nowMs = Date.now()
    const cand = [...byJob.values()]
      .filter(({ job }) => isEndOpen(job))
      .map(({ job, rows }) => ({
        job,
        over: rows.filter((r) => !!r.clock_in && !r.clock_out && r.work_date === today && nowMs >= scheduledEnd(shiftOf(job, r), r.work_date).getTime()),
      }))
      .filter((c) => c.over.length > 0)
    if (cand.length) {
      const ids = cand.map((c) => c.job.id)
      const asks = await Promise.resolve(
        db()
          .from('messages')
          .select('job_id, body, created_at, thread_user_id')
          .eq('thread_user_id', user.id)
          .in('job_id', ids)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(200),
      )
        .then((r) => (r.error ? null : ((r.data ?? []) as { job_id: string | null; body: string; created_at: string; thread_user_id: string }[])))
        .catch(() => null)
      if (asks) {
        for (const c of cand) {
          const calm = c.over.every((r) => {
            const asked = asks.some((m) => m.thread_user_id === user.id && m.job_id === c.job.id && typeof m.body === 'string' && m.body.startsWith(OUT_ASK_HEAD) && !!r.clock_in && m.created_at > r.clock_in)
            return endOpenCalm(c.job, scheduledEnd(shiftOf(c.job, r), r.work_date).getTime(), asked, nowMs)
          })
          if (calm) eoCalm.add(c.job.id)
        }
      }
    }
  }
  const all = [...byJob.values()].map(({ job, rows }) => ({
    job,
    rows,
    s: settle(job, rows.map((r) => calcDay(job, r))),
    // 30분 단위 등으로 인정시간에서 빠진 분 (보여 주기만)
    cut: rows.reduce((t, r) => t + roundCut(calcDay(job, r)), 0),
    paid: rows.every((r) => r.paid),
    // 오늘 아직 근무 중 (퇴근 전) — '종료 기록 없음'이 아니라 '오늘 근무 중'으로
    live: workingToday(rows, kstDate()),
    // 근무 시간이 끝났는데 종료를 안 누름 → '종료를 눌러야 계산돼요' (내 근무와 같은 말)
    // ✏️ 정기 개선 2026-12-29 22:35: 끝까지 일하는 공고로 아직 조용히 둘 때(eoCalm)는 빼고 (예전: 끝 && !eoCalm.has(job.id) 없음)
    liveOver: rows.some((r) => !!r.clock_in && !r.clock_out && r.work_date === kstDate() && Date.now() >= scheduledEnd(shiftOf(job, r), r.work_date).getTime()) && !eoCalm.has(job.id),
    // ✏️ 정기 개선 2026-12-29 22:35 (새로 추가): 위에서 뺀 공고의 예정 종료 'HH:MM' (초록 '근무 중' 아래 '⏳ 예정 HH:MM 지남' 한 줄에만 씀)
    liveCalm: eoCalm.has(job.id)
      ? (() => {
          const r = rows.find((x) => !!x.clock_in && !x.clock_out && x.work_date === kstDate())
          return r ? hhmm(shiftOf(job, r).end_time) : null
        })()
      : null,
    // ✏️ 정기 개선 2026-12-29 15:35 (새로 추가): 오늘 아직 근무 중인 기록의 시작 시각 (담당자가 고친 시각이 있으면 그 시각 · 아래 '날짜별 기록'과 같은 값) — 'n시간 n분째'에만 씀
    liveFrom: (() => {
      const r = rows.find((x) => !!x.clock_in && x.work_date === kstDate() && !effectiveTimes(x).end)
      return r ? effectiveTimes(r).start.toISOString() : null
    })(),
    worked: rows.some((r) => !!r.clock_in),
    first: rows[rows.length - 1].work_date,
    last: rows[0].work_date,
    // 날짜별 기록 (오래된 날부터): 시작~종료 시각과 그날 인정된 시간 — 금액은 위 합계·명세서에서
    days: [...rows]
      .sort((a, b) => a.work_date.localeCompare(b.work_date))
      .map((r) => {
        const t = effectiveTimes(r)
        return {
          id: r.id,
          date: r.work_date,
          in: kstTime(t.start),
          out: t.end ? kstTime(t.end) : '',
          paidMin: calcDay(job, r).paidMin,
          live: !t.end && r.work_date === kstDate(),
          // ✏️ 정기 개선 2026-11-27 05:36: 담당자가 시각을 고친 날은 원래 찍힌 시각 → 고친 시각 (분이 다를 때만 · 위 시각은 고친 시각)
          //   정산이 왜 달라졌는지 · 내 정정 요청이 반영됐는지 바로 알게 (근무자 본인 기록만)
          fixedBy: (() => {
            const parts: string[] = []
            if (r.adj_in && r.clock_in && kstTime(r.adj_in) !== kstTime(r.clock_in)) parts.push(`출근 ${kstTime(r.clock_in)} → ${kstTime(r.adj_in)}`)
            if (r.adj_out && r.clock_out && kstTime(r.adj_out) !== kstTime(r.clock_out)) parts.push(`종료 ${kstTime(r.clock_out)} → ${kstTime(r.adj_out)}`)
            else if (r.adj_out && !r.clock_out) parts.push(`종료 ${kstTime(r.adj_out)} 넣음`)
            return parts.length ? parts.join(' · ') : null
          })(),
          // 지난 며칠 근무(오늘은 '내 근무'에서)이고 종료 기록이 있고 지급 전이면: 이 줄에서 바로 정정 요청
          fix:
            t.end && !r.paid && r.work_date >= fixFrom && r.work_date < today
              ? { inAt: t.start.toISOString(), outAt: t.end.toISOString(), sent: fixSentOf(job.id, r.work_date) }
              : null,
          // ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 현장에서 많이 먼 곳에서 누른 쪽 (정정 요청 줄에만 씀)
          far: farPunch(r, job),
          // ✏️ 정기 개선 2026-12-20 17:35 (새로 추가): 예정 종료보다 10분 넘게 일찍 끝난 날 — 보여 주기만 (계산은 그대로 · 일한 시간만)
          //   동의한 시간 변경(sched_*)·밤샘 근무 기준 · 담당자가 고친 종료가 있으면 그 시각으로 · 아파서 쉼·귀가 조치 메모가 있는 날은 뺌
          short: (() => {
            if (!t.end || sickOf(r.note) || r.note?.startsWith(DISMISS_NOTE)) return null
            const sh = shiftOf(job, r)
            const end = scheduledEnd(sh, r.work_date).getTime()
            const min = Math.round((end - t.end.getTime()) / 60_000)
            if (min <= 10) return null
            const start = kstAt(r.work_date, sh.start_time).getTime()
            const pct = end > start ? Math.max(0, Math.min(100, Math.round(((t.end.getTime() - start) / (end - start)) * 100))) : 0
            return { min, end: hhmm(sh.end_time), pct }
          })(),
          // ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 예정 시작보다 10분 넘게 늦게 시작한 날 — 보여 주기만 (계산은 그대로 · 시작 뒤만)
          //   위 '일찍 끝남'의 짝 · 동의한 시간 변경(sched_*) 기준 · 담당자가 고친 출근이 있으면 그 시각으로 · 긴급 QR로 합류한 공고는 뺌
          //   현장엔 제시간에 왔는데 시작을 늦게 눌렀으면 바로 아래 정정 요청으로 (요청 칸은 그대로)
          late: (() => {
            if (qrJoined.has(r.job_id)) return null
            const sh = shiftOf(job, r)
            const start = kstAt(r.work_date, sh.start_time).getTime()
            const min = Math.round((t.start.getTime() - start) / 60_000)
            if (min <= 10) return null
            const end = scheduledEnd(sh, r.work_date).getTime()
            const pct = end > start ? Math.max(0, Math.min(100, Math.round(((end - t.start.getTime()) / (end - start)) * 100))) : 0
            return { min, start: hhmm(sh.start_time), pct }
          })(),
          // ✏️ 정기 개선 2027-01-01 09:35 (새로 추가): 귀가 조치·먼저 귀가로 끝난 날 — 사유 한 줄 (보여 주기만 · 점수 규칙·계산 그대로)
          //   귀가 조치 메모 '귀가 조치(사유) · 메모' → 사유만 (메모는 안내 문자에 이미 있음) · 먼저 귀가 '아파서 먼저 귀가 · …' → 아파서
          end: r.note?.startsWith(DISMISS_NOTE)
            ? { kind: 'dismiss' as const, reason: r.note.match(/^귀가 조치\(([^)]*)\)/)?.[1] ?? '' }
            : sickOf(r.note)
              ? { kind: 'sick' as const, reason: sickOf(r.note) as string }
              : null,
        }
      }),
  }))

  // 여러 회사 일을 했으면 회사별로 골라 보기 (합계·월별도 그 회사만)
  const coNames = new Map<string, string>()
  for (const it of all) if (it.job.company_id) coNames.set(it.job.company_id, it.job.company?.company_name ?? '회사')
  const companies = [...coNames.entries()].map(([id, name]) => ({ id, name, n: all.filter((it) => it.job.company_id === id).length }))
  const pick = companies.length > 1 && typeof sp.co === 'string' && coNames.has(sp.co) ? sp.co : ''
  const items = pick ? all.filter((it) => it.job.company_id === pick) : all
  // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가): 입금 전인데 정산일 안내가 아직 없는 공고의 회사만 (최대 6곳) — 그 회사가 보통 근무 며칠 뒤 입금했는지
  //   회사별 지급 기록 중간값 · 숫자만 · 그 회사 카드에만 보임 (다른 회사 값과 섞지 않음)
  const typicalCos = [...new Set(items.filter((it) => !it.paid && !(it.live > 0 && it.s.days === 0) && !pd.label(it.job) && it.job.company_id).map((it) => it.job.company_id as string))].slice(0, 6)
  const typicalBy = new Map(await Promise.all(typicalCos.map(async (c) => [c, await payDays(c).catch(() => null)] as const)))
  // ✏️ 정기 개선 2026-12-21 20:35 (새로 추가): 후기를 아직 안 남긴, 일을 마친 공고 — 아래 공고 카드의 '⭐ 후기 쓰기' 버튼과 같은 조건 (내 기록 · 위에서 고른 회사만)
  //   지난 120일 근무만 (아주 오래된 일까지 조르지 않게) · 가장 최근에 일한 공고부터
  const reviewSince = kstDate(new Date(Date.now() - 120 * 86_400_000))
  const reviewTodo = reviewer ? items.filter((it) => it.worked && !(it.live > 0 && it.s.days === 0) && !reviewed.has(it.job.id) && it.last >= reviewSince).sort((a, b) => b.last.localeCompare(a.last)) : []
  // ✏️ 정기 개선 2026-12-25 02:35 (새로 추가): 회사 하나만 일했거나 회사 칩으로 한 곳을 골랐을 때 '이 회사 근무확인서 · 행사 n개 묶음' 줄
  //   그 회사에서 올해(없으면 가장 최근 해) 마친 행사가 2개 이상일 때만 (하나면 공고 카드의 '근무확인서'와 같아서) · 숫자는 확인서 화면과 같은 셈(certYears)
  const certCo = pick || (companies.length === 1 ? companies[0].id : '')
  const certY = certCo ? defaultCertYear(certYears(all.filter((it) => it.job.company_id === certCo).map((it) => ({ job: it.job, rows: it.rows }))), today.slice(0, 4)) : null
  const certName = certCo ? (coNames.get(certCo) ?? '') : ''
  // 기록이 하나도 없을 때 보여 줄 것: 곧 할 근무(확정된 것 중 가장 빠른 날) · 확정을 기다리는 지원 수
  const todayK = kstDate()
  const liveApps = apps.filter((x) => x.job && x.job.end_date >= todayK && x.job.status !== 'cancelled')
  const emptyNext =
    liveApps
      .filter((x) => x.status === 'approved')
      .map((x) => (x.job!.start_date > todayK ? x.job!.start_date : todayK))
      .sort()[0] ?? null
  const emptyWaiting = liveApps.filter((x) => x.status === 'applied').length

  // 마지막 근무일이 속한 달로 묶음
  const months = new Map<string, typeof items>()
  for (const it of items) {
    const ym = it.last.slice(0, 7)
    months.set(ym, [...(months.get(ym) ?? []), it])
  }
  const total = {
    days: items.reduce((n, it) => n + it.s.days, 0),
    net: items.reduce((n, it) => n + it.s.net, 0),
  }
  // 아직 입금되지 않은 급여 (지급 완료되면 알림이 감)
  const unpaid = items.filter((it) => !it.paid && it.s.net > 0)
  const unpaidNet = unpaid.reduce((n, it) => n + it.s.net, 0)
  // 그중 약속한 정산일이 지난 곳 (입금 대기 줄에 빨간 표시)
  const lateN = unpaid.filter((it) => (pd.due(it.job) ?? '9999') < today).length
  // 입금 대기를 회사별로 (회사마다 따로 입금 · 정산 예정일도 회사·공고마다 다름) — 큰 금액부터
  const unpaidBy = [
    ...unpaid
      .reduce((m, it) => {
        const id = it.job.company_id ?? ''
        const cur = m.get(id) ?? { id, name: coNames.get(id) ?? '회사', net: 0, n: 0, days: [] as string[] }
        cur.net += it.s.net
        cur.n += 1
        const day = pd.label(it.job)
        if (day && !cur.days.includes(day)) cur.days.push(day)
        m.set(id, cur)
        return m
      }, new Map<string, { id: string; name: string; net: number; n: number; days: string[] }>())
      .values(),
  ].sort((a, b) => b.net - a.net)
  // 최근 6개월 실수령 막대 (이번 달 포함)
  const nowYm = kstDate().slice(0, 7)
  const recent = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${nowYm}-15T00:00:00Z`)
    d.setUTCMonth(d.getUTCMonth() - (5 - i))
    const ym = d.toISOString().slice(0, 7)
    return { ym, net: (months.get(ym) ?? []).reduce((n, it) => n + it.s.net, 0) }
  })
  const top = Math.max(...recent.map((m) => m.net))
  // ✏️ 정기 개선 2026-12-08 05:35: 올해 회사별 합계 — 여러 회사 일을 한 근무자가 연말에 회사마다 얼마(세전·공제·실수령)를 받았는지 한 번에
  //   (근로장려금 신청·소득 확인·회사가 낸 지급명세서와 맞춰 볼 때 · 하나씩 더하지 않게) · '전체'로 볼 때만 · 접어 둠
  //   해(年)는 달별 묶음과 같게 그 공고의 마지막 근무일 기준 · 1~5월엔 지난해도 (종합소득세 신고 기간까지) · 금액은 위 카드와 같은 계산 그대로 더하기만
  //   예전: 없음 (회사 칩을 하나씩 눌러 합계를 따로 봐야 했고 세전·공제는 임금명세서를 하나씩 열어야 했음)
  const yearList = companies.length > 1 && !pick ? [today.slice(0, 4), ...(Number(today.slice(5, 7)) <= 5 ? [String(Number(today.slice(0, 4)) - 1)] : [])] : []
  const yearSums = yearList
    .map((y) => {
      const by = new Map<string, { id: string; name: string; days: number; gross: number; ded: number; net: number; owed: number }>()
      for (const it of all) {
        if (it.last.slice(0, 4) !== y || (it.s.days === 0 && it.s.net === 0)) continue
        const id = it.job.company_id ?? ''
        const cur = by.get(id) ?? { id, name: coNames.get(id) ?? '회사', days: 0, gross: 0, ded: 0, net: 0, owed: 0 }
        cur.days += it.s.days
        cur.gross += it.s.gross
        cur.ded += it.s.totalDeduction
        cur.net += it.s.net
        if (!it.paid) cur.owed += it.s.net
        by.set(id, cur)
      }
      const list = [...by.values()].sort((a, b) => b.net - a.net)
      const sum = (k: 'days' | 'gross' | 'ded' | 'net' | 'owed') => list.reduce((n, c) => n + c[k], 0)
      const total = { days: sum('days'), gross: sum('gross'), ded: sum('ded'), net: sum('net'), owed: sum('owed') }
      const text = [
        `${y}년 회사별 합계 (근무일 · 실수령 · 세전 · 공제)`,
        ...list.map((c) => `· ${c.name}: ${c.days}일 · 실수령 ${won(c.net)} · 세전 ${won(c.gross)} · 공제 ${won(c.ded)}${c.owed > 0 ? ` (받을 돈 ${won(c.owed)})` : ''}`),
        `합계: ${total.days}일 · 실수령 ${won(total.net)} · 세전 ${won(total.gross)} · 공제 ${won(total.ded)}`,
      ].join('\n')
      return { y, list, total, text, max: Math.max(1, ...list.map((c) => c.net)) }
    })
    .filter((x) => x.list.length > 0)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/me" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
          ← {pro ? '내 일' : '내 근무'}
        </Link>
        {/* 전문가는 아래 메뉴 이름('내 일')과 같게 */}
        <h1 className="mt-2 text-2xl font-extrabold">{pro ? '지난 일' : '지난 근무'}</h1>
      </div>

      {items.length === 0 ? (
        // 기록이 없을 때: 곧 할 근무나 확정을 기다리는 지원이 있으면 그것부터 (없을 때만 '모집 중인 알바')
        <div data-history-empty={emptyNext ? 'next' : emptyWaiting ? 'waiting' : 'none'}>
          <Empty icon="🗂️" title={emptyNext ? '아직 마친 근무가 없어요' : '아직 근무 기록이 없어요'}>
            {emptyNext ? (
              <>
                <p className="text-sub">
                  다음 근무 <b className="font-semibold whitespace-nowrap text-ink">{fmtDate(emptyNext)}</b> · 마치면 여기에 쌓여요
                </p>
                <Link href="/me" className="mt-1 inline-flex min-h-10 items-center font-semibold text-brand-600">
                  내 근무 보기 →
                </Link>
              </>
            ) : emptyWaiting ? (
              <>
                <p className="text-sub">
                  지원한 공고 <b className="font-semibold text-ink">{emptyWaiting}건</b>이 확정을 기다리고 있어요
                </p>
                <Link href="/me" className="mt-1 inline-flex min-h-10 items-center font-semibold text-brand-600">
                  내 근무에서 보기 →
                </Link>
              </>
            ) : (
              <Link href="/" className="font-semibold text-brand-600">
                모집 중인 알바 보기 →
              </Link>
            )}
          </Empty>
        </div>
      ) : (
        <>
          {companies.length > 1 && (
            <nav aria-label="회사별 보기" className="fade-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" data-history-companies>
              {/* ✏️ 정기 개선 2026-12-04 10:36: 회사가 여러 곳이라 고른 회사 칩이 오른쪽 밖에 있으면 보이는 곳까지 밀어 줌 */}
              <ChipInView active={pick} />
              {[{ id: '', name: '전체', n: all.length }, ...companies].map((c) => {
                const on = c.id === pick
                return (
                  <Link
                    key={c.id || 'all'}
                    href={c.id ? `/me/history?co=${c.id}` : '/me/history'}
                    replace
                    scroll={false}
                    aria-current={on ? 'page' : undefined}
                    className={`flex max-w-[60vw] shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap ring-1 transition active:scale-95 ${on ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'}`}
                  >
                    {/* ✏️ 정기 개선 2026-12-08 05:35: 회사 칩은 부르는 이름만 화면에 (360px에서 '주식회사 오일공이행…'처럼 정작 이름이 잘리던 것)
                        · '주식회사'·㈜ 같은 법인 표시는 1px 안쪽 (읽어 주기·복사는 전체 이름 그대로) · 길게 누르면 전체 이름 · '전체' 칩은 그대로
                        예전: <span className="min-w-0 truncate">{c.name}</span> */}
                    {c.id ? (
                      (() => {
                        const p = companyParts(c.name)
                        const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                        return (
                          <span className="min-w-0 truncate" title={c.name} data-history-co-name={p.core.trim()}>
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
                          </span>
                        )
                      })()
                    ) : (
                      <span className="min-w-0 truncate">{c.name}</span>
                    )}
                    <span className={`tabular-nums ${on ? 'text-white/80' : 'text-mute'}`}>{c.n}</span>
                  </Link>
                )
              })}
            </nav>
          )}
          {/* 한눈에: 실수령만 크게 · 근무일·행사 수는 오른쪽 작게 (흰 카드 하나 · 파란 큰 상자 대신) */}
          {/* 화면을 열면 0에서 그 숫자까지 올라감 ('움직임 줄이기'면 바로) */}
          <section className={`${companies.length > 1 ? '-mt-3 ' : ''}card flex animate-pop items-end justify-between gap-3 px-5 py-4`} data-history-hero>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-mute">실수령</p>
              {/* ✏️ 정기 개선 2026-11-30 12:36: 아직 0원이면 숫자를 흐리게 (값은 그대로 · 예전: 0원도 진한 검정) */}
              <p
                className={`text-2xl font-extrabold tracking-tight whitespace-nowrap tabular-nums ${Math.round(total.net) === 0 ? 'text-mute' : ''}`}
                data-summary="실수령"
                data-history-zero={Math.round(total.net) === 0 ? '' : undefined}
              >
                <LiveNumber value={Math.round(total.net)} countUp />원
              </p>
              {/* 오늘 근무 중이면 '0원'이 틀린 것처럼 보이지 않게: 끝나면 더해진다고 한 줄 */}
              {items.some((it) => it.live > 0) && (
                <p className="text-xs font-semibold whitespace-nowrap text-emerald-600" data-hero-live>
                  오늘 근무는 끝나면 더해져요
                </p>
              )}
            </div>
            <p className="shrink-0 pb-0.5 text-right text-sm text-sub">
              <span className="block whitespace-nowrap" data-summary="근무">
                근무{' '}
                {/* ✏️ 정기 개선 2026-11-30 12:36: 0일이면 흐리게 (예전: 늘 text-ink) */}
                <b className={`${total.days === 0 ? 'text-mute' : 'text-ink'} tabular-nums`} data-history-zero={total.days === 0 ? '' : undefined}>
                  <LiveNumber value={total.days} countUp />일
                </b>
              </span>
              <span className="block whitespace-nowrap" data-summary="행사">
                행사{' '}
                <b className="text-ink tabular-nums">
                  <LiveNumber value={items.length} countUp />곳
                </b>
              </span>
            </p>
          </section>

          {unpaidNet > 0 &&
            (unpaid.length < 2 ? (
              <p className="-mt-3 flex items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900" data-unpaid>
                <span>
                  ⏳ 입금 대기 <b>{unpaid.length}곳</b>
                  {lateN > 0 && (
                    <span className="ml-1.5 inline-block animate-pop rounded-full bg-rose-100 px-2 py-0.5 align-middle text-xs font-bold text-rose-700" data-unpaid-late>
                      정산일 지남 {lateN}
                    </span>
                  )}
                </span>
                <b className="text-base tabular-nums">{won(unpaidNet)}</b>
              </p>
            ) : (
              // 두 곳 이상이면 눌러서 회사별로 (어느 회사가 언제 얼마를 주는지) — 평소엔 한 줄로 접어 둠
              <details className="group -mt-3 rounded-2xl bg-amber-50 text-sm text-amber-900" data-unpaid>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 select-none before:hidden [&::-webkit-details-marker]:hidden">
                  <span>
                    ⏳ 입금 대기 <b>{unpaid.length}곳</b>
                    {lateN > 0 && (
                      <span className="ml-1.5 inline-block animate-pop rounded-full bg-rose-100 px-2 py-0.5 align-middle text-xs font-bold text-rose-700" data-unpaid-late>
                        정산일 지남 {lateN}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <b className="text-base tabular-nums">{won(unpaidNet)}</b>
                    <span aria-hidden className="inline-block text-base leading-none text-amber-700 transition-transform duration-200 group-open:rotate-90">
                      ›
                    </span>
                  </span>
                </summary>
                <ul className="space-y-2 border-t border-amber-200/70 px-4 pt-2.5 pb-3 group-open:animate-[slide-down_0.22s_ease-out_both]" data-unpaid-rows>
                  {unpaidBy.map((u) => (
                    <li key={u.id} className="flex items-center justify-between gap-3" data-unpaid-co>
                      <span className="min-w-0">
                        <b className="block truncate">{u.name}</b>
                        <span className="block truncate text-xs text-amber-800/80">
                          {[u.n > 1 ? `${u.n}곳` : null, u.days.length ? `정산 예정 ${u.days.join(' · ')}` : null].filter(Boolean).join(' · ') || '정산일은 담당자에게 문의해 주세요'}
                        </span>
                      </span>
                      <b className="shrink-0 tabular-nums">{won(u.net)}</b>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          {/* ✏️ 정기 개선 2026-12-21 20:35 (새로 추가): '⭐ 후기 남길 근무 n건' 한 줄 — 누르면 가장 최근에 일한 공고의 후기 쓰기로 (다 쓰면 '다음 후기도 남겨 볼까요?'로 이어짐)
              둘째 줄: 그 공고의 회사(첫 글자 표시 + 부르는 이름) · 마지막 근무 날 · 공고 이름 (길면 공고 이름만 줄임)
              놀이터 '첫 후기' 배지·후기 화면 '지난 근무에서 보기'를 누르면 여기(#review-todo)로 내려와 테두리가 한 번 퍼짐 (0.3초 · 움직임 줄이기면 없음) · 별은 0.25초 톡 (움직임 줄이기면 없음) */}
          {reviewTodo.length > 0 && (
            <Link id="review-todo" href={`/me/review/${reviewTodo[0].job.id}`} className="card-link flex scroll-mt-24 items-center gap-3 px-4 py-3 data-[hash-focus]:animate-[flash-ring_0.3s_ease-out_0.3s_1] motion-reduce:data-[hash-focus]:animate-none" data-target-land data-review-todo={reviewTodo.length}>
              <span aria-hidden className="grid size-9 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] place-items-center rounded-full bg-amber-50 text-lg motion-reduce:animate-none">
                ⭐
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-sm">
                  후기 남길 근무 <span className="text-amber-700 tabular-nums">{reviewTodo.length}</span>건
                </b>
                <span className="flex min-w-0 items-center gap-1 text-xs text-sub" data-review-todo-first>
                  {reviewTodo[0].job.company?.company_name && <CompanyLabel name={reviewTodo[0].job.company.company_name} className="max-w-[45%] shrink-0 font-semibold" />}
                  <span className="shrink-0 tabular-nums">
                    {reviewTodo[0].job.company?.company_name ? '· ' : ''}
                    {fmtDate(reviewTodo[0].last)}
                  </span>
                  <span className="min-w-0 truncate">{reviewTodo[0].job.title}</span>
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-amber-600">쓰기 ›</span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-21 20:35 (새로 추가): 후기 화면 '지난 근무에서 보기'처럼 앱 안에서 넘어오면 브라우저가 :target을 안 걸어 줌 → 기존 HashFocus가 data-hash-focus를 달아 같은 테두리 (0.3초 뒤 0.3초 · 움직임 줄이기면 없음)
              주소로 바로 열 때는 위 data-target-land(:target)가 그대로 함 */}
          {reviewTodo.length > 0 && <HashFocus prefix="review-todo" />}
          {/* ✏️ 정기 개선 2027-01-01 09:35 (새로 추가): 대화의 '그날 기록 보기 ›'(#hd-공고-날짜) → 접힌 날짜별 기록을 펼치고 그 줄로 */}
          <HashFocus prefix="hd-" />
          {/* ✏️ 정기 개선 2026-12-25 02:35 (새로 추가): '이 회사 근무확인서' 줄 — 한 회사에서 한 해 동안 일한 행사를 한 장으로 (/print/certs · 본인 기록만)
              회사 하나만 일했거나 위 회사 칩으로 한 곳을 골랐을 때 · 그해 마친 행사 2개 이상일 때만 · 아이콘 0.25초 톡 (움직임 줄이기면 없음) · 누르면 살짝 눌림 */}
          {certCo && certY && certY.jobs.length >= 2 && (
            <Link
              href={`/print/certs/${certCo}${certY.y !== today.slice(0, 4) ? `?y=${certY.y}` : ''}`}
              className="card-link flex items-center gap-3 px-4 py-3 transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none"
              data-certs-link={certY.y}
            >
              <span aria-hidden className="grid size-9 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] place-items-center rounded-full bg-brand-50 text-lg motion-reduce:animate-none">
                🗂️
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-sm">
                  이 회사 근무확인서 <span className="font-semibold text-sub">· 한 장으로</span>
                </b>
                <span className="flex min-w-0 items-center gap-1 text-xs text-sub" data-certs-link-line>
                  {certName && <CompanyLabel name={certName} className="max-w-[45%] shrink-0 font-semibold" />}
                  <span className="min-w-0 truncate tabular-nums">
                    {certName ? '· ' : ''}
                    {certY.y}년 행사 {certY.jobs.length}개 · {certY.days}일
                  </span>
                </span>
              </span>
              <span className="shrink-0 text-sm font-bold text-brand-600">보기 ›</span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-08 05:35: 올해 회사별 합계 (여러 회사 · '전체'일 때만 · 접어 둠) — 펼치면 0.22초 내려오고, 회사마다 실수령 비율 막대가 0.25초 차례로 자람 (움직임 줄이기면 바로)
              회사 줄을 누르면 그 회사 근무만 · '복사'로 회사별 합계를 글로 (근로장려금 신청·소득 확인할 때) · 예전: 없음 */}
          {yearSums.map(({ y, list, total, text, max }) => (
            <details key={y} className="group card -mt-3 p-0 sm:p-0" data-year-co={y}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5 select-none before:hidden [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 text-sm font-bold text-sub">
                  {y}년 회사별 합계 <span className="font-semibold text-mute">· {list.length}곳</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <b className="tabular-nums" data-year-co-net>
                    {won(total.net)}
                  </b>
                  <span aria-hidden className="inline-block text-base leading-none text-mute transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">
                    ›
                  </span>
                </span>
              </summary>
              <div className="border-t border-line px-5 pt-3 pb-4 group-open:animate-slide-down group-open:[animation-duration:220ms] motion-reduce:animate-none">
                <ul className="space-y-3.5">
                  {list.map((c, i) => {
                    const p = companyParts(c.name)
                    const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                    return (
                      <li key={c.id}>
                        <Link href={`/me/history?co=${c.id}`} replace scroll={false} className="block rounded-lg transition-opacity active:opacity-60" data-year-co-row={c.id}>
                          <span className="flex items-baseline justify-between gap-3">
                            <b className="min-w-0 truncate" title={c.name} data-year-co-name={p.core.trim()}>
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
                            <b className="shrink-0 tabular-nums">{won(c.net)}</b>
                          </span>
                          {/* 올해 가장 많이 받은 회사를 꽉 찬 막대로 (실수령 기준) */}
                          <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line/70">
                            <span
                              className="block h-full origin-left rounded-full bg-brand-500 group-open:animate-[grow_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
                              style={{ width: `${Math.max(4, Math.round((c.net / max) * 100))}%`, animationDelay: `${120 + i * 40}ms` }}
                              data-year-co-bar
                            />
                          </span>
                          <span className="mt-1 flex flex-wrap gap-x-2 text-xs text-sub tabular-nums">
                            <span className="whitespace-nowrap">{c.days}일</span>
                            <span className="whitespace-nowrap">세전 {won(c.gross)}</span>
                            <span className="whitespace-nowrap">공제 {won(c.ded)}</span>
                            {c.owed > 0 && (
                              <span className="font-semibold whitespace-nowrap text-amber-700" data-year-co-owed>
                                받을 돈 {won(c.owed)}
                              </span>
                            )}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-sub">
                  <span className="min-w-0 tabular-nums" data-year-co-total>
                    합계 {total.days}일 · 세전 {won(total.gross)} · 공제 {won(total.ded)}
                  </span>
                  <CopyButton text={text} label="복사" className="chip h-7 shrink-0 px-2.5 text-xs" />
                </div>
              </div>
            </details>
          ))}
          {top > 0 && (
            <section className="card" data-month-bars aria-label="최근 6개월 실수령">
              <h2 className="text-sm font-bold text-sub">최근 6개월 실수령</h2>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {recent.map(({ ym, net }) => {
                  const now = ym === nowYm
                  const label = `${Number(ym.slice(5))}월`
                  const body = (
                    <>
                      <span className={`text-[11px] font-semibold whitespace-nowrap tabular-nums ${now ? 'text-brand-700' : 'text-sub'}`}>{short(net)}</span>
                      <span
                        className={`block w-full max-w-9 origin-bottom animate-grow-up rounded-t-lg ${net > 0 ? (now ? 'bg-brand-500' : 'bg-brand-500/35') : 'bg-line'}`}
                        style={{ height: net > 0 ? `${Math.max(6, Math.round((net / top) * 84))}px` : '3px' }}
                      />
                      <span className={`text-xs ${now ? 'font-bold text-ink' : 'text-mute'}`}>{label}</span>
                    </>
                  )
                  const cls = 'flex h-28 flex-col items-center justify-end gap-1 rounded-lg'
                  return months.has(ym) ? (
                    <a key={ym} href={`#m-${ym}`} className={`${cls} transition active:scale-95`} aria-label={`${label} ${won(net)}`} data-month-bar={ym}>
                      {body}
                    </a>
                  ) : (
                    <div key={ym} className={cls} aria-label={`${label} 없음`} data-month-bar={ym}>
                      {body}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
          {[...months.entries()].map(([ym, list]) => (
            <section key={ym} id={`m-${ym}`} className="scroll-mt-20">
              <div className="mb-3 flex items-center justify-between" data-month-head>
                <h2 className="text-[17px] font-bold">
                  {Number(ym.slice(0, 4))}년 {Number(ym.slice(5))}월
                </h2>
                {(() => {
                  const net = list.reduce((n, it) => n + it.s.net, 0)
                  // 이 달 근무 기록을 글로 복사 (가족·담당자에게 보내거나 받은 급여와 맞춰 볼 때) — 이 화면에 보이는 숫자 그대로
                  const lines = list
                    .filter((it) => !(it.live > 0 && it.s.days === 0))
                    .map(
                      ({ job, s, paid, first, last }) =>
                        `· ${job.company?.company_name ? `${job.company.company_name} · ` : ''}${job.title}\n  ${fmtDateRange(first, last)} · ${s.days}일 · ${minutesText(s.paidMin)} · 실수령 ${won(s.net)} · ${paid ? '지급완료' : '지급 전'}`,
                    )
                  const text = [`${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5))}월 근무 기록`, ...lines, `합계 실수령 ${won(net)}`].join('\n')
                  // 이 달이 오늘 근무뿐이면 '0원' 대신 '계산 전'
                  return (
                    <span className="flex items-center gap-2">
                      <span className="text-sm text-mute tabular-nums" data-month-net>
                        {net === 0 && list.some((it) => it.live > 0) ? '계산 전' : won(net)}
                      </span>
                      {lines.length > 0 && <CopyButton text={text} label="복사" className="chip h-7 px-2.5 text-xs" />}
                    </span>
                  )
                })()}
              </div>
              <div className="stagger space-y-2">
                {list.map(({ job, s, cut, paid, live, liveOver, liveCalm, liveFrom, worked, first, last, days }) => ( // ✏️ 정기 개선 2026-12-29 15:35: liveFrom 더함 (예전: liveOver 다음 worked) · ✏️ 정기 개선 2026-12-29 22:35: liveCalm 더함 (예전: liveOver 다음 liveFrom)
                  <div key={job.id} className="card space-y-3" data-history-job={job.id}>
                    <div className="flex items-start justify-between gap-3">
                      {/* 제목·회사·날짜 줄 어디를 눌러도 공고로 (이용 기록: 회사·날짜 줄을 여러 번 누름) — 제목 링크가 왼쪽 칸 전체를 덮음 */}
                      <div className="relative min-w-0" data-history-info>
                        {/* 제목을 누르면 공고 (내 근무 '오늘의 근무' 카드와 같게) */}
                        <Link href={`/jobs/${job.id}`} className="block font-bold transition-opacity after:absolute after:inset-0 after:content-[''] active:opacity-60" data-history-title>
                          {job.title}
                          {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 제목 뒤에 역할 칩 (어느 역할로 일했는지 · 역할 없는 공고는 아무것도 안 그림) */}
                          {roleOf(job) && <>{' '}<RoleChip job={job} /></>}
                          <span aria-hidden className="whitespace-nowrap text-sm font-semibold text-mute">{'\u00a0'}›</span>
                        </Link>
                        {/* ✏️ 정기 개선 2026-12-09 02:35: 회사 줄 첫 글자 표시 + 부르는 이름 (위 회사 칩과 같게) 예전: <p className="truncate text-xs font-semibold text-sub">🏢 {job.company.company_name}</p> */}
                        {job.company?.company_name && (
                          <p className="flex min-w-0 text-xs font-semibold text-sub" data-history-company>
                            <CompanyLabel name={job.company.company_name} />
                          </p>
                        )}
                        <p className="text-sm text-sub">
                          {fmtDateRange(first, last)}
                          {!(live > 0 && s.days === 0) && ` · ${s.days}일 · ${minutesText(s.paidMin)}`}
                        </p>
                        {cut > 0 && (
                          <p className="text-xs text-mute" data-round-cut>
                            {job.round_unit}분 단위 계산 · {minutesText(cut)} 빠짐
                          </p>
                        )}
                        {/* 여러 날 근무 중 오늘 몫 (첫날 근무 중이면 오른쪽에 한 번만) */}
                        {live > 0 && s.days > 0 && (
                          <p className={`text-xs font-semibold ${liveOver ? 'text-amber-600' : 'text-emerald-600'}`} data-live-shift data-live-over={liveOver ? '' : undefined}>
                            {/* ✏️ 정기 개선 2026-12-29 13:35 (새로 추가): 지금 일하는 중이면 작은 초록 점이 깜빡임 · 종료 시각이 지났으면 주황 점 (나타날 때 0.25초 톡 · 움직임 줄이기면 깜빡임·톡 없음) — 예전: 글자만 */}
                            <LiveDot over={liveOver} small />
                            {/* ✏️ 정기 개선 2026-12-29 15:35: 근무 중이면 '끝나면 계산돼요'(맨 위 합계 칸과 같은 말) 대신 시작한 지 얼마나 됐는지 — 예전: '오늘 근무 중 · 끝나면 계산돼요' · 종료 전 문구는 그대로 */}
                            {liveOver ? '오늘 근무 종료 전 · 종료를 눌러야 계산돼요' : liveFrom ? <>오늘 근무 중 · <LiveFor from={liveFrom} serverNow={Date.now()} /></> : '오늘 근무 중 · 끝나면 계산돼요'}
                          </p>
                        )}
                        {/* 정산 예정일: 담당자가 알린 날짜, 없으면 공고의 지급일 */}
                        {/* ✏️ 정기 개선 2026-12-27 17:35: typical 더함 — 정산일 안내가 없으면 '이 회사는 보통 근무 n일 뒤 입금해요' (예전: typical 없음) */}
                        {/* ✏️ 정기 개선 2026-12-27 21:35: last·waitAsked 더함 — 정산일 안내 없이 평소보다 3일 넘게 늦으면 '평소보다 n일 늦어요 · 물어보기' (예전: last·waitAsked 없음) */}
                        {!paid && !(live > 0 && s.days === 0) && <PaydayLine jobId={job.id} companyId={job.company_id} label={pd.label(job)} due={pd.due(job)} asked={pd.asked(job)} today={today} typical={typicalBy.get(job.company_id ?? '') ?? null} last={last} waitAsked={pd.askedSince(job, last)} />}
                        {s.incomplete - live > 0 && <p className="text-xs text-amber-600">종료 기록 없음 {s.incomplete - live}일</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        {live > 0 && s.days === 0 ? (
                          <>
                            <p className={`text-base font-extrabold whitespace-nowrap ${liveOver ? 'text-amber-600' : 'text-emerald-600'}`} data-live-shift data-live-over={liveOver ? '' : undefined}>
                              {/* ✏️ 정기 개선 2026-12-29 13:35 (새로 추가): 지금 일하는 중이면 작은 초록 점이 깜빡임 · 종료 시각이 지났으면 주황 점 (나타날 때 0.25초 톡 · 움직임 줄이기면 깜빡임·톡 없음) — 예전: 글자만 */}
                              <LiveDot over={liveOver} />
                              {liveOver ? '근무 종료 전' : '오늘 근무 중'}
                            </p>
                            {/* ✏️ 정기 개선 2026-12-29 15:35: 근무 중이면 '끝나면 계산돼요'(맨 위 합계 칸 '오늘 근무는 끝나면 더해져요'와 같은 말) 대신 'n시간 n분째' (분이 바뀌면 0.25초 톡) — 예전: 늘 '끝나면 계산돼요' · 종료 전 문구는 그대로 */}
                            <p className="text-xs whitespace-nowrap text-mute" data-live-sub>{liveOver ? '종료를 눌러야 계산돼요' : liveFrom ? <LiveFor from={liveFrom} serverNow={Date.now()} className="font-semibold text-emerald-700" /> : '끝나면 계산돼요'}</p>
                          </>
                        ) : (
                          <>
                            <p className="text-lg font-extrabold tabular-nums">{won(s.net)}</p>
                            <span className={`badge ${paid ? 'inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`} data-paid-done={paid ? '' : undefined}>
                              {paid && (
                                // 지급 끝: 체크가 그려짐 (내 근무 홈과 같은 표시)
                                <svg viewBox="0 0 24 24" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                  <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
                                </svg>
                              )}
                              {paid ? '지급완료' : '지급 예정'}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    {/* ✏️ 정기 개선 2026-12-26 12:35 (새로 추가): 오늘 근무 시간이 끝났는데 아직 종료를 안 눌렀으면 바로 누르러 가는 버튼
                        (알림 줄에서 '나중에'를 누르면 이 화면엔 '종료를 눌러야 계산돼요' 글만 있고 누를 곳이 없던 것) → 내 근무의 근무 종료 버튼(/me#clock · 버튼을 가운데로 데려옴)
                        0.25초 톡 나타남 · 누르면 살짝 눌림 0.15초 (움직임 줄이기면 둘 다 없음) · 위 글·금액 칸은 그대로 */}
                    {/* 같은 공고의 '종료 시각이 지났어요' 알림 줄이 화면 위에 떠 있으면 이 버튼은 숨김 (같은 버튼이 두 개 보이지 않게 · '나중에'를 누르면 다시 보임) */}
                    {liveOver && /^[\w-]+$/.test(job.id) && <style>{`body:has([data-clockout-job="${job.id}"]) [data-history-clockout="${job.id}"]{display:none}`}</style>}
                    {liveOver && (
                      <Link
                        href="/me#clock"
                        data-track="지난 근무 · 근무 종료하러 가기"
                        className="flex h-10 animate-[pop_0.25s_var(--ease-spring)_both] items-center justify-center gap-1.5 rounded-xl bg-amber-50 text-sm font-bold whitespace-nowrap text-amber-800 ring-1 ring-amber-200 transition-transform duration-150 active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
                        data-history-clockout={job.id}
                      >
                        <span className="relative inline-flex size-2" aria-hidden>
                          <span className="absolute inset-0 animate-ping rounded-full bg-amber-400 motion-reduce:animate-none" />
                          <span className="relative size-2 rounded-full bg-amber-500" />
                        </span>
                        근무 종료하러 가기
                        <span aria-hidden className="font-semibold text-amber-600">›</span>
                      </Link>
                    )}
                    {/* ✏️ 정기 개선 2026-12-29 22:35 (새로 추가): '행사 끝날 때까지' 공고는 예정 종료가 지나도 위 칸은 초록 '근무 중' 그대로 두고
                        여기 한 줄만 '⏳ 예정 HH:MM 지남 · 끝나면 종료를 눌러요' (홈 맨 위 카드와 같은 기준 · 담당자가 종료 버튼을 보내거나 3시간이 지나면 예전처럼 노란 '근무 종료하러 가기')
                        0.25초 톡 나타남 (움직임 줄이기면 없음) */}
                    {liveCalm && (
                      <p className="animate-[pop_0.25s_var(--ease-spring)_both] text-xs font-semibold text-brand-700 motion-reduce:animate-none" data-history-end-open={job.id}>
                        ⏳ 예정 {liveCalm} 지남 · 끝나면 종료를 눌러요
                      </p>
                    )}
                    {/* ✏️ 정기 개선 2026-12-28 04:35 (새로 추가): 담당자가 '💸 급여 지급'을 알린 공고 → '들어왔나요?' 한 줄 + [✓ 받았어요] / [아직 안 들어왔어요]
                        (예전: 지급완료 배지만 있고, 받았는지 알릴 곳이 없어 담당자는 들어갔는지 몰랐음)
                        · 모든 날이 지급 완료 · 그 공고 회사가 보낸 알림일 때만 (다른 회사 알림은 안 씀) · 받았다고 알린 뒤엔 하루 동안 '✓ 받았다고 알렸어요'만 작게
                        · 줄 0.25초 떠오름 · 버튼 누르면 살짝 눌림 0.15초 · 알린 줄 체크 그려짐 (움직임 줄이기면 모두 없음) · 위 금액·배지는 그대로 */}
                    {(() => {
                      const pa = paid ? paidAcks.get(job.id) : undefined
                      if (!pa || !job.company_id || pa.companyId !== job.company_id) return null
                      if (pa.ackAt) {
                        if (Date.now() - new Date(pa.ackAt).getTime() > 86_400_000) return null
                        return (
                          <p className="flex animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 text-xs font-semibold text-emerald-700 motion-reduce:animate-none" data-paid-acked={job.id}>
                            <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
                            </svg>
                            받았다고 담당자에게 알렸어요
                            <span className="font-normal text-emerald-600">{' '}· {kstDate(pa.ackAt) === today ? kstTime(pa.ackAt) : fmtDate(kstDate(pa.ackAt))}</span>
                          </p>
                        )
                      }
                      const pdate = kstDate(pa.paidAt)
                      const yday = kstDate(new Date(Date.now() - 86_400_000))
                      const [, pm, pdd] = pdate.split('-').map(Number)
                      const when = pdate === today ? '오늘' : pdate === yday ? '어제' : `${pm}/${pdd}`
                      return (
                        <div className="animate-rise space-y-2 rounded-xl bg-emerald-50/70 p-2.5 ring-1 ring-emerald-200 [animation-duration:250ms] motion-reduce:animate-none" data-paid-ask={job.id}>
                          <p className="text-sm font-bold text-emerald-900">
                            💸 {when} 급여를 보냈대요 <span className="font-semibold text-emerald-700">· 들어왔나요?</span>
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <form action={ackPaid.bind(null, job.id)}>
                              <SubmitButton
                                className="flex h-10 w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 text-sm font-bold whitespace-nowrap text-white transition-transform duration-150 active:scale-[0.97] disabled:opacity-70 motion-reduce:transition-none"
                                pendingText="알리는 중…"
                                track="지난 근무 · 급여 받았어요"
                              >
                                ✓ 받았어요
                              </SubmitButton>
                            </form>
                            <Link
                              href={`/me/chat?job=${job.id}&ask=paywait`}
                              data-track="지난 근무 · 급여 아직 안 들어옴"
                              className="flex h-10 items-center justify-center rounded-lg bg-white text-sm font-bold whitespace-nowrap text-emerald-800 ring-1 ring-emerald-200 transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none"
                              data-paid-notyet
                            >
                              아직 안 들어왔어요
                            </Link>
                          </div>
                        </div>
                      )
                    })()}
                    {/* 날짜별 기록: 접어 둠 (며칠·몇 시간이 어떻게 나왔는지 눌러서 확인) */}
                    <details className="group border-t border-line pt-2" data-history-days>
                      <summary className="tap cursor-pointer text-xs font-semibold text-sub">
                        날짜별 기록 {days.length}일
                        {/* ✏️ 2026-11-27 05:36: 담당자가 고친 날이 있으면 접힌 채로도 알게 */}
                        {days.some((d) => d.fixedBy) && (
                          <span className="text-amber-700" data-history-fixed-count>
                            {' '}
                            · 고친 날 {days.filter((d) => d.fixedBy).length}
                          </span>
                        )}
                        {/* ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 정정 요청할 수 있는 날 중 현장에서 많이 먼 곳에서 누른 날 (요청 보낸 날은 뺌) — 접힌 채로도 알게 */}
                        {days.some((d) => d.fix && !d.fix.sent && d.far) && (
                          <span className="text-rose-700" data-history-far-count>
                            {' '}
                            · 먼 곳에서 누름 {days.filter((d) => d.fix && !d.fix.sent && d.far).length}
                          </span>
                        )}
                        {/* ✏️ 정기 개선 2026-12-20 17:35 (새로 추가): 아직 정정 요청할 수 있는 날 중 예정보다 일찍 끝난 날 (요청 보낸 날·지급 끝난 날은 뺌) — 접힌 채로도 알게 */}
                        {days.some((d) => d.fix && !d.fix.sent && d.short) && (
                          <span className="text-indigo-700" data-history-short-count>
                            {' '}
                            · 일찍 끝남 {days.filter((d) => d.fix && !d.fix.sent && d.short).length}일
                          </span>
                        )}
                        {/* ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 아직 정정 요청할 수 있는 날 중 예정보다 늦게 시작한 날 (요청 보낸 날·지급 끝난 날은 뺌) — 접힌 채로도 알게 */}
                        {days.some((d) => d.fix && !d.fix.sent && d.late) && (
                          <span className="text-orange-700" data-history-late-count>
                            {' '}
                            · 늦게 시작 {days.filter((d) => d.fix && !d.fix.sent && d.late).length}일
                          </span>
                        )}
                        {/* ✏️ 정기 개선 2027-01-01 09:35 (새로 추가): 귀가 조치로 끝난 날 — 접힌 채로도 알게 (먼저 귀가는 점수와 상관없어 숫자 안 씀) */}
                        {days.some((d) => d.end?.kind === 'dismiss') && (
                          <span className="text-rose-700" data-history-dismiss-count>
                            {' '}
                            · 귀가 조치 {days.filter((d) => d.end?.kind === 'dismiss').length}
                          </span>
                        )}
                      </summary>
                      {/* ✏️ 2026-11-27 05:36: 펼치면 목록이 위에서 짧게 내려옴 (0.25초 · 움직임 줄이기면 바로 — globals.css 전체 규칙) */}
                      <ul className="mt-1.5 space-y-1 text-[13px] tabular-nums group-open:animate-slide-down group-open:[animation-duration:250ms]">
                        {days.map((d) => (
                          // ✏️ 정기 개선 2027-01-01 09:35: id·테두리 더함 — 대화의 귀가 조치·먼저 귀가 안내 '그날 기록 보기 ›'로 오면 이 줄로 내려가 0.3초 테두리 (아래 HashFocus · 움직임 줄이기면 없음)
                          //   예전: <li key={d.id} className="space-y-1" data-history-day={d.date}>
                          <li
                            key={d.id}
                            id={`hd-${job.id}-${d.date}`}
                            className="scroll-mt-24 space-y-1 rounded-md data-[hash-focus]:animate-[flash-ring_0.3s_ease-out_0.3s_1] motion-reduce:data-[hash-focus]:animate-none"
                            data-history-day={d.date}
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="min-w-0 truncate">
                                <b className="font-semibold">{fmtDate(d.date)}</b>
                                <span className="text-sub">
                                  {' '}
                                  {d.in}~{d.out}
                                </span>
                              </span>
                              <span className={`shrink-0 font-semibold ${d.live ? 'text-emerald-600' : d.out ? '' : 'text-amber-600'}`}>
                                {d.live ? '오늘 근무 중' : d.out ? minutesText(d.paidMin) : '종료 기록 없음'}
                              </span>
                            </div>
                            {/* ✏️ 2026-11-27 05:36: 담당자가 고친 시각 (원래 → 고친 시각) */}
                            {d.fixedBy && (
                              <p className="text-xs break-keep text-sub" data-history-fixed>
                                <span className="rounded-full bg-amber-50 px-1.5 py-px text-[11px] font-semibold text-amber-700">담당자가 고침</span>{' '}
                                {d.fixedBy}
                              </p>
                            )}
                            {/* ✏️ 정기 개선 2027-01-01 09:35 (새로 추가): 귀가 조치·먼저 귀가로 끝난 날 — 칩 + 사유 + 성실 점수 영향 한 줄 (펼칠 때 칩 0.25초 톡 · 움직임 줄이기면 없음)
                                귀가 조치: '점수 −10' + 이의가 있으면 그 회사 대화로 '문의 ›' · 먼저 귀가(아파서·다쳐서·개인 사정): '점수 그대로' */}
                            {d.end && (
                              <p
                                className={`flex min-w-0 items-center gap-1.5 text-xs ${d.end.kind === 'dismiss' ? 'text-rose-900' : 'text-sky-900'}`}
                                data-history-end={d.end.kind}
                                title={d.end.reason || undefined}
                              >
                                <span
                                  className={`shrink-0 rounded-full px-1.5 py-px text-[11px] font-semibold group-open:animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:group-open:animate-none ${d.end.kind === 'dismiss' ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-700'}`}
                                >
                                  {d.end.kind === 'dismiss' ? '귀가 조치' : '먼저 귀가'}
                                </span>{' '}
                                {d.end.reason && (
                                  <span className="min-w-0 truncate" data-history-end-reason>
                                    {d.end.reason}
                                  </span>
                                )}{' '}
                                <span className={`shrink-0 whitespace-nowrap ${d.end.kind === 'dismiss' ? 'font-semibold text-rose-700' : 'text-sub'}`} data-history-end-score>
                                  {d.end.kind === 'dismiss' ? '· 점수 −10' : '· 점수 그대로'}
                                </span>
                                {/* 띄어쓰기 칸은 화면에 안 보이고 (flex) 읽어 주기에서만 낱말을 나눔 */}
                                {d.end.kind === 'dismiss' && ' '}
                                {d.end.kind === 'dismiss' && (
                                  <Link href={`/me/chat?job=${job.id}`} className="ml-auto shrink-0 font-semibold whitespace-nowrap text-brand-600" data-history-end-ask>
                                    문의 ›
                                  </Link>
                                )}
                              </p>
                            )}
                            {/* ✏️ 정기 개선 2026-12-20 17:35 (새로 추가): 예정보다 일찍 끝난 날 — '예정 18:00 · 4시간 일찍' + 예정 시간 중 일한 만큼 막대
                                (펼칠 때 0.25초 차오름 · 움직임 줄이기면 바로) · 실제로 더 일했으면 바로 아래 정정 요청으로 */}
                            {d.short && (
                              <p className="flex min-w-0 items-center gap-1.5 text-xs text-indigo-900" data-history-short={d.short.min}>
                                <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-px text-[11px] font-semibold text-indigo-700">일찍 끝남</span>
                                <span className="shrink-0 whitespace-nowrap tabular-nums" data-history-short-text>
                                  예정 {d.short.end} · {minutesText(d.short.min)} 일찍
                                </span>
                                <span aria-hidden className="relative h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-indigo-100" data-history-short-bar={d.short.pct}>
                                  <span
                                    className="absolute inset-y-0 left-0 origin-left rounded-full bg-indigo-500 group-open:animate-[grow_0.25s_ease-out_both] motion-reduce:group-open:animate-none"
                                    style={{ width: `${d.short.pct}%` }}
                                    data-history-short-fill
                                  />
                                </span>
                              </p>
                            )}
                            {/* ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 예정보다 늦게 시작한 날 — '예정 09:00 · 35분 늦게' + 예정 시간 중 시작 뒤 몫 막대 (오른쪽에 붙음)
                                (펼칠 때 0.25초 차오름 · 움직임 줄이기면 바로) · 실제로 더 일찍 시작했으면 바로 아래 정정 요청으로 */}
                            {d.late && (
                              <p className="flex min-w-0 items-center gap-1.5 text-xs text-orange-900" data-history-late={d.late.min}>
                                <span className="shrink-0 rounded-full bg-orange-50 px-1.5 py-px text-[11px] font-semibold text-orange-700">늦게 시작</span>
                                <span className="shrink-0 whitespace-nowrap tabular-nums" data-history-late-text>
                                  예정 {d.late.start} · {minutesText(d.late.min)} 늦게
                                </span>
                                <span aria-hidden className="relative h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-orange-100" data-history-late-bar={d.late.pct}>
                                  <span
                                    className="absolute inset-y-0 right-0 origin-right rounded-full bg-orange-400 group-open:animate-[grow_0.25s_ease-out_both] motion-reduce:group-open:animate-none"
                                    style={{ width: `${d.late.pct}%` }}
                                    data-history-late-fill
                                  />
                                </span>
                              </p>
                            )}
                            {/* 지난 며칠 근무: 시각이 틀렸으면 여기서 바로 정정 요청 (담당자가 문의 대화에서 한 번에 고침) */}
                            {/* ✏️ 정기 개선 2026-12-16 14:35: far 추가 (예전: far 없음) */}
                            {d.fix && <FixRequest attendanceId={d.id} workDate={d.date} inAt={d.fix.inAt} outAt={d.fix.outAt} inText={d.in} outText={d.out} sent={d.fix.sent} compact far={d.far} />}
                          </li>
                        ))}
                      </ul>
                    </details>
                    <div className="flex flex-wrap gap-2">
                      {/* 첫 근무가 아직 진행 중이면 명세서·확인서·후기는 끝난 뒤에 (0원 명세서·일하기 전 후기 막기) */}
                      {!(live > 0 && s.days === 0) && (
                        <>
                          <Link href={`/print/payslip/${job.id}/${user.id}`} className="btn-soft btn-sm">
                            {job.tax_type === 'business' || job.tax_type === 'other' ? '지급명세서' : '임금명세서'}
                          </Link>
                          <Link href={`/print/cert/${job.id}/${user.id}`} className="btn-gray btn-sm">
                            근무확인서
                          </Link>
                        </>
                      )}
                      {docOpen(job.id)
                        ? docs
                            .filter((d) => d.job_id === job.id)
                            .map((d) => (
                              <Link key={d.id} href={`/docs/${d.id}`} className="btn-gray btn-sm">
                                {d.title}
                              </Link>
                            ))
                        : docs.some((d) => d.job_id === job.id) && (
                            <Link href={docInquiryHref(job.id)} className="btn-gray btn-sm text-mute">
                              🔒 서류는 관리자 문의
                            </Link>
                          )}
                      {/* 회사·행사 후기: 실제로 일한 공고만, 별명으로 */}
                      {reviewer && worked && !(live > 0 && s.days === 0) && (
                        <Link href={`/me/review/${job.id}`} className={`btn-sm ${reviewed.has(job.id) ? 'btn-gray' : 'btn-soft'}`} data-review-link>
                          {reviewed.has(job.id) ? '⭐ 내 후기' : '⭐ 후기 쓰기'}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

// ✏️ 정기 개선 2026-12-29 13:35 (새로 추가): '오늘 근무 중'·'근무 종료 전' 앞 작은 점 — 홈 공고 카드 '오늘 · 진행 중' 점과 같은 모양
//    근무 중 = 초록 점 + 퍼지는 고리 (움직임 줄이기면 고리 없음) · 종료 시각 지남 = 주황 점 (고리 없음) · 나타날 때 0.25초 톡
function LiveDot({ over, small }: { over: boolean; small?: boolean }) {
  const size = small ? 'size-1.5' : 'size-2'
  return (
    <span aria-hidden className={`relative mr-1.5 inline-flex ${size} animate-pop align-middle [animation-duration:250ms] motion-reduce:animate-none`} data-live-dot={over ? 'over' : 'on'}>
      {!over && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />}
      <span className={`relative inline-flex ${size} rounded-full ${over ? 'bg-amber-500' : 'bg-emerald-500'}`} />
    </span>
  )
}
