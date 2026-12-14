import { db } from '@/lib/db'
import { calcDay, OT_ASK_MIN } from '@/lib/pay'
import type { Attendance, Job } from '@/lib/types'

/**
 * ✏️ 정기 개선 2026-12-14 22:35 (새 파일): 담당자가 연장 근무를 인정해 '내가 맞아요, 확인'을 눌러 주길 기다리는 근무 수
 *   내 근무 화면 '⏱ 계약 시간 이후 근무 확인' 카드와 같은 기준 (퇴근 기록 있음 · 정산 전 · 담당자 인정(pending · admin) · 계약 종료 뒤 기록이 10분 이상)
 *   내 기록만 읽음 (user_id) · 금액·계산 규칙은 그대로 (calcDay로 '계약 종료 뒤 기록'만 셈) · 못 읽으면 0
 */
export async function otWaitCount(userId: string): Promise<number> {
  const { data } = await db().from('attendance').select('*').eq('user_id', userId).eq('ot_status', 'pending').eq('ot_by', 'admin').limit(30)
  const rows = ((data ?? []) as Attendance[]).filter((a) => a.user_id === userId && !!a.clock_out && !a.paid && a.ot_status === 'pending' && a.ot_by === 'admin')
  if (rows.length === 0) return 0
  const { data: js } = await db()
    .from('jobs')
    .select('*')
    .in('id', [...new Set(rows.map((a) => a.job_id))])
  const jobs = new Map(((js ?? []) as Job[]).map((j) => [j.id, j]))
  return rows.filter((a) => {
    const j = jobs.get(a.job_id)
    return !!j && calcDay(j, a).afterMin >= OT_ASK_MIN
  }).length
}
