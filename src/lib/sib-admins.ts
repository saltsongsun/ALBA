// ✏️ 정기 개선 2026-12-31 08:35 새 파일
// 관리자 홈 '해피워크 시작하기'의 '함께 일할 관리자 초대' 아래 한 줄 — 내가 함께 맡은 다른 회사 관리자 중 이 회사엔 아직 없는 사람
// 회사 설정 '내 다른 회사 관리자 · 문자로 초대'(Team.tsx)와 같은 기준으로 셈 (그 화면 코드는 그대로 · 여기서는 이름과 수만):
//   · 지금 회사의 대표 관리자만 · 최고 관리자(둘러보는 회사)는 없음
//   · 다른 회사는 내가 소속된 곳만 (지금 회사 · 최고 관리자 권한 회사는 뺌)
//   · 나 · 이 회사 관리자 · 이 회사에 가입 신청한 사람은 뺌 · 쓰지 않는 계정 · 휴대폰 번호 없는 사람은 뺌 (문자로 초대할 수 없어서)
//   · 번호는 돌려주지 않음 (이름 · 수만) · 못 읽으면 null (한 줄이 안 보일 뿐 · 시작하기는 그대로)
import { db } from '@/lib/db'
import type { AdminUser } from '@/lib/session'

export type SibAdminsHint = { n: number; names: string[] }

export async function sibAdminsToInvite(admin: AdminUser): Promise<SibAdminsHint | null> {
  if (admin.isSuper) return null
  if (admin.companies.find((c) => c.id === admin.companyId)?.role !== 'owner') return null
  const sibCos = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  if (!sibCos.length) return null
  try {
    const [members, reqs, rows] = await Promise.all([
      db()
        .from('company_members')
        .select('user_id')
        .eq('company_id', admin.companyId)
        .then((r) => {
          if (r.error) throw r.error
          return (r.data ?? []) as { user_id: string }[]
        }),
      db()
        .from('company_join_requests')
        .select('user_id')
        .eq('company_id', admin.companyId)
        .then((r) => {
          if (r.error) throw r.error
          return (r.data ?? []) as { user_id: string }[]
        }),
      db()
        .from('company_members')
        .select('user_id, company_id, role')
        .in(
          'company_id',
          sibCos.map((c) => c.id),
        )
        .then((r) => {
          if (r.error) throw r.error
          return (r.data ?? []) as { user_id: string; company_id: string; role: string }[]
        }),
    ])
    const skip = new Set([admin.id, ...members.map((m) => m.user_id), ...reqs.map((r) => r.user_id)])
    // 한 번 더 확인: 내가 맡은 다른 회사 줄만 · 회사 목록 순서 → 대표 먼저 (설정 화면과 같은 순서)
    const order = new Map(sibCos.map((c, i) => [c.id, i]))
    const pick: string[] = []
    for (const m of rows
      .filter((x) => order.has(x.company_id) && !skip.has(x.user_id))
      .sort((a, b) => (order.get(a.company_id) ?? 0) - (order.get(b.company_id) ?? 0) || (a.role === b.role ? 0 : a.role === 'owner' ? -1 : 1)))
      if (!pick.includes(m.user_id)) pick.push(m.user_id)
    if (!pick.length) return null
    const users = await db()
      .from('users')
      .select('id, name, phone, active')
      .in('id', pick)
      .then((r) => {
        if (r.error) throw r.error
        return (r.data ?? []) as { id: string; name: string | null; phone: string | null; active: boolean | null }[]
      })
    const byId = new Map(users.map((u) => [u.id, u]))
    const names: string[] = []
    for (const uid of pick) {
      const u = byId.get(uid)
      if (!u || u.active === false || (u.phone ?? '').replace(/\D/g, '').length < 9) continue
      names.push(u.name?.trim() || '관리자')
    }
    return names.length ? { n: names.length, names } : null
  } catch {
    return null
  }
}
