// ✏️ 정기 개선 2027-01-02 22:35 — 새 파일 (예전: 회원 탈퇴 칸은 비밀번호만 받고, 남은 확정 근무는 알려 주지 않음)
//
// 내 정보 › 회원 탈퇴 칸에 보여 줄 '아직 남은 일' — 내 지원만 읽음 (user_id = 나).
// · 확정된 근무 중 오늘 이후 근무일이 남은 것 (취소·끝난 공고 빼고 · 고른 날이 있으면 그 날만)
//   → 탈퇴 서버 규칙은 '지원 중'만 취소하고 확정은 그대로 두어서, 말없이 탈퇴하면 담당자는 모르고 기다림
// · 지원 중(결과 기다림)인 것 — 탈퇴하면 함께 없어짐
// 탈퇴 규칙·서버(withdraw)·DB는 그대로. 못 읽으면 null → 예전 화면 그대로.
import { db } from '@/lib/db'
import { cantHref } from '@/lib/cantLink'
import { dateList, fmtDate, kstDate } from '@/lib/time'
import { companyParts } from '@/components/CompanyMark'

export type WithdrawLeft = {
  /** 확정된 근무 (남은 근무일이 있는 공고 수) */
  approved: number
  /** 가장 가까운 확정 근무 — 그 공고의 '못 가요' 칸으로 */
  next: { href: string; day: string; title: string; company: string } | null
  /** 지원 중 (결과 기다림) */
  applied: number
}

type Row = {
  status: string
  available_dates: string[] | null
  job: { id: string; title: string; start_date: string; end_date: string; status: string; company: { company_name: string | null } | null } | null
}

export async function withdrawLeft(userId: string): Promise<WithdrawLeft | null> {
  const { data, error } = await db()
    .from('applications')
    .select('status, available_dates, job:jobs(id, title, start_date, end_date, status, company:companies(company_name))')
    .eq('user_id', userId)
    .in('status', ['approved', 'applied'])
  if (error || !data) return null
  const today = kstDate()
  let approved = 0
  let applied = 0
  let next: (WithdrawLeft['next'] & { at: string }) | null = null
  for (const a of data as unknown as Row[]) {
    const j = a.job
    if (!j || j.status === 'cancelled' || j.status === 'done' || j.end_date < today) continue
    if (a.status === 'applied') {
      applied++
      continue
    }
    const live = (a.available_dates?.length ? a.available_dates : dateList(j.start_date, j.end_date)).filter((d) => d >= today).sort()
    if (!live.length) continue
    approved++
    if (!next || live[0] < next.at) {
      const co = j.company?.company_name ?? ''
      next = { at: live[0], day: fmtDate(live[0]), title: j.title, company: co ? companyParts(co).core || co : '', href: cantHref(j.id, j, a.available_dates, live[0], today) }
    }
  }
  return { approved, applied, next: next ? { href: next.href, day: next.day, title: next.title, company: next.company } : null }
}
