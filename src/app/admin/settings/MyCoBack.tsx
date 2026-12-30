'use client'

// ✏️ 정기 개선 2026-12-30 18:35: 새 부품 — '내 회사 n곳 한눈에'에서 다른 회사 설정으로 넘어온 뒤 '‘테스트’에서 넘어왔어요 · ‹ 돌아가기' 줄
// · '설정 보기'·주황 칩으로 넘어올 때 이 창 sessionStorage에 회사 id 두 개(어디서 → 어디로)와 시각만 10분 남김 (이름·번호·주소 글자는 안 남김)
// · 바뀐 회사 설정 화면에서: 지금 회사가 '어디로'와 같고, '어디서'가 내 회사 목록(서버가 준 목록)에 있을 때만 보임
// · '돌아가기'는 위 '설정 보기'와 같은 빈 폼으로 회사 바꾸기 — 서버가 내가 들어갈 수 있는 회사인지 다시 확인 (서버·권한은 그대로)
// · 저장하지 않은 내용이 있으면 '설정 보기'처럼 한 번 멈추고 알림 → 4초 안에 다시 누르면 바꿈
// · 움직임: 줄 0.2초 내려옴 · 회사 동그라미 0.25초 톡 · 버튼 0.15초 눌림 · 목록이 펼쳐져 있으면 '지금 보는 중' 0.25초 톡 (움직임 줄이기면 모두 없음)
import { useEffect, useRef, useState } from 'react'
import CompanyMark from '@/components/CompanyMark'

const FROM = 'hw-my-co-from'
const TTL = 10 * 60_000

/** '설정 보기'·주황 칩을 누를 때: 어디서(지금 회사) → 어디로(누른 회사) */
export function markFrom(from: string | undefined, to: string) {
  if (!from || from === to) return
  try {
    sessionStorage.setItem(FROM, JSON.stringify({ from, to, t: Date.now() }))
  } catch {
    /* 못 남겨도 회사는 바뀜 */
  }
}

function clearFrom() {
  try {
    sessionStorage.removeItem(FROM)
  } catch {
    /* 그냥 둠 */
  }
}

type Co = { id: string; short: string; name: string }

export default function MyCoBack({ current, list, form }: { current?: string; list: Co[]; form: string }) {
  const [back, setBack] = useState<Co | null>(null)
  const armedUntil = useRef(0)
  const key = list.map((c) => c.id).join(',')
  useEffect(() => {
    if (!current) return
    let v: { from?: string; to?: string; t?: number } | null = null
    try {
      const raw = sessionStorage.getItem(FROM)
      if (raw) v = JSON.parse(raw)
    } catch {
      return
    }
    if (!v) return
    // 다른 길(위 회사 고르기 등)로 다른 회사에 왔거나 10분이 지났으면 지움
    if (v.to !== current || v.from === current || !v.t || Date.now() - v.t > TTL) {
      clearFrom()
      return
    }
    const co = list.find((c) => c.id === v.from)
    if (!co) {
      clearFrom()
      return
    }
    setBack(co)
    // 목록이 펼쳐져 있으면 '지금 보는 중' 칩을 한 번 톡
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document
        .querySelector<HTMLElement>('[data-my-cos][open] [data-my-co-here]')
        ?.animate?.([{ transform: 'scale(0.85)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'ease-out' })
    }
    // key: 목록 id가 바뀔 때만 다시 읽음 (list는 매번 새 배열)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, key])
  if (!back) return null
  return (
    <div
      role="status"
      className="flex min-w-0 animate-[slide-down_0.2s_ease-out_both] items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50 py-1.5 pr-1.5 pl-3 motion-reduce:animate-none"
      data-my-co-back={back.id}
    >
      <CompanyMark name={back.name} className="size-6 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full text-[11px] motion-reduce:animate-none" />
      <span className="min-w-0 flex-1 truncate text-sm text-sub" title={back.name}>
        <b className="font-semibold text-ink">‘{back.short}’</b>에서 넘어왔어요
      </span>
      <button
        type="submit"
        form={form}
        name="company"
        value={back.id}
        aria-label={`${back.short} 설정으로 돌아가기`}
        onClick={(e) => {
          if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
            e.preventDefault()
            armedUntil.current = Date.now() + 4000
            window.dispatchEvent(new Event('unsaved:switch'))
            return
          }
          // 돌아가면 이 줄은 끝 (왔다 갔다 줄이 계속 생기지 않게)
          clearFrom()
        }}
        className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-brand-700 ring-1 ring-brand-200 transition duration-150 hover:ring-brand-500 active:scale-95 motion-reduce:transition-none"
        data-my-co-back-go
      >
        ‹ 돌아가기
      </button>
      <button
        type="button"
        aria-label="이 줄 닫기"
        onClick={() => {
          clearFrom()
          setBack(null)
        }}
        className="grid size-8 shrink-0 place-items-center rounded-full text-sm text-mute transition duration-150 hover:bg-white active:scale-90 motion-reduce:transition-none"
        data-my-co-back-close
      >
        ✕
      </button>
    </div>
  )
}
