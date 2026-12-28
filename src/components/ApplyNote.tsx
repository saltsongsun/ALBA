// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 관리자 지원자 카드의 '지원 한마디' — 다른 역할 가능 · 제안 칩 + '다른 역할 제안' 작은 칸
//   · 예전 지원서(줄 없음)는 예전과 똑같이 “한마디”만 보임
//   · '🙋 운영도 가능' 칩 (지원자가 고른 다른 역할) · '💡 제안' 한 줄 (지원자가 적은 다른 일)
//   · 같은 행사에 다른 역할 공고가 있으면 '🔁 다른 역할 제안' → 역할 고르고 보내기 (지원자가 수락해야 바뀜)
//   · 움직임: 칩 0.25초 톡 · 칸 열릴 때 0.2초 · 움직임 줄이기면 없음
//   ✏️ 정기 개선 2026-12-23 03:35: 보낸 제안 상태 칩 더함 (예전: 없음)
//   · '🔁 운영 제안 · 답 기다림' (노란 점 깜빡 · 보낸 시각은 길게 누르면) / '운영 제안 · 안 바꿈' (흐린 회색 · 근무자가 괜찮다고 함)
//   · 답 기다리는 역할은 '다른 역할 제안' 고르는 칸에서 뺌 (서버도 같은 제안을 막음) · 다 기다리는 중이면 칸 자체를 숨김
//   · 안 바꾼 역할은 고르는 칸에 '· 전에 괜찮다고 함'으로 남김 (다시 제안할 수는 있음)
import { offerRole } from '@/app/actions/roles'
import { SubmitButton } from '@/components/ui'
import { parseApplyMessage, type OfferState } from '@/lib/roles' // ✏️ 정기 개선 2026-12-23 03:35: OfferState 더함 (예전: parseApplyMessage만)
import { kstDateTime } from '@/lib/time' // ✏️ 정기 개선 2026-12-23 03:35 (예전: 없음)

export type RoleOption = { id: string; role: string; label: string }

// ✏️ 정기 개선 2026-12-23 03:35: offers 더함 · 예전: ({ msg, block = false, appId, options = [] }: { …; options?: RoleOption[] })
// ✏️ 사용자 요청 2026-12-28: clamp 더함 — 켜면 한마디를 한 줄로 자르고 전체는 길게 누르면(title) · 넓은 화면 지원자 표에서만 씀 (끄면 예전과 똑같음)
//   예전: ({ msg, block = false, appId, options = [], offers = [] }: { …; offers?: OfferState[] })
export default function ApplyNote({ msg, block = false, appId, options = [], offers = [], clamp = false }: { msg: string | null; block?: boolean; appId?: string; options?: RoleOption[]; offers?: OfferState[]; clamp?: boolean }) {
  const { text, also, idea } = parseApplyMessage(msg)
  const Tag = block ? 'div' : 'p'
  // ✏️ 정기 개선 2026-12-23 03:35: 보낸 제안 상태 (제안할 수 있는 역할 공고 것만) · 답 기다리는 역할은 고르는 칸에서 뺌
  //   예전: const can = appId && options.length > 0 (options 그대로)
  const sent = offers
    .map((o) => ({ ...o, opt: options.find((x) => x.id === o.jobId) }))
    .filter((o): o is OfferState & { opt: RoleOption } => !!o.opt)
    .sort((x, y) => Number(y.state === 'wait') - Number(x.state === 'wait') || y.at.localeCompare(x.at))
  const waitIds = new Set(sent.filter((o) => o.state === 'wait').map((o) => o.jobId))
  const passIds = new Set(sent.filter((o) => o.state === 'pass').map((o) => o.jobId))
  const open = options.filter((o) => !waitIds.has(o.id))
  const can = appId && open.length > 0
  // 지원자가 '가능하다'고 한 역할을 먼저 (✏️ 예전: [...options])
  const sorted = can ? [...open].sort((x, y) => Number(also.includes(y.role)) - Number(also.includes(x.role))) : []
  if (!text && !also.length && !idea && !can && !sent.length) return null // ✏️ 예전: … && !can) return null
  return (
    <>
      {/* ✏️ 사용자 요청 2026-12-28: clamp면 한 줄(line-clamp-1 · 줄은 꺾일 수 있게 둬서 표 칸이 좁아질 수 있음 — truncate는 1024px 표를 넘치게 했음) + title (예전: <Tag className={`${block ? 'mt-0.5 ' : ''}text-ink`}>“{text}”</Tag>) */}
      {text && (
        <Tag className={`${block ? 'mt-0.5 ' : ''}text-ink${clamp ? ' line-clamp-1' : ''}`} title={clamp ? text : undefined} data-note-clamp={clamp ? '' : undefined}>
          “{text}”
        </Tag>
      )}
      {(also.length > 0 || idea) && (
        <div className="mt-1 flex flex-wrap items-center gap-1" data-apply-extra>
          {also.map((r) => (
            <span key={r} className="badge bg-sky-50 text-sky-800 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-also-role={r}>
              🙋 {r}도 가능
            </span>
          ))}
          {idea && (
            <span className="badge max-w-full whitespace-normal break-words bg-amber-50 text-left text-amber-900 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-apply-idea>
              💡 제안: {idea}
            </span>
          )}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-23 03:35 (새로 추가): 보낸 역할 제안 상태 칩 · 같은 상태끼리 한 칩 (역할 2개까지 '운영·주차', 3개부터 '운영 외 2개')
          0.25초 톡 · 답 기다림은 노란 점 깜빡 (움직임 줄이기면 둘 다 없음) · 길게 누르면 역할별 보낸/답한 시각 */}
      {sent.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-1" data-role-sent>
          {(['wait', 'pass'] as const).map((st) => {
            const g = sent.filter((o) => o.state === st)
            if (!g.length) return null
            const roles = g.map((o) => o.opt.role)
            const name = roles.length <= 2 ? roles.join('·') : `${roles[0]} 외 ${roles.length - 1}개`
            const tip = g.map((o) => `${o.opt.role} ${kstDateTime(o.at)}${st === 'wait' ? ' 보냄' : ' 답함'}`).join(' · ')
            return st === 'wait' ? (
              <span
                key={st}
                className="badge inline-flex items-center gap-1 bg-amber-50 text-amber-800 ring-1 ring-amber-200 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
                data-role-sent-wait={roles.join(',')}
                title={`${tip} · 지원자가 ‘이 역할로 바꾸기’나 ‘괜찮아요’를 누르면 바뀌어요`}
              >
                <span aria-hidden className="size-1.5 rounded-full bg-amber-500 animate-pulse motion-reduce:animate-none" />🔁 {name} 제안 · 답 기다림
              </span>
            ) : (
              <span
                key={st}
                className="badge bg-bg text-mute animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
                data-role-sent-pass={roles.join(',')}
                title={`${tip} · 지금 역할 그대로 한다고 했어요`}
              >
                {name} 제안 · 안 바꿈
              </span>
            )
          })}
        </div>
      )}
      {can && (
        <details className="group mt-1" data-role-offer>
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-brand-700 before:hidden [&::-webkit-details-marker]:hidden">
            🔁 다른 역할 제안
            <span aria-hidden className="transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">
              ›
            </span>
          </summary>
          <form action={offerRole.bind(null, appId)} className="mt-1 flex flex-wrap items-center gap-1.5 animate-[slide-down_0.2s_var(--ease-spring)_both] motion-reduce:animate-none">
            <select name="to" className="input h-9 w-auto min-w-0 max-w-full flex-1 py-1 text-sm" aria-label="제안할 역할" defaultValue={sorted[0].id}>
              {sorted.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.role} · {o.label}
                  {also.includes(o.role) ? ' · 가능하다고 함' : ''}
                  {passIds.has(o.id) ? ' · 전에 괜찮다고 함' : '' /* ✏️ 정기 개선 2026-12-23 03:35 (새로 추가) */}
                </option>
              ))}
            </select>
            <SubmitButton className="btn-soft btn-sm" pendingText="보내는 중…">
              제안 보내기
            </SubmitButton>
            <p className="w-full text-xs text-mute">지원자가 ‘이 역할로 바꾸기’를 눌러야 바뀌어요. 시간·급여는 그 역할 기준이에요.</p>
          </form>
        </details>
      )}
    </>
  )
}
