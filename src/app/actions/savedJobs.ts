'use server'
// ✏️ 정기 개선 2026-12-30 16:35 — 새 파일: 홈 '관심 공고 ♥'에서 지금 목록에 없는 공고의 소식 (모집 중 · 마감 · 취소 · 끝남)
//   · 공고 화면(/jobs/[id])에서 누구나 볼 수 있는 것만: 상태 · 제목 · 시작/끝 날짜 (임시 저장 공고·없는 공고는 똑같이 '볼 수 없음')
//   · 로그인·권한·DB 구조와 상관없음 · 읽기만 함 · 한 번에 30개까지 · 같은 곳에서 1시간 120번까지
import { db } from '@/lib/db'
import { ipKey, overLimit } from '@/lib/ratelimit'
import { kstDate } from '@/lib/time'
import { isUuid } from '@/lib/validate'

export type SavedJobInfo = {
  id: string
  /** open 모집 중 · closed 모집 마감 · done 끝난 행사 · cancelled 취소 · ended 날짜 지남 · gone 볼 수 없음 */
  s: 'open' | 'closed' | 'done' | 'cancelled' | 'ended' | 'gone'
  t?: string
  d?: string
  e?: string
}

export async function savedJobsInfo(ids: unknown): Promise<SavedJobInfo[] | null> {
  if (!Array.isArray(ids)) return null
  const list = [...new Set(ids.filter((x): x is string => typeof x === 'string' && isUuid(x)))].slice(0, 30)
  if (list.length === 0) return []
  if (await overLimit(await ipKey('saved-jobs'), 120, 3600)) return null
  const { data, error } = await db().from('jobs').select('id, title, status, start_date, end_date').in('id', list)
  if (error || !data) return null
  const today = kstDate()
  const byId = new Map((data as { id: string; title: string; status: string; start_date: string; end_date: string }[]).map((j) => [j.id, j]))
  return list.map((id): SavedJobInfo => {
    const j = byId.get(id)
    if (!j || !['open', 'closed', 'done', 'cancelled'].includes(j.status)) return { id, s: 'gone' }
    const s = j.end_date && j.end_date < today ? 'ended' : (j.status as SavedJobInfo['s'])
    return { id, s, t: j.title, d: j.start_date, e: j.end_date }
  })
}
