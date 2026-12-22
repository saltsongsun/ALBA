// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 근무자 '내 근무' 맨 위 '🔁 역할 제안' 칸
//   · 담당자가 같은 행사의 다른 역할(예: 설치 → 운영)을 제안했을 때만 보임 (14일 안 · 아직 답 안 한 것만 · 내 지원서가 있는 회사만)
//   · 지금 역할 시간·급여(줄 긋기) → 제안 역할 시간·급여를 나란히 → [이 역할로 바꾸기] [괜찮아요]
//   · 바로 가기(문의 버튼 · 알림)로 오면 칸 둘레가 한 번 반짝임 · 움직임: 0.25초 톡 · 움직임 줄이기면 없음
import { passRoleOffer, takeRoleOffer } from '@/app/actions/roles'
import { CompanyLabel } from '@/components/CompanyMark'
import HashFlash from '@/components/HashFlash'
import { SubmitButton } from '@/components/ui'
import { db } from '@/lib/db'
import { won } from '@/lib/format'
import { isSibling, OFFER_DAYS, OFFER_HEAD, openOffer, roleOf } from '@/lib/roles'
import { fmtDateRange, hhmm } from '@/lib/time'
import type { Job } from '@/lib/types'

type Msg = { body: string; from_admin: boolean; created_at: string; job_id: string | null; company_id: string }
type MyApp = { id: string; job_id: string; status: string; job: (Job & { company?: { company_name: string } | null }) | null }

const pay = (j: Job) => (j.pay_type === 'daily' ? `일급 ${won(j.daily_wage)}` : `시급 ${won(j.hourly_wage)}`)

export default async function RoleOfferCard({ userId }: { userId: string }) {
  const since = new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString()
  const msgs = ((await db()
    .from('messages')
    .select('body, from_admin, created_at, job_id, company_id')
    .eq('thread_user_id', userId)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(300)
    .then((r) => r.data ?? [])) as Msg[]).filter((m) => m.job_id)
  const ids = [...new Set(msgs.filter((m) => m.from_admin && m.body.startsWith(OFFER_HEAD)).map((m) => m.job_id as string))]
  const open = ids.map((id) => ({ id, offer: openOffer(msgs as (Msg & { job_id: string })[], id) })).filter((o) => o.offer)
  if (!open.length) return null
  const [targets, mine] = await Promise.all([
    db()
      .from('jobs')
      .select('*, company:companies(company_name)')
      .in('id', open.map((o) => o.id))
      .then((r) => (r.data ?? []) as (Job & { company?: { company_name: string } | null })[]),
    db()
      .from('applications')
      .select('id, job_id, status, job:jobs(*, company:companies(company_name))')
      .eq('user_id', userId)
      .in('status', ['applied', 'approved'])
      .limit(200)
      .then((r) => (r.data ?? []) as unknown as MyApp[]),
  ])
  const items = open
    .map(({ id, offer }) => {
      const to = targets.find((t) => t.id === id)
      // 제안을 보낸 회사의 공고만 · 아직 모집 중·마감이고 끝나지 않은 것만 · 내 지원서(같은 행사 다른 역할)가 있을 때만
      if (!to || to.company_id !== offer!.company_id || !['open', 'closed'].includes(to.status)) return null
      const from = mine.find((a) => a.job && isSibling(to, a.job))
      if (!from?.job) return null
      return { to, from: from.job, status: from.status }
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
  if (!items.length) return null
  return (
    <section id="role-offer" data-target-ring className="card animate-pop scroll-mt-24 space-y-3 bg-brand-50/40 ring-brand-100" data-role-offer-card>
      <div>
        <h2 className="font-bold">🔁 다른 역할을 제안받았어요</h2>
        <p className="text-sm text-sub">바꾸면 시간·급여가 새 역할 기준으로 바뀌어요. 그대로 하려면 ‘괜찮아요’를 눌러 주세요.</p>
      </div>
      <HashFlash id="role-offer" pick="[data-role-offer-item]" />
      {items.map(({ to, from, status }) => (
        <div key={to.id} className="space-y-2.5 rounded-xl bg-white p-3.5 text-sm" data-role-offer-item={roleOf(to) ?? ''}>
          <p className="font-semibold">{to.event_name || to.title}</p>
          {to.company && <CompanyLabel name={to.company.company_name} />}
          <div className="grid grid-cols-[auto_1fr] items-baseline gap-x-2 gap-y-1">
            <span className="text-xs text-mute">지금</span>
            <span className="text-mute line-through" data-role-from>
              ‘{roleOf(from)}’ · {hhmm(from.start_time)}~{hhmm(from.end_time)} · {pay(from)}
            </span>
            <span className="text-xs font-semibold text-brand-700">제안</span>
            <b className="text-brand-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-role-to>
              ‘{roleOf(to)}’ · {hhmm(to.start_time)}~{hhmm(to.end_time)} · {pay(to)}
            </b>
          </div>
          <p className="text-xs text-mute">
            {fmtDateRange(to.start_date, to.end_date)} · {status === 'approved' ? '확정된 그대로 옮겨져요' : '확정 대기 그대로 옮겨져요'}
          </p>
          <div className="flex gap-2">
            <form action={takeRoleOffer.bind(null, to.id)} className="flex-1">
              <SubmitButton className="btn-primary w-full" pendingText="바꾸는 중…">
                이 역할로 바꾸기
              </SubmitButton>
            </form>
            <form action={passRoleOffer.bind(null, to.id)}>
              <SubmitButton className="btn-soft" pendingText="보내는 중…">
                괜찮아요
              </SubmitButton>
            </form>
          </div>
        </div>
      ))}
    </section>
  )
}
