// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 근무자 '내 근무' 맨 위 '🔁 역할 제안' 칸
//   · 담당자가 같은 행사의 다른 역할(예: 설치 → 운영)을 제안했을 때만 보임 (14일 안 · 아직 답 안 한 것만 · 내 지원서가 있는 회사만)
//   · 지금 역할 시간·급여(줄 긋기) → 제안 역할 시간·급여를 나란히 → [이 역할로 바꾸기] [괜찮아요]
//   · 바로 가기(문의 버튼 · 알림)로 오면 칸 둘레가 한 번 반짝임 · 움직임: 0.25초 톡 · 움직임 줄이기면 없음
//   ✏️ 정기 개선 2026-12-23 03:35: 비교 칩 줄 더함 (예전: 없음)
//   · '하루 약 +n원'(초록) / '하루 약 −n원'(노랑) — 두 공고 모두 '예상 금액'을 보여 주는 공고일 때만 (공고 숨김 설정 따름)
//   · '근무 8시간 → 6시간' — 쉬는 시간 뺀 일하는 시간이 다를 때만
//   · 'M/D까지 답하기' — 제안은 14일 뒤 사라짐 · 이틀 안 남으면 노랑 · 칩은 0.25초 톡 (움직임 줄이기면 없음)
//   ✏️ 정기 개선 2026-12-23 07:35: '이 역할로 바꾸기'는 두 번 눌러야 바뀜 (예전: 한 번 누르면 바로 바뀜)
//   · 첫 누름 → '한 번 더 누르면 바꿔요' + 4초 동안 버튼 아래 막대가 줄어듦 (다른 두 번 누름 버튼과 같은 방식 · 움직임 줄이기면 막대 없음)
//   · 시간·급여·확정 상태가 한꺼번에 바뀌는 일이라 스크롤하다 잘못 눌러도 바로 바뀌지 않게
import { passRoleOffer, takeRoleOffer } from '@/app/actions/roles'
import { CompanyLabel } from '@/components/CompanyMark'
import HashFlash from '@/components/HashFlash'
import { ConfirmSubmit, SubmitButton } from '@/components/ui' // ✏️ 정기 개선 2026-12-23 07:35: ConfirmSubmit 더함 (예전: SubmitButton만)
import { db } from '@/lib/db'
import { won } from '@/lib/format'
import { isSibling, OFFER_DAYS, OFFER_HEAD, openOffer, roleOf } from '@/lib/roles'
import { DayTimesMark } from '@/components/DayTimesNote' // ✏️ 정기 개선 2026-12-27 00:35: 날짜마다 시간이 다른 역할 표시 (새로 추가)
import { fmtDate, fmtDateRange, hhmm, kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-23 03:35: fmtDate·kstDate 더함 (예전: fmtDateRange, hhmm)
import { estimateDay } from '@/lib/pay' // ✏️ 정기 개선 2026-12-23 03:35 (예전: 없음)
import { shows } from '@/lib/jobFields' // ✏️ 정기 개선 2026-12-23 03:35 (예전: 없음)
import type { Job } from '@/lib/types'

type Msg = { body: string; from_admin: boolean; created_at: string; job_id: string | null; company_id: string }
type MyApp = { id: string; job_id: string; status: string; job: (Job & { company?: { company_name: string } | null }) | null }

const pay = (j: Job) => (j.pay_type === 'daily' ? `일급 ${won(j.daily_wage)}` : `시급 ${won(j.hourly_wage)}`)

// ✏️ 정기 개선 2026-12-23 03:35 (새로 추가 · 예전: 없음): 지금 역할 ↔ 제안 역할 비교 (하루 금액 · 일하는 시간)
//   하루 금액은 두 공고 모두 '예상 금액'을 숨기지 않았을 때만 · 계산은 공고 화면과 같은 estimateDay (계산 규칙 그대로)
function compare(from: Job, to: Job) {
  const a = estimateDay(from)
  const b = estimateDay(to)
  const money = shows(from, 'estimate') && shows(to, 'estimate') && a.gross > 0 && b.gross > 0 ? b.gross - a.gross : null
  const hours = (m: number) => `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`
  return { money, time: a.paidMin !== b.paidMin && a.paidMin > 0 && b.paidMin > 0 ? `근무 ${hours(a.paidMin)} → ${hours(b.paidMin)}` : null }
}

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
      // ✏️ 정기 개선 2026-12-24 04:35: 끝난 공고(end_date가 오늘 전)는 뺌 — 서버 '이 역할로 바꾸기'(takeRoleOffer)와 같은 기준 · 눌러도 '이제 모집하지 않아요'만 나오던 카드 (예전: 상태만 봄 — `!['open', 'closed'].includes(to.status)`)
      if (!to || to.company_id !== offer!.company_id || !['open', 'closed'].includes(to.status) || to.end_date < kstDate()) return null
      const from = mine.find((a) => a.job && isSibling(to, a.job))
      if (!from?.job) return null
      return { to, from: from.job, status: from.status, sentAt: offer!.created_at } // ✏️ 정기 개선 2026-12-23 03:35: sentAt 더함 (답 기한 계산 · 예전: { to, from, status })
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
      {/* ✏️ 정기 개선 2026-12-23 03:35: sentAt 더함 · 예전: items.map(({ to, from, status }) => ( */}
      {items.map(({ to, from, status, sentAt }) => (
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
          {/* ✏️ 정기 개선 2026-12-23 03:35 (새로 추가): 비교 칩 줄 — 하루 금액 차이 · 일하는 시간 · 답 기한 */}
          <DiffChips from={from} to={to} sentAt={sentAt} />
          <p className="text-xs text-mute">
            {fmtDateRange(to.start_date, to.end_date)} · {status === 'approved' ? '확정된 그대로 옮겨져요' : '확정 대기 그대로 옮겨져요'}
          </p>
          <div className="flex gap-2">
            <form action={takeRoleOffer.bind(null, to.id)} className="flex-1">
              {/* ✏️ 정기 개선 2026-12-23 07:35: 두 번 눌러 바꾸기 · 예전: <SubmitButton className="btn-primary w-full" pendingText="바꾸는 중…">이 역할로 바꾸기</SubmitButton> */}
              <ConfirmSubmit className="btn-primary w-full" confirmText="한 번 더 누르면 바꿔요" track="이 역할로 바꾸기">
                이 역할로 바꾸기
              </ConfirmSubmit>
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

// ✏️ 정기 개선 2026-12-23 03:35 (새로 추가 · 예전: 없음): 비교 칩 줄 · 한두 낱말 칩만 · 360px에서 줄바꿈
function DiffChips({ from, to, sentAt }: { from: Job; to: Job; sentAt: string }) {
  const { money, time } = compare(from, to)
  // ✏️ 정기 개선 2026-12-24 04:35: 답 기한 = 제안 14일 뒤와 그 공고 마지막 날 중 이른 날 (공고가 먼저 끝나면 그날까지만 바꿀 수 있어요 · 예전: 제안 14일 뒤만)
  const due14 = kstDate(new Date(new Date(sentAt).getTime() + OFFER_DAYS * 86_400_000))
  const due = to.end_date < due14 ? to.end_date : due14
  const left = Math.round((new Date(`${due}T00:00:00+09:00`).getTime() - new Date(`${kstDate()}T00:00:00+09:00`).getTime()) / 86_400_000)
  const chip = 'badge animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none'
  return (
    <div className="flex flex-wrap gap-1" data-role-diff>
      {money !== null && money !== 0 && (
        <span className={`${chip} ${money > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`} data-role-diff-money={money > 0 ? 'up' : 'down'}>
          하루 약 {money > 0 ? '+' : '−'}
          {won(Math.abs(money))}
        </span>
      )}
      {time && (
        <span className={`${chip} bg-bg text-sub`} style={{ animationDelay: '40ms' }} data-role-diff-time>
          {time}
        </span>
      )}
      {/* ✏️ 정기 개선 2026-12-27 00:35 (새로 더함): 제안 역할이 날짜마다 시간이 다르면 '날짜별 시간' 칩 (위 '제안' 줄 시간은 기본 시간 · 없으면 안 보임) */}
      <DayTimesMark job={to} short className="animate-[pop_0.25s_var(--ease-spring)_both] [animation-delay:60ms] motion-reduce:animate-none" />
      <span
        className={`${chip} ${left <= 2 ? 'bg-amber-50 text-amber-800' : 'bg-bg text-mute'}`}
        style={{ animationDelay: '80ms' }}
        data-role-diff-due={left <= 2 ? 'soon' : 'ok'}
        title={due === due14 ? '이 날이 지나면 제안이 사라져요' : '이 공고가 끝나는 날이에요 · 지나면 제안이 사라져요'} // ✏️ 정기 개선 2026-12-24 04:35: 공고 마지막 날이 기한이면 그 말로 (예전: 늘 '이 날이 지나면 제안이 사라져요')
      >
        {left <= 0 ? '오늘까지 답하기' : `${fmtDate(due).replace(/\(.*\)/, '')}까지 답하기`}
      </span>
    </div>
  )
}
