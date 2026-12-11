import Link from 'next/link'
import { CompanyLabel } from '@/components/CompanyMark'
import PaydayLine from '@/components/PaydayLine'
import { won } from '@/lib/format'

/**
 * ✏️ 정기 개선 2026-12-11 21:35: 내 근무 '근무 내역 · 급여' 맨 위 — 아직 안 들어온 급여를 회사별로 한눈에 (새 부품)
 * - 내 근무 화면은 최근 공고 3개만 보여서, 여러 회사 일을 하면 예전 공고의 '정산일 지남'이 아래로 밀려 안 보였음
 * - 회사마다 한 줄: 회사 이름 · 받을 돈 · 가장 급한 공고의 정산일 줄 (지난 근무·근무 카드와 같은 PaydayLine 그대로 → 지났으면 '문의 →')
 * - 위 막대: 회사별 받을 돈 비율 (정산일 지남 빨강 · 예정 주황 · 날짜 모름 회색) · 0.25초 동안 왼쪽부터 차오름 (움직임 줄이기면 그대로)
 * - 금액은 근무 카드·지난 근무의 '입금 대기'와 같은 계산(정산 결과의 실수령)을 더하기만 함 (급여 계산 규칙은 그대로)
 * - 내 기록만 (내 출퇴근으로 계산한 공고만 들어옴)
 */
export type OwedRow = {
  companyId: string
  name: string
  net: number
  n: number
  state: 'late' | 'soon' | 'none'
  /** 그 회사에서 가장 급한 공고 (정산일 지남 → 가장 빠른 예정일 순) */
  jobId: string
  label: string | null
  due: string | null
  asked: boolean
}

const SEG = { late: 'bg-rose-400', soon: 'bg-amber-400', none: 'bg-gray-300' } as const

export default function OwedSummary({ rows, today, filterable }: { rows: OwedRow[]; today: string; /** 지난 근무에서 회사로 골라 볼 수 있는지 (일한 회사가 두 곳 이상) */ filterable: boolean }) {
  if (!rows.length) return null
  const total = rows.reduce((s, r) => s + r.net, 0)
  const n = rows.reduce((s, r) => s + r.n, 0)
  const late = rows.filter((r) => r.state === 'late').length
  return (
    <div className="card mb-2 space-y-3 p-4" data-owed data-owed-n={n} data-owed-total={total}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm font-bold">
          <span className="whitespace-nowrap">
            입금 대기 <span className="tabular-nums">{n}건</span>
          </span>
          {rows.length > 1 && <span className="text-xs font-semibold whitespace-nowrap text-sub">회사 {rows.length}곳</span>}
          {late > 0 && (
            <span className="animate-pop rounded-md bg-rose-50 px-1.5 py-px text-[11px] font-bold whitespace-nowrap text-rose-600 ring-1 ring-rose-200 [animation-duration:250ms] motion-reduce:animate-none" data-owed-late={late}>
              정산일 지남 {late}곳
            </span>
          )}
        </p>
        <p className="shrink-0 text-lg font-extrabold whitespace-nowrap tabular-nums" data-owed-sum>
          {won(total)}
        </p>
      </div>
      {/* 회사별 비율 막대 (한 곳이면 한 칸) — 색은 아래 줄의 정산일 상태와 같음 */}
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden data-owed-bar>
        {rows.map((r, i) => (
          <span
            key={r.companyId}
            className={`block h-full min-w-1.5 origin-left animate-[grow_0.25s_ease-out_both] rounded-full motion-reduce:animate-none ${SEG[r.state]}`}
            style={{ flexGrow: Math.max(r.net, 1), flexBasis: 0, animationDelay: `${i * 60}ms` }}
            data-owed-seg={r.state}
          />
        ))}
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.companyId} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0" data-owed-row={r.companyId} data-owed-state={r.state}>
            <div className="min-w-0 flex-1 space-y-0.5">
              {/* 회사 이름 → 지난 근무 (여러 회사면 그 회사만 골라서) */}
              <Link
                href={filterable && r.companyId ? `/me/history?co=${r.companyId}` : '/me/history'}
                className="flex min-w-0 items-center gap-1 text-[15px] font-bold transition-opacity active:opacity-60"
                data-owed-co
              >
                <CompanyLabel name={r.name} markClass="size-5 rounded-md text-[11px]" />
                {r.n > 1 && <span className="shrink-0 text-xs font-semibold text-mute tabular-nums">{r.n}건</span>}
                <span aria-hidden className="shrink-0 text-sm font-semibold text-mute">
                  ›
                </span>
              </Link>
              {r.label ? (
                <PaydayLine jobId={r.jobId} companyId={r.companyId || null} label={r.label} due={r.due} asked={r.asked} today={today} />
              ) : (
                <p className="text-xs text-mute" data-owed-noday>
                  정산일은 아직 안내 전이에요
                </p>
              )}
            </div>
            <p className={`shrink-0 pt-0.5 font-bold whitespace-nowrap tabular-nums ${r.state === 'late' ? 'text-rose-600' : ''}`} data-owed-net>
              {won(r.net)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
