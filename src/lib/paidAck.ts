import { db } from './db'
import { isPaidAck, PAID_ACK, SIGNAL } from './signals'

/**
 * ✏️ 정기 개선 2026-12-28 04:35 (새 파일): 근무자 '급여 받았어요' 확인
 *
 * 담당자가 정산 탭에서 지급 완료로 바꾸면 근무자 문의함에 '💸 급여 지급' 알림이 감 (lib · tellPaid).
 * 근무자가 '지난 근무'에서 '✓ 받았어요'를 누르면 그 공고 회사 문의함에 '💸 급여 받음' 글이 남음 (actions/worker · ackPaid).
 * 여기서는 그 두 글을 공고별로 짝지어 돌려줌 — 내 대화(thread_user_id)만 · 회사가 여럿이어도 공고(job_id)와 회사(company_id)로 나뉨.
 */

/** 최근 며칠 안에 받은 지급 알림만 '받았어요'를 물어봄 (오래된 근무까지 줄이 생기지 않게) */
export const PAID_ACK_DAYS = 30

export type PaidAck = {
  /** 지급 알림을 보낸 회사 (공고 회사와 같을 때만 줄을 보여 줌) */
  companyId: string | null
  /** 마지막 '💸 급여 지급' 알림 때 */
  paidAt: string
  /** 그 알림 뒤에 근무자가 '받았어요'를 보낸 때 (아직이면 null) */
  ackAt: string | null
}

type M = { job_id: string | null; company_id: string | null; body: string; created_at: string; from_admin: boolean }

/** 근무자 한 사람: 공고별 마지막 지급 알림과 그 뒤 '받았어요' (지급 알림이 없는 공고는 빠짐) */
export async function workerPaidAcks(userId: string): Promise<Map<string, PaidAck>> {
  const since = new Date(Date.now() - PAID_ACK_DAYS * 86_400_000).toISOString()
  const read = (fromAdmin: boolean, head: string) =>
    db()
      .from('messages')
      .select('job_id, company_id, body, created_at, from_admin')
      .eq('thread_user_id', userId)
      .eq('from_admin', fromAdmin)
      .like('body', `${head}%`)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(
        (r) => ((r.data ?? []) as M[]).filter((m) => m.from_admin === fromAdmin && m.created_at >= since),
        () => [] as M[],
      )
  const [paid, acks] = await Promise.all([read(true, SIGNAL.paid), read(false, PAID_ACK)])
  const out = new Map<string, PaidAck>()
  // 공고마다 가장 최근 지급 알림 (한 번 더 확인: 글 머리가 '💸 급여 지급'인 것만)
  for (const m of paid.filter((x) => x.body.startsWith(SIGNAL.paid)).sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    if (m.job_id && !out.has(m.job_id)) out.set(m.job_id, { companyId: m.company_id, paidAt: m.created_at, ackAt: null })
  }
  // 그 알림 뒤에 같은 회사로 보낸 '받았어요'만 짝지음
  for (const a of acks.filter((x) => isPaidAck(x.body))) {
    const p = a.job_id ? out.get(a.job_id) : undefined
    if (!p || a.created_at < p.paidAt || a.company_id !== p.companyId) continue
    if (!p.ackAt || a.created_at > p.ackAt) p.ackAt = a.created_at
  }
  return out
}
