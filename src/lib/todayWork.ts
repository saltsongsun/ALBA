// ✏️ 새 파일 (정기 개선 2026-11-26 17:35)
// 근무자 한 사람의 '이 회사 오늘 근무' 한 줄 — 관리자 문의 대화 머리와 근무자 상세가 같은 기준으로 씀
// · 근무일을 고른 사람은 오늘이 그 날일 때만 '오늘' (아니면 다음 근무 날짜)
// · 시작 시각이 지났는데 출근 기록이 없으면 '출근 전'이 아니라 '미출근' (대시보드 '오늘 진행 행사' 전화 칩과 같은 기준)
// · 오늘 '늦어요'를 보냈으면 'HH:MM 도착', 현장 위치 확인을 요청했으면 '현장 확인 요청'을 짧게 함께
// 넘겨받는 자료는 모두 부르는 쪽에서 이 회사(company_id)로 거른 것이어야 함
import { workOver } from './pay'
import { shiftOf } from './pay' // ✏️ 정기 개선 2026-12-17 21:35: 동의한 근무시간 변경이 있으면 그 종료 시각으로
import { parseLate, signalOf } from './signals'
import { sickOf } from './signals' // ✏️ 사용자 요청 2026-12-13 (2): 아파서·다쳐서 먼저 귀가 상태
import { sickWord } from './signals' // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": '🙏 사정으로 귀가'
import { fmtDate, hhmm, kstAt, kstDate, kstTime } from './time'
import { jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { scheduledEnd } from './pay' // ✏️ 정기 개선 2026-12-29 20:35: 밤샘 근무는 다음 날 끝나는 시각으로 (새로 추가)
import { endOpenCalm } from './endOpen' // ✏️ 정기 개선 2026-12-29 20:35: '행사 끝날 때까지' 공고는 예정 종료 3시간 안·버튼 안 받았으면 '행사 진행 중' (새로 추가)
import { OUT_ASK_HEAD } from './signals' // ✏️ 정기 개선 2026-12-29 20:35: 근무 종료 버튼을 보냈는지 (새로 추가)
import type { JobCondition } from './types' // ✏️ 정기 개선 2026-12-29 20:35 (새로 추가)

// ✏️ 정기 개선 2026-12-29 20:35: conditions 더함 (없으면 예전과 같음 · '행사 끝날 때까지' 표시를 읽음) · 예전: … status: string }
export type WorkJob = { id: string; title: string; start_date: string; end_date: string; start_time: string; end_time: string; status: string; conditions?: JobCondition[] | null }
export type WorkApp = { job: WorkJob | null; available_dates?: string[] | null }
// ✏️ 사용자 요청 2026-12-13 (2): note 더함 (있으면 '아파서 귀가'를 '퇴근'과 다르게 보여 줌) · 예전: note 없음
export type WorkAtt = {
  job_id: string
  work_date?: string
  clock_in: string
  clock_out: string | null
  note?: string | null
  // ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 동의한 근무시간 변경 (있으면 '종료 시각 지남'을 그 시각으로 판단) · 예전: 없음
  sched_start?: string | null
  sched_end?: string | null
}
export type WorkMsg = { job_id: string | null; body: string; created_at: string; from_admin: boolean }
// ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 이 사람에게 보낸, 답을 기다리는 근무시간 변경 요청 (부르는 쪽에서 이 회사·이 사람 것만 거름)
export type WorkAsk = { job_id: string; work_date: string | null; start_time: string; end_time: string; created_at: string }

export type WorkLine = {
  /** 점 색 (bg-…) */
  dot: string
  /** 근무 중·미출근이면 점이 살짝 깜빡임 (움직임 줄이기면 점만) */
  live: boolean
  /** 굵게 보일 상태 한마디 */
  text: string
  /** 상태 뒤 짧은 덧말 (늦어요 · 현장 확인 요청) */
  told: { text: string; tone: string } | null
  title: string
  href: string
  state: 'working' | 'done' | 'before' | 'absent' | 'noRecord' | 'next'
  /**
   * ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 근무 중인데 종료 시각이 지남
   * noEnd: 그대로 '종료 안 누름' (주황) · wait: 더 늦게 끝나는 근무시간 변경에 답을 기다림 (관리자 홈 카드·근무자 상세와 같은 기준)
   * ✏️ 정기 개선 2026-12-29 20:35: calm 더함 — '행사 끝날 때까지' 공고 · 예정 종료 3시간 안 · 근무 종료 버튼 안 받음 → '행사 진행 중' (관리자 홈 카드와 같은 기준 endOpenCalm) · 예전: 'noEnd' | 'wait'
   */
  over?: 'noEnd' | 'wait' | 'calm'
  /**
   * ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가: 지난 시각 (HH:MM) · 관리자 문의 대화 '지금 보낼 버튼' 제안이 씀
   * 종료 안 누름이면 (동의한 변경이 있으면 그) 종료 시각 · 미출근이면 시작 시각 · 나머지는 없음
   */
  due?: string
}

const worksOn = (a: WorkApp, day: string) =>
  !!a.job && a.job.status !== 'cancelled' && a.job.start_date <= day && day <= a.job.end_date && (!a.available_dates?.length || a.available_dates.includes(day))

/** 이 사람의 다음 근무 날 (오늘 뒤 · 근무일을 골랐으면 그 날 중에서) */
function nextDay(a: WorkApp, today: string): string | null {
  const j = a.job
  if (!j || j.status === 'cancelled' || j.end_date <= today) return null
  if (a.available_dates?.length) return [...a.available_dates].filter((d) => d > today && d >= j.start_date && d <= j.end_date).sort()[0] ?? null
  return j.start_date > today ? j.start_date : null
}

// ✏️ 정기 개선 2026-12-17 21:35: more 더함 (asks: 답을 기다리는 근무시간 변경 · userId: 누르면 출퇴근 탭의 그 사람 줄로) · 예전: (apps, atts, msgs, today, now)
export function todayWorkLine(
  apps: WorkApp[],
  atts: WorkAtt[],
  msgs: WorkMsg[],
  today = kstDate(),
  now = Date.now(),
  // ✏️ 정기 개선 2026-12-29 20:35: calmOff 더함 (근무 종료 버튼 기록을 못 읽었으면 true → 예전처럼 '종료 안 누름') · 예전: { asks?, userId? }
  more: { asks?: WorkAsk[]; userId?: string; calmOff?: boolean } = {},
): WorkLine | null {
  const todays = apps.filter((a) => worksOn(a, today)).map((a) => a.job!) as WorkJob[]
  const attOf = (jobId: string) => atts.find((x) => x.job_id === jobId && (!x.work_date || x.work_date === today))
  if (todays.length) {
    // 오늘 근무가 둘이면: 지금 근무 중인 것 → 아직 안 끝난 것(이른 시작부터) → 마지막 것
    const byStart = [...todays].sort((x, y) => x.start_time.localeCompare(y.start_time))
    const job =
      byStart.find((j) => { const t = attOf(j.id); return !!t && !t.clock_out }) ??
      byStart.find((j) => !workOver(j, today, now)) ??
      byStart[byStart.length - 1]
    const att = attOf(job.id)
    const href = `/admin/jobs/${job.id}?tab=att&date=${today}`
    const base = { title: job.title, href, told: null }
    if (att) {
      // ✏️ 사용자 요청 2026-12-13 (2) "근무 상태 전환": 아파서·다쳐서 먼저 귀가한 기록은 '오늘 🤒 아파서 귀가 HH:MM' (하늘색 점) — 예전: 언제나 '오늘 퇴근 HH:MM'
      const sick = att.clock_out ? sickOf(att.note) : null
      // ✏️ (3): sickWord — 개인 사정이면 '오늘 🙏 사정으로 귀가' · 예전: ${sick === '다쳐서' ? '🩹 다쳐서' : '🤒 아파서'}
      if (sick) return { ...base, dot: 'bg-sky-500', live: false, text: `오늘 ${sickWord(sick)} 귀가 ${kstTime(att.clock_out!)}`, state: 'done' }
      if (att.clock_out) return { ...base, dot: 'bg-gray-400', live: false, text: `오늘 퇴근 ${kstTime(att.clock_out)}`, state: 'done' }
      // ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 근무 중인데 (동의한 변경이 있으면 그) 종료 시각이 지났으면 '오늘 근무 중 · 18:00 끝 · 종료 안 누름' (주황 점)
      //   더 늦게 끝나는 근무시간 변경에 답을 기다리면 '오늘 근무 중 · 19:00까지로 변경 동의 기다림' (shiftLink.waitingAsk와 같은 기준 · 바뀐 시간도 끝났으면 다시 '종료 안 누름')
      //   종료 안 누름이고 사람을 알면 누를 때 출퇴근 탭의 그 사람 줄로 바로 (고치기 칸이 열림)
      //   예전: 종료 시각과 상관없이 늘 '오늘 근무 중 · HH:MM 시작'
      const shift = shiftOf(job, att)
      if (workOver(shift, today, now)) {
        const ask = (more.asks ?? [])
          .filter((a) => a.job_id === job.id && (a.work_date === null || a.work_date === today))
          .sort((x, y) => y.created_at.localeCompare(x.created_at))[0]
        if (ask && !workOver({ start_time: ask.start_time, end_time: ask.end_time }, today, now)) {
          return { ...base, dot: 'bg-emerald-500', live: true, text: '오늘 근무 중', told: { text: `${hhmm(ask.end_time)}까지로 변경 동의 기다림`, tone: 'text-brand-700' }, state: 'working', over: 'wait' }
        }
        // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: '행사 끝날 때까지' 공고 · 예정 종료 3시간 안 · 출근한 뒤 근무 종료 버튼(🏁 근무 종료 확인)을 안 받았으면
        //   주황 '종료 안 누름' 대신 '오늘 근무 중 · 행사 진행 중 · 예정 18:00 지남' (초록 점 · 파란 덧말 · 관리자 홈 카드 '행사 진행 중'과 같은 기준)
        //   msgs에 관리자가 보낸 글이 있어야 함 (부르는 쪽에서 이 회사·이 사람 글만) · 버튼을 보냈으면 예전처럼 '종료 안 누름'
        const asked = msgs.some((m) => m.from_admin && m.job_id === job.id && m.body.startsWith(OUT_ASK_HEAD) && m.created_at > att.clock_in)
        if (!more.calmOff && endOpenCalm(job, scheduledEnd(shift, today).getTime(), asked, now)) {
          return { ...base, dot: 'bg-emerald-500', live: true, text: '오늘 근무 중', told: { text: `행사 진행 중 · 예정 ${hhmm(shift.end_time)} 지남`, tone: 'text-brand-700' }, state: 'working', over: 'calm', due: hhmm(shift.end_time) }
        }
        return {
          ...base,
          href: more.userId ? `${href}&fix=${more.userId}#att-${more.userId}` : href,
          dot: 'bg-amber-500',
          live: true,
          text: '오늘 근무 중',
          told: { text: `${hhmm(shift.end_time)} 끝 · 종료 안 누름`, tone: 'text-amber-700' },
          state: 'working',
          over: 'noEnd',
          due: hhmm(shift.end_time), // ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가
        }
      }
      return { ...base, dot: 'bg-emerald-500', live: true, text: `오늘 근무 중 · ${kstTime(att.clock_in)} 시작`, state: 'working' }
    }
    if (workOver(job, today, now)) return { ...base, dot: 'bg-amber-400', live: false, text: '오늘 근무 · 출근 기록 없음', state: 'noRecord' }
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, job.start_time) · hhmm(job.start_time)~hhmm(job.end_time))
    const day = jobDay(job, today)
    if (kstAt(today, day.start_time).getTime() > now) {
      return { ...base, dot: 'bg-amber-400', live: false, text: `오늘 ${hhmm(day.start_time)}~${hhmm(day.end_time)} · 출근 전`, state: 'before' }
    }
    // 시작했는데 출근 기록 없음: 오늘 이 공고로 보낸 마지막 늦어요/현장 확인 요청
    const last = msgs
      .filter((m) => !m.from_admin && m.job_id === job.id && kstDate(m.created_at) === today && ['late', 'arrive'].includes(signalOf(m.body) ?? ''))
      .sort((x, y) => y.created_at.localeCompare(x.created_at))[0]
    const kind = last ? signalOf(last.body) : null
    const eta = kind === 'late' ? parseLate(last!.body)?.eta : null
    return {
      ...base,
      dot: 'bg-rose-500',
      live: true,
      text: `미출근 · ${hhmm(day.start_time)} 시작`, // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: hhmm(job.start_time))
      told: kind === 'late' ? { text: eta ? `${eta} 도착` : '늦어요', tone: 'text-amber-700' } : kind === 'arrive' ? { text: '현장 확인 요청', tone: 'text-brand-700' } : null,
      state: 'absent',
      due: hhmm(day.start_time), // ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가 · ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: hhmm(job.start_time))
    }
  }
  const next = apps
    .map((a) => ({ a, d: nextDay(a, today) }))
    .filter((x): x is { a: WorkApp; d: string } => !!x.d)
    .sort((x, y) => x.d.localeCompare(y.d) || jobDay(x.a.job!, x.d).start_time.localeCompare(jobDay(y.a.job!, y.d).start_time))[0] // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: x.a.job!.start_time)
  if (!next) return null
  const j = next.a.job!
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: hhmm(j.start_time))
  return { dot: 'bg-sky-400', live: false, text: `다음 근무 ${fmtDate(next.d)} ${hhmm(jobDay(j, next.d).start_time)}`, told: null, title: j.title, href: `/admin/jobs/${j.id}`, state: 'next' }
}
