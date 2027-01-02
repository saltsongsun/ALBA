// ✏️ 새 파일 (정기 개선 2027-01-02 13:35)
// 근무자 단체방 머리 '오늘 내 근무' 한 줄 — 방에서 대화하다 출근·종료를 놓치지 않게
// · 이 방 공고(workerRoom으로 확정을 확인한 공고)에 대한 '내' 확정 지원·오늘 출퇴근 기록·답을 기다리는 근무시간 변경만 읽음
// · 모두 user_id + job_id + 그 공고 회사(company_id)로 거르고, 받은 뒤에도 회사·날짜·상태를 다시 확인함
// · 상태 판단은 관리자 문의함·근무자 상세와 같은 todayWorkLine (근무일을 고른 사람은 그 날만 · 날짜별 시간 · 동의한 변경 · '행사 끝날 때까지' 공고)
// · 읽기에 실패하면 null (방은 예전 그대로)
import { db } from './db'
import { isEndOpen } from './endOpen'
import { OUT_ASK_HEAD } from './signals'
import { todayWorkLine, type WorkAsk, type WorkAtt, type WorkJob, type WorkLine, type WorkMsg } from './todayWork'

export type RoomTodayJob = WorkJob & { company_id: string; day_times?: unknown }

export async function myRoomToday(userId: string, job: RoomTodayJob, today: string, now = Date.now()): Promise<WorkLine | null> {
  if (job.status === 'cancelled' || job.start_date > today || today > job.end_date) return null
  try {
    const [apps, atts, asks] = await Promise.all([
      db()
        .from('applications')
        .select('id, available_dates, status, company_id')
        .eq('user_id', userId)
        .eq('job_id', job.id)
        .eq('status', 'approved')
        .limit(5)
        .then((r) => (r.error ? null : ((r.data ?? []) as { id: string; available_dates: string[] | null; status: string; company_id: string }[]))),
      db()
        .from('attendance')
        .select('job_id, work_date, clock_in, clock_out, note, sched_start, sched_end, company_id')
        .eq('user_id', userId)
        .eq('job_id', job.id)
        .eq('work_date', today)
        .limit(5)
        .then((r) => (r.error ? null : ((r.data ?? []) as (WorkAtt & { company_id: string })[]))),
      db()
        .from('shift_changes')
        .select('job_id, work_date, start_time, end_time, created_at, status, company_id')
        .eq('user_id', userId)
        .eq('job_id', job.id)
        .eq('status', 'pending')
        .limit(20)
        .then(
          (r) => (r.error ? [] : ((r.data ?? []) as (WorkAsk & { status: string; company_id: string })[])),
          () => [] as (WorkAsk & { status: string; company_id: string })[],
        ),
    ])
    if (!apps || !atts) return null
    const app = apps.find((a) => a.status === 'approved' && a.company_id === job.company_id)
    if (!app) return null
    const mine = atts.filter((t) => t.company_id === job.company_id && t.job_id === job.id && (!t.work_date || t.work_date === today))
    // '행사 끝날 때까지' 공고를 근무 중일 때만: 출근한 뒤 담당자가 내 대화에 '🏁 근무 종료 확인'을 보냈는지 (내 대화 · 이 공고 글만 · 못 읽으면 예전처럼 '종료 안 누름')
    let msgs: WorkMsg[] = []
    let calmOff = false
    if (isEndOpen(job) && mine.some((t) => !t.clock_out)) {
      const r = await Promise.resolve(
        db()
          .from('messages')
          .select('job_id, body, created_at, from_admin, thread_user_id')
          .eq('thread_user_id', userId)
          .eq('job_id', job.id)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(50),
      )
        .then((x) => (x.error ? null : ((x.data ?? []) as (WorkMsg & { thread_user_id: string })[])))
        .catch(() => null)
      if (r) msgs = r.filter((m) => m.thread_user_id === userId && m.job_id === job.id && m.from_admin && typeof m.body === 'string' && m.body.startsWith(OUT_ASK_HEAD))
      else calmOff = true
    }
    const line = todayWorkLine(
      [{ job, available_dates: app.available_dates }],
      mine,
      msgs,
      today,
      now,
      { asks: asks.filter((k) => k.company_id === job.company_id && k.status === 'pending' && k.job_id === job.id), calmOff },
    )
    return line && line.state !== 'next' ? line : null
  } catch {
    return null
  }
}
