// ✏️ 정기 개선 2026-12-19 07:35 — 새 파일: 관리자 '진행·예정 행사 달력에 넣기'에 들어갈 행사와 날 (공고 목록의 'n일' 숫자와 달력 파일이 같은 규칙을 쓰도록 한곳에)
//   - 지금 보는 회사 + 내가 대표·관리자로 있는 다른 회사만 (최고 관리자 권한으로만 보이는 회사는 뺌 · '같은 날 다른 행사'와 같은 기준)
//   - 모집 중·모집 마감 공고만 (임시저장·취소·종료 뺌) · 오늘부터 120일 안의 날만 · 지난 날 뺌
//   - 읽기만 (저장·확정 규칙은 그대로) · 못 읽으면 빈 목록
import 'server-only'
import { db } from './db'
import type { AdminUser } from './session'
import { dateList, kstDate } from './time'
import type { DayTimes } from './types' // ✏️ 정기 개선 2026-12-27 00:35: 새로 추가

export type CalJob = {
  id: string
  company_id: string
  title: string
  start_date: string
  end_date: string | null
  start_time: string
  end_time: string
  status: string
  location_name: string | null
  address: string | null
  meeting_point: string | null
  manager_name: string | null
  manager_phone: string | null
  headcount: number
  hidden_fields: string[] | null
  day_times?: DayTimes | null // ✏️ 정기 개선 2026-12-27 00:35: 이미 읽던 날짜별 시간을 타입에도 적음 (달력 파일이 그날 시간을 쓰게 · 새로 추가)
}

export const CAL_DAYS = 120

export async function adminCalendarJobs(admin: AdminUser): Promise<{ rows: { j: CalJob; days: string[] }[]; ids: string[]; names: Map<string, string> }> {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const ids = [admin.companyId, ...mine.map((c) => c.id)]
  const names = new Map<string, string>([[admin.companyId, admin.companyName], ...mine.map((c) => [c.id, c.name] as [string, string])])
  const today = kstDate()
  const until = new Date(Date.parse(today + 'T00:00:00Z') + CAL_DAYS * 86_400_000).toISOString().slice(0, 10)
  const r = await db()
    .from('jobs')
    .select('id, company_id, title, start_date, end_date, start_time, end_time, day_times, status, location_name, address, meeting_point, manager_name, manager_phone, headcount, hidden_fields') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
    .in('company_id', ids)
    .in('status', ['open', 'closed'])
    .gte('end_date', today)
    .lte('start_date', until)
    .order('start_date')
    .limit(200)
  if (r.error) return { rows: [], ids, names }
  // 한 번 더 확인 (내 회사 공고 · 모집 중·마감만)
  const rows = ((r.data ?? []) as CalJob[])
    .filter((j) => ids.includes(j.company_id) && (j.status === 'open' || j.status === 'closed'))
    .map((j) => ({ j, days: dateList(j.start_date, j.end_date || j.start_date).filter((d) => d >= today && d <= until) }))
    .filter((x) => x.days.length > 0)
  return { rows, ids, names }
}
