'use client'

// ✏️ 정기 개선 2026-12-29 09:35 — 새 파일: 전문가·외주 업체 홈 '답할 견적 요청'을 회사별로 골라 보기
//   여러 회사에서 견적 요청을 받는 업체: 회사가 섞여 있어 '이 회사 요청이 뭐였지?'를 찾으려면 줄을 하나씩 읽어야 했음
//   답할 견적이 3건 이상이고 회사가 두 곳 이상일 때만 칩 줄 (아니면 예전 그대로 · 칩 없음)
//   누르면 화면을 다시 불러오지 않고 바로 (이 휴대폰 이 창에서만 기억) · 내 견적 요청 목록 안에서만 거름
//   (근무자 '내 근무'의 회사 칩 UpcomingCoFilter와 같은 모양 · 목록을 감싸지 않고 옆에 두어 예전 목록 구조는 그대로)
import { useEffect, useRef, useState } from 'react'
import ChipInView from '@/components/ChipInView'
import CompanyMark, { companyParts } from '@/components/CompanyMark'

type Co = { id: string; name: string; n: number }
const KEY = 'pro-quote-co'
const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
/** 서버가 준 회사 id(uuid)만 CSS 고르기에 씀 */
const safe = (id: string) => (/^[0-9a-f-]{8,40}$/i.test(id) ? id : '')

/**
 * 회사 칩 줄 (답할 견적 요청 칸의 제목 바로 아래)
 * - 같은 칸([data-pq-list]) 안의 [data-pq-co="회사 id"] 줄만 거름 (다른 회사 줄은 숨김 · 지우지 않음)
 * - 고른 회사 줄이 'n개 더 보기' 접힘 안에 있으면 펼쳐서 이어 보여 줌 (접기 제목은 잠깐 숨김 · '전체'로 돌아가면 다시 접힘)
 * - 고른 칩 0.2초 톡 · 다시 나타난 줄은 0.25초 살짝 올라옴 · 움직임 줄이기면 없음
 * - 고른 칩이 줄 밖에 있으면 보이는 곳까지 밀어 줌 (ChipInView)
 */
export default function ProQuoteCoFilter({ cos, total }: { cos: Co[]; total: number }) {
  const [pick, setPick] = useState('')
  const ids = cos.map((c) => c.id).join(',')
  const ref = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    try {
      const v = sessionStorage.getItem(KEY) ?? ''
      if (v && ids.split(',').includes(v)) setPick(v)
    } catch {}
  }, [ids])
  const valid = pick && cos.some((c) => c.id === pick) ? safe(pick) : ''
  const hidden = valid ? total - (cos.find((c) => c.id === valid)?.n ?? 0) : 0
  useEffect(() => {
    const sec = ref.current?.closest('[data-pq-list]')
    if (!sec) return
    const opened: HTMLDetailsElement[] = []
    if (valid)
      sec.querySelectorAll('details').forEach((d) => {
        if (!d.open && d.querySelector(`[data-pq-co="${valid}"]`)) {
          d.open = true
          opened.push(d)
        }
      })
    // 칩을 바꿀 때만 (처음 열 때는 그대로) · 움직임 줄이기면 없음
    if (!first.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let i = 0
      sec.querySelectorAll<HTMLElement>('[data-pq-co]').forEach((el) => {
        if (el.offsetParent === null) return
        el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], {
          duration: 250,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
          delay: Math.min(i++, 5) * 30,
          fill: 'backwards',
        })
      })
    }
    first.current = false
    return () => opened.forEach((d) => (d.open = false))
  }, [valid])
  const choose = (id: string) => {
    setPick(id)
    try {
      if (id) sessionStorage.setItem(KEY, id)
      else sessionStorage.removeItem(KEY)
    } catch {}
  }
  return (
    <div ref={ref} className="mb-2" data-pq-cos={cos.length}>
      <div role="group" aria-label="회사별 답할 견적 보기" className="fade-x -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <ChipInView active={valid} selector='[aria-pressed="true"]' />
        {[{ id: '', name: '전체', n: total }, ...cos].map((c) => {
          const on = c.id === valid
          const cp = companyParts(c.name)
          return (
            <button
              key={c.id || 'all'}
              type="button"
              onClick={() => choose(c.id)}
              aria-pressed={on}
              title={c.id ? c.name : undefined}
              className={`flex max-w-[60vw] shrink-0 items-center gap-1 rounded-full py-1.5 text-xs font-bold whitespace-nowrap ring-1 transition active:scale-95 ${c.id ? 'pr-3 pl-1.5' : 'px-3'} ${
                on ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'
              } ${on && valid ? 'animate-pop [animation-duration:200ms] motion-reduce:animate-none' : ''}`}
              data-pq-chip={c.id || 'all'}
            >
              {c.id && <CompanyMark name={c.name} className="size-4 rounded-full text-[9px]" />}
              <span className="min-w-0 truncate">
                {c.id && cp.pre && <span className={legal}>{cp.pre}</span>}
                {c.id ? cp.core : c.name}
                {c.id && cp.post && <span className={legal}>{cp.post}</span>}
              </span>
              <span className={`tabular-nums ${on ? 'text-white/80' : 'text-mute'}`}>{c.n}</span>
            </button>
          )
        })}
      </div>
      {/* 고른 회사가 아닌 줄은 숨김 · 고른 회사 줄이 없는 접힘 칸도 숨김 · 접기 제목은 잠깐 숨김 (회사 id는 서버가 준 uuid만) */}
      {valid && (
        <style>{`[data-pq-list] [data-pq-co]:not([data-pq-co="${valid}"]){display:none}[data-pq-list] details:not(:has([data-pq-co="${valid}"])){display:none}[data-pq-list] details>summary{display:none}`}</style>
      )}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => choose('')}
          className="tap mt-1 block w-full animate-[slide-down_0.2s_ease-out_both] truncate text-left text-xs font-semibold text-sub motion-reduce:animate-none"
          data-pq-hidden={hidden}
        >
          다른 회사 견적 요청 {hidden}건은 숨겨 뒀어요 · <span className="text-brand-600">전체 보기</span>
        </button>
      )}
    </div>
  )
}
