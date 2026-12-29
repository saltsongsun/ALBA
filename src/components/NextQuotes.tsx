/**
 * ✏️ 정기 개선 2026-12-29 10:35: 견적 링크 화면 아래 '다음 답할 견적' (새 파일)
 * 이 견적의 업체와 이어진 계정으로 로그인해 열었을 때만 (서버에서 내 업체 견적만 골라 넘김 · 로그인 안 했거나 다른 계정이면 안 보임)
 * 아직 견적을 안 낸 · 받는 중인 요청만 · 이 회사 요청 먼저 → 마감이 가까운 순 · 3건까지 + '외 n건 · 전체 보기'
 * 여러 회사 요청을 받는 업체가 견적을 보낸 뒤 홈으로 돌아가지 않고 바로 다음 요청으로 넘어가게
 * 방금 보냈으면 제목이 '다음 견적도 볼까요?'로 바뀌고 0.15초 늦게 0.25초 올라옴 · 첫 줄은 테두리 · 움직임 줄이기면 없음
 */
import Link from 'next/link'
import { CompanyLabel } from '@/components/CompanyMark'
import { quoteDue } from '@/lib/due'
import { fmtDate } from '@/lib/time'

export type NextQuote = { id: string; token: string; title: string; company: string; companyId: string; due: string | null }

export default function NextQuotes({ items, companyId, justSent, today }: { items: NextQuote[]; companyId: string; justSent: boolean; today: string }) {
  if (!items.length) return null
  const same = items.filter((x) => x.companyId === companyId).length
  const other = items.length - same
  const shown = items.slice(0, 3)
  const more = items.length - shown.length
  return (
    <section
      className={`card animate-[rise_0.25s_var(--ease-spring)_both] space-y-2.5 motion-reduce:animate-none ${justSent ? '[animation-delay:150ms]' : ''}`}
      data-next-quotes={justSent ? 'sent' : 'idle'}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="min-w-0 truncate font-bold">{justSent ? '다음 견적도 볼까요?' : `답할 견적 요청 ${items.length}건 더`}</h2>
        <span className="shrink-0 text-xs whitespace-nowrap text-mute" data-next-quotes-split>
          {[same > 0 && `이 회사 ${same}건`, other > 0 && `다른 회사 ${other}건`].filter(Boolean).join(' · ')}
        </span>
      </div>
      <ul className="space-y-2">
        {shown.map((x, i) => {
          const badge = quoteDue(x.due, today)
          return (
            <li key={x.id}>
              <Link
                href={`/quote/${x.token}`}
                className={`flex items-center justify-between gap-3 rounded-xl bg-bg px-3.5 py-2.5 transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none ${
                  i === 0 && justSent ? 'ring-2 ring-brand-200' : ''
                }`}
                data-next-quote={x.companyId === companyId ? 'same' : 'other'}
              >
                <span className="min-w-0">
                  <CompanyLabel name={x.company || '회사'} className="text-xs font-semibold text-mute" />
                  <span className="line-clamp-2 font-bold">{x.title}</span>
                  <span className="block text-sm text-sub">
                    {x.due ? `마감 ${fmtDate(x.due)}` : '마감일 없음'}
                    {badge && (
                      <span className={`ml-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${badge.tone}`} data-next-quote-due={badge.key}>
                        {badge.text}
                      </span>
                    )}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-bold whitespace-nowrap text-brand-600">{i === 0 ? '다음 →' : '견적 내기 →'}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      {more > 0 && (
        <Link href="/pro" className="-my-1 flex min-h-10 items-center justify-end text-sm font-semibold text-brand-600 active:opacity-60" data-next-quotes-more>
          외 {more}건 · 전체 보기 ›
        </Link>
      )}
    </section>
  )
}
