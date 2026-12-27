// ✏️ 정기 개선 2026-12-19 07:35 — 새 파일: 관리자 '진행·예정 행사 달력에 넣기' (여러 회사 행사를 하나의 달력 파일로)
//   근무자 '달력에 넣기'(/me/calendar/…)와 같은 달력 파일(lib/ics) · 이 파일은 관리자가 맡은 행사를 날마다 한 칸씩
//   - 어떤 행사가 들어가는지는 lib/adminCalendar (지금 보는 회사 + 내가 대표·관리자로 있는 다른 회사 · 모집 중·마감 · 오늘부터 120일)
//   - 회사가 두 곳 이상이면 일정 제목 앞에 회사 부르는 이름 ('테스트 · 행사 이름')
//   - 날마다 확정 인원 (그날 근무하는 사람만 · 지원 시 고른 날 기준) · 숫자만 (근무자 이름·번호는 넣지 않음)
//   - 일정 번호(UID)는 '공고-날짜' → 다시 넣어도 두 번 생기지 않고 새 내용으로 바뀜 (근무자 일정과 겹치지 않는 이름)
import { companyParts } from '@/components/CompanyMark'
import { adminCalendarJobs } from '@/lib/adminCalendar'
import { allByIds, db } from '@/lib/db'
import { phoneFmt } from '@/lib/format'
import { buildIcs } from '@/lib/ics'
import { headcountTbd } from '@/lib/jobFields'
import { jobDay } from '@/lib/pay' // ✏️ 정기 개선 2026-12-27 00:35: 날짜마다 시간이 다른 행사는 그날 시간으로 (새로 추가)
import { requireAdmin, siteOrigin } from '@/lib/session'

const MAX_EVENTS = 300
type App = { job_id: string; company_id: string; available_dates: string[] | null }

export async function GET() {
  const admin = await requireAdmin()
  const { rows, ids, names } = await adminCalendarJobs(admin)
  if (rows.length === 0) return new Response(null, { status: 404 })
  // 확정 인원 (그 공고들의 회사 것만 · 숫자만)
  const [apps, origin] = await Promise.all([
    allByIds<App>(
      rows.map((x) => x.j.id),
      (part, a, b) => db().from('applications').select('job_id, company_id, available_dates').in('job_id', part).in('company_id', ids).eq('status', 'approved').range(a, b),
    ).catch(() => [] as App[]),
    siteOrigin(),
  ])
  const byJob = new Map<string, (string[] | null)[]>()
  for (const a of apps) if (ids.includes(a.company_id)) byJob.set(a.job_id, [...(byJob.get(a.job_id) ?? []), a.available_dates])
  const multi = new Set(rows.map((x) => x.j.company_id)).size > 1
  const events = rows
    .flatMap(({ j, days }) => {
      const name = names.get(j.company_id) ?? ''
      const short = name ? companyParts(name).core.trim() || name : ''
      const title = multi && short ? `${short} · ${j.title}` : j.title
      const picks = byJob.get(j.id) ?? []
      const need = headcountTbd(j) || !(j.headcount > 0) ? '' : ` / 모집 ${j.headcount}명`
      return days.map((d) => ({
        uid: `job-${j.id}-${d}@socket-alba`,
        date: d,
        start: jobDay(j, d).start_time, // ✏️ 정기 개선 2026-12-27 00:35: 그날 시간 (예전: j.start_time — day_times를 읽고도 기본 시간만 썼음)
        end: jobDay(j, d).end_time, // ✏️ 정기 개선 2026-12-27 00:35: (예전: j.end_time)
        title,
        location: [j.location_name, j.address].filter(Boolean).join(' '),
        description: [
          name && `회사: ${name}`,
          j.meeting_point && `집결: ${j.meeting_point}`,
          `인원: 확정 ${picks.filter((p) => !p || p.includes(d)).length}명${need}`,
          j.manager_phone && `현장 담당: ${j.manager_name ?? ''} ${phoneFmt(j.manager_phone)}`.trim(),
          `관리: ${origin}/admin/jobs/${j.id}`,
        ]
          .filter(Boolean)
          .join('\n'),
      }))
    })
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    .slice(0, MAX_EVENTS)
  return new Response(buildIcs(events, multi ? '내 회사 행사' : `${admin.companyName} 행사`), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="happywork-events.ics"`,
      'Cache-Control': 'no-store',
    },
  })
}
