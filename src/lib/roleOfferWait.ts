import { db } from '@/lib/db'
import { isSibling, OFFER_DAYS, OFFER_HEAD, openOffer } from '@/lib/roles'
import type { Job } from '@/lib/types'
import { kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-24 04:35: 끝난 공고 빼기용 (예전: 없음)

/**
 * ✏️ 정기 개선 2026-12-23 07:35 (새 파일): 내가 아직 답하지 않은 '역할 제안' 수 — 홈 인사 줄 '역할 제안 n건'
 *   '내 근무' 맨 위 '🔁 다른 역할을 제안받았어요' 카드(RoleOfferCard)와 같은 기준:
 *   14일 안 담당자 제안 · 내가 '바꾸기/괜찮아요'로 답하지 않음 · 제안 보낸 회사의 공고 · 모집 중·마감 공고 · 같은 행사 다른 역할에 내 대기·확정 지원서가 있음
 *   ✏️ 정기 개선 2026-12-24 04:35: + 끝나지 않은 공고 (end_date가 오늘이거나 뒤 · 예전: 이 조건 없음)
 *   내 글(thread_user_id)·내 지원서(user_id)만 읽음 · 공고는 id로만 · 못 읽으면 0 · 숫자만 돌려줌
 */
type Msg = { body: string; from_admin: boolean; created_at: string; job_id: string | null; company_id: string }

export async function roleOfferWaitCount(userId: string): Promise<number> {
  const since = new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString()
  const { data: m } = await db()
    .from('messages')
    .select('body, from_admin, created_at, job_id, company_id')
    .eq('thread_user_id', userId)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(300)
  const msgs = ((m ?? []) as Msg[]).filter((x) => x.job_id) as (Msg & { job_id: string })[]
  const ids = [...new Set(msgs.filter((x) => x.from_admin && x.body.startsWith(OFFER_HEAD)).map((x) => x.job_id))]
  const open = ids.map((id) => ({ id, offer: openOffer(msgs, id) })).filter((o): o is { id: string; offer: Msg & { job_id: string } } => !!o.offer)
  if (!open.length) return 0
  const { data: a } = await db().from('applications').select('job_id, status, user_id').eq('user_id', userId).in('status', ['applied', 'approved']).limit(200)
  const apps = ((a ?? []) as { job_id: string; status: string; user_id: string }[]).filter((x) => x.user_id === userId && ['applied', 'approved'].includes(x.status))
  if (!apps.length) return 0
  const { data: js } = await db()
    .from('jobs')
    .select('*')
    .in('id', [...new Set([...open.map((o) => o.id), ...apps.map((x) => x.job_id)])])
  const jobs = new Map(((js ?? []) as Job[]).map((j) => [j.id, j]))
  const mine = apps.map((x) => jobs.get(x.job_id)).filter((j): j is Job => !!j)
  return open.filter(({ id, offer }) => {
    const to = jobs.get(id)
    // ✏️ 정기 개선 2026-12-24 04:35: 끝난 공고(end_date가 오늘 전)는 안 셈 — 카드·서버 '이 역할로 바꾸기'와 같은 기준 (예전: 상태만 봄)
    return !!to && to.company_id === offer.company_id && ['open', 'closed'].includes(to.status) && to.end_date >= kstDate() && mine.some((j) => isSibling(to, j))
  }).length
}
