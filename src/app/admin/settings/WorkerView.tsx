// ✏️ 정기 개선 2026-12-27 21:35: 새 부품 — 회사 설정 '👀 근무자에게 이렇게 보여요'
// 근무자가 회사 후기 화면·공고에서 보는 두 칩(지원 결과 답변 속도 · 급여 입금까지 걸린 날)을 관리자도 같은 모양으로 봄
// → 우리 회사가 근무자에게 어떻게 보이는지 알고, 답변이 하루 넘게 걸리면 주황으로 알려 줌
// 숫자만 받음 (지원자·근무자 이름이나 금액은 없음) · 이 회사 기록으로 계산한 값 + 내가 대표·관리자인 다른 회사 값(같은 계산)
// 기록이 적은 칸은 '기록 쌓는 중' (3건부터 보여요) · 둘 다 없고 다른 회사 값도 없으면 카드를 안 그림
// 움직임: 칩이 0.25초 톡 · 다른 회사 줄이 0.25초씩 차례로 올라옴 (움직임 줄이기면 모두 없음)
import { CompanyLabel } from '@/components/CompanyMark'
import { replySpan } from '@/lib/data'
import { payDaysText } from '@/lib/payday'

export type CoView = { id: string; name: string; reply: number | null; pay: number | null }

/** 답변이 하루(24시간) 넘게 걸리면 주황 (근무자 '확정 대기' 카드가 '늦어지는 중'이라고 보는 즈음) */
const SLOW_REPLY = 24 * 60

export default function WorkerView({ reply, pay, others }: { reply: number | null; pay: number | null; others: CoView[] }) {
  const sibs = others.filter((o) => o.reply != null || o.pay != null)
  if (reply == null && pay == null && sibs.length === 0) return null
  const slow = reply != null && reply >= SLOW_REPLY
  const shown = sibs.slice(0, 3)
  return (
    <section className="card space-y-2.5 p-4" data-worker-view data-worker-view-slow={slow ? '' : undefined}>
      <h2 className="text-sm font-bold">👀 근무자에게 이렇게 보여요</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex min-w-0 items-center justify-between gap-2" data-worker-view-row="reply">
          <dt className="shrink-0 text-xs text-sub">지원 결과 답변</dt>
          <dd className="min-w-0">
            {reply != null ? (
              <span
                className={`badge animate-pop whitespace-nowrap [animation-duration:250ms] motion-reduce:animate-none ${slow ? 'bg-amber-50 text-amber-800' : 'bg-bg text-sub'}`}
                data-worker-view-reply={Math.round(reply)}
                title="지원하면 결과를 알려 주기까지 보통 걸린 시간 (최근 90일 · 확정·거절 3건부터)"
              >
                보통 {replySpan(reply)} 내 답변
              </span>
            ) : (
              <span className="text-xs whitespace-nowrap text-mute" data-worker-view-reply="">
                기록 쌓는 중 · 3건부터
              </span>
            )}
          </dd>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2" data-worker-view-row="pay">
          <dt className="shrink-0 text-xs text-sub">급여 입금</dt>
          <dd className="min-w-0">
            {pay != null ? (
              <span
                className="badge animate-pop whitespace-nowrap bg-amber-50 text-amber-800 [animation-duration:250ms] motion-reduce:animate-none"
                data-worker-view-pay={pay}
                title="근무한 날부터 급여를 넣기까지 보통 걸린 날 (최근 120일 지급 기록 · 3건부터)"
              >
                💰 보통 {payDaysText(pay)}
              </span>
            ) : (
              <span className="text-xs whitespace-nowrap text-mute" data-worker-view-pay="">
                기록 쌓는 중 · 3건부터
              </span>
            )}
          </dd>
        </div>
      </dl>
      {slow && (
        <p className="animate-pop rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs break-keep text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-worker-view-hint>
          답변이 하루 넘게 걸려요 · 빨리 답하면 지원이 늘어요
        </p>
      )}
      {shown.length > 0 && (
        <div className="space-y-1.5 border-t border-line pt-2.5" data-worker-view-sibs={sibs.length}>
          <p className="text-xs font-semibold text-sub">내 다른 회사</p>
          <ul className="space-y-1.5">
            {shown.map((o, i) => (
              <li
                key={o.id}
                className="flex min-w-0 animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2 text-xs motion-reduce:animate-none"
                style={{ animationDelay: `${i * 40}ms` }}
                data-worker-view-sib={o.id}
              >
                <CompanyLabel name={o.name} markClass="size-5 rounded-full text-[10px]" className="min-w-0 flex-1 gap-1.5 font-semibold" />
                <span className="shrink-0 whitespace-nowrap text-sub tabular-nums">
                  <span className={o.reply != null && o.reply >= SLOW_REPLY ? 'font-semibold text-amber-700' : ''} data-worker-view-sib-reply={o.reply != null ? Math.round(o.reply) : ''}>
                    답변 {o.reply != null ? replySpan(o.reply) : '-'}
                  </span>
                  {' · '}
                  <span data-worker-view-sib-pay={o.pay ?? ''}>입금 {o.pay != null ? (o.pay <= 0 ? '당일' : `${o.pay}일 뒤`) : '-'}</span>
                </span>
              </li>
            ))}
          </ul>
          {sibs.length > shown.length && <p className="text-xs text-mute">외 {sibs.length - shown.length}곳</p>}
        </div>
      )}
    </section>
  )
}
