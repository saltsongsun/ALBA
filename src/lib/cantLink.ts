// ✏️ 정기 개선 2026-12-12 08:35: 새 파일 — 내 근무 화면 '못 가요'·'못 가게 됐어요' 링크가 갈 곳
import { dateList } from '@/lib/time'

/**
 * 여러 날 확정 근무에서 하루 때문에 전부 취소하지 않게: 내 남은 근무일(오늘 포함)이 2일 이상이고 그날이 그중 하나면
 * 공고의 '근무일 빼기' 칸으로 (그날 체크를 풀어 둔 채 · ?skip=날짜#change-dates). 아니면 예전처럼 '근무를 못 하게 됐어요' 칸 (?cant=1#cant)
 */
export function cantHref(
  jobId: string,
  job: { start_date: string; end_date: string },
  avail: string[] | null | undefined,
  day: string,
  today: string,
): string {
  const live = (avail ?? dateList(job.start_date, job.end_date)).filter((d) => d >= today)
  if (job.start_date !== job.end_date && live.length > 1 && live.includes(day)) return `/jobs/${jobId}?skip=${day}#change-dates`
  return `/jobs/${jobId}?cant=1#cant`
}
