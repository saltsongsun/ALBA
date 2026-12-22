// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 관리자 지원자 카드의 '지원 한마디' — 다른 역할 가능 · 제안 칩 + '다른 역할 제안' 작은 칸
//   · 예전 지원서(줄 없음)는 예전과 똑같이 “한마디”만 보임
//   · '🙋 운영도 가능' 칩 (지원자가 고른 다른 역할) · '💡 제안' 한 줄 (지원자가 적은 다른 일)
//   · 같은 행사에 다른 역할 공고가 있으면 '🔁 다른 역할 제안' → 역할 고르고 보내기 (지원자가 수락해야 바뀜)
//   · 움직임: 칩 0.25초 톡 · 칸 열릴 때 0.2초 · 움직임 줄이기면 없음
import { offerRole } from '@/app/actions/roles'
import { SubmitButton } from '@/components/ui'
import { parseApplyMessage } from '@/lib/roles'

export type RoleOption = { id: string; role: string; label: string }

export default function ApplyNote({ msg, block = false, appId, options = [] }: { msg: string | null; block?: boolean; appId?: string; options?: RoleOption[] }) {
  const { text, also, idea } = parseApplyMessage(msg)
  const Tag = block ? 'div' : 'p'
  const can = appId && options.length > 0
  // 지원자가 '가능하다'고 한 역할을 먼저
  const sorted = can ? [...options].sort((x, y) => Number(also.includes(y.role)) - Number(also.includes(x.role))) : []
  if (!text && !also.length && !idea && !can) return null
  return (
    <>
      {text && <Tag className={`${block ? 'mt-0.5 ' : ''}text-ink`}>“{text}”</Tag>}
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
