// ✏️ 정기 개선 2026-12-18 10:35 (새 파일): 내 정보 '행사 경력'에 넣을 수 있는 '이 앱에서 일한 행사'
//   여러 회사에서 일했어도 한 번에 — 근무 기록(출근한 날)이 있고 끝난 공고만 · 내 기록만 (user_id)
//   회사 이름은 넣지 않음 (경력은 내가 지원하는 다른 회사도 보는 칸이라 · 근무자가 원하면 직접 적음)
//   보여 주기만 · 저장은 근무자가 '+ 넣기' 뒤 '경력 저장'을 눌러야 (예전 저장 방식 그대로)
import 'server-only'
import type { Career } from './careers'
import { db } from './db'
import { kstDate } from './time'

export type CareerSuggest = Career & { id: string }

type Row = {
  job_id: string
  work_date: string
  clock_in: string | null
  clock_out: string | null
  adj_out: string | null
  job: { id: string; title: string; event_name: string | null; task: string | null; end_date: string } | null
}

/** '관람객 안내, 동선 통제, 부스 운영 보조' → 40자 안에서 쉼표 단위로 자름 */
function roleOf(task: string | null): string {
  const t = (task ?? '').replace(/\s+/g, ' ').trim()
  if (t.length <= 40) return t
  const cut = t.slice(0, 40)
  const at = Math.max(cut.lastIndexOf(','), cut.lastIndexOf('·'), cut.lastIndexOf('/'))
  return (at > 8 ? cut.slice(0, at) : cut).trim()
}

/** 행사 이름에서 앞의 연도를 뺀 부분이 공고 제목에 있으면 그 뒤 말이 역할 (예: '…대축전 행사장 안내 스태프' → '행사장 안내 스태프') */
function roleFromTitle(title: string, event: string): string {
  const core = event.replace(/^\s*(19|20)\d{2}\s*(년)?\s*/, '').trim()
  if (core.length >= 2 && title.includes(core)) return title.replace(core, '').replace(/^[\s·:,-]+|[\s·:,-]+$/g, '').slice(0, 40)
  return ''
}

/** 근무한 날들 → '2026.12.18' / '2026.12 · 3일' / '2026.11~12 · 5일' / '2025.12~2026.1 · 5일' */
export function periodOf(days: string[]): string {
  const s = [...new Set(days)].sort()
  if (!s.length) return ''
  const [y1, m1, d1] = s[0].split('-')
  if (s.length === 1) return `${y1}.${m1}.${d1}`
  const [y2, m2] = s[s.length - 1].split('-')
  const span = y1 === y2 ? (m1 === m2 ? `${y1}.${m1}` : `${y1}.${m1}~${m2}`) : `${y1}.${m1}~${y2}.${Number(m2)}`
  return `${span} · ${s.length}일`
}

/** 같은 경력인지 (띄어쓰기 무시한 행사 이름 + 기간의 연.월) — 이미 넣은 것은 '✓ 넣음' */
export const careerKey = (c: Pick<Career, 'event' | 'period'>) => `${c.event.replace(/\s+/g, '')}|${c.period.slice(0, 7)}`

/** 내가 일한 행사 (가장 최근 것부터 · 최대 limit개) — 못 읽으면 빈 목록 */
export async function workedCareers(userId: string, limit = 6): Promise<CareerSuggest[]> {
  const today = kstDate()
  const r = await db()
    .from('attendance')
    .select('job_id, work_date, clock_in, clock_out, adj_out, job:jobs(id, title, event_name, task, end_date)')
    .eq('user_id', userId)
    .order('work_date', { ascending: false })
    .limit(500)
  if (r.error || !r.data) return []
  const byJob = new Map<string, { job: NonNullable<Row['job']>; days: string[]; live: boolean }>()
  for (const a of r.data as unknown as Row[]) {
    if (!a.job || !a.clock_in) continue
    const g = byJob.get(a.job_id) ?? { job: a.job, days: [], live: false }
    g.days.push(a.work_date)
    // 오늘 아직 종료를 안 눌렀으면 끝난 근무가 아님
    if (a.work_date === today && !a.clock_out && !a.adj_out) g.live = true
    byJob.set(a.job_id, g)
  }
  const out: CareerSuggest[] = []
  for (const [id, g] of byJob) {
    // 행사가 끝난 공고만 (오늘 끝나는 공고는 오늘 종료까지 눌렀을 때)
    if (g.job.end_date > today || g.live) continue
    const event = (g.job.event_name?.trim() || g.job.title.trim()).slice(0, 60)
    const role = roleOf(g.job.task) || (g.job.event_name?.trim() ? roleFromTitle(g.job.title, g.job.event_name) : '')
    out.push({ id, event, period: periodOf(g.days).slice(0, 30), role })
  }
  // 가장 최근에 일한 것부터 (기간 문자열이 아니라 마지막 근무 날로)
  const last = (id: string) => byJob.get(id)!.days.reduce((a, b) => (a > b ? a : b))
  return out.sort((a, b) => last(b.id).localeCompare(last(a.id))).slice(0, limit)
}
