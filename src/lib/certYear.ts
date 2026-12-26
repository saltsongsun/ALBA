// ✏️ 정기 개선 2026-12-25 02:35 (새 파일): 회사별 근무확인서 묶음 — 한 회사에서 한 해 동안 일한 공고를 한 장에
//   지난 근무 화면의 '이 회사 근무확인서' 줄과 /print/certs 화면이 같은 셈을 쓰게 (줄의 숫자와 서류의 숫자가 다르지 않게)
//   공고 하나짜리 근무확인서(/print/cert)와 같은 기준: 종료 기록까지 있는 날만 (calcDay incomplete 아님) · 인정 시간(paidMin) 그대로 더하기
//   금액·세금은 다루지 않음 (일한 날·시간만)
import { calcDay } from '@/lib/pay'
import type { Attendance, Job } from '@/lib/types'

export type CertJob = { job: Job; first: string; last: string; days: number; paidMin: number }
export type CertYear = { y: string; jobs: CertJob[]; days: number; paidMin: number; first: string; last: string }

/** 공고별 출퇴근 기록 → 해(근무 날짜 기준)마다 공고 목록 (오래된 공고부터) · 최근 해부터 */
export function certYears(groups: { job: Job; rows: Attendance[] }[]): CertYear[] {
  const by = new Map<string, Map<string, CertJob>>()
  for (const { job, rows } of groups) {
    for (const r of rows) {
      const p = calcDay(job, r)
      if (p.incomplete) continue
      const y = r.work_date.slice(0, 4)
      const m = by.get(y) ?? new Map<string, CertJob>()
      const cur = m.get(job.id) ?? { job, first: r.work_date, last: r.work_date, days: 0, paidMin: 0 }
      cur.days += 1
      cur.paidMin += p.paidMin
      if (r.work_date < cur.first) cur.first = r.work_date
      if (r.work_date > cur.last) cur.last = r.work_date
      m.set(job.id, cur)
      by.set(y, m)
    }
  }
  return [...by.entries()]
    .map(([y, m]) => {
      const jobs = [...m.values()].sort((a, b) => a.first.localeCompare(b.first) || a.last.localeCompare(b.last))
      return {
        y,
        jobs,
        days: jobs.reduce((n, j) => n + j.days, 0),
        paidMin: jobs.reduce((n, j) => n + j.paidMin, 0),
        first: jobs.reduce((d, j) => (j.first < d ? j.first : d), jobs[0].first),
        last: jobs.reduce((d, j) => (j.last > d ? j.last : d), jobs[0].last),
      }
    })
    .sort((a, b) => b.y.localeCompare(a.y))
}

/** 처음 보여 줄 해: 올해 기록이 있으면 올해, 없으면 가장 최근 해 */
export function defaultCertYear(years: CertYear[], thisYear: string): CertYear | null {
  return years.find((x) => x.y === thisYear) ?? years[0] ?? null
}
