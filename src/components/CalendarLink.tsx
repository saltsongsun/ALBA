'use client'

// ✏️ 정기 개선 2026-12-19 04:35: useRef·ReactNode 추가 ('모두 달력에 넣기'를 누르면 함께 들어가는 근무 칸도 같이 표시) · 예전: import { useEffect, useState } from 'react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Icon from './Icon'

// ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: '모두 달력에 넣기'를 누르면 화면의 근무 칸에 알리는 신호 (함께 들어가는 지원 번호 목록)
const ALL_EVENT = 'hw:calendar-all'

/**
 * 휴대폰 달력에 넣기 (.ics). 누르면 잠깐 '✓ 달력 여는 중' — 파일이 열리는 데 시간이 걸려 눌렸는지 모르고
 * 여러 번 누르던 것 (2.5초 뒤 원래대로 · 움직임 줄이기면 튀지 않음)
 * ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가 (넣지 않으면 예전과 똑같음):
 *   label·onLabel: 글자를 바꿔 쓰기 ('근무 n일 모두 달력에 넣기' / '✓ n일 달력 여는 중')
 *   covers: 누르면 이 지원 번호의 '달력에 넣기' 칸도 잠깐 '✓ 같이 넣는 중' (위에서부터 0.05초씩 차례로 톡 · 움직임 줄이기면 한 번에 · 톡 없음)
 */
export default function CalendarLink({
  href,
  className = 'chip h-8 px-3 text-xs',
  label,
  onLabel,
  covers,
  ...rest
}: { href: string; className?: string; label?: ReactNode; onLabel?: ReactNode; covers?: string[] } & Record<`data-${string}`, string | boolean | undefined>) {
  const [on, setOn] = useState(false)
  // ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: '모두 달력에 넣기'로 같이 들어가는 중인지 (글자만 '✓ 같이 넣는 중')
  const [withAll, setWithAll] = useState(false)
  const ref = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!on) return
    const t = window.setTimeout(() => {
      setOn(false)
      setWithAll(false)
    }, 2500)
    return () => window.clearTimeout(t)
  }, [on])
  // ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: '모두 달력에 넣기' 신호를 받으면, 내 지원 번호가 목록에 있을 때만 '✓ 같이 넣는 중'
  useEffect(() => {
    const m = href.match(/^\/me\/calendar\/([0-9a-f-]{36})$/i)
    if (!m) return
    const id = m[1]
    let t = 0
    const onAll = (e: Event) => {
      const ids = (e as CustomEvent<string[]>).detail
      if (!Array.isArray(ids) || !ids.includes(id)) return
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // 화면 위에서부터 차례로 (같이 들어가는 칸 중 몇 번째인지) · 최대 0.4초
      const mine = [...document.querySelectorAll<HTMLAnchorElement>('a[data-calendar-link]')].filter((a) => {
        const x = a.getAttribute('href')?.match(/^\/me\/calendar\/([0-9a-f-]{36})$/i)
        return !!x && ids.includes(x[1])
      })
      const i = Math.max(0, mine.indexOf(ref.current as HTMLAnchorElement))
      window.clearTimeout(t)
      t = window.setTimeout(
        () => {
          setWithAll(true)
          setOn(true)
        },
        reduce ? 0 : Math.min(i * 50, 400),
      )
    }
    window.addEventListener(ALL_EVENT, onAll)
    return () => {
      window.removeEventListener(ALL_EVENT, onAll)
      window.clearTimeout(t)
    }
  }, [href])
  return (
    <a
      ref={ref}
      href={href}
      className={`${className} ${on ? 'text-emerald-700' : ''}`}
      onClick={() => {
        setWithAll(false)
        setOn(true)
        // ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: 같이 들어가는 근무 칸에 알림 (covers가 있을 때만)
        if (covers?.length) window.dispatchEvent(new CustomEvent(ALL_EVENT, { detail: covers }))
      }}
      data-calendar-link={on ? 'on' : 'off'}
      data-calendar-with-all={on && withAll ? '' : undefined}
      {...rest}
    >
      {on ? (
        // ✏️ 정기 개선 2026-12-19 04:35: 새로 붙은 글자('같이 넣는 중'·onLabel)는 0.25초 톡 · 예전 '달력 여는 중'은 그대로 (예전: className="inline-flex animate-pop items-center gap-1 motion-reduce:animate-none")
        <span
          key="on"
          className={`inline-flex animate-pop items-center gap-1 motion-reduce:animate-none${withAll || onLabel !== undefined ? ' [animation-duration:250ms]' : ''}`}
          role="status"
        >
          {/* ✏️ 정기 개선 2026-12-19 04:35: onLabel·'같이 넣는 중' 추가 · 예전: <Icon name="check" /> 달력 여는 중 */}
          {withAll ? (
            <>
              <Icon name="check" /> 같이 넣는 중
            </>
          ) : (
            (onLabel ?? (
              <>
                <Icon name="check" /> 달력 여는 중
              </>
            ))
          )}
        </span>
      ) : (
        // ✏️ 정기 개선 2026-12-19 04:35: label 추가 · 예전: <><Icon name="calendar" /> 달력에 넣기</>
        (label ?? (
          <>
            <Icon name="calendar" /> 달력에 넣기
          </>
        ))
      )}
    </a>
  )
}
