// ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘" (새 파일)
//   상황 버튼 한 칸 — 대시보드 '확인할 일' 상황 버튼과 같은 모양 (정산 탭 위쪽에서 씀)
//   · 휴대폰 2×2 · 넓은 화면(768px~) 한 줄 4개 · 버튼 높이 4rem · 사이 8px
//   · 누르면 그 칸 내용만 버튼 아래에 펼침 (같은 name끼리 하나만 열림 · 다시 누르면 닫힘)
//   · 버튼 색 = 그 칸에서 가장 급한 것 (빨강·주황·파랑) · 펼친 버튼은 그 색으로 채움 (0.15초) · 누르는 동안 0.97배 · 숫자가 바뀌면 톡 (0.25초)
//   · 할 일이 없으면 흐린 칸 ('✓ …') · 움직임 줄이기면 색 바뀜·톡·눌림 모두 끔
import Icon, { type IconName } from '@/components/Icon'
import type { CSSProperties, ReactNode } from 'react'

export type SitTone = 'rose' | 'amber' | 'calm'
/** 급한 정도 (빨강 3 · 주황 2 · 파랑 1) — 버튼 색·둘째 줄을 고를 때 */
export const SIT_RANK: Record<SitTone, number> = { rose: 3, amber: 2, calm: 1 }

/** 버튼 색: [닫힘·펼침(채움), 숫자 동그라미 닫힘·펼침] */
const TONE: Record<SitTone, [string, string]> = {
  rose: ['bg-white text-ink ring-rose-200 group-open/sit:bg-rose-600 group-open/sit:text-white group-open/sit:ring-rose-600', 'bg-rose-500 text-white group-open/sit:bg-white group-open/sit:text-rose-600'],
  amber: ['bg-white text-ink ring-amber-200 group-open/sit:bg-amber-500 group-open/sit:text-white group-open/sit:ring-amber-500', 'bg-amber-100 text-amber-800 group-open/sit:bg-white group-open/sit:text-amber-700'],
  calm: ['bg-white text-ink ring-line group-open/sit:bg-brand-600 group-open/sit:text-white group-open/sit:ring-brand-600', 'bg-brand-600 text-white group-open/sit:bg-white group-open/sit:text-brand-700'],
}
/** 버튼 자리 (i = 0~3): 휴대폰 2×2 · 넓은 화면 한 줄 */
const at = (i: number) =>
  ({
    '--sl': i % 2 ? 'calc(50% + 4px)' : '0px',
    '--st': i >= 2 ? 'calc(4rem + 8px)' : '0px',
    '--ml': `calc((100% + 8px) * ${i} / 4)`,
  }) as CSSProperties
const POS = 'absolute left-[var(--sl)] top-[var(--st)] h-16 w-[calc(50%-4px)] md:left-[var(--ml)] md:top-0 md:w-[calc((100%-24px)/4)]'

/** 버튼 4개 + 펼친 칸을 담는 바깥 상자 (버튼 두 줄(휴대폰)·한 줄(넓은 화면) 높이만큼 위를 비워 두고 펼친 칸은 그 아래로) */
export const SIT_WRAP = 'relative pt-[9.25rem] md:pt-[4.75rem]'

export default function SitTile({
  name,
  id,
  i,
  icon,
  label,
  n = 0,
  top,
  more = 0,
  tone = 'calm',
  open = false,
  empty,
  data,
  children,
}: {
  /** 같은 name끼리 하나만 펼침 */
  name: string
  /** 칸 이름 (data-…-sit="id") */
  id: string
  /** 자리 0~3 */
  i: number
  icon: IconName
  label: string
  /** 버튼 숫자 (0이면 숫자 없음) */
  n?: number
  /** 버튼 둘째 줄 (가장 급한 것 한 줄) */
  top?: string | null
  /** 둘째 줄 뒤 '외 n' */
  more?: number
  tone?: SitTone
  open?: boolean
  /** 할 일 없음 → 흐린 칸에 이 글 ('✓ …') · 펼칠 내용 없음 */
  empty?: string | null
  /** data 속성 앞말 (예: 'pay' → data-pay-sit) */
  data: string
  children?: ReactNode
}) {
  if (empty) {
    return (
      <div className={`${POS} flex flex-col justify-center gap-0.5 rounded-xl bg-bg px-3 text-mute`} style={at(i)} {...{ [`data-${data}-sit-empty`]: id }}>
        <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold">
          <Icon name={icon} />
          <span className="min-w-0 truncate">{label}</span>
        </span>
        <span className="truncate text-[11px]">{empty}</span>
      </div>
    )
  }
  return (
    <details name={name} open={open} className="group/sit" {...{ [`data-${data}-sit`]: id, [`data-${data}-sit-n`]: n }}>
      <summary
        className={`${POS} flex cursor-pointer flex-col justify-center gap-0.5 rounded-xl px-3 ring-1 transition-[background-color,color,box-shadow,transform] duration-150 select-none before:hidden active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${TONE[tone][0]}`}
        style={at(i)}
        {...{ [`data-${data}-sit-btn`]: id, [`data-${data}-sit-tone`]: tone }}
      >
        <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold">
          <Icon name={icon} />
          <span className="min-w-0 truncate">{label}</span>
          {n > 0 && (
            <b
              key={n}
              className={`ml-auto shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full px-1.5 py-px text-[11px] transition-colors duration-150 motion-reduce:animate-none motion-reduce:transition-none ${TONE[tone][1]}`}
              {...{ [`data-${data}-sit-count`]: '' }}
            >
              {n}
            </b>
          )}
        </span>
        {top && (
          <span className="flex min-w-0 text-[11px] opacity-80" {...{ [`data-${data}-sit-top`]: '' }}>
            <span className="min-w-0 truncate">{top}</span>
            {more > 0 && <span className="shrink-0 whitespace-nowrap">&nbsp;외 {more}</span>}
          </span>
        )}
      </summary>
      <div className="space-y-2.5" {...{ [`data-${data}-panel`]: id }}>
        {children}
      </div>
    </details>
  )
}
