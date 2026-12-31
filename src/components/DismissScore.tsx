'use client'
// ✏️ 정기 개선 2027-01-01 08:35 — 새 파일
// 출석 체크 탭 '귀가 조치' 칸 맨 위: 누르기 전에 이 회사 성실 점수가 얼마나 내려가는지 미리 보여 줌 (실수 막기)
//   · 점수 = lib/workScore scoreOf (근무자·관리자 화면과 같은 규칙) · 재료는 이 회사 기록만 (AttTab이 reliabilityFor(company_id)로 읽어 넘김)
//   · '92 → 82점' + 막대 (남는 점수 0.25초 자라남 · 빠지는 −10점 칸이 뒤이어 0.25초 톡) · 기록이 3번보다 적으면 '−10점으로 남아요' 한 줄만
//   · 아파서·다쳐서·사정으로 가는 거면 '🤒 먼저 귀가로 · 점수 그대로 ›' → 같은 사람의 '먼저 귀가' 칸을 열고 테두리 0.3초 (귀가 조치 칸은 같은 name이라 저절로 닫힘)
//   · 움직임 줄이기면 막대·테두리 움직임 없음 · 점수 규칙·귀가 조치 동작(서버)은 그대로
import { useRef } from 'react'
import { SCORE_BAR, SCORE_TEXT, scoreOf, type ScoreInput } from '@/lib/workScore'

export default function DismissScore({ rel }: { rel?: ScoreInput | null }) {
  const me = useRef<HTMLDivElement>(null)
  const before = rel ? scoreOf(rel) : null
  const after = rel ? scoreOf({ ...rel, dismissed: rel.dismissed + 1 }) : null
  const openSick = () => {
    const box = me.current?.closest('[data-att-acts]')
    const sick = box?.querySelector<HTMLDetailsElement>('details[data-att-sick-fold]')
    if (!sick) return
    sick.open = true
    const sum = sick.querySelector<HTMLElement>('summary')
    sum?.focus({ preventScroll: true })
    sick.scrollIntoView({ block: 'nearest', behavior: 'instant' as ScrollBehavior })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sick.animate([{ boxShadow: '0 0 0 0 rgb(14 165 233 / 0.55)' }, { boxShadow: '0 0 0 8px rgb(14 165 233 / 0)' }], { duration: 300, easing: 'ease-out' })
    }
  }
  return (
    <div ref={me} className="mt-2 space-y-1.5 rounded-xl bg-white px-3 py-2 ring-1 ring-rose-100" data-att-dismiss-score={before && after ? `${before.score}>${after.score}` : 'none'}>
      {before && after ? (
        <>
          <p className="flex items-baseline justify-between gap-2 text-[13px]">
            <span className="min-w-0 text-sub">
              성실 점수 <span className="text-[11px] text-mute">· 이 회사</span>
            </span>
            <b className="shrink-0 whitespace-nowrap tabular-nums" data-att-dismiss-score-text>
              <span className={SCORE_TEXT[before.tone]}>{before.score}</span>
              <span className="px-1 font-normal text-mute">→</span>
              <span className={SCORE_TEXT[after.tone]}>{after.score}점</span>
            </b>
          </p>
          <div aria-hidden className="relative h-1.5 overflow-hidden rounded-full bg-line/60" data-att-dismiss-meter>
            <span
              className={`absolute inset-y-0 left-0 origin-left animate-[grow_0.25s_var(--ease-spring)_both] rounded-full motion-reduce:animate-none ${SCORE_BAR[after.tone]}`}
              style={{ width: `${after.score}%` }}
            />
            {before.score > after.score && (
              <span
                className="absolute inset-y-0 animate-[pop_0.25s_var(--ease-spring)_0.25s_both] rounded-full bg-rose-300/80 motion-reduce:animate-none"
                style={{ left: `${after.score}%`, width: `${before.score - after.score}%` }}
                data-att-dismiss-drop
              />
            )}
          </div>
          <p className="text-[11px] text-mute">귀가 조치 1번에 −10점이에요</p>
        </>
      ) : (
        <p className="text-[13px] text-sub">귀가 조치는 성실 점수에 −10점으로 남아요</p>
      )}
      <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t border-line pt-1.5 text-xs text-sub">
        <span>아파서·다쳐서·사정으로 가는 거면</span>
        <button
          type="button"
          onClick={openSick}
          className="rounded-full bg-sky-50 px-2.5 py-1 font-bold whitespace-nowrap text-sky-800 ring-1 ring-sky-200 transition duration-150 active:scale-95 motion-reduce:transition-none"
          data-att-dismiss-to-sick
        >
          🤒 먼저 귀가로 · 점수 그대로 ›
        </button>
      </p>
    </div>
  )
}
