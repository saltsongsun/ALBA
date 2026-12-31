import type { Metadata } from 'next'
import LiveNumber from '@/components/LiveNumber'
import SlotBar from '@/components/SlotBar'
import Icon from '@/components/Icon'
import CalendarLink from '@/components/CalendarLink'
import Link from 'next/link'
import NowNeedle from '@/components/NowNeedle' // ✏️ 정기 개선 2026-12-25 02:35: 하루 시간 띠 '지금' 바늘 (새로 추가)
import HashFocus from '@/components/HashFocus'
import { WorkerIdentityForm } from '@/components/AuthForms'
import { notFound } from 'next/navigation'
import { applyJob, cancelApplication, changeDates } from '@/app/actions/worker'
import { ContactButtons } from '@/components/Contact'
// ✏️ 정기 개선 2026-12-23 20:35: 담당자 번호 누르면 복사 (예전: 없음)
import CopyPhone from '@/components/CopyPhone'
import Flash from '@/components/Flash'
import MessageChips from '@/components/MessageChips'
import JobCard, { APP_STATUS, wageBadge } from '@/components/JobCard'
import StickyApply from '@/components/StickyApply'
import PhotoDoneNote from '@/components/PhotoDoneNote'
import { PHOTO_DONE_KEY } from '@/lib/photoDone'
import { ConfirmSubmit, ShareButton } from '@/components/ui' // ✏️ 정기 개선 2026-12-12 05:35: SubmitButton은 DateChange로 옮겨 뺌 (예전: ConfirmSubmit, ShareButton, SubmitButton)
import { SaveJobButton } from '@/components/SavedJobs' // ✏️ 정기 개선 2026-12-30 15:35 (새로 추가): 관심 공고 ♥
import VenueMap from '@/components/VenueMap'
import { approvedCounts, countApps, docsAutoAt, docsDue, getJob, getSettings, JOB_WITH_APP_STATUS, replyMinutes, replySpan, type JobWithAppStatus } from '@/lib/data'
import { payDays } from '@/lib/data' // ✏️ 정기 개선 2026-12-27 17:35: 급여 자세히에 '보통 입금' 줄 (새로 추가)
import { payDaysText } from '@/lib/payday' // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가)
import { db, must } from '@/lib/db'
// ✏️ 정기 개선 2026-12-07 14:35: nearGap (앞뒤로 붙은 근무) · companyParts (다른 회사 짧은 이름)
import { nearGap, overlapDay, overlapWin } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-07 17:35: overlapWin 추가 (예전: nearGap, overlapDay)
import { companyParts, CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-09 02:35: CompanyLabel 추가
import { scheduleSummary, scheduleText, wageText } from '@/lib/docs' // ✏️ 정기 개선 2026-12-10 18:35: wageText 추가 (예전: scheduleSummary, scheduleText)
import { phoneFmt, smsHead, won } from '@/lib/format' // ✏️ 정기 개선 2026-12-31 15:35: smsHead 추가 (예전: phoneFmt, won)
import { headcountTbd, shows } from '@/lib/jobFields'
import { breakDescription, estimateDay, scheduledEnd, shiftOf, TAX_LABEL, workOver } from '@/lib/pay'
import { adminCompanies, getUser } from '@/lib/session'
// ✏️ 정기 개선 2026-12-09 21:35: ageOn 더함 (만 18세 미만 안내) · 예전: ageOn 없음
import { ageOn, dateList, fmtDate, fmtDateRange, hhmm, kstAt, kstDate, kstTime, minutesText } from '@/lib/time'
import type { Application, Job } from '@/lib/types'
import { isUuid } from '@/lib/validate'
import JobViewBeacon from '@/components/JobViewBeacon'
import ApplySteps from '@/components/ApplySteps'
import ApplyDays from '@/components/ApplyDays'
import DateChange from '@/components/DateChange' // ✏️ 정기 개선 2026-12-12 05:35: 근무 가능한 날 바꾸기 폼 (예전: 없음)
import { daySeats, openSeatDays } from '@/lib/fullness' // ✏️ 정기 개선 2026-12-14 07:35: 여러 날 행사 날마다 남은 자리 (새로 추가)
import { CancelReasons, CancelScope, SkipDays } from '@/components/CancelWork' // ✏️ 정기 개선 2026-12-12 08:35: 확정 근무 취소 칸 돕는 부품 (예전: 없음)
import { canApplyTo, contractNameOf, specialtyMatch } from '@/lib/members'
import ProMode from '@/components/ProMode'
import PhotoPrompt from '@/components/PhotoPrompt'
import PhotoUpload from '@/components/PhotoUpload'
import PushNudge from '@/components/PushNudge'
import PushToggle from '@/components/PushToggle'
import { pushPublicKey } from '@/lib/push'
import { ago, companyReviews } from '@/lib/community'
import { featureOn } from '@/lib/flags'
import { coworkersOnJob } from '@/lib/coworkers'
import { AckButton, AckMark, ChangeRows, payShort, type Notice } from '@/components/NoticeAck' // ✏️ 정기 개선 2026-12-10 18:35: payShort 추가 (예전: AckButton, AckMark, ChangeRows, Notice)
import { parseChanges, signalOf, WAIT_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-12-10 18:35: parseChanges 추가 (예전: signalOf, WAIT_HEAD)
import WaitNoteLine from '@/components/WaitNoteLine'
import { splitTraits } from '@/lib/traits' // ✏️ 사용자 요청 2026-12-22: 공고 '일 특징' 칩
import { traitKeysOf, type TraitKey } from '@/lib/traits' // ✏️ 정기 개선 2026-12-25 20:35: 같은 특징의 다른 공고 수 (새로 추가)
import { isEndOpen, withoutEndOpen } from '@/lib/endOpen' // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고)
import type { JobCondition } from '@/lib/types' // ✏️ 정기 개선 2026-12-25 20:35 (새로 추가)
import { siblingJobs } from '@/lib/roleData' // ✏️ 사용자 요청 2026-12-22 (#187): 한 행사 역할별 공고
import { eventRoles } from '@/lib/roles' // ✏️ 사용자 요청 2026-12-22 (#187)
import { ApplyRoleExtras, RolePicker } from '@/components/RolePicker' // ✏️ 사용자 요청 2026-12-22 (#187)
import { workerInCompany } from '@/lib/company'
// ✏️ 정기 개선 2027-01-01 02:35: 다시 지원할 때 이 회사 담당자에게 보이는 내 레벨·점수 (새로 추가)
import { companyLevels, type LevelUser } from '@/lib/xpCompany'
import LevelBadge from '@/components/LevelBadge'
import ScoreDots from '@/components/ScoreDots'
import { SCORE_MIN, scoreTip } from '@/lib/workScore'
import { dayStart, hasDayTimes, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { DayTimesRows } from '@/components/DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간 목록 (새 부품)
import HolidayMark from '@/components/HolidayMark' // ✏️ 정기 개선 2026-12-31 13:35: 새로 추가 (일정 줄 '🎌 신정' 칩)

async function load(id: string) {
  return isUuid(id) ? getJob(id) : null
}

export async function generateMetadata(props: PageProps<'/jobs/[id]'>): Promise<Metadata> {
  const { id } = await props.params
  const job = await load(id)
  if (!job || job.status === 'draft') return { title: '공고' }
  // 장소가 비어 있으면 빼고 이어 붙임 (카카오톡 미리보기에 '· ·'가 찍히지 않게)
  const description = [scheduleSummary(job), job.location_name, wageBadge(job)].filter(Boolean).join(' · ')
  return {
    title: job.title,
    description,
    openGraph: { title: job.title, description, type: 'website' },
  }
}

const CANCEL_REASONS = ['일정이 생겼어요', '몸이 아파요', '교통·거리 문제', '다른 일을 하게 됐어요', '기타']

type MyAtt = { id: string; work_date: string; clock_in: string; clock_out: string | null; adj_in: string | null; adj_out: string | null; sched_start?: string | null; sched_end?: string | null }

// ✏️ 정기 개선 2026-12-10 18:35: Row에 mark(바뀜 표시) 더함 — 맨 위 '🔔 일정이 바뀌었어요' 알림에서 바뀐 칸이면
//   · 아직 '확인했어요' 전: 왼쪽 노란 세로줄(0.25초 자람) + 이름 아래 '바뀜' 칩(톡 0.25초) + 값 아래 '예전 ~~…~~' 한 줄
//   · 확인한 뒤: 이름 아래 작은 'M/D 바뀜'만 (움직임 없음) · '움직임 줄이기'면 줄·칩 바로 보임
//   예전: function Row({ k, children }) — <div className="flex gap-3 py-2"> · dt에 {k}만 · dd에 {children}만
type ChangeMark = { fresh: boolean; md: string; olds: { label: string; from: string }[] }
function Row({ k, children, mark }: { k: string; children: React.ReactNode; mark?: ChangeMark }) {
  return (
    <div className={`flex gap-3 py-2 ${mark ? 'relative' : ''}`} data-changed-row={mark ? (mark.fresh ? 'new' : 'read') : undefined}>
      {mark?.fresh && (
        <span aria-hidden className="absolute top-2 bottom-2 -left-2.5 w-[3px] origin-top animate-[grow-up_0.25s_ease-out_both] rounded-full bg-amber-400 motion-reduce:animate-none" />
      )}
      <dt className="w-16 shrink-0 text-sm leading-snug font-semibold text-mute">
        {k}
        {mark && <ChangedTag mark={mark} />}
      </dt>
      <dd className="min-w-0 flex-1 text-[15px] leading-snug whitespace-pre-wrap">
        {children}
        {mark?.fresh && <OldLine olds={mark.olds} />}
      </dd>
    </div>
  )
}

// ✏️ 정기 개선 2026-12-10 18:35: '바뀜' 칩 (새로 더함) — inline이면 급여 칸처럼 한 줄 안에
function ChangedTag({ mark, what = '', inline = false }: { mark: ChangeMark; what?: string; inline?: boolean }) {
  return mark.fresh ? (
    <span
      className={`${inline ? 'inline-block' : 'mt-1 block'} w-fit animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-amber-100 px-1.5 text-[11px] leading-[18px] font-bold whitespace-nowrap text-amber-800 motion-reduce:animate-none`}
      data-changed-tag="new"
    >
      {what && `${what} `}바뀜
    </span>
  ) : (
    <span className={`${inline ? 'inline-block' : 'mt-0.5 block'} text-[11px] leading-4 font-semibold whitespace-nowrap text-amber-700/80`} data-changed-tag="read">
      {mark.md} {what && `${what} `}바뀜
    </span>
  )
}

// ✏️ 정기 개선 2026-12-10 18:35: 값 아래 '예전 …' 한 줄 (새로 더함) — 예전에 비어 있던 칸은 '새로 적혔어요'
function OldLine({ olds, className = 'mt-1 block' }: { olds: ChangeMark['olds']; className?: string }) {
  if (olds.length === 1 && olds[0].from === '없음') {
    return (
      <span className={`${className} text-xs leading-snug text-mute`} data-changed-old>
        {olds[0].label && `${olds[0].label} `}새로 적혔어요
      </span>
    )
  }
  return (
    <span className={`${className} text-xs leading-snug break-words whitespace-normal text-mute`} data-changed-old>
      예전{' '}
      {olds.map((o, i) => (
        <span key={o.label || i}>
          {i > 0 && ' · '}
          {o.label && `${o.label} `}
          {o.from === '없음' ? '없음' : <s>{payShort(o.from)}</s>}
        </span>
      ))}
    </span>
  )
}

// ✏️ 정기 개선 2026-12-10 18:35: 일정 변경 알림 글 → 칸별 '바뀜' 표시 (새로 더함)
//   · 날짜·시간 → 일정 · 장소·집결 → 장소 칸(장소가 없으면 집결 칸) · 급여 → 급여 상자 · 복장 · 준비물
//   · 알림 뒤에 다시 고쳐져서 지금 공고 값이 알림의 '새 값'과 다르면 그 칸은 표시하지 않음 (틀린 '바뀜'이 붙지 않게)
const CHANGE_ROW: Record<string, string> = { 날짜: '일정', 시간: '일정', 장소: '장소', 집결: '장소', 급여: '급여', 복장: '복장', 준비물: '준비물' }
function changeMarks(n: Notice, job: Job): Record<string, ChangeMark> {
  const place = [job.location_name, job.address].filter(Boolean).join(' ')
  const now: Record<string, string> = {
    날짜: fmtDateRange(job.start_date, job.end_date),
    시간: `${hhmm(job.start_time)}~${hhmm(job.end_time)}`,
    장소: place,
    집결: job.meeting_point ?? '',
    급여: wageText(job),
    복장: job.dress_code ?? '',
    준비물: job.supplies ?? '',
  }
  const md = kstDate(n.created_at).slice(5).split('-').map(Number).join('/')
  const out: Record<string, ChangeMark> = {}
  for (const c of parseChanges(n.body)) {
    if (!(c.label in now) || c.to.trim() !== (now[c.label].trim() || '없음')) continue
    const key = c.label === '집결' && !place ? '집결' : CHANGE_ROW[c.label]
    const label = key === '일정' ? c.label : c.label === '집결' && key === '장소' ? '모이는 곳' : ''
    const m = (out[key] ??= { fresh: !n.read_at, md, olds: [] })
    if (!m.olds.some((o) => o.label === label)) m.olds.push({ label, from: c.from })
  }
  return out
}

// ✏️ 정기 개선 2026-12-09 21:35: 일정 칸 아래 '하루 시간 띠' (새로 더함 · 예전엔 글자 '09:00 ~ 18:00'만)
//   · 0~24시 띠에 근무 시간을 파랑으로 · 밤 시간(22~06시)은 띠 바탕을 살짝 어둡게, 그 시간에 걸친 근무는 남색으로
//   · 밤 시간에 걸치면 아래에 '🌙 밤 시간(22~06시) n시간 포함' · 막대는 0.25초 늘어남 (움직임 줄이기면 바로) · 다음날 끝나는 근무는 두 토막
// ✏️ 정기 개선 2026-12-25 02:35: from·to 더함 — 행사가 오늘 열리면 띠 위에 '지금' 바늘(NowNeedle) (예전: function DayBar({ start, end }: { start: string; end: string }) · 띠 모양은 그대로)
function DayBar({ start, end, from, to }: { start: string; end: string; from?: string; to?: string }) {
  const min = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return (h || 0) * 60 + (m || 0)
  }
  const s = min(start)
  const e = min(end)
  const segs: [number, number][] = e > s ? [[s, e]] : ([[s, 1440], [0, e]] as [number, number][]).filter(([a, b]) => b > a)
  const nights: [number, number][] = [
    [0, 360],
    [1320, 1440],
  ]
  const nightSegs = segs.flatMap(([a, b]) => nights.map(([x, y]) => [Math.max(a, x), Math.min(b, y)] as [number, number]).filter(([p, q]) => q > p))
  const nightMin = nightSegs.reduce((t, [p, q]) => t + q - p, 0)
  const pct = (v: number) => `${(v / 1440) * 100}%`
  return (
    <span className="mt-2 block max-w-60" data-day-bar>
      {/* ✏️ 정기 개선 2026-12-25 02:35: 띠를 바깥 칸(relative)으로 한 번 감쌈 — 바늘이 띠 위아래로 조금 나와도 잘리지 않게 (예전: 바로 아래 띠만 · 띠 자체는 그대로) */}
      <span className="relative block">
      <span className="relative block h-2 overflow-hidden rounded-full bg-line/70" aria-hidden>
        {nights.map(([a, b]) => (
          <span key={a} className="absolute inset-y-0 bg-ink/10" style={{ left: pct(a), width: pct(b - a) }} />
        ))}
        {segs.map(([a, b]) => (
          <span
            key={`w${a}`}
            className="absolute inset-y-0 origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-brand-500 motion-reduce:animate-none"
            style={{ left: pct(a), width: pct(b - a) }}
            data-day-seg
          />
        ))}
        {nightSegs.map(([a, b]) => (
          <span
            key={`n${a}`}
            className="absolute inset-y-0 origin-left animate-[grow_0.25s_ease-out_both] bg-indigo-700 motion-reduce:animate-none"
            style={{ left: pct(a), width: pct(b - a) }}
            data-day-night-seg
          />
        ))}
      </span>
      {from && to && <NowNeedle from={from} to={to} />}
      </span>
      {/* ✏️ 정기 개선 2026-12-31 00:35: 시각 글자마다 data-day-tick 번호 + 0.2초 흐려짐 전환 더함 ('지금' 바늘과 겹치는 글자만 흐리게 — globals.css · 글자·줄 모양은 그대로) */}
      <span className="mt-0.5 flex justify-between text-[10px] leading-none text-mute tabular-nums" aria-hidden>
        {['0시', '6시', '12시', '18시', '24시'].map((t, i) => (
          <span key={t} className="transition-opacity duration-200 motion-reduce:transition-none" data-day-tick={i}>
            {t}
          </span>
        ))}
      </span>
      {nightMin > 0 && (
        <span className="mt-1 block text-xs font-semibold break-keep text-sub" data-day-night>
          🌙 밤 시간(22~06시) {minutesText(nightMin)} 포함
        </span>
      )}
    </span>
  )
}

export default async function JobPage(props: PageProps<'/jobs/[id]'>) {
  const { id } = await props.params
  const sp = await props.searchParams
  const [job, user] = await Promise.all([load(id), getUser()])
  if (!job || job.status === 'draft') notFound()

  // ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): '일 특징'마다 같은 특징의 다른 공고 수 — 홈 목록과 같은 기준 (근무자 공고 · 모집 중/마감 · 안 끝난 것 · 이 공고 빼고)
  //   공고 글은 안 넘기고 특징 수만 셈 · 못 읽으면 줄이 없음
  const traitKeysHere = job.audience === 'worker' ? splitTraits(job.conditions).traits.map((t) => t.key) : []
  const traitMoreP: Promise<Partial<Record<TraitKey, number>>> = traitKeysHere.length
    ? Promise.resolve(
        db().from('jobs').select('id, conditions').eq('audience', 'worker').in('status', ['open', 'closed']).gte('end_date', kstDate()).neq('id', job.id).limit(500),
      ).then(
        (r) => {
          const n: Partial<Record<TraitKey, number>> = {}
          for (const j of (r.data ?? []) as { conditions: JobCondition[] | null }[]) {
            const ks = traitKeysOf(j.conditions)
            for (const k of traitKeysHere) if (ks.has(k)) n[k] = (n[k] ?? 0) + 1
          }
          return n
        },
        () => ({}),
      )
    : Promise.resolve({})
  // ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 같은 행사의 다른 역할 공고 (같은 회사 · 모집 중/마감만 · 임시·취소 안 보임)
  const rolesP = siblingJobs(job).then((sibs) => eventRoles(job, sibs.filter((r) => ['open', 'closed'].includes(r.status))))
  // 날짜가 가까운 다른 모집 공고 3개 (공고 종류만 알면 되니 아래와 함께 읽음)
  const othersP = db()
    .from('jobs')
    .select(JOB_WITH_APP_STATUS)
    .eq('audience', job.audience)
    .eq('status', 'open')
    .gte('end_date', kstDate())
    .neq('id', job.id)
    .order('start_date')
    .limit(3)
    .then((r) => (must(r) as JobWithAppStatus[]).filter((j) => j.id !== job.id && j.status === 'open' && j.end_date >= kstDate()))
  // ✏️ 정기 개선 2026-12-14 07:35: 끝에 seatApps 추가 (여러 날 행사 날마다 남은 자리 · 예전: … jobNotes, lastMessage])
  const [counts, app, docs, mine, myDocs, company, me, coInfo, others, myAtt, jobNotes, lastMessage, seatApps] = await Promise.all([
    approvedCounts([job.id]),
    user
      ? db().from('applications').select('*').eq('job_id', job.id).eq('user_id', user.id).maybeSingle().then((r) => r.data as Application | null)
      : null,
    job.required_docs.length
      ? db()
          .from('doc_templates')
          .select('id, title, kind')
          .in('id', job.required_docs)
          .then((r) => (must(r) as { id: string; title: string; kind: string }[]).filter((d) => job.contract_method === 'app' || d.kind !== 'contract'))
      : [],
    // 내가 확정·지원한 다른 근무 (같은 날 같은 시간에 겹치는지 보려고)
    user
      ? db()
          .from('applications')
          // ✏️ 정기 개선 2026-12-07 14:35: 장소·회사 이름도 읽음 (같은 날 앞뒤로 이어지는 근무 안내에 씀 · 내 지원만)
          //   예전: .select('status, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, status, company_id)')
          .select('status, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times, status, company_id, location_name, address, company:companies(company_name))') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
          .eq('user_id', user.id)
          .in('status', ['approved', 'applied'])
          .neq('job_id', job.id)
          .then(
            (r) =>
              (r.data ?? []) as unknown as {
                status: string
                available_dates: string[] | null
                job:
                  | (Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'status' | 'company_id' | 'location_name' | 'address'> & {
                      company?: { company_name: string } | null
                    })
                  | null
              }[],
          )
      : [],
    // 이 공고의 내 서류 (서명 대기·서명함): 아직 서명 안 한 것은 진행 단계 표시 + '서류 서명하기' 버튼으로 첫 서류 바로 열기
    // (서명 대기만 읽던 것을 서명한 것까지 — 서류가 아직 안 왔는지(모집 마감 뒤에 옴) 가리려고)
    user
      ? db()
          .from('signed_docs')
          // ✏️ 정기 개선 2026-12-31 18:35: signed_at 더 읽음 — '서류' 줄에 '✓ 서명 끝 · M/D' (내 서류 · 이 공고만 · 예전: 'id, created_at, status')
          .select('id, created_at, status, signed_at')
          .eq('job_id', job.id)
          .eq('user_id', user.id)
          .in('status', ['pending', 'signed'])
          .limit(40)
          .then((r) => ((r.data ?? []) as { id: string; created_at: string; status: string; signed_at?: string | null }[]).sort((a, b) => a.created_at.localeCompare(b.created_at)))
      : ([] as { id: string; created_at: string; status: string; signed_at?: string | null }[]),
    // 공고를 낸 회사 (여러 회사가 함께 씀)
    getSettings(job.company_id),
    // 얼굴 사진 (없으면 지원 전에 올리게) · 급여 계좌가 있는지 (지원·확정 뒤 등록 안내)
    // ✏️ 정기 개선 2026-12-09 21:35: 내 생년월일(birth_date)도 읽음 — 만 18세 미만이면 지원 칸에 안내 · 예전: 'photo_at, bank_account_enc, rrn_masked'만
    user
      ? db()
          .from('users')
          .select('photo_at, bank_account_enc, rrn_masked, birth_date')
          .eq('id', user.id)
          .maybeSingle()
          .then((r) => r.data as { photo_at: string | null; bank_account_enc: string | null; rrn_masked: string | null; birth_date?: string | null } | null)
      : null,
    // 회사: 해피워크가 확인한 회사인지 + 이 공고 말고 지금 모집 중인 그 회사 공고 수 (그 회사 공고 모음으로)
    // (이 공고 하나뿐인데 '공고 1개 →'로 같은 공고만 다시 보이지 않게 — 정기 개선 2026-11-21 11:35)
    Promise.all([
      db().from('companies').select('verified').eq('id', job.company_id).maybeSingle(),
      db()
        .from('jobs')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', job.company_id)
        .eq('audience', 'worker')
        .eq('status', 'open')
        .neq('id', job.id)
        .gte('end_date', kstDate()),
      // 근무자 후기 평균 별점 (가입한 회원에게만)
      // 운영자가 '공고에 회사 후기 보이기'를 끄면 안 읽음 (별점·최근 후기 숨김)
      user ? featureOn('job_reviews').then((on) => (on ? companyReviews(job.company_id, 1).catch(() => null) : null)) : null,
      // 이 공고에 지원·확정된 동료 중 나에게 지원을 보여 주기로 한 사람만 (별명)
      user ? coworkersOnJob(user.id, job.id) : [],
    ]).then(([c, n, rv, pals]) => ({
      verified: (c.data as { verified?: boolean | null } | null)?.verified === true,
      open: n.count ?? 0,
      rating: rv && rv.count > 0 ? { avg: rv.avg, count: rv.count } : null,
      latest: rv?.recent[0] ?? null,
      pals,
    })),
    othersP,
    // 이 공고에서 내 출퇴근 기록 (확정된 근무: 지금 근무 중인지 · 이미 근무한 날이 있는지)
    user
      ? db()
          .from('attendance')
          .select('id, work_date, clock_in, clock_out, adj_in, adj_out, sched_start, sched_end')
          .eq('job_id', job.id)
          .eq('user_id', user.id)
          .limit(60)
          .then((r) => ((r.data ?? []) as MyAtt[]).sort((a, b) => a.work_date.localeCompare(b.work_date)))
      : ([] as MyAtt[]),
    // 담당자가 이 공고를 고쳐 보낸 마지막 '🔔 일정 변경' (그 알림을 누르면 이 화면으로 옴 → 무엇이 바뀌었는지 맨 위에)
    user
      ? db()
          .from('messages')
          .select('id, job_id, body, created_at, read_at')
          .eq('thread_user_id', user.id)
          .eq('job_id', job.id)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(30)
          .then((r) => {
            const rows = (r.data ?? []) as Notice[]
            const latest = (pick: (m: Notice) => boolean) => rows.filter(pick).reduce<Notice | null>((a, m) => (!a || m.created_at > a.created_at ? m : a), null)
            // 마지막 '🔔 일정 변경' · 결과가 늦어 받은 '🙏 지원 결과 안내'
            return { change: latest((m) => signalOf(m.body) === 'change'), wait: latest((m) => m.body.startsWith(WAIT_HEAD)) }
          })
      : { change: null, wait: null },
    // 내가 전에 지원할 때 쓴 마지막 한마디 (지원 칸에서 눌러 그대로 넣게 · 내 지원서만)
    user
      ? db()
          .from('applications')
          .select('message, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20)
          .then((r) => {
            const rows = ((r.data ?? []) as { message: string | null; created_at: string }[]).filter((a) => a.message?.trim())
            return rows.sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.message?.trim() ?? null
          })
      : null,
    // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 여러 날 행사 확정자의 근무 가능한 날 (날마다 남은 자리만 셈 · 사람 정보는 읽지 않음)
    job.start_date !== job.end_date
      ? db()
          .from('applications')
          .select('status, available_dates')
          .eq('job_id', job.id)
          .eq('status', 'approved')
          .then((r) => (r.data ?? []) as { status: string; available_dates: string[] | null }[])
      : null,
  ])
  const eventRoleJobs = await rolesP // ✏️ 사용자 요청 2026-12-22 (#187 · 새 줄)
  const traitMore = await traitMoreP // ✏️ 정기 개선 2026-12-25 20:35 (새 줄): 같은 특징의 다른 공고 수
  const lastChange = jobNotes.change
  // ✏️ 정기 개선 2026-12-10 18:35: 맨 위 '일정이 바뀌었어요' 알림과 같은 조건일 때만 아래 칸에 '바뀜' 표시 (새 줄 · 예전: 없음)
  const marks =
    lastChange && app && ['approved', 'applied'].includes(app.status) && job.status !== 'cancelled' && job.end_date >= kstDate() ? changeMarks(lastChange, job) : {}
  // ✏️ 사용자 요청 2026-12-22 (새로 추가): 공고 '일 특징' 칩 (추가 조건 안 '일 특징' 줄에서)
  const jobTraits = splitTraits(job.conditions).traits
  const otherCounts = countApps(others, 'approved')
  const approved = counts[job.id] ?? 0
  const pendingIds = myDocs.filter((d) => d.status === 'pending').map((d) => d.id)
  const unsignedHere = pendingIds.length > 0
  // ✏️ 정기 개선 2026-12-31 18:35 (새로 추가): 이 공고의 내 서류 상태 — '서류' 줄 아래 작은 글씨를 서명 전/서명 끝으로 (내 서류만 · 없으면 예전 '모집 마감 후 앱에서 전자서명' 그대로)
  const signedMine = myDocs.filter((d) => d.status === 'signed')
  // 가장 최근에 서명한 서류 (서명 시각 순 · 없으면 만든 순)
  const lastSigned = signedMine.reduce<(typeof signedMine)[number] | undefined>((b, d) => (!b || (d.signed_at ?? d.created_at) >= (b.signed_at ?? b.created_at) ? d : b), undefined)
  const lastSignedMd = lastSigned?.signed_at ? kstDate(lastSigned.signed_at).slice(5).split('-').map(Number).join('/') : ''
  // 확정됐지만 서명 서류가 아직 안 옴: 모집이 끝나면(마감·근무 전날) 보내 줌 (사용자 요청 2026-11-24 "모집완료 후 작성으로")
  // 서류가 아직 안 옴: 모집이 끝나면(마감·근무 전날 저녁) 보내 줌 · 보낼 때가 지났는데 아직 없으면(저녁 작업이 늦음) '곧 보내 드려요'
  // (예전처럼 '✓ 서명'으로 보이지 않게 · 근무 시작을 누르면 그때라도 서류를 만들고 먼저 서명하게 함)
  const docsWait = app?.status === 'approved' && docs.length > 0 && myDocs.length === 0
  const docsLater = docsWait && !docsDue(job)
  const docsAt = docsLater ? docsAutoAt(job) : null
  const est = estimateDay(job)
  const dates = dateList(job.start_date, job.end_date)
  const ended = job.end_date < kstDate()
  // 마지막 날 근무 시간까지 끝났으면 (오늘 끝난 근무) 더 지원받지 않음 — 끝난 근무에 지원하는 실수 막기
  const overToday = !ended && job.status === 'open' && workOver(job, job.end_date)
  const canApply = job.status === 'open' && !ended && !overToday
  // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 확정 인원은 다 찼지만 자리가 남은 날 (여러 날 행사 · 모집 중 · 지난 날·오늘 끝난 날 뺌)
  //   'n명 모집 · n명 확정'만 보고 다 찬 줄 알던 것 → 인원 줄에 '자리 남은 날' · 날짜 칩에 'n자리 / 다 참'
  const seats = seatApps && shows(job, 'headcount') ? daySeats({ ...job, applications: seatApps }, kstDate()) : null
  const seatOpen = openSeatDays(seats)
  // 하루짜리 근무가 이미 시작했으면 지원 칸에 한 줄 안내 (지원은 받음: 급히 사람을 구하는 경우)
  const startedToday = canApply && job.start_date === job.end_date && job.start_date === kstDate() && Date.now() >= kstAt(job.start_date, job.start_time).getTime()
  // 오늘 3시간 안에 시작하는 근무: 지원 칸에 '곧 시작' 한 줄 (늦지 않게 갈 수 있을 때만 지원하게 — 지각·노쇼 막기)
  const soonMin = canApply && job.start_date === kstDate() ? Math.ceil((dayStart(job, job.start_date).getTime() - Date.now()) / 60_000) : 0 // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 첫날 시간 (예전: kstAt(job.start_date, job.start_time))
  const startsSoon = soonMin > 0 && soonMin <= 180
  const path = `/jobs/${job.id}`
  // 전문가 의뢰는 전문가 화면(보라)·말투로, 지원도 가입 유형이 맞아야 (알바 공고는 알바, 전문가 의뢰는 전문가)
  const expert = job.audience === 'expert'
  // ✏️ 정기 개선 2026-12-01 17:36: 전문가가 지원 받는 중인 전문가 의뢰를 보면 — 의뢰 글에 내 전문 분야 말이 있으면 '내 분야 · 음향' 칩 (의뢰 홈 목록과 같은 기준 · 내 줄만 읽음 · 못 읽으면 없음)
  const myField =
    expert && canApply && user && user.role !== 'admin' && user.memberType === 'expert'
      ? specialtyMatch(
          await db()
            .from('users')
            .select('specialty')
            .eq('id', user.id)
            .maybeSingle()
            .then(
              (r) => (r.data as { specialty: string | null } | null)?.specialty ?? null,
              () => null,
            ),
          `${job.title} ${job.task ?? ''} ${job.event_name ?? ''}`,
        )
      : []
  // 얼굴 사진이 없는 근무자·전문가 (현장 담당자가 알아볼 수 있게 지원 전에 등록)
  const photoAt = me?.photo_at ?? null
  // 관리자 계정 (한 계정으로 두 역할): 맡은 회사 공고는 관리자 화면에서 · 다른 회사 공고는 근무자로 지원 (처음 한 번 근무자 정보)
  const ownJob = user?.role === 'admin' && (user.isSuper || (await adminCompanies(user.id, false)).some((c) => c.id === job.company_id))
  const asWorker = !!user && (user.role === 'worker' || !ownJob)
  // ✏️ 정기 개선 2026-12-31 19:35 (새로 추가): 모집이 끝났거나 취소된 아르바이트 공고에 '다음 갈 곳' 칸을 보일지 (아래 #apply 안 칸 · 위 '마감'/'행사 취소' 배지가 같이 씀)
  //   근무자·비회원만 · 내 지원이 없을 때만 (취소한 지원은 없는 것과 같음) · 오늘 끝난 공고는 원래 '오늘 근무가 끝났어요' 칸이 맡음
  const closedNote = !expert && !ownJob && !canApply && !overToday && (!user || user.role === 'worker') && (!app || app.status === 'cancelled')
  // ✏️ 정기 개선 2026-12-31 15:35 (새로 추가): 담당자에게 보내는 문자 첫 줄 (로그인한 근무자만 · 관리자·손님은 예전 그대로 글 없음)
  const mySms = user && user.role !== 'admin' ? `${smsHead(company?.company_name, job.title)} ${user.name}입니다. ` : undefined
  const needPhoto = !!user && asWorker && user.memberType !== 'vendor' && !photoAt
  const needIdentity = !!user && user.role === 'admin' && !ownJob && !me?.rrn_masked
  // 오늘 근무가 곧 시작하거나 이미 시작했을 때 지원 칸에 안내 · 아래 바에 짧은 한 줄 (비회원도 가입 전에 보게 — 정기 개선 2026-11-24 17:35)
  const timing: { kind: 'soon' | 'started'; bar: string } | null = startsSoon
    ? { kind: 'soon', bar: `${minutesText(soonMin)} 뒤 시작` }
    : startedToday
      ? { kind: 'started', bar: `${hhmm(jobDay(job, job.start_date).start_time)}~${hhmm(jobDay(job, job.start_date).end_time)} 진행 중` } // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: hhmm(job.start_time)~hhmm(job.end_time))
      : null
  const timingNote = (
    <>
      {startsSoon && (
        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" data-soon-note>
          <b className="block font-semibold">
            {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 첫날 시간 (예전: hhmm(job.start_time)) */}
            {hhmm(jobDay(job, job.start_date).start_time)} 시작 · {minutesText(soonMin)} 뒤예요
          </b>
          <span className="block">늦지 않게 갈 수 있을 때 지원해 주세요</span>
        </p>
      )}
      {startedToday && (
        <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" data-started-note>
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 첫날 시간 (예전: hhmm(job.start_time)) */}
          {hhmm(jobDay(job, job.start_date).start_time)}에 이미 시작한 {expert ? '일정이에요' : '근무예요'}. 지원하면 담당자가 확인한 뒤 알려 드려요.
        </p>
      )}
    </>
  )
  const wrongType = !!user && asWorker && !canApplyTo(user.memberType, job.audience)
  // 전에 확정돼 일한 회사 (이 공고 말고 다른 공고 · 근무가 시작됨 · 취소 공고는 빼고) — 회사 이름 옆·아래 다른 공고 카드에 '✓ 일했던 곳'
  const workedMine = mine.filter((m) => m.status === 'approved' && m.job && m.job.status !== 'cancelled' && m.job.start_date <= kstDate())
  const workedCos = new Set(workedMine.map((m) => m.job!.company_id))
  // 아래 다른 공고 카드: 그 공고 말고 그 회사의 다른 공고에서 일했을 때만 (카드 자기 공고 하나로는 표시 없음)
  const workedElsewhere = (j: Pick<Job, 'id' | 'company_id'>) => workedMine.some((m) => m.job!.company_id === j.company_id && m.job!.id !== j.id)
  // 처음 지원하는 회사 (여러 회사가 함께 쓰는 앱): 지원하면 그 회사 담당자가 내 정보(연락처·계좌·사진)를 보게 됨 → 지원 버튼 위에 한 줄
  // '내 정보를 보는 회사'(내 정보 화면)와 같은 기준 · 못 읽으면 안내 안 함
  const firstHere = !!user && asWorker && !app && canApply && !wrongType ? !(await workerInCompany(job.company_id, user.id).catch(() => true)) : false
  // ✏️ 정기 개선 2027-01-01 02:35 (새로 추가): 전에 이 회사에서 일한 근무자가 다시 지원할 때 — 이 회사 담당자에게 보이는 내 레벨·성실 점수 (지원자 탭 배지와 같은 계산)
  //   알바 공고 · 근무자 가입 · 지원 칸이 보일 때만 (처음 지원하는 회사는 위 '처음 지원해요' 줄이 맡음) · 이 회사 기록만 (companyLevels가 company_id로 거름)
  //   내 줄만 읽고 화면에는 레벨·점수 숫자만 보냄 (연락처·주소 값은 보내지 않음) · 못 읽거나 이 회사 근무가 없으면 안 보임
  const myCoLevel =
    !!user && asWorker && user.memberType === 'worker' && !expert && !ownJob && canApply && !wrongType && !firstHere && (!app || app.status === 'cancelled')
      ? await db()
          .from('users')
          .select('photo_at, bank_account_enc, emergency_phone, address, careers')
          .eq('id', user.id)
          .maybeSingle()
          .then(
            async (r) => {
              const u = r.data as Omit<LevelUser, 'id'> | null
              if (!u) return null
              const x = (await companyLevels(job.company_id, [{ ...u, id: user.id }]).catch(() => null))?.get(user.id)
              return x && (x.counts.shift > 0 || x.score) ? x : null
            },
            () => null,
          )
      : null
  // ✏️ 정기 개선 2026-12-09 21:35: 만 18세 미만 근무자가 지원하려 하면 지원 버튼 위에 한 줄 (지원은 막지 않음 · 내 생년월일만 봄)
  //   · 관리자 확정 화면과 같은 기준: 밤 근무(22~06시)가 있거나 하루 7시간 넘으면 빨강 + 제한 칩 · 아니면 주황 '친권자 동의서' 안내
  //   · 만 15세 미만은 '취직인허증'도 · 근무 첫날 나이로 셈
  const minorAge = !!user && asWorker && canApply && !wrongType && me?.birth_date ? ageOn(me.birth_date, job.start_date) : null
  const minor =
    minorAge !== null && minorAge >= 0 && minorAge < 18
      ? { age: minorAge, limits: [est.nightMin > 0 && '밤 10시~아침 6시 근무', est.paidMin > 420 && '하루 7시간 넘게'].filter((x): x is string => !!x) }
      : null
  // 확정을 기다리던 중에 행사가 끝남(마지막 날 근무 시간까지 지남): '확정되면 알려 드릴게요' 대신 결과를 바로
  // (끝난 행사를 계속 기다리거나 '확정됐나요?' 문의하지 않게 · 관리자가 미선발 알림을 안 보냈어도)
  const lapsed = app?.status === 'applied' && job.status !== 'cancelled' && (ended || workOver(job, job.end_date))
  const activeApp = !!app && (app.status === 'applied' || app.status === 'approved') && !ended && !lapsed
  // 지원하고 기다리는 중이면: 이 회사가 보통 얼마 만에 답하는지 (회사마다 달라서 · 기록이 적으면 안 보임)
  // 확정 근무를 24시간 안에(또는 이미 시작한 날) 취소하려 하면: 남은 시간 + 담당자 전화 (취소 칸 위에)
  // 현장 담당 번호가 없을 때 대신 보여 줄 회사 문의 번호 (로그인한 회원에게만 · 번호를 모아 가지 못하게)
  const coPhone = user && !job.manager_phone ? company.contact_phone || company.company_phone || null : null
  // ✏️ 정기 개선 2026-12-04 07:36: 담당자 이름 칸 앞의 '담당'·'담당자'·'현장 담당'만 뺀 이름 (내 근무 오늘 카드와 같은 규칙 · '담당'만 적었으면 빈 이름)
  const mgrName = (job.manager_name ?? '').trim().replace(/^(현장\s*)?담당(자)?(\s+|$)/, '').trim()
  const nextDay = app?.status === 'approved' ? (app.available_dates ?? dates).filter((d) => d >= kstDate()).sort()[0] : undefined
  const untilMin = nextDay ? Math.round((dayStart(job, nextDay).getTime() - Date.now()) / 60_000) : null // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: kstAt(nextDay, job.start_time))
  const soonCancel =
    untilMin != null && untilMin <= 24 * 60
      ? {
          left: untilMin > 0 ? `시작까지 ${minutesText(untilMin)} 남았어요` : '오늘 이미 시작한 근무예요',
          phone: job.manager_phone || company.contact_phone || company.company_phone || null,
        }
      : null
  // 지원하고 확정을 기다리는데 근무가 하루 안에 시작(또는 이미 시작): 바로 담당자에게 확정 여부를 물을 수 있게 (내 근무 '확정 대기' 칸과 같은 줄)
  const confirmSoon = (() => {
    if (app?.status !== 'applied' || ended || job.status === 'cancelled' || workOver(job, job.end_date)) return null
    const day = (app.available_dates ?? dates).filter((d) => d >= kstDate()).sort()[0] ?? kstDate()
    const startMs = dayStart(job, day).getTime() // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: kstAt(day, job.start_time))
    if (startMs > Date.now() + 24 * 3600_000) return null
    return startMs <= Date.now() ? ('started' as const) : ('soon' as const)
  })()
  // 확정된 근무에서 내 기록: 지금 근무 중(종료 전 · 시작한 지 18시간 안) · 마지막으로 근무한 날
  const myWork = app?.status === 'approved' ? myAtt : []
  const liveAtt = myWork.find((a) => !a.clock_out && Date.now() - new Date(a.clock_in).getTime() < 18 * 3600_000) ?? null
  const lastAtt = myWork.filter((a) => a !== liveAtt).at(-1) ?? null
  const worked = myWork.length > 0
  // ✏️ 정기 개선 2026-12-12 08:35: 내 남은 근무일 (오늘 포함 · 고른 날이 있으면 그 날만) — 취소 칸 '남은 근무 n일이 모두 취소돼요'·'근무일 빼기' 길에 씀 (새로 추가)
  const myLive = app ? (app.available_dates ?? dates).filter((d) => d >= kstDate()).sort() : []
  // ✏️ 정기 개선 2026-12-12 08:35: '못 가요'로 온 날 (?skip=날짜 · 내 남은 근무일일 때만) → '근무일 빼기' 칸을 열고 그날 체크를 풀어 둠 (새로 추가)
  const skipDay =
    typeof sp.skip === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.skip) && dates.length > 1 && myLive.length > 1 && myLive.includes(sp.skip) ? sp.skip : undefined
  // ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 지원하고 확정을 기다리는 여러 날 근무 — 날마다 남은 자리(위 seats · 인원 공개 공고 · 숫자만)를 '근무 가능한 날 바꾸기'에도
  //   myFull: 내가 고른 남은 날 중 확정 인원이 다 찬 날 → 칸 제목에 'M/D 다 참' · 칸 안 날짜 칩에 'n자리 / 다 참' · '자리 남은 날만'
  const waitSeats = app?.status === 'applied' && dates.length > 1 && !ended && !lapsed ? seats : null
  const myFull = waitSeats ? myLive.filter((d) => waitSeats[d] === 0) : []
  // ✏️ 오늘 할 출퇴근이 없음: 오늘 근무를 이미 마침 · 오늘이 내 근무일이 아님 · 기록 없이 오늘 근무 시간이 지남
  //   → 아래 버튼을 '오늘 출퇴근하러 가기' 대신 '내 근무 보기'로 (정기 개선 2026-11-26 23:35)
  const noClockToday =
    myWork.some((a) => a.work_date === kstDate() && !!a.clock_out) ||
    (!!app?.available_dates?.length && !app.available_dates.includes(kstDate())) ||
    (!liveAtt && workOver(job, kstDate()))
  // 근무 중인데 그날 종료 시각(근무시간 변경에 동의했으면 그 시간)이 지남: '지금 근무 중'이 아니라 '종료 HH:MM · n 지났어요' (내 근무 카드와 같은 말) — 정기 개선 2026-11-23 22:35
  const overEnd = liveAtt ? scheduledEnd(shiftOf(job, liveAtt), liveAtt.work_date) : null
  const overMin = overEnd ? Math.floor((Date.now() - overEnd.getTime()) / 60_000) : -1
  const lastOut = lastAtt ? (lastAtt.adj_out ?? lastAtt.clock_out) : null
  const replyMin = app?.status === 'applied' && !lapsed && job.status !== 'cancelled' ? await replyMinutes(job.company_id).catch(() => null) : null
  // ✏️ 정기 개선 2026-12-30 22:35 — 새로 추가: 지원하기 전에도 '지원하면 보통 n시간 안에 알려 줘요' (지원 칸이 보이는 근무자만 · 위 replyMin과 같은 replyMinutes 숫자 하나 · 그 회사 기록만)
  //   첫 근무일(아직 안 지난 날 중 첫날) 시작까지 남은 시간이 보통 답 시간보다 짧으면 주황 줄 + '문의하기 ›' (기다리다 늦지 않게) · 지원은 막지 않음
  const replyPre =
    !!user && asWorker && canApply && !ownJob && !wrongType && !needIdentity && (!app || app.status === 'cancelled') ? await replyMinutes(job.company_id).catch(() => null) : null
  const preFirstDay = replyPre != null ? dates.filter((d) => d >= kstDate()).sort()[0] : undefined
  const preUntilMin = preFirstDay ? Math.round((dayStart(job, preFirstDay).getTime() - Date.now()) / 60_000) : null
  const replyUrgent = replyPre != null && preUntilMin != null && preUntilMin > 0 && preUntilMin < replyPre
  // 아직 지원 전이면 겹치는 근무를 미리 알려 줌 (지원은 막지 않음: 여러 날 행사는 날짜를 골라 지원할 수 있어서)
  const clashes =
    canApply && (!app || app.status === 'cancelled')
      ? mine
          .filter((m) => m.job && m.job.end_date >= kstDate() && m.job.status !== 'cancelled')
          .map((m) => ({ m, at: overlapDay(job, { ...m.job!, dates: m.available_dates }) }))
          .filter((x): x is { m: (typeof mine)[number]; at: string } => !!x.at)
      : []
  // ✏️ 정기 개선 2026-12-07 14:35: 시간은 안 겹치지만 같은 날 앞뒤로 3시간 안에 붙은 내 다른 근무 (확정·지원) — 여러 회사 일을 이어 할 때 이동 시간을 보라고
  //   지원 전에만 (겹침 안내와 같은 때) · 지난 날은 빼고 · 사이가 짧은 것부터 3개 · 안내만 (지원은 그대로)
  const NEAR_MIN = 180
  const nearby =
    canApply && (!app || app.status === 'cancelled')
      ? mine
          .filter((m) => m.job && m.job.end_date >= kstDate() && m.job.status !== 'cancelled')
          .map((m) => ({ m, n: nearGap(job, { ...m.job!, dates: m.available_dates }, NEAR_MIN, Date.now()) }))
          .filter((x): x is { m: (typeof mine)[number]; n: NonNullable<ReturnType<typeof nearGap>> } => !!x.n)
          .sort((a, b) => a.n.gap - b.n.gap || a.n.at.localeCompare(b.n.at))
          .slice(0, 3)
      : []
  /** 같은 장소인지 (주소가 같거나, 주소가 없으면 장소 이름이 같으면) */
  const samePlace = (o: { location_name: string | null; address: string | null }) =>
    o.address?.trim() && job.address?.trim() ? o.address.trim() === job.address.trim() : !!o.location_name?.trim() && o.location_name.trim() === job.location_name?.trim()
  // 여러 날 지원 칩: 그날 시간이 겹치는 다른 근무 (확정이 있으면 'approved' → 처음부터 빼 둠 · 지원만 했으면 'applied' → 점만)
  const busyOn = (d: string): 'approved' | 'applied' | undefined => {
    let hit: 'applied' | undefined
    for (const { m } of clashes) {
      if (!overlapDay({ ...job, dates: [d] }, { ...m.job!, dates: m.available_dates })) continue
      if (m.status === 'approved') return 'approved'
      hit = 'applied'
    }
    return hit
  }
  // ✏️ 정기 개선 2026-12-07 23:35: 하루짜리 공고를 지원하려는데 시간이 겹치는 내 근무가 있으면 지원 버튼 바로 위에도 한 줄 (위 안내를 지나쳐 내려와도 누르기 직전에 보이게)
  //   확정된 근무가 먼저 · 없으면 지원한 근무 · 여러 날 공고는 날짜 칩이 이미 겹치는 날을 빼 둬서 그대로 · 지원은 막지 않음 (두 번 누르는 확인 말만 바뀜)
  const applyClash = dates.length <= 1 ? (clashes.find((c) => c.m.status === 'approved') ?? clashes[0] ?? null) : null
  const applyClashWin = applyClash ? overlapWin(job, { ...applyClash.m.job!, dates: applyClash.m.available_dates }) : null

  // 급여 자세히 (돈 칸 안에 접어 둠)
  const payMore = (
    [
      shows(job, 'break') && ['휴게', breakDescription(job)],
      // 시급 공고가 분 단위로 다 쳐 주지 않으면 미리 알려 줌 (지원 전에 알 수 있게)
      job.pay_type === 'hourly' && job.round_unit > 1 && ['계산', `${job.round_unit}분 단위 (${job.round_unit}분 미만은 빼요)`],
      job.allowance > 0 && ['수당', `${job.allowance_label || '수당'} 1일 ${won(job.allowance)}`],
      job.premium_enabled && shows(job, 'premium') && ['가산', '8시간 초과·야간(22~06시) 근무 50% 가산'],
      shows(job, 'tax') && ['공제', `${TAX_LABEL[job.tax_type]}${job.tax_type === 'daily' && job.employment_insurance ? ' · 고용보험 0.9%' : ''}`],
      job.pay_day && shows(job, 'pay_day') && ['지급일', job.pay_day],
    ] as (false | null | undefined | '' | [string, string])[]
  ).filter((x): x is [string, string] => !!x)
  // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가): 로그인한 근무자가 '급여 자세히'를 펴면 지급일 아래에 '보통 근무 3일 뒤 입금 · 지난 기록' 한 줄
  //   이 회사 최근 120일 지급 기록의 중간값 (3번 넘게 있을 때만 · 숫자 하나) · 접힌 칸 안이라 처음 보이는 높이·요약 글은 그대로 · 의뢰(전문가)·취소 공고는 없음
  const payTypical = user && !expert && job.status !== 'cancelled' && payMore.length > 0 ? await payDays(job.company_id).catch(() => null) : null

  return (
    <div data-mode={expert ? 'pro' : undefined}>
      {expert && <ProMode />}
      <Flash m={sp.m} />
      {/* 공고 링크로 가입한 직후: 가입이 끝났고 아직 지원은 안 됐다고 분명히 (지원 버튼을 가입 마지막 단계로 착각하지 않게) */}
      {sp.joined === '1' && user && (!app || app.status === 'cancelled') && (
        <div className="mb-3 animate-pop rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200/70">
          <p className="font-bold text-emerald-800">🎉 가입이 끝났어요</p>
          <p className="mt-1 text-sm text-emerald-900">
            아직 이 {expert ? '의뢰' : '공고'}에 <b>지원하지 않았어요.</b> 내용을 보고 함께하고 싶을 때만 아래 지원 버튼을 눌러 주세요.
          </p>
        </div>
      )}
      {job.status === 'cancelled' && (
        <div className="mb-3 animate-pop rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200/70">
          <p className="font-bold text-rose-700">❌ 취소된 행사예요</p>
          <p className="mt-1 text-sm text-rose-900">
            {app ? '지원·확정은 모두 취소됐어요. 사유는 문의함에서 볼 수 있어요.' : '이 행사는 열리지 않아요. 다른 모집 공고를 확인해 주세요.'}
          </p>
          <Link href={app ? `/me/chat?co=${job.company_id}` : '/'} className="btn-gray btn-sm mt-3">
            {app ? '문의함 보기' : '모집 중인 알바 보기'}
          </Link>
        </div>
      )}
      {/* 확정·지원한 공고를 담당자가 고쳤으면 맨 위에 무엇이 어떻게 바뀌었는지 (알림을 누르고 와도 어디가 바뀐 건지 찾지 않게) · 그 자리에서 '확인했어요' */}
      {lastChange && app && ['approved', 'applied'].includes(app.status) && job.status !== 'cancelled' && job.end_date >= kstDate() && (
        <div className="mb-3 animate-pop rounded-2xl bg-amber-50 text-sm ring-1 ring-amber-200" data-change-note={lastChange.read_at ? 'read' : 'new'} data-job-change>
          <Link href={`/me/chat?co=${job.company_id}`} className="block rounded-2xl px-4 py-3 transition active:scale-[0.98]">
            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
              🔔 {fmtDate(kstDate(lastChange.created_at))}에 일정이 바뀌었어요
              <AckMark n={lastChange} />
            </span>
            <ChangeRows body={lastChange.body} fallback="아래 공고 내용을 다시 확인해 주세요" />
          </Link>
          <AckButton n={lastChange} />
        </div>
      )}
      <div className="card">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {expert && <span className="badge bg-ink text-white">🎛️ 전문가 의뢰</span>}
          {/* ✏️ 정기 개선 2026-12-01 17:36: 내 분야 칩 (의뢰 홈 카드와 같은 모양 · 0.25초 톡 · 움직임 줄이기면 없음) */}
          {myField.length > 0 && (
            <span className="badge animate-pop bg-brand-600 text-white [animation-duration:250ms] motion-reduce:animate-none" data-job-myfield>
              내 분야 · {myField.join(', ')}
            </span>
          )}
          {canApply ? (
            <span className="badge bg-brand-50 text-brand-700">{expert ? '지원 받는 중' : '모집중'}</span>
          ) : liveAtt ? (
            // 예정 종료가 지났어도 지금 일하는 중이면 '종료'·'마감' 대신 '근무 중' (아래 '지금 근무 중'과 같은 말)
            <span className="badge flex items-center gap-1 bg-emerald-50 text-emerald-700" data-live-badge>
              <span className="relative flex size-1.5" aria-hidden>
                <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              {expert ? '작업 중' : '근무 중'}
            </span>
          ) : overToday ? (
            <span className="badge bg-gray-100 text-mute" data-over-today>
              오늘 {expert ? '일정' : '근무'} 종료
            </span>
          ) : job.status === 'cancelled' ? (
            // ✏️ 정기 개선 2026-12-31 19:35: 아래 '다음 갈 곳' 칸이 있으면 배지를 누르면 그 칸으로 (내 지원 배지와 같은 #apply · 도착하면 테두리 한 번)
            //   글자는 그대로 '행사 취소' · '↓'는 ::before를 맨 뒤 순서로만 (읽어 주기·글자 비교 그대로 · ::after는 tap 누름 범위가 씀) · 누르면 0.15초 살짝 작아짐 (움직임 줄이기면 없음)
            //   예전: <span className="badge bg-rose-50 text-rose-600">행사 취소</span> (칸이 없을 때는 지금도 이대로)
            closedNote ? (
              <a href="#apply" className="badge tap gap-0.5 bg-rose-50 text-rose-600 transition before:order-last before:content-['↓'] active:scale-95 motion-reduce:transition-none" data-closed-badge aria-label="행사 취소 · 다음 갈 곳 보기">
                행사 취소
              </a>
            ) : (
              <span className="badge bg-rose-50 text-rose-600">행사 취소</span>
            )
          ) : closedNote ? (
            // ✏️ 정기 개선 2026-12-31 19:35: '마감'도 같은 방식 (누르면 아래 '다음 갈 곳' 칸으로 · 글자는 그대로 · '↓'는 ::before 맨 뒤 순서)
            //   예전: <span className="badge bg-gray-100 text-mute">마감</span> (칸이 없을 때는 지금도 이대로)
            <a href="#apply" className="badge tap gap-0.5 bg-gray-100 text-mute transition before:order-last before:content-['↓'] active:scale-95 motion-reduce:transition-none" data-closed-badge aria-label="마감 · 다음 갈 곳 보기">
              마감
            </a>
          ) : (
            <span className="badge bg-gray-100 text-mute">마감</span>
          )}
          {/* 행사가 끝났는데 확정되지 않은 지원은 '지원완료' 대신 '미확정' (아래 결과 칸 · 내 근무 화면과 같은 말 — 정기 개선 2026-11-21 20:35) */}
          {/* 내 지원 상태 배지를 누르면 맨 아래 '내 지원' 칸으로 (긴 공고를 내리지 않아도 · 도착하면 테두리가 짧게 한 번) — 정기 개선 2026-11-25 06:35 */}
          {app && lapsed ? (
            <a href="#apply" className="badge tap bg-bg text-mute transition active:scale-95" data-app-badge="lapsed" aria-label="내 지원 상태 보기">
              미확정
            </a>
          ) : (
            app &&
            APP_STATUS[app.status] && (
              <a href="#apply" className={`badge tap transition active:scale-95 ${APP_STATUS[app.status].cls}`} data-app-badge={app.status} aria-label="내 지원 상태 보기">
                {APP_STATUS[app.status].label} ↓
              </a>
            )
          )}
          {job.event_name && <span className="text-xs font-semibold text-mute">{job.event_name}</span>}
        </div>
        {/* ✏️ 정기 개선 2026-12-30 15:35: 제목 오른쪽에 '관심 공고 ♥' 버튼 (이 휴대폰에만 담음 · 홈에서 모아 봄 · 의뢰·끝난 공고·취소된 공고는 버튼 없음)
            제목은 그대로 · 버튼이 있을 때만 제목과 한 줄로 묶음 (min-w-0 flex-1 · 긴 제목은 버튼 왼쪽에서 줄바꿈)
            예전: <h1 className="text-[22px] leading-snug font-extrabold">{job.title}</h1> */}
        {!expert && job.status !== 'cancelled' && job.end_date >= kstDate() ? (
          <div className="flex items-start gap-2" data-job-title-row>
            <h1 className="min-w-0 flex-1 text-[22px] leading-snug font-extrabold">{job.title}</h1>
            <SaveJobButton id={job.id} title={job.title} start={job.start_date} end={job.end_date} companyId={job.company_id} />
          </div>
        ) : (
          <h1 className="text-[22px] leading-snug font-extrabold">{job.title}</h1>
        )}
        {/* ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 이 행사 역할 고르기 (역할이 2개 이상일 때만 · 다른 역할을 누르면 그 공고로) */}
        <RolePicker job={job} roles={eventRoleJobs} />
        {/* ✏️ 정기 개선 2026-12-09 02:35: 회사 줄 '🏢 주식회사 테스트' → 첫 글자 표시 + 부르는 이름 (공고 목록 카드와 같게 · 법인 표시는 1px 안쪽 · 길게 누르면 전체 이름)
            첫 글자 표시는 화면이 열릴 때 0.25초 톡 (움직임 줄이기 설정이면 안 움직임)
            예전: <p className="mt-1 text-sm font-semibold text-sub">🏢 {company.company_name}</p> */}
        {expert ? (
          <p className="mt-1 flex min-w-0 text-sm font-semibold text-sub">
            <CompanyLabel name={company.company_name} markClass="size-5 rounded-md text-[11px] animate-pop [animation-duration:250ms] motion-reduce:animate-none" />
          </p>
        ) : (
          // 회사 이름을 누르면 그 회사 공고만 모아 보기
          // ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap-row — 글자 크게 보기에서 '🏢 주식회사 …'처럼 회사 이름이 칩에 밀려 잘리면 칩이 아랫줄로 (보통 글자는 그대로)
          <Link href={`/?co=${job.company_id}`} className="tap mt-1 flex items-center gap-1.5 text-sm font-semibold text-sub" data-company-line data-lg-wrap-row>
            {/* ✏️ 정기 개선 2026-12-09 02:35: 예전: <span className="min-w-0 truncate">🏢 {company.company_name}</span> */}
            <CompanyLabel name={company.company_name} markClass="size-5 rounded-md text-[11px] animate-pop [animation-duration:250ms] motion-reduce:animate-none" />
            {/* 전에 일한 회사면 '✓ 일했던 곳' (확인된 회사 표시 자리에 · 홈 카드·'일했던 회사' 거르기와 같은 기준) */}
            {workedCos.has(job.company_id) ? (
              <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700" data-job-worked>
                ✓ 일했던 곳
              </span>
            ) : (
              coInfo.verified && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">✓ 확인된 회사</span>
            )}
            {coInfo.open > 0 && (
              <span className="ml-auto shrink-0 text-xs text-brand-600" data-company-more>
                다른 공고 {coInfo.open}개 →
              </span>
            )}
          </Link>
        )}
        {/* 근무자 후기 별점: 누르면 그 회사 후기 모두 */}
        {!expert && coInfo.rating && (
          <Link href={`/community/company/${job.company_id}`} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-amber-600" data-company-rating-badge>
            <span aria-hidden>★</span>
            <span className="tabular-nums">{coInfo.rating.avg.toFixed(1)}</span>
            <span className="font-normal text-mute">· 근무자 후기 {coInfo.rating.count}개 →</span>
          </Link>
        )}
        {/* 가장 최근 후기 한 줄 미리보기 (일한 근무자가 별명으로 남긴 것) */}
        {!expert && coInfo.latest && (
          <Link href={`/community/company/${job.company_id}`} className="mt-1.5 block rounded-xl bg-amber-50/70 px-3 py-2 text-sm transition active:scale-[0.99]" data-review-preview>
            <span className="line-clamp-2 text-ink">
              <b className="text-amber-500">{'★'.repeat(coInfo.latest.rating)}</b> &ldquo;{coInfo.latest.body}&rdquo;
            </span>
            <span className="block text-xs text-mute">
              {coInfo.latest.nick} · {ago(coInfo.latest.created_at)}
            </span>
          </Link>
        )}
        {/* 함께 일했던 동료도 지원했으면 (그 사람이 나에게 보여 주기로 한 경우만) */}
        {coInfo.pals.length > 0 && (
          <p className="mt-2 flex animate-pop items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700" data-coworkers-on-job>
            <span aria-hidden>🤝</span>
            <span className="min-w-0 truncate">
              동료 {coInfo.pals.length}명도 지원했어요 · {coInfo.pals.slice(0, 3).join(', ')}
              {coInfo.pals.length > 3 && ` 외 ${coInfo.pals.length - 3}명`}
            </span>
          </p>
        )}
        <div data-wage-box className="mt-4 animate-pop rounded-[20px] bg-brand-50 p-4 [animation-delay:120ms]">
          {/* ✏️ 정기 개선 2026-12-10 18:35: 일정 변경 알림에서 급여가 바뀌었으면 상자 맨 위에 '급여 바뀜 · 예전 ~~…~~' (새 줄 · 예전: 없음) */}
          {marks['급여'] && (
            <p className="mb-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5" data-changed-row={marks['급여'].fresh ? 'new' : 'read'} data-changed-wage>
              <ChangedTag mark={marks['급여']} what="급여" inline />
              {marks['급여'].fresh && <OldLine olds={marks['급여'].olds} className="inline" />}
            </p>
          )}
          {shows(job, 'estimate') ? (
            <>
              <p className="text-sm text-sub">
                {wageBadge(job)}
                {expert && ' · 용역 대금'}
              </p>
              {/* 처음 열면 0에서 금액까지 빠르게 올라감 ('움직임 줄이기' 설정이면 바로) */}
              <p className="mt-0.5 text-2xl font-extrabold" data-day-est>
                하루 약 <LiveNumber value={est.gross} countUp />원
              </p>
              <p className="mt-1 text-xs text-mute">
                {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 '기본' 붙임 (예전: {scheduleText(job)} 기준) */}
                <span className="whitespace-nowrap">{hasDayTimes(job) ? '기본 ' : ''}{scheduleText(job)} 기준</span> · <span className="whitespace-nowrap">휴게 {est.breakMin}분 제외</span>{' '}
                <span className="whitespace-nowrap">{minutesText(est.paidMin)} · 세전</span>
                {expert && (
                  <>
                    {' '}
                    · <span className="whitespace-nowrap">사업소득 3.3% 떼고 약 {won(Math.round(est.gross * 0.967))}</span>
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="text-2xl font-extrabold">{wageBadge(job)}</p>
          )}
          {/* 급여 자세히: 휴게·수당·가산·공제·지급일은 접어 둠 (한눈에 보는 칸은 짧게) */}
          {payMore.length > 0 && (
            <details className="group mt-2 border-t border-brand-100/70 pt-2" data-pay-more>
              <summary className="tap flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
                {/* 펼침 표시는 앞의 화살표 하나만 (뒤에 ⌄까지 있어 두 개였음) */}
                {payMore.map(([k]) => k).join(' · ')} 자세히
              </summary>
              <dl className="mt-2 space-y-1 text-[13px] leading-snug">
                {payMore.map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <dt className="w-12 shrink-0 font-semibold text-mute">{k}</dt>
                    <dd className="min-w-0 flex-1 text-sub">{v}</dd>
                  </div>
                ))}
                {/* ✏️ 정기 개선 2026-12-27 17:35 (새로 추가): 지난 지급 기록 — 약속(지급일)과 구분되게 흐린 글씨 + '지난 기록' */}
                {payTypical != null && (
                  <div className="flex gap-2" data-pay-typical={payTypical}>
                    <dt className="w-12 shrink-0 font-semibold text-mute">보통</dt>
                    <dd className="min-w-0 flex-1 text-mute">
                      <span className="whitespace-nowrap font-semibold text-sub">{payDaysText(payTypical)}</span> <span className="whitespace-nowrap">· 이 회사 지난 기록</span>
                    </dd>
                  </div>
                )}
              </dl>
            </details>
          )}
        </div>
        {/* ✏️ 정기 개선 2026-12-10 18:35: 일정·장소·집결·복장·준비물 Row에 mark={marks[…]} 더함 — 일정 변경 알림에서 바뀐 칸에 '바뀜' (예전: mark 없음) */}
        <dl className="mt-3 divide-y divide-line">
          <Row k="일정" mark={marks['일정']}>
            {fmtDateRange(job.start_date, job.end_date)}
            {/* ✏️ 정기 개선 2026-12-31 13:35 (새로 추가): 남은 근무 기간에 공휴일이 있으면 날짜 옆 '🎌 신정' 작은 빨간 칩 (이름만 · 줄 글자는 그대로) */}
            <HolidayMark from={job.start_date} to={job.end_date} className="ml-1.5" />
            {'\n'}
            {scheduleText(job)}
            {/* ✏️ 정기 개선 2026-12-09 21:35: 하루 시간 띠 (위 DayBar) */}
            {/* ✏️ 정기 개선 2026-12-25 02:35: from·to 더함 (오늘 열리는 행사면 '지금' 바늘 · 예전: <DayBar start={job.start_time} end={job.end_time} />) */}
            <DayBar start={job.start_time} end={job.end_time} from={job.start_date} to={job.end_date} />
            {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 한 줄 안내 — 예정보다 늦게·일찍 끝나도 기록대로 받음 (끝나는 시간 모르는 공고만 · 새로 추가) */}
            {isEndOpen(job) && (
              <span className="mt-1 block text-xs break-keep text-sub" data-end-open-line>
                ⏳ 끝나는 시간은 행사에 따라 달라요 · <span className="whitespace-nowrap">일한 시간만큼 기록대로 받아요</span>
              </span>
            )}
            {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 그 날 목록 (위 시간·띠는 기본 시간) — 새로 추가 */}
            {/* ✏️ 정기 개선 2026-12-27 12:35: mine 더함 — 내 지원(확정·대기)에서 일부 날만 골랐으면 내 근무일 줄만 펼치고 나머지는 접기 · 내 지원만 봄 (예전: <DayTimesRows job={job} />) */}
            <DayTimesRows job={job} mine={app && (app.status === 'approved' || app.status === 'applied') ? app.available_dates : null} />
          </Row>
          {(job.location_name || job.address) && (
            <Row k="장소" mark={marks['장소']}>
              {[job.location_name, job.address].filter(Boolean).join('\n')}
              {/* 지도는 설명 아래 멀리 있어서: 장소 옆에서 바로 내려가기 */}
              {' '}
              <a href="#venue" className="tap text-sm font-semibold whitespace-nowrap text-brand-600" data-venue-link>
                지도 ↓
              </a>
              {/* 모이는 곳은 장소 아래 작은 글씨로 (따로 한 줄을 차지하지 않게) */}
              {job.meeting_point && (
                // ✏️ 정기 개선 2026-12-10 18:35: 모이는 곳이 바뀌었고 아직 확인 전이면 노란 바탕·테두리 (예전: 늘 bg-bg)
                <span
                  className={`mt-1 block rounded-lg px-2.5 py-1.5 text-[13px] text-sub ${marks['장소']?.fresh && marks['장소'].olds.some((o) => o.label === '모이는 곳') ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-bg'}`}
                  data-meeting-point
                >
                  <b className="font-semibold text-ink">모이는 곳</b> · {job.meeting_point}
                </span>
              )}
            </Row>
          )}
          {!(job.location_name || job.address) && job.meeting_point && (
            <Row k="집결" mark={marks['집결']}>
              {job.meeting_point}
            </Row>
          )}
          {shows(job, 'headcount') && headcountTbd(job) && (
            // 인원 미정: 숫자(최대 인원)는 보이지 않음 · 확정된 사람이 있으면 그 수만
            <Row k="인원">
              <span data-job-tbd>인원 미정{approved > 0 ? ` · ${approved}명 확정` : ''}</span>
            </Row>
          )}
          {shows(job, 'headcount') && !headcountTbd(job) && (
            <Row k="인원">
              {job.headcount}명 모집 · {approved}명 확정
              {/* 모집 인원만큼 칸 (확정된 만큼 참) */}
              <SlotBar value={approved} max={job.headcount} color={approved >= job.headcount ? 'bg-mute' : 'bg-brand-500'} height="h-1.5" className="mt-1.5 max-w-60" overflow={false} />
              {/* ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 확정 인원은 다 찼지만 자리가 남은 날 (가장 이른 날 · 외 n일) — 지원할 수 있으면 누르면 지원 칸으로
                  처음 보일 때 0.25초 톡 (움직임 줄이기면 없음) */}
              {seatOpen.length > 0 && (
                <a
                  // ✏️ 정기 개선 2026-12-14 10:35: 지원하고 기다리는 중이면 '근무 가능한 날 바꾸기' 칸으로 (펼치고 테두리) — 예전: canApply && !activeApp ? '#apply' : undefined
                  href={canApply && !activeApp ? '#apply' : waitSeats ? '#change-dates' : undefined}
                  className="mt-1.5 flex w-fit max-w-full animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-lg bg-brand-50 px-2 py-0.5 text-[13px] font-semibold text-brand-700 ring-1 ring-brand-100 motion-reduce:animate-none"
                  data-seat-open={seatOpen.length}
                >
                  <span className="min-w-0 truncate">
                    자리 남은 날 · {seatOpen[0].date === kstDate() ? '오늘' : fmtDate(seatOpen[0].date)} {seatOpen[0].seats}자리
                  </span>
                  {seatOpen.length > 1 && (
                    <span className="shrink-0 whitespace-nowrap" data-seat-more={seatOpen.length - 1}>
                      · 외 {seatOpen.length - 1}일
                    </span>
                  )}
                </a>
              )}
            </Row>
          )}
          {job.task && <Row k="업무">{job.task}</Row>}
          {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): '일 특징' 칩 — 어떤 일인지 한눈에 (칩이 차례로 톡 0.25초 · 움직임 줄이기면 없음)
              '무슨 일인지 자세히'를 누르면 칩마다 한 줄 설명 · 저장은 추가 조건의 '일 특징' 줄 (아래 조건 목록에서는 뺌) */}
          {jobTraits.length > 0 && (
            <Row k="일 특징">
              <span className="flex flex-wrap gap-1.5 whitespace-normal" data-job-traits={jobTraits.map((t) => t.key).join(' ')}>
                {jobTraits.map((t, i) => (
                  <span
                    key={t.key}
                    title={t.hint}
                    data-job-trait={t.key}
                    className="inline-flex animate-pop items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[13px] leading-none font-semibold whitespace-nowrap text-brand-800 ring-1 ring-brand-100 [animation-duration:250ms] motion-reduce:animate-none"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <span aria-hidden>{t.emoji}</span>
                    {t.label}
                    {t.detail && <span className="font-medium text-brand-700">· {t.detail}</span>}
                  </span>
                ))}
              </span>
              <details className="group/tr mt-1.5 whitespace-normal" data-job-traits-more>
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-sub before:hidden">
                  무슨 일인지 자세히
                  <span aria-hidden className="transition-transform duration-200 group-open/tr:rotate-90 motion-reduce:transition-none">
                    ›
                  </span>
                </summary>
                <ul className="mt-1 space-y-0.5 text-[13px] text-sub">
                  {jobTraits.map((t) => (
                    <li key={t.key}>
                      <span aria-hidden>{t.emoji}</span> {t.hint}
                    </li>
                  ))}
                </ul>
                {/* ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): 같은 특징의 다른 공고 → 홈에서 그 특징으로 거른 목록 (/?trait=…#jobs)
                    다른 공고가 있는 특징만 · 펼칠 때 칩이 차례로 톡 (0.2초 · 움직임 줄이기면 없음) */}
                {jobTraits.some((t) => (traitMore[t.key] ?? 0) > 0) && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5" data-job-traits-similar>
                    <span className="text-xs font-semibold text-mute">같은 특징의 다른 공고</span>
                    {jobTraits
                      .filter((t) => (traitMore[t.key] ?? 0) > 0)
                      .map((t, i) => (
                        <Link
                          key={t.key}
                          href={`/?trait=${t.key}#jobs`}
                          data-trait-similar={t.key}
                          className="tap inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-brand-700 ring-1 ring-brand-100 transition-colors duration-150 hover:bg-brand-50 motion-safe:group-open/tr:animate-pop motion-safe:group-open/tr:[animation-duration:200ms]"
                          style={{ animationDelay: `${i * 40}ms` }}
                        >
                          <span aria-hidden>{t.emoji}</span>
                          {t.label} <span className="tabular-nums">{traitMore[t.key]}개</span>
                          <span aria-hidden className="text-brand-500">
                            ›
                          </span>
                        </Link>
                      ))}
                  </div>
                )}
              </details>
            </Row>
          )}
          {job.dress_code && (
            <Row k="복장" mark={marks['복장']}>
              {job.dress_code}
            </Row>
          )}
          {job.supplies && (
            <Row k="준비물" mark={marks['준비물']}>
              {job.supplies}
            </Row>
          )}
          {/* ✏️ 사용자 요청 2026-12-22: '일 특징' 줄은 위 칩으로 보이므로 여기서는 뺌 · 예전: {job.conditions.map(…)} */}
          {/* ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): '종료 시각: 행사 끝날 때까지' 줄은 위 '일정'에 이미 보이므로 뺌 · 예전: splitTraits(job.conditions).rest */}
          {withoutEndOpen(splitTraits(job.conditions).rest).map((c, i) => (
            <Row key={i} k={c.label}>
              {c.value}
            </Row>
          ))}
          {(job.manager_name || coPhone) && (
            <Row k="담당자">
              {/* ✏️ 정기 개선 2026-12-04 07:36: 담당자 이름 칸에 '담당'·'담당자'만 적은 공고 — '담당자 · 담당 010-…'처럼 겹치지 않게 앞의 그 말만 뺀 이름(mgrName)으로
                  예전: {job.manager_name} 그대로 (세 곳) · 이름 속 '담당'(김담당)은 그대로 */}
              {/* 담당자 휴대폰은 로그인한 회원에게만 (검색에 노출되거나 누구나 모아 가지 못하게) */}
              {!job.manager_phone && coPhone ? (
                // 현장 담당 번호가 없는 공고: 회사 문의 담당자로 (회사 설정의 문의 연락처)
                <div className="space-y-1">
                  {mgrName && <span className="block">{mgrName}</span>}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5" data-manager-contact="company">
                    <span className="whitespace-nowrap">
                      {/* ✏️ 정기 개선 2026-12-23 20:35: 번호를 누르면 복사 + '✓ 번호를 복사했어요' (CopyPhone · 글자 크기는 둘레 그대로 size="")
                          예전: <span className="text-sub tabular-nums">{phoneFmt(coPhone)}</span> */}
                      회사 담당{company.contact_name ? ` ${company.contact_name}` : ''} <CopyPhone digits={coPhone.replace(/\D/g, '')} text={phoneFmt(coPhone)} size="" />
                    </span>
                    {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 — 로그인한 근무자면 문자 앱에 '[회사 · 공고] 이름입니다.' 첫 줄 (담당자가 어느 공고 문자인지 바로 알게)
                        예전: <ContactButtons phone={coPhone} name={`${company.company_name} 담당자`} showNumber={false} /> */}
                    <ContactButtons phone={coPhone} name={`${company.company_name} 담당자`} showNumber={false} smsBody={mySms} />
                  </div>
                </div>
              ) : job.manager_phone && user ? (
                // 이름·번호 한 줄 + 전화·문자 (넓으면 옆에, 좁으면 아래 한 줄 — '문자'만 따로 떨어지지 않게)
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5" data-manager-contact>
                  <span className="whitespace-nowrap">
                    {mgrName && `${mgrName} `}
                    {/* ✏️ 정기 개선 2026-12-23 20:35: 번호를 누르면 복사 (CopyPhone · 글자 크기는 둘레 그대로 size="")
                        예전: <span className="text-sub tabular-nums">{phoneFmt(job.manager_phone)}</span> */}
                    <CopyPhone digits={job.manager_phone.replace(/\D/g, '')} text={phoneFmt(job.manager_phone)} size="" />
                  </span>
                  {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 (예전: smsBody 없음) */}
                  <ContactButtons phone={job.manager_phone} name={`담당자 ${mgrName}`.trim()} showNumber={false} smsBody={mySms} />
                </div>
              ) : (
                mgrName || job.manager_name
              )}
            </Row>
          )}
          {(docs.length > 0 || job.contract_method !== 'app') && shows(job, 'docs') && (
            <Row k="서류">
              {/* 서류 이름 아래 작은 글씨로 받는 방법 (괄호가 줄 중간에서 끊기지 않게) */}
              <span className="block space-y-1.5" data-doc-lines>
                {(
                  [
                    job.contract_method === 'paper' && [contractNameOf(job.audience), '현장에서 종이로 작성'],
                    job.contract_method === 'external' && [contractNameOf(job.audience), '모두싸인 등 전자계약'],
                    // ✏️ 정기 개선 2026-12-31 18:35: 셋째 칸 'app' 표시 더함 — 앱 서명 줄만 아래 글씨를 내 서명 상태로 바꾸려고 (예전: [이름, 받는 방법] 두 칸)
                    docs.length > 0 && [docs.map((d) => d.title).join(', '), '모집 마감 후 앱에서 전자서명', 'app'],
                  ].filter(Boolean) as [string, string, string?][]
                ).map(([name, how, kind]) => (
                  <span key={name} className="block">
                    {name}
                    {/* ✏️ 정기 개선 2026-12-31 18:35: 내 서류가 이미 왔으면 받는 방법 대신 내 상태 한 줄 (서명 전 → 서명하기 / 다 서명 → ✓ 서명 끝 · 날짜 · 보기)
                        서류가 아직 안 왔거나 로그인 전·다른 사람은 예전 글씨 그대로 · ✓ 톡 튀어나옴 0.25s · 움직임 줄이기면 멈춤
                        예전: <span className="block text-xs text-sub">{how}</span> 만 */}
                    {kind === 'app' && user && pendingIds.length > 0 ? (
                      <Link href={`/docs/${pendingIds[0]}`} className="tap mt-0.5 flex w-fit items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-amber-700" data-my-doc-state="pending">
                        <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
                        {signedMine.length > 0 ? `서명 ${signedMine.length}/${myDocs.length}건 · 이어서 서명 ›` : '아직 서명 전 · 서명하기 ›'}
                      </Link>
                    ) : kind === 'app' && user && lastSigned ? (
                      <Link href={`/docs/${lastSigned.id}`} className="tap mt-0.5 flex w-fit items-center gap-1 text-xs font-semibold whitespace-nowrap text-emerald-700" data-my-doc-state="signed">
                        <span className="inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none" aria-hidden>
                          ✓
                        </span>
                        서명 끝{signedMine.length > 1 ? ` ${signedMine.length}건` : ''}
                        {lastSignedMd && ` · ${lastSignedMd}`} · 보기 ›
                      </Link>
                    ) : (
                      <span className="block text-xs text-sub">{how}</span>
                    )}
                  </span>
                ))}
              </span>
            </Row>
          )}
        </dl>
        {job.description && <p className="mt-3 rounded-xl bg-bg p-4 text-[15px] whitespace-pre-wrap text-sub">{job.description}</p>}
        {(job.location_name || job.address || job.lat != null) && (
          <div id="venue" className="mt-4 scroll-mt-24 rounded-2xl" data-target-flash>
            <h2 className="mb-2 text-sm font-bold text-sub">찾아오는 길</h2>
            <VenueMap name={job.location_name} address={job.address} lat={job.lat} lng={job.lng} />
          </div>
        )}
      </div>

      {/* 아직 지원 전이면 휴대폰 아래에 지원 버튼을 띄움 (지원 칸이 화면 아래쪽이라) */}
      {/* 관리자 조회 현황용 신호 (관리자 본인은 세지 않음) */}
      <JobViewBeacon jobId={job.id} />
      {canApply && !ownJob && (!app || app.status === 'cancelled') && (
        <StickyApply
          targetId="apply"
          title={job.title}
          summary={shows(job, 'estimate') ? `하루 약 ${won(est.gross)}` : wageBadge(job)}
          // 비회원: 공고 종류에 맞는 가입 화면으로 바로 ('어떤 분이세요?' 고르기는 건너뜀 — 공고가 이미 알려 줌)
          href={user ? undefined : `/signup?type=${job.audience === 'expert' ? 'expert' : 'worker'}&next=${encodeURIComponent(path)}`}
          aboveTabs={!!user}
          // 얼굴 사진이 없으면 아래 칸이 '사진 올리기'라서, 바도 그대로 말해 줌 (눌렀는데 지원이 아니라 놀라지 않게)
          note={needPhoto ? '지원 전에 얼굴 사진 1장이 필요해요' : needIdentity ? '처음 한 번 근무자 정보가 필요해요' : timing?.bar}
          // 오늘 곧 시작·이미 시작: 안내 앞에 작은 점 (진행 중이면 초록 숨쉬기 · 움직임 줄이기면 멈춤)
          live={!needPhoto && !needIdentity ? timing?.kind : undefined}
          cta={needPhoto ? '사진 올리고 지원' : needIdentity ? '정보 넣고 지원' : undefined}
        />
      )}
      {/* 확정됐는데 서명이 남았으면: 화면 아래 바에서 바로 서명 (진행 칸이 화면 아래쪽이라 안 보일 때만) */}
      {app?.status === 'approved' && unsignedHere && !ended && pendingIds[0] && (
        <StickyApply
          targetId="apply"
          title={job.title}
          // 이미 근무를 시작했으면 '근무 전에'가 아니라 지금 상태 그대로
          // ✏️ 정기 개선 2026-12-31 20:35: ' · 서명이 아직 남았어요'는 noteMore로 따로 (아래 굵은 줄 '서류 n건 서명이 남았어요'와 같은 말이라 화면에서는 숨김 · 읽어 주기에는 그대로 · 이어 붙인 글은 예전과 같음)
          //   예전: note={liveAtt ? (overMin >= 0 ? '근무 시간이 끝났어요 · 서명이 아직 남았어요' : '지금 근무 중이에요 · 서명이 아직 남았어요') : worked ? '근무했어요 · 서명이 아직 남았어요' : '확정됐어요 · 근무 전에 서명해 주세요'}
          note={liveAtt ? (overMin >= 0 ? '근무 시간이 끝났어요' : '지금 근무 중이에요') : worked ? '근무했어요' : '확정됐어요 · 근무 전에 서명해 주세요'}
          noteMore={liveAtt || worked ? ' · 서명이 아직 남았어요' : undefined}
          summary={`서류 ${pendingIds.length}건 서명이 남았어요`}
          href={`/docs/${pendingIds[0]}`}
          hrefLabel="서명하기"
          aboveTabs={!!user}
        />
      )}
      {/* 내 근무의 '못 가요'에서 왔을 때: 취소 칸으로 내려가 테두리로 표시 */}
      <HashFocus prefix="cant" />
      {/* ✏️ 정기 개선 2026-12-12 08:35: '못 가요' → ?skip=날짜#change-dates 로 오면 그 칸으로 내려가 테두리 (새로 추가) */}
      <HashFocus prefix="change-dates" />
      {/* ✏️ 정기 개선 2026-12-17 02:35 — 새로 추가: 내 근무의 대기 카드 '확정 근무와 겹쳐요 · 지원 취소 ›'에서 #apply로 오면 지원 칸 머리로 내려가 테두리 한 번
          (처음 열 때만 · 같은 화면 안 #apply 링크는 예전처럼 브라우저가 내려 줌) */}
      <HashFocus prefix="apply" block="start" loadOnly />
      {/* ✏️ 정기 개선 2026-12-17 02:35: 다른 화면에서 #apply로 왔을 때(data-hash-focus) 0.3초 뒤 테두리 한 번 (0.3초 · 움직임 줄이기면 없음) — 클래스 2개만 더함
          예전: <div id="apply" className="mt-4 scroll-mt-20 space-y-3 rounded-2xl" data-target-ring> */}
      <div
        id="apply"
        className="mt-4 scroll-mt-20 space-y-3 rounded-2xl data-[hash-focus]:animate-[flash-ring_0.3s_ease-out_0.3s_1] motion-reduce:data-[hash-focus]:animate-none"
        data-target-ring
      >
        {/* ✏️ 정기 개선 2026-12-07 17:35: 겹치는 근무 줄을 아래 '이어지는 근무' 안내와 같은 모양으로
            · 다른 회사면 짧은 회사 이름 칩 · 날짜·시간은 한 덩어리 · 'n시간 겹쳐요' (얼마나 겹치는지)
            · 두 근무를 막대 두 줄로 (위: 내 다른 근무 주황 · 아래: 이 근무 파랑 · 겹치는 구간은 빨간 띠) 0.25초 자라남 (움직임 줄이기면 바로)
            · 하루짜리 공고면 '여러 날 행사라면…' 대신 '같은 시간에는 한 곳만 근무할 수 있어요.'
            예전: <li>제목 링크 · M/D HH:MM~HH:MM (확정/지원함)</li> 한 줄씩, 아래 문장은 늘 '겹치는 날은 근무할 수 없어요. 여러 날 행사라면 가능한 날짜만 골라 지원해 주세요.' */}
        {clashes.length > 0 && (
          // ✏️ 정기 개선 2026-12-07 23:35: id="clash" + data-target-land — 아래 지원 칸의 '겹쳐요' 줄을 누르면 여기로 부드럽게 올라와 테두리가 한 번 퍼짐 (움직임 줄이기면 없음)
          //   예전: <div className="animate-pop rounded-2xl ..." data-clash-box={clashes.length}> (id·scroll-mt 없음)
          <div id="clash" className="animate-pop scroll-mt-20 rounded-2xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200/70" data-target-land data-clash-box={clashes.length}>
            <p className="font-bold text-amber-900">⚠️ 같은 시간에 잡힌 근무가 있어요</p>
            <ul className="mt-1.5 space-y-2 text-amber-900">
              {clashes.map(({ m, at }) => {
                const o = m.job!
                const otherCo = o.company_id !== job.company_id && o.company?.company_name ? companyParts(o.company.company_name).core.trim() : null
                // 처음 겹치는 날의 두 근무 (overlapDay와 같은 날) — 그날 두 근무 처음~끝을 100%로
                const w = overlapWin(job, { ...o, dates: m.available_dates })
                const lo = w ? Math.min(w.a[0], w.b[0]) : 0
                const span = w ? Math.max(w.a[1], w.b[1]) - lo : 1
                const pos = (a: number, b: number) => ({ left: `${((a - lo) / span) * 100}%`, width: `${((b - a) / span) * 100}%` })
                return (
                  <li key={o.id} className="min-w-0" data-clash-job={o.id} data-clash-min={w?.min}>
                    <Link href={`/jobs/${o.id}`} className="flex min-w-0 items-center gap-1.5 font-semibold">
                      {otherCo && (
                        <span className="shrink-0 rounded-full bg-white px-1.5 py-px text-[11px] font-bold text-amber-800 ring-1 ring-amber-200" data-clash-co>
                          {otherCo}
                        </span>
                      )}
                      <span className="min-w-0 truncate underline">{o.title}</span>
                      <span className="shrink-0 text-xs font-normal text-amber-700">({m.status === 'approved' ? '확정' : '지원함'})</span>
                    </Link>
                    {/* 날짜·시간 / 겹치는 길이를 덩어리째 줄바꿈 (360px에서 글자 하나만 아랫줄로 떨어지지 않게) */}
                    <p className="text-[13px] text-amber-800">
                      <span className="whitespace-nowrap">
                        {fmtDate(kstDate(at))} {hhmm(o.start_time)}~{hhmm(o.end_time)} ·
                      </span>{' '}
                      <b className="whitespace-nowrap font-semibold text-rose-700" data-clash-text>
                        {w && w.min > 0 ? `${minutesText(w.min)} 겹쳐요` : '겹쳐요'}
                      </b>
                    </p>
                    {w && (
                      <div aria-hidden className="relative mt-1.5 flex flex-col gap-0.5" data-clash-bar>
                        <div className="relative h-1.5 overflow-hidden rounded-full bg-amber-100">
                          <span
                            className="absolute inset-y-0 origin-left animate-[grow_0.25s_var(--ease-spring)_both] rounded-full bg-amber-400 motion-reduce:animate-none"
                            style={pos(w.b[0], w.b[1])}
                            data-clash-bar-other
                          />
                        </div>
                        <div className="relative h-1.5 overflow-hidden rounded-full bg-amber-100">
                          <span
                            className="absolute inset-y-0 origin-left animate-[grow_0.25s_var(--ease-spring)_0.05s_both] rounded-full bg-brand-500 motion-reduce:animate-none"
                            style={pos(w.a[0], w.a[1])}
                            data-clash-bar-this
                          />
                        </div>
                        {/* 겹치는 구간: 두 줄을 가로지르는 빨간 띠 (막대가 다 자란 뒤 0.2초 나타남) */}
                        <span
                          className="absolute -inset-y-0.5 animate-[pop_0.2s_var(--ease-spring)_0.25s_both] rounded bg-rose-500/25 ring-1 ring-rose-500/60 motion-reduce:animate-none"
                          style={pos(Math.max(w.a[0], w.b[0]), Math.min(w.a[1], w.b[1]))}
                          data-clash-bar-over
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="mt-1.5 text-amber-800" data-clash-foot>
              {job.start_date !== job.end_date ? '겹치는 날은 근무할 수 없어요. 여러 날 행사라면 가능한 날짜만 골라 지원해 주세요.' : '같은 시간에는 한 곳만 근무할 수 있어요.'}
            </p>
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-07 14:35: 같은 날 앞뒤로 이어지는 내 다른 근무 (시간은 안 겹침) — 하늘색 안내 · 0.25초 내려옴 (움직임 줄이기면 바로)
            · 다른 회사면 회사 짧은 이름을 앞에 · 장소가 다르면 '이동 시간을 확인해 주세요' · 같은 장소면 '같은 장소' */}
        {nearby.length > 0 && (
          <div
            className="animate-slide-down rounded-2xl bg-sky-50 p-4 text-sm ring-1 ring-sky-200/70 [animation-duration:250ms] motion-reduce:animate-none"
            data-near-shift={nearby.length}
          >
            <p className="font-bold text-sky-900">🕑 같은 날 이어지는 근무가 있어요</p>
            <ul className="mt-1.5 space-y-2 text-sky-900">
              {nearby.map(({ m, n }) => {
                const o = m.job!
                const otherCo = o.company_id !== job.company_id && o.company?.company_name ? companyParts(o.company.company_name).core.trim() : null
                const gapText = n.gap === 0 ? '바로' : `${minutesText(n.gap)} 뒤`
                const same = samePlace(o)
                // 두 근무를 한 줄 막대로 (다른 근무 하늘색 · 이 근무 파란색 · 사이는 빈칸) — 그날 두 근무 처음~끝을 100%로
                const day = kstDate(n.at)
                const len = (a: string, b: string) => {
                  const d = kstAt(day, b).getTime() - kstAt(day, a).getTime()
                  return d > 0 ? d : d + 864e5
                }
                const thisS = Date.parse(n.at)
                const thisE = thisS + len(job.start_time, job.end_time)
                const otherS = n.first === 'b' ? thisS - n.gap * 60_000 - len(o.start_time, o.end_time) : thisE + n.gap * 60_000
                const otherE = otherS + len(o.start_time, o.end_time)
                const lo = Math.min(thisS, otherS)
                const span = Math.max(thisE, otherE) - lo
                const pos = (a: number, b: number) => ({ left: `${((a - lo) / span) * 100}%`, width: `${((b - a) / span) * 100}%` })
                return (
                  <li key={o.id} className="min-w-0" data-near-job={o.id} data-near-gap={n.gap}>
                    <Link href={`/jobs/${o.id}`} className="flex min-w-0 items-center gap-1.5 font-semibold">
                      {otherCo && (
                        <span className="shrink-0 rounded-full bg-white px-1.5 py-px text-[11px] font-bold text-sky-800 ring-1 ring-sky-200" data-near-co>
                          {otherCo}
                        </span>
                      )}
                      <span className="min-w-0 truncate underline">{o.title}</span>
                      <span className="shrink-0 text-xs font-normal text-sky-700">({m.status === 'approved' ? '확정' : '지원함'})</span>
                    </Link>
                    {/* 날짜·시간 / 사이 / 같은 장소를 덩어리째 줄바꿈 (360px에서 '시작'만 아랫줄로 떨어지지 않게) */}
                    <p className="text-[13px] text-sky-800">
                      <span className="whitespace-nowrap">
                        {fmtDate(kstDate(n.at))} {hhmm(o.start_time)}~{hhmm(o.end_time)} ·
                      </span>{' '}
                      <b className="whitespace-nowrap font-semibold" data-near-text>
                        {n.first === 'b' ? `끝나고 ${gapText} 이 근무 시작` : `이 근무 끝나고 ${gapText} 시작`}
                      </b>
                      {same && <span className="whitespace-nowrap text-sky-700"> · 같은 장소</span>}
                    </p>
                    {/* 막대는 왼쪽부터 0.25초 자라남 (다른 근무 먼저, 이 근무 0.05초 뒤 · 움직임 줄이기면 바로) */}
                    <div aria-hidden className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-100" data-near-bar>
                      <span
                        className="absolute inset-y-0 origin-left animate-[grow_0.25s_var(--ease-spring)_both] rounded-full bg-sky-300 motion-reduce:animate-none"
                        style={pos(otherS, otherE)}
                        data-near-bar-other
                      />
                      <span
                        className="absolute inset-y-0 origin-left animate-[grow_0.25s_var(--ease-spring)_0.05s_both] rounded-full bg-brand-500 motion-reduce:animate-none"
                        style={pos(thisS, thisE)}
                        data-near-bar-this
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
            {nearby.some(({ m }) => !samePlace(m.job!)) && <p className="mt-1.5 text-[13px] text-sky-800">장소가 다르면 이동 시간을 확인해 주세요.</p>}
          </div>
        )}
        {/* 오늘 끝난 근무: 지원 칸 대신 안내 + 다른 공고로 */}
        {overToday && (!app || app.status === 'cancelled') && (
          <div className="card space-y-2 text-center" data-over-today-note>
            <p className="font-bold">
              {/* ✏️ 정기 개선 2026-12-26 20:35: 마지막 날 그날 끝 시각 (날짜마다 시간이 다른 공고 · 예전: hhmm(job.end_time)) */}
              오늘 {expert ? '일정이' : '근무가'} {hhmm(jobDay(job, job.end_date).end_time)}에 끝났어요
            </p>
            <p className="text-sm text-sub">이 공고는 더 지원할 수 없어요.</p>
            <Link href={expert ? '/pro' : '/'} className="btn-primary w-full">
              {expert ? '모집 중인 다른 의뢰 보기' : '모집 중인 다른 알바 보기'}
            </Link>
            {/* ✏️ 정기 개선 2026-12-31 19:35: 같은 회사에 다른 공고가 있으면 '이 회사 다른 공고 n개 보기 →' 한 줄 더 (아르바이트 공고만 · 위 회사 줄 '다른 공고 n개'와 같은 수 · 그 회사 공고 모음으로)
                예전: 위 버튼 하나만 */}
            {!expert && coInfo.open > 0 && (
              <Link href={`/?co=${job.company_id}`} className="tap block py-1 text-sm font-semibold text-brand-600" data-over-today-co>
                이 회사 다른 공고 {coInfo.open}개 보기 →
              </Link>
            )}
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-31 19:35 새 칸: 모집이 끝났거나 취소된 아르바이트 공고 — 지원 칸이 없어 화면이 그냥 끝나던 자리에 '모집이 끝났어요' + 다음 갈 곳
            근무자·비회원만 · 이 공고에 내 지원이 없을 때만 (지원·확정·미선발이면 원래 내 상태 칸) · 오늘 끝난 공고는 위 칸이 맡음
            같은 회사에 다른 공고가 있으면 그 회사 공고 모음이 먼저 (위 회사 줄과 같은 수) · 없으면 모집 중인 다른 알바
            나타날 때 0.25초 살짝 올라옴 · 아이콘 0.25초 톡 (움직임 줄이기면 없음)
            보이는 조건은 위 closedNote (위 '마감'/'행사 취소' 배지를 누르면 여기로)
            예전: 없음 (지원할 수 없는 공고는 이 자리에 아무것도 안 보임) */}
        {closedNote && (
          <div
            className="card animate-rise space-y-2 text-center [animation-duration:250ms] motion-reduce:animate-none"
            data-closed-note={job.status === 'cancelled' ? 'cancelled' : 'closed'}
          >
            <span className="mx-auto grid size-10 animate-pop place-items-center rounded-full bg-bg text-mute [animation-duration:250ms] motion-reduce:animate-none" aria-hidden>
              <Icon name={job.status === 'cancelled' ? 'alert' : 'calendar'} />
            </span>
            <p className="font-bold">{job.status === 'cancelled' ? '행사가 취소됐어요' : '모집이 끝났어요'}</p>
            <p className="text-sm text-sub">이 공고는 더 지원할 수 없어요.</p>
            {coInfo.open > 0 ? (
              <>
                <Link href={`/?co=${job.company_id}`} className="btn-primary w-full" data-closed-co>
                  이 회사 다른 공고 {coInfo.open}개 보기
                </Link>
                <Link href="/" className="tap block py-1 text-sm font-semibold text-brand-600" data-closed-all>
                  모집 중인 다른 알바 보기 →
                </Link>
              </>
            ) : (
              <Link href="/" className="btn-primary w-full" data-closed-all>
                모집 중인 다른 알바 보기
              </Link>
            )}
          </div>
        )}
        {!user ? (
          canApply && (
            <div className="card space-y-3 text-center">
              {/* 비회원도 가입하기 전에 오늘 근무가 곧/이미 시작했는지 (가입하고 나서야 알지 않게) */}
              {timing && <div className="text-left">{timingNote}</div>}
              <p className="font-semibold">지원하려면 가입 또는 로그인이 필요해요</p>
              <div className="grid grid-cols-2 gap-2">
                <Link href={`/signup?type=${job.audience === 'expert' ? 'expert' : 'worker'}&next=${encodeURIComponent(path)}`} className="btn-primary">
                  1분 가입
                </Link>
                <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn-gray">
                  로그인
                </Link>
              </div>
            </div>
          )
        ) : app && app.status !== 'cancelled' ? (
          <div className="card space-y-3">
            {/* 서명이 남았는데 이미 출근 기록이 있으면 (담당자가 대신 기록 등) '출근'은 ✓ · '서명'은 지금 할 일로 남김 */}
            {app.status !== 'rejected' && !lapsed && <ApplySteps step={app.status === 'applied' ? 2 : unsignedHere || docsWait ? 3 : worked ? 5 : 4} also={unsignedHere && worked ? [4] : undefined} />}
            <p className="font-semibold" data-app-result={lapsed ? 'lapsed' : app.status}>
              {app.status === 'approved'
                ? '근무가 확정됐어요.'
                : lapsed
                  ? '행사가 끝나 이번에는 확정되지 않았어요.'
                  : app.status === 'applied'
                    ? '지원이 접수됐어요. 확정되면 알려 드릴게요.'
                    : '이번에는 함께하지 못하게 됐어요.'}
            </p>
            {/* 서명 서류는 모집이 끝나면 옴 (지금은 할 일 없음 · 오면 알림) · 보낼 때가 지났는데 아직이면 '곧' */}
            {docsWait && docsLater && (
              <p className="flex items-center gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub" data-docs-later="">
                <Icon name="file" className="shrink-0 text-mute" />
                <span className="min-w-0">
                  서명할 서류는 <b className="font-semibold text-ink">모집이 끝나면</b> 보내 드려요
                  {/* 늦어도 언제 오는지 날짜로 (근무 전날 저녁 6시 · 정기 개선 2026-11-25) */}
                  <span className="block text-xs text-mute" data-docs-auto-at={docsAt ?? ''}>
                    늦어도 {docsAt ?? '근무 전날 저녁'}에 알림으로 와요
                  </span>
                </span>
              </p>
            )}
            {/* 보낼 때가 지났는데 서류가 아직 없음: 줄 전체를 누르면 그 회사 문의함에 '서류를 아직 못 받았어요'가 첫 빠른 답으로 (정기 개선 2026-11-25 06:35) */}
            {docsWait && !docsLater && (
              <Link
                href={`/me/chat?job=${job.id}&ask=docs`}
                className="flex items-center gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub transition active:scale-[0.98]"
                data-docs-later="soon"
              >
                <Icon name="file" className="shrink-0 text-mute" />
                <span className="min-w-0">
                  서명할 서류를 <b className="font-semibold text-ink">곧</b> 보내 드려요 · 근무 시작 전에 서명해 주세요
                  <span className="block text-xs font-semibold text-brand-700" data-docs-ask>
                    아직 안 왔으면 담당자에게 알리기 →
                  </span>
                </span>
              </Link>
            )}
            {/* 이미 출근했으면: 지금 근무 중인지 · 마지막으로 근무한 날과 시간 (확정만 보이던 칸에 내 진행 상태) */}
            {liveAtt ? (
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700" data-my-work="working">
                  <span aria-hidden className="relative flex size-2 shrink-0">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                  지금 근무 중 · {kstTime(liveAtt.adj_in ?? liveAtt.clock_in)} 시작
                </p>
                {/* 그날 종료 시각이 지났는데 종료 전: 바로 아래 주황 한 줄로 얼마나 지났는지 (내 근무 카드와 같은 말 · 종료를 눌러야 급여가 계산돼요) — 정기 개선 2026-11-23 22:35 */}
                {overEnd && overMin >= 0 && (
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-700" data-my-work-over>
                    <span aria-hidden className="size-2 shrink-0 rounded-full bg-amber-500" />
                    <span className="min-w-0">
                      {kstTime(overEnd.toISOString())} 종료 · <span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both]">{minutesText(Math.max(1, overMin))} 지났어요</span>
                    </span>
                  </p>
                )}
              </>
            ) : lastAtt ? (
              <p className="text-sm text-sub" data-my-work={lastOut ? 'done' : 'open'}>
                {lastOut ? (
                  // ✏️ 오늘 마친 근무는 '✓ 오늘 근무 끝'(초록 · 톡) — 지난 날은 날짜 그대로 (정기 개선 2026-11-26 23:35)
                  lastAtt.work_date === kstDate() ? (
                    <span className="inline-block animate-pop [animation-duration:250ms]" data-my-work-today>
                      <span className="font-semibold text-emerald-700">✓ 오늘 근무 끝</span> {kstTime(lastAtt.adj_in ?? lastAtt.clock_in)}~{kstTime(lastOut)}
                    </span>
                  ) : (
                    <>
                      <span className="font-semibold text-ink">✓ {fmtDate(lastAtt.work_date)} 근무</span> {kstTime(lastAtt.adj_in ?? lastAtt.clock_in)}~{kstTime(lastOut)}
                    </>
                  )
                ) : (
                  <>
                    {fmtDate(lastAtt.work_date)} {kstTime(lastAtt.adj_in ?? lastAtt.clock_in)} 시작 · <span className="font-semibold text-amber-700">종료 기록 없음</span>
                  </>
                )}
                {myWork.length > 1 && ` · 모두 ${myWork.length}일`}
              </p>
            ) : null}
            {replyMin != null && (
              <p className="flex items-center gap-1.5 text-sm text-sub" data-reply-time>
                <Icon name="clock" className="shrink-0 text-mute" /> 이 회사는 보통 {replySpan(replyMin)} 안에 답해요
              </p>
            )}
            {confirmSoon && (
              // 줄 전체가 누르는 곳 → 문의 화면에 '지원했는데 확정 여부가 궁금해요.'가 첫 빠른 답으로
              <Link
                href={`/me/chat?job=${job.id}&ask=confirm`}
                className="flex min-h-10 items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[13px] transition active:scale-[0.98]"
                data-confirm-soon={confirmSoon}
              >
                <span className="min-w-0 font-semibold text-amber-900">{confirmSoon === 'started' ? '시작했는데 아직 확정 전이에요' : '곧 시작인데 아직 확정 전이에요'}</span>
                <span className="shrink-0 font-bold whitespace-nowrap text-brand-700">담당자에게 문의 →</span>
              </Link>
            )}
            {/* 회사에서 이미 '조금만 기다려 주세요' 안내를 보냈으면 (곧 시작이라 물어볼 줄이 있으면 그 줄만) */}
            {app.status === 'applied' && !confirmSoon && !lapsed && job.status !== 'cancelled' && jobNotes.wait && (
              <WaitNoteLine companyId={job.company_id} unread={!jobNotes.wait.read_at} className="" />
            )}
            {app.available_dates && <p className="text-sm text-sub">가능한 날: {app.available_dates.map(fmtDate).join(', ')}</p>}
            {app.status === 'approved' && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {app.position && <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 font-bold text-brand-700"><Icon name="pin" /> 내 배치 · {app.position}</span>}
                {!ended && (
                  <CalendarLink href={`/me/calendar/${app.id}`} />
                )}
                {/* 같은 행사에 가는 사람끼리 (커뮤니티 '같이 가요' · 날짜·행사 이름을 채운 글쓰기 — 정기 개선 2026-11-21 22:35) */}
                {!ended && !expert && !liveAtt && (
                  <Link
                    href={`/community/new?c=together&t=${encodeURIComponent(`${fmtDate(job.start_date >= kstDate() ? job.start_date : kstDate())} ${job.event_name || job.title} 같이 가요`.slice(0, 40))}`}
                    className="chip h-8 gap-1 px-3 text-xs"
                    data-together-link
                  >
                    <span aria-hidden>🚶</span> 같이 갈 사람 찾기
                  </Link>
                )}
              </div>
            )}
            {/* 지원·확정했는데 받을 계좌가 없으면: 계좌번호 칸으로 바로 (확정 뒤 급여가 늦어지지 않게) */}
            {/* ✏️ 정기 개선 2026-12-07 11:35: 주소에 ?from=공고 — 저장하면 내 정보 위에 '공고로 →'가 떠서 바로 돌아옴 (예전: /me/profile#bank_account) */}
            {activeApp && asWorker && !me?.bank_account_enc && (
              <Link href={`/me/profile?from=${job.id}#bank_account`} data-account-nudge className="card-link flex items-center gap-3 rounded-2xl p-3 ring-rose-200/70">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-lg text-rose-600">
                  <Icon name="card" />
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-bold">{expert ? '대금 계좌를 등록해 주세요' : '급여 계좌를 등록해 주세요'}</span>
                  <span className="block text-sub">{app.status === 'approved' ? '없으면 지급이 늦어져요' : '확정되면 바로 필요해요'}</span>
                </span>
                <span className="shrink-0 font-semibold whitespace-nowrap text-brand-600">등록 →</span>
              </Link>
            )}
            {/* ✏️ 정기 개선 2026-12-07 11:35: 계좌를 등록하고 '공고로 →'를 눌러 돌아왔으면 — 계좌 안내가 있던 자리에 '✓ 등록됨' 한 줄 (0.25초 톡 · 새로 추가) */}
            {activeApp && asWorker && me?.bank_account_enc && sp.acct === '1' && (
              <p className="flex animate-pop items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 [animation-duration:250ms] motion-reduce:animate-none" role="status" data-account-done>
                <span aria-hidden className="font-bold">✓</span>
                <span className="min-w-0 flex-1 truncate">
                  <b className="font-bold">{expert ? '대금 계좌' : '급여 계좌'} 등록됨</b>
                  <span className="text-emerald-700"> · {expert ? '대금은' : '급여는'} 이 계좌로 받아요</span>
                </span>
              </p>
            )}
            {app.status === 'applied' && job.status === 'closed' && !lapsed && (
              <p className="text-sm font-semibold text-amber-700">모집 마감 · 결과는 알림으로 알려 드려요</p>
            )}
            {/* 알림을 안 켰으면 바로 여기서 켜게 (확정·전날 안내를 놓치지 않게) */}
            {activeApp && (
              <PushToggle
                publicKey={pushPublicKey()}
                variant="card"
                reason={app.status === 'approved' ? '전날 안내·시간 변경을 바로 알려 드려요' : '확정되면 바로 알려 드려요'}
              />
            )}
            {/* 확정됐는데 서명 안 한 서류가 있으면: 서명이 먼저 (서명해야 근무 시작을 누를 수 있음) */}
            {app.status === 'approved' && unsignedHere && !ended && (
              <Link href={`/docs/${pendingIds[0]}`} className="btn-primary w-full" data-sign-cta>
                <Icon name="file" /> 서류 서명하기{pendingIds.length > 1 ? ` (${pendingIds.length}건)` : ''}
              </Link>
            )}
            <div className="flex gap-2">
              {app.status === 'rejected' || lapsed ? (
                // 미선발 · 확정 없이 끝난 행사: 다음으로 할 일은 다른 공고 찾기
                <Link href={expert ? '/pro' : '/'} className="btn-primary flex-1">
                  {expert ? '모집 중인 다른 의뢰 보기 →' : '모집 중인 다른 알바 보기 →'}
                </Link>
              ) : (
                <Link
                  // 종료 시각이 지났으면 '근무 종료하러 가기'가 눈에 띄게 (빨강 · 서명 버튼 아래에서도 회색에 묻히지 않게)
                  href={liveAtt && overMin >= 0 ? '/me#clock' : '/me'}
                  className={`${liveAtt && overMin >= 0 ? 'btn-danger' : app.status === 'approved' && unsignedHere && !ended ? 'btn-gray' : 'btn-primary'} flex-1`}
                  data-end-go={liveAtt && overMin >= 0 ? 'over' : undefined}
                >
                  {/* ✏️ 오늘 할 출퇴근이 없으면 '내 근무 보기' (정기 개선 2026-11-26 23:35) */}
                  {liveAtt ? '근무 종료하러 가기' : app.status === 'approved' && job.start_date <= kstDate() && !ended && !noClockToday ? '오늘 출퇴근하러 가기' : '내 근무 보기'}
                </Link>
              )}
              {/* 확정되면 같은 근무 단체방 */}
              {app.status === 'approved' && (
                <Link href={`/me/chat/room/${job.id}`} className="btn-gray shrink-0">
                  <Icon name="users" /> 단체방
                </Link>
              )}
              {app.status === 'applied' && !ended && !lapsed && (
                <form action={cancelApplication.bind(null, app.id)}>
                  <ConfirmSubmit className="btn-gray" confirmText="정말 취소할까요?">
                    지원 취소
                  </ConfirmSubmit>
                </form>
              )}
            </div>
            {/* ✏️ 정기 개선 2026-12-31 20:35 새 줄: 미선발 · 확정 없이 끝난 지원이면 같은 회사에 지금 모집 중인 다른 공고로 한 줄 더 ('이 회사 다른 공고 n개 보기 →')
                아르바이트 공고만 · 위 회사 줄 '다른 공고 n개'와 같은 수 (이 공고 빼고 · 모집 중 · 안 끝난 공고) · 0개면 안 보임 · 그 회사 공고 모음(/?co=)으로
                나타날 때 0.25초 살짝 올라옴 (움직임 줄이기면 없음) · 위 '모집 중인 다른 알바 보기' 버튼은 그대로
                예전: 위 버튼 하나만 */}
            {(app.status === 'rejected' || lapsed) && !expert && coInfo.open > 0 && (
              <Link
                href={`/?co=${job.company_id}`}
                className="tap block animate-rise py-1 text-center text-sm font-semibold text-brand-600 [animation-duration:250ms] motion-reduce:animate-none"
                data-next-co={lapsed ? 'lapsed' : 'rejected'}
              >
                이 회사 다른 공고 {coInfo.open}개 보기 →
              </Link>
            )}
            {/* 여러 날 행사: 근무 가능한 날 바꾸기 (확정 뒤에는 빼기만, 담당자에게 알림) */}
            {(app.status === 'applied' || app.status === 'approved') && dates.length > 1 && !ended && !lapsed && (
              <details
                // ✏️ 정기 개선 2026-12-12 08:35: id·테두리 표시·?skip=이면 펼쳐 둠 (취소 칸의 '근무일 빼기'·내 근무의 '못 가요'가 여기로) — 예전: <details className="text-sm">
                id="change-dates"
                className="scroll-mt-24 rounded-xl text-sm data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300 data-[hash-focus]:ring-offset-4"
                open={!!skipDay}
                data-change-dates
              >
                <summary className="cursor-pointer py-1 font-semibold text-sub">
                  📅 {app.status === 'approved' ? '이날은 못 가요 · 근무일 빼기' : '근무 가능한 날 바꾸기'}
                  {/* ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 내가 고른 날 중 자리가 다 찬 날 (자리 남은 날이 따로 있을 때만 · 톡 0.25초 · 움직임 줄이기면 없음) */}
                  {myFull.length > 0 && seatOpen.length > 0 && (
                    <span
                      className="ml-1.5 inline-block animate-[pop_0.25s_var(--ease-spring)_both] rounded-md bg-amber-50 px-1.5 py-px align-[1px] text-[12px] font-bold whitespace-nowrap text-amber-800 ring-1 ring-amber-100 motion-reduce:animate-none"
                      data-wait-full={myFull.length}
                    >
                      {myFull.length === myLive.length ? '고른 날 다 참' : `${fmtDate(myFull[0])}${myFull.length > 1 ? ` 외 ${myFull.length - 1}일` : ''} 다 참`}
                    </span>
                  )}
                </summary>
                {/* ✏️ 정기 개선 2026-12-12 05:35: 폼을 DateChange로 옮김 — 누르는 대로 빼는 날·더하는 날·남는 날을 보여 주고, 바뀐 게 없거나 남는 날이 없으면 보내지 않음 (같은 안내 글·같은 칸 이름, 서버 확인 그대로)
                    예전: <form action={changeDates…}> 안에 안내 글 + 체크 칩(defaultChecked) + 사유 칸 + '바꾼 날로 저장' (누른 뒤에야 서버가 거절) */}
                <DateChange
                  action={changeDates.bind(null, app.id)}
                  dates={dates}
                  mine={app.available_dates ?? dates}
                  today={kstDate()}
                  approved={app.status === 'approved'}
                  skip={skipDay /* ✏️ 정기 개선 2026-12-12 08:35: 새로 추가 */}
                  toCancel={app.status === 'approved' && !worked /* ✏️ 정기 개선 2026-12-12 08:35: 새로 추가 */}
                  worked={app.status === 'approved' && myWork.some((w) => w.work_date < kstDate()) /* ✏️ 사용자 요청 2026-12-13 (2): 일한 날이 있으면 남은 날을 모두 빼도 됨 */}
                  seats={waitSeats ?? undefined /* ✏️ 정기 개선 2026-12-14 10:35: 새로 추가 (지원 중인 근무만 · 확정 뒤에는 날을 더할 수 없어서 안 넘김) */}
                />
              </details>
            )}
            {/* 확정된 근무 취소: 담당자에게 바로 알림이 가고, 사유를 고를 수 있음 */}
            {/* 이미 근무한 기록이 있으면 취소는 안 됨 (눌러도 거절됨) → 취소 칸 대신 담당자에게 알리는 길만 */}
            {app.status === 'approved' && !ended && worked && (
              <details id="cant-worked" className="text-sm" data-cancel-worked /* ✏️ 정기 개선 2026-12-12 08:35: id 추가 (근무일 빼기로 갈 때 이 칸을 닫음) */>
                <summary className="cursor-pointer py-1 font-semibold text-sub">근무를 못 하게 됐어요</summary>
                <div className="mt-2 space-y-2 rounded-xl bg-bg p-3">
                  <p className="text-sub">근무한 기록이 있어 여기서는 취소할 수 없어요. 남은 근무를 못 하게 되면 담당자에게 알려 주세요.</p>
                  {/* ✏️ 정기 개선 2026-12-12 08:35: 여러 날 근무에서 남은 날이 2일 이상이면 못 가는 날만 빼는 길 (새로 추가)
                      ✏️ 사용자 요청 2026-12-13 (2): 이미 일한 날이 있으면 마지막 남은 하루도 뺄 수 있어서 남은 날이 1일이어도 보여 줌 — 예전: myLive.length > 1 */}
                  {dates.length > 1 && (myLive.length > 1 || (myLive.length === 1 && myWork.some((w) => w.work_date < kstDate()))) && <SkipDays />}
                  <Link href={`/me/chat?job=${job.id}`} className="btn-white btn-sm">
                    <Icon name="chat" /> 담당자에게 알리기
                  </Link>
                </div>
              </details>
            )}
            {app.status === 'approved' && !ended && !worked && (
              <details id="cant" className="scroll-mt-24 rounded-xl text-sm data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300 data-[hash-focus]:ring-offset-4" open={sp.cant === '1'} data-cant>
                <summary className="cursor-pointer py-1 font-semibold text-sub">근무를 못 하게 됐어요</summary>
                <form action={cancelApplication.bind(null, app.id)} className="mt-2 space-y-3 rounded-xl bg-bg p-3">
                  {/* 24시간 안에 시작하는(또는 이미 시작한) 근무: 갑자기 빠지면 대신할 사람을 못 구하니 먼저 전화하게 */}
                  {soonCancel && (
                    <div className="animate-pop rounded-xl bg-amber-50 px-3 py-2.5 text-amber-900" data-cancel-soon>
                      <b className="block font-semibold">{soonCancel.left}</b>
                      <span className="block text-xs">갑자기 빠지면 대신할 사람을 구하기 어려워요</span>
                      {soonCancel.phone && (
                        <a href={`tel:${soonCancel.phone.replace(/\D/g, '')}`} className="mt-2 inline-flex items-center gap-1 font-bold text-brand-700" data-cancel-call>
                          <Icon name="phone" /> 먼저 담당자에게 전화하기
                        </a>
                      )}
                    </div>
                  )}
                  {/* ✏️ 정기 개선 2026-12-12 08:35: 취소되는 근무 한 줄 (여러 날이면 '남은 근무 n일이 모두 취소돼요' + '하루만 못 가요? · 근무일 빼기') — 새로 추가 */}
                  <CancelScope days={myLive} time={`${hhmm(job.start_time)}~${hhmm(job.end_time)}`} canSkip={dates.length > 1} />
                  <p className="text-sub">취소하면 담당자에게 바로 알림이 가요. 사유를 고르면 담당자가 사정을 알 수 있어요.</p>
                  {/* ✏️ 정기 개선 2027-01-01 02:35 (새로 추가): 미리 취소하면 결근(노쇼)으로 세지 않음 — 성실 점수 계산(reliability)이 취소한 지원·뺀 날을 세지 않는 것과 같은 말 · 알바 공고만 */}
                  {!expert && (
                    <p className="flex items-start gap-1.5 text-xs break-keep text-emerald-700" data-cant-score>
                      <span aria-hidden className="shrink-0">✓</span>
                      <span className="min-w-0">
                        <span className="whitespace-nowrap">미리 알리면 노쇼로 세지 않아요 ·</span> <span className="whitespace-nowrap">성실 점수는 그대로예요</span>
                      </span>
                    </p>
                  )}
                  {/* ✏️ 정기 개선 2026-12-12 08:35: 사유 칩을 CancelReasons로 — 같은 칩 · '기타'를 고르면 짧게 적는 칸 (적은 말은 '기타 · …'로 같은 reason 칸에 담겨 감)
                      예전: <div className="flex flex-wrap gap-1.5">{CANCEL_REASONS.map((r) => <label><input type="radio" name="reason" value={r} …/><span className="chip …">{r}</span></label>)}</div> */}
                  <CancelReasons reasons={CANCEL_REASONS} />
                  <ConfirmSubmit className="btn-danger w-full" confirmText="한 번 더 누르면 확정 근무가 취소돼요">
                    확정 근무 취소하기
                  </ConfirmSubmit>
                </form>
              </details>
            )}
          </div>
        ) : wrongType ? (
          canApply && (
            <div className="card space-y-2 text-center">
              <p className="font-semibold">{expert ? '전문가 회원만 지원할 수 있는 의뢰예요' : '아르바이트 회원만 지원할 수 있는 공고예요'}</p>
              <p className="text-sm text-sub">
                {user.memberType === 'vendor'
                  ? '외주 업체는 담당 회사의 견적 요청으로 함께해요.'
                  : '내 정보에서 가입 유형을 바꾸면 지원할 수 있어요.'}
              </p>
              {user.memberType !== 'vendor' && (
                <Link href="/me/profile#type" className="btn-soft btn-sm">
                  가입 유형 바꾸기
                </Link>
              )}
            </div>
          )
        ) : ownJob ? (
          // 맡은 회사 공고는 근무자로 지원하지 않음 (자기 지원을 스스로 확정·기록 수정하지 않게) · 운영자는 모든 회사를 맡음
          canApply && (
            <div className="card space-y-2 text-center" data-own-job>
              <p className="font-semibold">{user?.isSuper ? '운영자 계정은 근무자로 지원하지 않아요' : '우리 회사 공고예요'}</p>
              <p className="text-sm text-sub">지원자는 관리자 화면에서 확인해 주세요</p>
              <a href="/api/view?to=admin" className="btn-soft btn-sm">
                관리자 화면으로
              </a>
            </div>
          )
        ) : needPhoto ? (
          // 얼굴 사진이 없으면 지원 칸 대신 사진 올리기 (올리면 바로 지원 칸이 나옴)
          canApply && (
            <div className="card space-y-3">
              <div>
                <p className="font-bold">📷 얼굴 사진을 먼저 올려 주세요</p>
                <p className="text-sm text-sub">올리면 바로 지원할 수 있어요</p>
              </div>
              <PhotoUpload userId={user.id} name={user.name} photoAt={null} doneKey={PHOTO_DONE_KEY} />
            </div>
          )
        ) : needIdentity ? (
          // 관리자로 가입한 계정은 근무자 정보(주민번호)가 없음 → 처음 한 번만 넣으면 바로 지원 칸
          canApply && <WorkerIdentityForm />
        ) : (
          canApply && (
            <form action={applyJob.bind(null, job.id)} className="card space-y-4">
              {/* 방금 사진을 올려 이 칸이 나타났으면 알려 줌 */}
              <PhotoDoneNote />
              {timingNote}
              {dates.length > 1 && (
                <ApplyDays
                  // ✏️ 정기 개선 2026-12-14 07:35: seats 추가 (확정 인원이 다 찬 여러 날 행사만 · 날마다 남은 자리) — 예전: ({ value: d, label: fmtDate(d), past: d < kstDate(), busy: busyOn(d) })
                  days={dates.map((d) => ({ value: d, label: fmtDate(d), past: d < kstDate(), busy: busyOn(d), seats: seats ? seats[d] : undefined }))}
                  perDay={shows(job, 'estimate') ? est.gross : null}
                />
              )}
              <div>
                <label className="label" htmlFor="message">
                  {expert ? '경력·장비 한마디 (선택)' : '한마디 (선택)'}
                </label>
                <input
                  id="message"
                  name="message"
                  className="input"
                  placeholder={expert ? '예) 공연 음향 7년, 장비 지참 가능' : '예) 행사 스태프 경험 3회, 운전 가능'}
                  maxLength={300}
                />
                {/* 전문가 의뢰는 회사가 고를 때 궁금한 말(경험·장비·포트폴리오)로 */}
                <MessageChips target="message" pro={expert} multiDay={dates.length > 1} last={lastMessage} />
              </div>
              {/* ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): '다른 역할도 할 수 있어요' 칩 + '다른 일 제안' (같은 행사 다른 역할이 있을 때만) */}
              {!expert && <ApplyRoleExtras job={job} roles={eventRoleJobs} />}
              {firstHere && (
                <p className="flex items-start gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub" data-first-company>
                  <Icon name="shield" className="mt-0.5 shrink-0 text-brand-600" />
                  <span className="min-w-0">
                    <b className="font-semibold text-ink">{company.company_name}</b>에 처음 지원해요
                    <span className="block text-xs">지원하면 이 회사 담당자가 내 정보를 봐요</span>
                  </span>
                </p>
              )}
              {/* ✏️ 정기 개선 2027-01-01 02:35 (새로 추가): 다시 지원하는 회사 — 담당자 지원자 목록에 보이는 내 레벨·점수 (같은 배지 · 0.25초 톡 · 움직임 줄이기면 바로) */}
              {myCoLevel && (
                <div className="flex animate-[pop_0.25s_var(--ease-spring)_both] items-start gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub motion-reduce:animate-none" data-apply-level={myCoLevel.level}>
                  <span aria-hidden className="shrink-0 text-base leading-5">
                    🐣
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <b className="font-semibold break-keep text-ink">{companyParts(company.company_name).core} 담당자에게</b>
                      <LevelBadge x={myCoLevel} />
                    </span>
                    <span className="mt-0.5 block truncate text-xs" data-apply-level-sub>
                      이 회사 기록만 봐요 · 근무 {myCoLevel.counts.shift}번
                    </span>
                    {/* 점수 전: 점은 따로 한 줄 (360px에서 '근무 n번'이 잘리지 않게) */}
                    {!myCoLevel.score && (
                      <span className="mt-1 flex items-center gap-1.5 text-xs" data-apply-level-dots>
                        <ScoreDots n={myCoLevel.counts.shift} />
                        <span className="tabular-nums">성실 점수까지 {Math.max(SCORE_MIN - myCoLevel.counts.shift, 1)}번 남았어요</span>
                      </span>
                    )}
                    {myCoLevel.score && (myCoLevel.score.tone === 'low' || myCoLevel.score.tone === 'ok') && scoreTip(myCoLevel.score) && (
                      <span className="mt-1 block text-xs break-keep text-amber-800" data-apply-level-tip>
                        💡 {scoreTip(myCoLevel.score)}
                      </span>
                    )}
                  </span>
                </div>
              )}
              {/* ✏️ 정기 개선 2026-12-09 21:35: 만 18세 미만 안내 (새로 더함 · 0.25초 톡 나타남 · 움직임 줄이기면 바로) */}
              {minor && (
                <div
                  className={`flex animate-[pop_0.25s_var(--ease-spring)_both] items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm ring-1 motion-reduce:animate-none ${
                    minor.limits.length ? 'bg-rose-50 text-rose-800 ring-rose-200/70' : 'bg-amber-50 text-amber-900 ring-amber-200/70'
                  }`}
                  data-apply-minor={minor.limits.length ? 'limit' : 'basic'}
                >
                  <span aria-hidden className="shrink-0 text-base">
                    {minor.limits.length ? '⚠️' : '📝'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold break-keep" data-apply-minor-title>
                      {minor.limits.length ? `만 ${minor.age}세는 이 근무에 제한이 있어요` : `만 ${minor.age}세 · 친권자 동의서가 필요해요`}
                    </b>
                    {minor.limits.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1" data-apply-minor-limits>
                        {minor.limits.map((l) => (
                          <span key={l} className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold ring-1 ring-rose-200">
                            {l}
                          </span>
                        ))}
                      </span>
                    )}
                    <span className={`mt-1 block text-xs break-keep ${minor.limits.length ? 'text-rose-700' : 'text-amber-800'}`} data-apply-minor-sub>
                      {minor.limits.length ? (
                        <>
                          <span className="block">지원 전에 담당자에게 먼저 물어봐 주세요</span>
                          <span className="block">친권자 동의서도 필요해요</span>
                        </>
                      ) : (
                        '가족관계증명서와 함께 담당자에게 내 주세요'
                      )}
                      {minor.age < 15 && <span className="block font-semibold">만 15세 미만은 취직인허증도 있어야 해요</span>}
                    </span>
                  </span>
                </div>
              )}
              {/* ✏️ 정기 개선 2026-12-07 23:35: 겹치는 내 근무가 있으면 지원 버튼 바로 위에 한 줄 (확정 → 빨강 · 지원만 → 주황) · 누르면 위 겹침 안내(#clash)로 올라감
                  · 0.2초 톡 나타남 (움직임 줄이기면 바로) · 다른 회사면 짧은 회사 이름 · 여러 건이면 '외 n건' */}
              {applyClash &&
                (() => {
                  const o = applyClash.m.job!
                  const approved = applyClash.m.status === 'approved'
                  const otherCo = o.company_id !== job.company_id && o.company?.company_name ? companyParts(o.company.company_name).core.trim() : null
                  return (
                    <a
                      href="#clash"
                      className={`flex animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm ring-1 transition active:scale-[0.98] motion-reduce:animate-none ${
                        approved ? 'bg-rose-50 text-rose-800 ring-rose-200/70' : 'bg-amber-50 text-amber-900 ring-amber-200/70'
                      }`}
                      data-apply-clash={approved ? 'approved' : 'applied'}
                      data-apply-clash-job={o.id}
                    >
                      <span aria-hidden className="shrink-0 text-base">
                        ⚠️
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block font-semibold" data-apply-clash-text>
                          <span className="inline-block">{approved ? '확정된 근무와' : '지원한 근무와'}</span>{' '}
                          <span className="inline-block">{applyClashWin && applyClashWin.min > 0 ? `${minutesText(applyClashWin.min)} 겹쳐요` : '겹쳐요'}</span>
                        </b>
                        <span className={`block truncate text-xs ${approved ? 'text-rose-700' : 'text-amber-800'}`} data-apply-clash-sub>
                          {otherCo && <b className="font-bold" data-apply-clash-co>{otherCo} · </b>}
                          {o.title}
                          {clashes.length > 1 && ` 외 ${clashes.length - 1}건`}
                        </span>
                      </span>
                      <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0 opacity-70" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 15l6-6 6 6" />
                      </svg>
                    </a>
                  )
                })()}
              {/* ✏️ 정기 개선 2026-12-30 22:35 — 새로 추가: 지원 버튼 바로 위 '지원하면 보통 n시간 안에 알려 줘요' (0.25초 톡 · 움직임 줄이기면 바로)
                  · 시작까지 남은 시간이 그보다 짧으면 주황 + '급하면 문의하기 ›' (이 공고 문의로) · 숫자는 회사 후기 화면에 이미 보이는 값과 같음 */}
              {replyPre != null && (
                <p
                  className={`flex animate-[pop_0.25s_var(--ease-spring)_both] items-start gap-2 rounded-xl px-3.5 py-2.5 text-[13px] motion-reduce:animate-none ${
                    replyUrgent ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200/70' : 'bg-bg text-sub'
                  }`}
                  data-apply-reply={replyUrgent ? 'urgent' : 'ok'}
                >
                  <Icon name="clock" className={`mt-0.5 shrink-0 ${replyUrgent ? 'text-amber-600' : 'text-mute'}`} />
                  <span className="min-w-0 flex-1 break-keep">
                    <span className="block">
                      지원하면 보통 <b className={`font-semibold ${replyUrgent ? '' : 'text-ink'}`}>{replySpan(replyPre)}</b> 안에 알려 줘요
                    </span>
                    {replyUrgent && preUntilMin != null && (
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-amber-800" data-apply-reply-urgent>
                        <span>시작까지 {minutesText(preUntilMin)} 남았어요</span>
                        <Link href={`/me/chat?job=${job.id}`} className="font-semibold whitespace-nowrap underline-offset-2 hover:underline" data-apply-reply-ask>
                          급하면 문의하기 ›
                        </Link>
                      </span>
                    )}
                  </span>
                </p>
              )}
              {/* 실수로 눌러 지원되지 않게: 첫 번째 누름은 확인 문구만, 한 번 더 눌러야 지원
                  ✏️ 정기 개선 2026-12-07 23:35: 확정된 근무와 겹치면 확인 말을 '겹쳐도 지원하려면 한 번 더'로 (그 밖엔 예전 그대로 '한 번 더 누르면 (의뢰에) 지원돼요') */}
              <ConfirmSubmit
                className="btn-primary w-full py-3.5 text-base"
                track={expert ? '의뢰 지원하기' : '지원하기'}
                confirmText={applyClash?.m.status === 'approved' ? '겹쳐도 지원하려면 한 번 더' : `한 번 더 누르면 ${expert ? '의뢰에 ' : ''}지원돼요`}
              >
                {expert ? `${user.name}님으로 의뢰 지원하기` : `${user.name}님으로 지원하기`}
              </ConfirmSubmit>
            </form>
          )
        )}
        {/* 문의하기 · 공유하기: 같은 모양 · 같은 너비 두 칸 (모양·크기가 달라 어수선해 보이지 않게 · UI 정리 2026-11-26) */}
        <div className="grid grid-cols-2 gap-2" data-job-foot>
          <Link
            href={user ? `/me/chat?job=${job.id}` : `/login?next=${encodeURIComponent(`/me/chat?job=${job.id}`)}`}
            className="btn-white btn-sm w-full"
          >
            <Icon name="chat" /> {expert ? '이 의뢰 문의하기' : '이 공고 문의하기'}
          </Link>
          <ShareButton title={job.title} text={`${job.title} · ${scheduleSummary(job)}`} path={path} className="btn-white btn-sm w-full" />
        </div>
      </div>
      {/* 지원·확정한 공고: 사진이 없으면 등록 창, 알림을 안 켰으면 켜기 권유 (공고마다 한 번)
          · 지금 근무 중이면 띄우지 않음 (근무 종료 버튼을 가리지 않게 · 사진 안내는 '내 근무' 카드로 계속) */}
      {activeApp && needPhoto && user && !liveAtt && <PhotoPrompt userId={user.id} name={user.name} />}
      {activeApp && app && user && asWorker && !liveAtt && (
        <PushNudge
          publicKey={pushPublicKey()}
          pro={expert}
          once={`job-${job.id}`}
          reason={app.status === 'approved' ? '근무 전날 안내와 시간 변경을 바로 알려 드려요' : '확정되면 바로 알려 드릴게요'}
        />
      )}
      {/* 다른 모집 중인 공고 (이 공고가 맞지 않을 때 바로 둘러보게) */}
      {others.length > 0 && (
        <section className="mt-8">
          <h2 className="section-title">{expert ? '다른 전문가 의뢰' : '다른 모집 중인 알바'}</h2>
          <div className="space-y-3">
            {others.map((j) => (
              <JobCard key={j.id} job={j} approved={otherCounts[j.id] ?? 0} worked={workedElsewhere(j)} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
