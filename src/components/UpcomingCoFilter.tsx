'use client'

// ✏️ 정기 개선 2026-12-17 10:35 — 새 파일: 근무자 '내 근무'의 '예정된 근무'를 회사별로 골라 보기
//   여러 회사 일을 하는 근무자: 예정 근무가 섞여 있어 '이 회사 근무가 언제 언제였지?'를 찾으려면 카드를 하나씩 읽어야 했음
//   예정 근무가 3건 이상이고 회사가 두 곳 이상일 때만 칩 줄 (아니면 예전 그대로 · 칩 없음)
//   누르면 화면을 다시 불러오지 않고 바로 (이 휴대폰 이 창에서만 기억 · 다른 화면 다녀와도 그대로) · 내 근무 목록 안에서만 거름
import { useEffect, useState } from 'react'
import ChipInView from '@/components/ChipInView'
import CompanyMark, { companyParts } from '@/components/CompanyMark'

type Co = { id: string; name: string; n: number }
const KEY = 'me-up-co'
const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'

/**
 * 회사 칩 줄 + 고른 회사 근무만 보이는 목록
 * - children 안의 [data-up-co="회사 id"] 카드만 거름 (다른 회사 카드는 숨김 · 지우지 않음)
 * - 고른 칩 0.2초 톡 · 목록은 0.25초 살짝 올라오며 다시 나타남 · 움직임 줄이기면 없음
 * - 고른 칩이 줄 밖에 있으면 보이는 곳까지 밀어 줌 (ChipInView)
 */
export default function UpcomingCoFilter({ cos, total, children }: { cos: Co[]; total: number; children: React.ReactNode }) {
  const [pick, setPick] = useState('')
  const ids = cos.map((c) => c.id).join(',')
  useEffect(() => {
    // 다른 칸(이번 주 · 새로 확정 안내 등)에서 특정 근무 카드로 왔으면(#work-…) 기억한 회사 대신 전체 (그 카드가 숨지 않게)
    if (location.hash.startsWith('#work-')) return
    try {
      const v = sessionStorage.getItem(KEY) ?? ''
      if (v && ids.split(',').includes(v)) setPick(v)
    } catch {}
  }, [ids])
  useEffect(() => {
    // 화면 안에서 #work-… 카드로 갈 때 그 카드가 다른 회사 칩에 가려져 있으면 전체로 풀어 줌
    const onHash = () => {
      const h = decodeURIComponent(location.hash.slice(1))
      if (!h.startsWith('work-')) return
      const el = document.getElementById(h)
      const co = el?.closest<HTMLElement>('[data-up-co]')?.dataset.upCo
      if (!el?.closest('[data-up-list]') || !co) return
      setPick((p) => {
        if (!p || p === co) return p
        try {
          sessionStorage.removeItem(KEY)
        } catch {}
        return ''
      })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const choose = (id: string) => {
    setPick(id)
    try {
      if (id) sessionStorage.setItem(KEY, id)
      else sessionStorage.removeItem(KEY)
    } catch {}
  }
  const valid = pick && cos.some((c) => c.id === pick) ? pick : ''
  const hidden = valid ? cos.filter((c) => c.id !== valid).reduce((s, c) => s + c.n, 0) : 0
  return (
    <>
      <div role="group" aria-label="회사별 예정된 근무 보기" className="fade-x -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" data-up-cos={cos.length}>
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
              data-up-co-chip={c.id || 'all'}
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
      {/* 고른 회사가 아닌 카드는 숨김 (회사 id는 서버가 준 목록 안의 값만) */}
      {valid && <style>{`[data-up-list] [data-up-co]:not([data-up-co="${valid}"]){display:none}`}</style>}
      <div
        key={valid || 'all'}
        className={valid ? 'animate-rise [animation-duration:250ms] motion-reduce:animate-none' : ''}
        data-up-list
        data-up-picked={valid || undefined}
      >
        {children}
      </div>
      {hidden > 0 && (
        <button type="button" onClick={() => choose('')} className="tap mt-2 block w-full text-center text-xs font-semibold text-sub" data-up-hidden={hidden}>
          다른 회사 근무 {hidden}건은 숨겨 뒀어요 · <span className="text-brand-600">전체 보기</span>
        </button>
      )}
    </>
  )
}
