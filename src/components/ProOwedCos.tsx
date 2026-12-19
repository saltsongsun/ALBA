import Link from 'next/link'
import { CompanyLabel } from '@/components/CompanyMark'
import { won } from '@/lib/format'
import { payDue } from '@/lib/due'
import { fmtDate } from '@/lib/time'
import type { PartnerPayment } from '@/lib/partners'

/**
 * ✏️ 정기 개선 2026-12-19 01:35: 전문가·외주 업체 홈 '받을 대금' 맨 위 — 여러 회사에서 받을 대금을 회사별로 한눈에 (새 부품)
 * - 홈은 받을 대금 4건만 보여서, 여러 회사와 거래하면 어느 회사가 얼마를 남겼는지(5번째부터는 아예) 안 보였음
 * - 회사마다 한 줄: 회사 이름(첫 글자 표시 + 부르는 이름) · n건 · 지급 상태 한 줄 · 받을 금액 → 누르면 '견적·대금'에서 그 회사만 (#pay)
 * - 위 막대: 회사별 받을 금액 비율 (지급일 지남 빨강 · 지급일 있음 주황 · 협의 중 회색) · 0.25초 동안 왼쪽부터 차오름 (움직임 줄이기면 그대로)
 * - 근무자 '입금 대기'(OwedSummary)와 같은 모양 · 금액은 대금 줄의 금액을 더하기만 함 · 내 대금만 (partnerPayments)
 * - 두 회사 이상일 때만 (한 곳이면 아래 대금 줄과 같은 말이라 안 보임) · 합계는 위 '받을 대금' 칸에 있어서 다시 쓰지 않음
 */
type Row = { id: string; name: string; sum: number; n: number; late: number; next: string | null; state: 'late' | 'soon' | 'none' }

const SEG = { late: 'bg-rose-400', soon: 'bg-amber-400', none: 'bg-gray-300' } as const

export function owedByCompany(unpaid: PartnerPayment[], today: string): Row[] {
  const m = new Map<string, Row>()
  for (const p of unpaid) {
    if (p.paid_at) continue
    const r = m.get(p.company_id) ?? { id: p.company_id, name: p.company, sum: 0, n: 0, late: 0, next: null, state: 'none' as const }
    r.sum += p.amount
    r.n += 1
    const tone = payDue(p.due_date, p.paid_at, today).tone
    if (tone === 'late') r.late += 1
    else if (p.due_date && (!r.next || p.due_date < r.next)) r.next = p.due_date
    m.set(p.company_id, r)
  }
  const rows = [...m.values()].map((r) => ({ ...r, state: (r.late > 0 ? 'late' : r.next ? 'soon' : 'none') as Row['state'] }))
  // 늦은 대금이 있는 회사 먼저 → 지급일이 있는 회사 → 금액이 큰 순
  const rank = { late: 0, soon: 1, none: 2 } as const
  return rows.sort((a, b) => rank[a.state] - rank[b.state] || b.sum - a.sum || a.name.localeCompare(b.name, 'ko'))
}

export default function ProOwedCos({ unpaid, today }: { unpaid: PartnerPayment[]; today: string }) {
  const rows = owedByCompany(unpaid, today)
  if (rows.length < 2) return null
  const late = rows.filter((r) => r.state === 'late').length
  return (
    <div className="card mb-2 space-y-3 p-4" data-pro-owed={rows.length}>
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm font-bold">
        <span className="whitespace-nowrap">회사 {rows.length}곳</span>
        <span className="text-xs font-semibold whitespace-nowrap text-sub tabular-nums">{unpaid.length}건</span>
        {late > 0 && (
          <span
            className="animate-pop rounded-md bg-rose-50 px-1.5 py-px text-[11px] font-bold whitespace-nowrap text-rose-600 ring-1 ring-rose-200 [animation-duration:250ms] motion-reduce:animate-none"
            data-pro-owed-late={late}
          >
            지급일 지남 {late}곳
          </span>
        )}
      </p>
      {/* 회사별 비율 막대 — 색은 아래 줄의 지급 상태와 같음 */}
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden data-pro-owed-bar>
        {rows.map((r, i) => (
          <span
            key={r.id}
            className={`block h-full min-w-1.5 origin-left animate-[grow_0.25s_ease-out_both] rounded-full motion-reduce:animate-none ${SEG[r.state]}`}
            style={{ flexGrow: Math.max(r.sum, 1), flexBasis: 0, animationDelay: `${i * 60}ms` }}
            data-pro-owed-seg={r.state}
          />
        ))}
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="py-2 first:pt-0 last:pb-0" data-pro-owed-row={r.id} data-pro-owed-state={r.state}>
            <Link href={`/pro/money?co=${r.id}#pay`} className="flex items-start gap-3 transition-opacity active:opacity-60" data-pro-owed-co>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex min-w-0 items-center gap-1 text-[15px] font-bold">
                  <CompanyLabel name={r.name || '회사'} markClass="size-5 rounded-md text-[11px]" />
                  {r.n > 1 && <span className="shrink-0 text-xs font-semibold text-mute tabular-nums">{r.n}건</span>}
                  <span aria-hidden className="shrink-0 text-sm font-semibold text-mute">
                    ›
                  </span>
                </span>
                <span className={`block truncate text-xs ${r.state === 'late' ? 'font-semibold text-rose-600' : 'text-sub'}`} data-pro-owed-when>
                  {r.state === 'late' ? `지급일 지남 ${r.late}건` : r.next === today ? '오늘 지급 예정' : r.next ? `지급 예정 ${fmtDate(r.next)}` : '지급일 협의 중'}
                </span>
              </span>
              <span className={`shrink-0 pt-0.5 font-bold whitespace-nowrap tabular-nums ${r.state === 'late' ? 'text-rose-600' : ''}`} data-pro-owed-sum>
                {won(r.sum)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
