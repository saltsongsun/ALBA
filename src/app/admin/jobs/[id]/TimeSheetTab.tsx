/**
 * ✏️ 사용자 요청 2026-12-28 (새로 만듦) "여러 일 한탭에서 여러일자 / 여러사람 동시에 다르게 조정가능하게 해줘":
 * 출석 체크 탭의 '근무 시간 한 번에 고치기' 보기 (?tab=att&view=sheet)
 * page.tsx가 이 회사·이 공고로 이미 걸러 읽은 근무 기록을 한 번 더 걸러(공고·회사) 날짜·이름 순으로 표에 넘김.
 * 저장은 saveTimeSheet (서버에서 회사·공고를 다시 확인) · 급여 계산 규칙은 정산과 같은 것만 넘김
 */
import type { Attendance, Job } from '@/lib/types'
import type { WorkerLite } from './page'
import { saveTimeSheet } from '@/app/actions/admin'
import TimeSheet, { type SheetRow } from '@/components/TimeSheet'

export default function TimeSheetTab({ job, atts, users, date }: { job: Job; atts: Attendance[]; users: Map<string, WorkerLite>; date: string }) {
  const rows: SheetRow[] = atts
    .filter((a) => a.job_id === job.id && a.company_id === job.company_id)
    .map((a) => ({
      id: a.id,
      uid: a.user_id,
      name: users.get(a.user_id)?.name ?? '이름 없음',
      date: a.work_date,
      clockIn: a.clock_in,
      clockOut: a.clock_out,
      adjIn: a.adj_in,
      adjOut: a.adj_out,
      brk: a.break_override,
      extra: a.extra_pay ?? 0,
      ded: a.deduction ?? 0,
      note: a.note ?? '',
      paid: !!a.paid,
      otMin: a.ot_minutes ?? 0,
      otStatus: a.ot_status ?? null,
      schedStart: a.sched_start ?? null,
      schedEnd: a.sched_end ?? null,
    }))
    .sort((x, y) => x.date.localeCompare(y.date) || x.name.localeCompare(y.name, 'ko'))
  const dates = [...new Set(rows.map((r) => r.date))]
  // 금액 미리 보기용 계산 규칙 (공고의 다른 내용은 넘기지 않음)
  const rule = {
    pay_type: job.pay_type,
    hourly_wage: job.hourly_wage,
    daily_wage: job.daily_wage,
    break_mode: job.break_mode,
    break_minutes: job.break_minutes,
    round_unit: job.round_unit,
    early_clamp: job.early_clamp,
    start_time: job.start_time,
    end_time: job.end_time,
    day_times: job.day_times ?? null,
    premium_enabled: job.premium_enabled,
    allowance: job.allowance,
    tax_type: job.tax_type,
    employment_insurance: job.employment_insurance,
  }
  return (
    <TimeSheet
      action={saveTimeSheet.bind(null, job.id)}
      rule={rule}
      rows={rows}
      dates={dates}
      focus={dates.includes(date) ? date : null}
      backHref={`/admin/jobs/${job.id}?tab=att&date=${date}`}
    />
  )
}
