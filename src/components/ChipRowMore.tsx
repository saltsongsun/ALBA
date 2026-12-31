'use client'
// ✏️ 정기 개선 2026-12-28 09:35 — 새 파일: 옆으로 미는 칩(버튼) 줄 오른쪽 끝의 '+n ›' 단추
// · 좁은 휴대폰(360px)에서 줄 밖으로 가려진 버튼이 몇 개인지 숫자로 알려 줌 (예: 출퇴근 탭 '번호 복사·현황 복사·명단 복사·출석부 인쇄')
// · 누르면 줄이 한 화면 가까이 옆으로 밀림 (부드럽게 · 움직임 줄이기면 바로) · 끝까지 밀면 단추가 사라짐
// · 다 들어가는 넓은 화면에선 아무것도 안 보임 · 줄의 모양·버튼·순서는 그대로 (className을 그대로 씀)
// · 나타날 때 0.2초 톡 · 누르면 살짝 작아짐 (0.15초) · 움직임 줄이기면 둘 다 없음
import { useEffect, useRef, useState, type ReactNode } from 'react'

// ✏️ 정기 개선 2026-12-31 23:35: rowData — 줄에 붙어 있던 data- 표시(예: data-chip-row)를 그대로 두려고 (예전: className·children만 받음 · 안 주면 예전과 같음)
export default function ChipRowMore({ className, children, rowData }: { className: string; children: ReactNode; rowData?: `data-${string}` }) {
  const row = useRef<HTMLDivElement>(null)
  // 오른쪽 끝에서 절반 넘게 가려진 버튼 수 (0이면 단추 없음)
  const [hidden, setHidden] = useState(0)

  useEffect(() => {
    const el = row.current
    if (!el) return
    const measure = () => {
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) return setHidden(0)
      // 단추가 덮는 자리(오른쪽 약 44px)까지 가려진 것으로 셈
      const edge = el.getBoundingClientRect().right - 44
      let n = 0
      for (const c of el.children) {
        const r = c.getBoundingClientRect()
        if (r.width > 0 && r.left + r.width / 2 > edge) n++
      }
      setHidden(n)
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    for (const c of el.children) ro.observe(c)
    return () => {
      el.removeEventListener('scroll', measure)
      ro.disconnect()
    }
  }, [])

  const more = () => {
    const el = row.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: Math.max(120, el.clientWidth * 0.75), behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className="relative" data-chip-row-more-wrap>
      <div ref={row} className={className} {...(rowData ? { [rowData]: '' } : {})}>
        {children}
      </div>
      {hidden > 0 && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-bg via-bg/80 to-transparent pb-1 pl-5">
          <button
            type="button"
            onClick={more}
            aria-label={`가려진 버튼 ${hidden}개 더 보기`}
            className="pointer-events-auto flex h-8 animate-[pop_0.2s_ease-out_both] items-center gap-0.5 rounded-full bg-white px-2.5 text-xs font-bold text-sub shadow-sm ring-1 ring-line transition duration-150 active:scale-90 motion-reduce:animate-none motion-reduce:transition-none"
            data-chip-row-more={hidden}
          >
            <span className="tabular-nums">+{hidden}</span>
            <span aria-hidden className="text-sm leading-none">›</span>
          </button>
        </div>
      )}
    </div>
  )
}
