'use client'

// ✏️ 정기 개선 2026-12-30 17:35: 새 부품 — '내 회사 n곳 한눈에'의 주황 칩(사업자번호 없음·주소 없음·직인 없음·문의 연락처 없음·번호 숫자 확인·주소 번지 없음·시급 낮음)을 누르면 그 칸으로
// · 지금 보는 회사: 아래 회사 설정의 그 칸으로 내려가서 커서 + 0.3초 테두리 반짝
// · 다른 회사: 위 '설정 보기'와 같은 빈 폼으로 그 회사로 바꾸고(서버가 내가 들어갈 수 있는 회사인지 다시 확인 — 서버는 그대로),
//   바뀐 화면에서 그 칸으로 (이 창 sessionStorage에 회사 id·칸 이름만 1분 · 번호·주소 글자는 안 남김)
// · 저장하지 않은 내용이 있으면 '설정 보기'처럼 한 번 멈추고 알림 → 4초 안에 다시 누르면 바꿈
// · 누를 때 0.15초 살짝 눌림 · 칩 글자는 그대로, 끝에 '›'만 (::after — 그래서 넓은 누르는 곳 'tap'은 안 씀) (움직임 줄이기면 움직임 없음)
import { useEffect, useRef, type ReactNode } from 'react'
import { markFrom } from './MyCoBack' // ✏️ 정기 개선 2026-12-30 18:35: 넘어간 뒤 '‹ 돌아가기' 줄 (새 파일)

export type FixKey = 'business_no' | 'company_address' | 'seal' | 'contact_phone' | 'default_hourly_wage'
const KEYS: FixKey[] = ['business_no', 'company_address', 'seal', 'contact_phone', 'default_hourly_wage']
const LAND = 'hw-my-co-land'

/** 회사 설정 폼의 그 칸으로 가서 커서 + 테두리 한 번 반짝 (직인은 직인 칸 상자) */
function landOn(key: FixKey) {
  const box = key === 'seal' ? document.querySelector<HTMLElement>('#seal') : document.querySelector<HTMLElement>(`form input[name="${key}"]`)
  if (!box || box.closest('[data-my-cos]')) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  box.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  const focusEl = key === 'seal' ? box.querySelector<HTMLElement>('input[type=file], button, label') : box
  focusEl?.focus({ preventScroll: true })
  box.setAttribute('data-my-co-landed', key)
  if (!reduce) {
    // 부드럽게 내려간 뒤에 보이게 0.35초 기다렸다가 0.3초 주황 테두리
    box.animate?.([{ boxShadow: '0 0 0 4px rgb(245 158 11 / 0.55)' }, { boxShadow: '0 0 0 4px rgb(245 158 11 / 0)' }], { duration: 300, delay: 350, easing: 'ease-out' })
  }
}

/** 바뀐 회사 설정 화면에서 한 번만: 방금 누른 칩의 칸으로 (그 회사일 때만 · 1분 안) */
export function MyCoLand({ current }: { current?: string }) {
  useEffect(() => {
    if (!current) return
    let raw: string | null = null
    try {
      raw = sessionStorage.getItem(LAND)
      if (raw) sessionStorage.removeItem(LAND)
    } catch {
      return
    }
    if (!raw) return
    try {
      const v = JSON.parse(raw) as { co?: string; key?: FixKey; t?: number }
      if (v.co !== current || !v.key || !KEYS.includes(v.key) || !v.t || Date.now() - v.t > 60_000) return
      const key = v.key
      const id = window.setTimeout(() => landOn(key), 300)
      return () => window.clearTimeout(id)
    } catch {
      /* 읽을 수 없으면 그냥 둠 */
    }
  }, [current])
  return null
}

/** 칩 하나: 지금 회사면 그 칸으로, 다른 회사면 그 회사로 바꾸고 그 칸으로 */
export default function MyCoFix({
  id,
  short,
  current,
  form,
  from, // ✏️ 정기 개선 2026-12-30 18:35: 지금 회사 id (새로 추가 — '‹ 돌아가기' 줄에 씀)
  field,
  label,
  className,
  children,
  ...data
}: {
  id: string
  short: string
  current: boolean
  form: string
  from?: string // ✏️ 정기 개선 2026-12-30 18:35: 새로 추가
  field: FixKey
  label: string
  className: string
  children: ReactNode
} & Record<`data-${string}`, string | undefined>) {
  const armedUntil = useRef(0)
  const cls = `${className} cursor-pointer transition duration-150 after:ml-0.5 after:content-['›'] hover:bg-amber-100 active:scale-95 motion-reduce:transition-none`
  if (current) {
    return (
      <button type="button" onClick={() => landOn(field)} aria-label={`${label} 칸으로 가기`} className={cls} data-my-co-fix={field} {...data}>
        {children}
      </button>
    )
  }
  return (
    <button
      type="submit"
      form={form}
      name="company"
      value={id}
      aria-label={`${short} 설정에서 ${label} 고치기`}
      onClick={(e) => {
        if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
          e.preventDefault()
          armedUntil.current = Date.now() + 4000
          window.dispatchEvent(new Event('unsaved:switch'))
          return
        }
        try {
          sessionStorage.setItem(LAND, JSON.stringify({ co: id, key: field, t: Date.now() }))
        } catch {
          /* 못 남겨도 회사는 바뀜 */
        }
        markFrom(from, id) // ✏️ 정기 개선 2026-12-30 18:35: '어디서 → 어디로' 남김 (새로 추가)
      }}
      className={cls}
      data-my-co-fix={field}
      {...data}
    >
      {children}
    </button>
  )
}
