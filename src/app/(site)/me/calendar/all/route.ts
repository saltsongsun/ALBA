// ✏️ 정기 개선 2026-12-19 04:35 — 새 파일: 확정된 근무를 휴대폰 달력에 한 번에 넣기 (여러 회사 근무를 하나의 파일로)
//   기존 '달력에 넣기'(/me/calendar/[id], 근무 하나씩)는 그대로 · 이 파일은 그 내용을 근무 여러 개로 묶은 것
//   - 본인 확정 지원만 (user_id = 로그인한 사람 · status = approved) · 오늘부터 · 내가 고른 근무 날만 · 취소된 공고 뺌
//   - 일정 번호(UID)를 근무 하나씩 넣을 때와 같게 → 이미 넣은 근무를 다시 넣어도 두 번 생기지 않고 새 내용으로 바뀜
//   - 회사가 두 곳 이상이면 일정 제목 앞에 회사 부르는 이름 ('테스트 · 행사 이름') — 달력만 보고도 어느 회사 근무인지
import { companyParts } from '@/components/CompanyMark'
import { getSettings } from '@/lib/data'
import { db } from '@/lib/db'
import { phoneFmt } from '@/lib/format'
import { buildIcs, upcomingWorkDays } from '@/lib/ics'
import { jobDay } from '@/lib/pay' // ✏️ 정기 개선 2026-12-27 00:35: 날짜마다 시간이 다른 공고는 그날 시간으로 (새로 추가)
import { getUser, siteOrigin } from '@/lib/session'
import { kstDate } from '@/lib/time'
import type { Job } from '@/lib/types'

type Row = { id: string; user_id: string; status: string; available_dates: string[] | null; position: string | null; job: Job | null }

export async function GET() {
  const user = await getUser()
  if (!user) return new Response(null, { status: 401 })
  const today = kstDate()
  const { data } = await db()
    .from('applications')
    .select('id, user_id, status, available_dates, position, job:jobs(*)')
    .eq('user_id', user.id)
    .eq('status', 'approved')
  // 한 번 더 확인 (본인 · 확정 · 공고 있음)
  const apps = ((data ?? []) as unknown as Row[]).filter((a): a is Row & { job: Job } => a.user_id === user.id && a.status === 'approved' && !!a.job)
  const rows = upcomingWorkDays(apps, today)
  if (rows.length === 0) return new Response(null, { status: 404 })
  const coIds = [...new Set(rows.map((r) => r.app.job.company_id).filter((x): x is string => !!x))]
  const [origin, cos] = await Promise.all([
    siteOrigin(),
    Promise.all(coIds.map(async (id) => [id, await getSettings(id).catch(() => null)] as const)).then((xs) => new Map(xs)),
  ])
  const multi = coIds.length > 1
  const events = rows.flatMap(({ app, days }) => {
    const job = app.job
    const company = (job.company_id && cos.get(job.company_id)) || null
    // 현장 담당 번호가 없으면 회사 문의 번호 (근무 하나씩 넣을 때와 같은 순서)
    const coPhone = company?.contact_phone || company?.company_phone || null
    const description = [
      company?.company_name && `회사: ${company.company_name}`,
      job.meeting_point && `집결: ${job.meeting_point}`,
      app.position && `배치: ${app.position}`,
      job.dress_code && `복장: ${job.dress_code}`,
      job.supplies && `준비물: ${job.supplies}`,
      job.manager_phone
        ? `담당: ${job.manager_name ?? ''} ${phoneFmt(job.manager_phone)}`.trim()
        : coPhone && `문의: ${(company?.contact_phone && company.contact_name) || company?.company_name || ''} ${phoneFmt(coPhone)}`.trim(),
      `출퇴근: ${origin}/me`,
    ]
      .filter(Boolean)
      .join('\n')
    const short = company?.company_name ? companyParts(company.company_name).core.trim() : ''
    const title = multi && short ? `${short} · ${job.title}` : job.title
    return days.map((d) => ({
      uid: `${app.id}-${d}@socket-alba`,
      date: d,
      start: jobDay(job, d).start_time, // ✏️ 정기 개선 2026-12-27 00:35: 그날 시간 (예전: job.start_time)
      end: jobDay(job, d).end_time, // ✏️ 정기 개선 2026-12-27 00:35: (예전: job.end_time)
      title,
      location: [job.location_name, job.address].filter(Boolean).join(' '),
      description,
    }))
  })
  return new Response(buildIcs(events), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="happywork.ics"`,
      'Cache-Control': 'no-store',
    },
  })
}
