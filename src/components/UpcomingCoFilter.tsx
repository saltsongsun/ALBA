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
// ✏️ 정기 개선 2026-12-17 13:35 — 새로 추가: 같은 칩 줄을 '확정 대기'(지원 결과 기다리는 근무)에도 씀
//   scope='up'(기본 · 예전 그대로: data-up-… · 기억 me-up-co · #work-…) / scope='wait'(data-wait-… · 기억 me-wait-co · #wait-…)
//   두 목록이 한 화면에 같이 있어도 서로 거르지 않게 표시 이름을 따로 둠
type Scope = 'up' | 'wait'
const SCOPE: Record<Scope, { key: string; hash: string; label: string; noun: string }> = {
  up: { key: KEY, hash: 'work-', label: '회사별 예정된 근무 보기', noun: '근무' },
  wait: { key: 'me-wait-co', hash: 'wait-', label: '회사별 확정 대기 보기', noun: '지원' },
}
const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'

/**
 * 회사 칩 줄 + 고른 회사 근무만 보이는 목록
 * - children 안의 [data-up-co="회사 id"] 카드만 거름 (다른 회사 카드는 숨김 · 지우지 않음)
 * - 고른 칩 0.2초 톡 · 목록은 0.25초 살짝 올라오며 다시 나타남 · 움직임 줄이기면 없음
 * - 고른 칩이 줄 밖에 있으면 보이는 곳까지 밀어 줌 (ChipInView)
 */
// ✏️ 정기 개선 2026-12-17 13:35: scope 추가 (예전: ({ cos, total, children }) · 안 주면 'up'이라 예전과 똑같이 동작)
export default function UpcomingCoFilter({ cos, total, children, scope = 'up' }: { cos: Co[]; total: number; children: React.ReactNode; scope?: Scope }) {
  const [pick, setPick] = useState('')
  const ids = cos.map((c) => c.id).join(',')
  // ✏️ 정기 개선 2026-12-17 13:35: 아래 KEY·'#work-'·'work-'·data-up-…·문구를 scope에 따라 고름 (예전: 늘 KEY · '#work-' · 'work-' · data-up-… · '근무')
  const sc = SCOPE[scope]
  const d = (k: string, v: string | number | boolean | undefined) => ({ [`data-${scope}-${k}`]: v })
  useEffect(() => {
    // 다른 칸(이번 주 · 새로 확정 안내 등)에서 특정 근무 카드로 왔으면(#work-…) 기억한 회사 대신 전체 (그 카드가 숨지 않게)
    if (location.hash.startsWith(`#${sc.hash}`)) return
    try {
      const v = sessionStorage.getItem(sc.key) ?? ''
      if (v && ids.split(',').includes(v)) setPick(v)
    } catch {}
  }, [ids, sc])
  useEffect(() => {
    // 화면 안에서 #work-… 카드로 갈 때 그 카드가 다른 회사 칩에 가려져 있으면 전체로 풀어 줌
    const onHash = () => {
      const h = decodeURIComponent(location.hash.slice(1))
      if (!h.startsWith(sc.hash)) return
      const el = document.getElementById(h)
      const co = el?.closest<HTMLElement>(`[data-${scope}-co]`)?.getAttribute(`data-${scope}-co`)
      if (!el?.closest(`[data-${scope}-list]`) || !co) return
      setPick((p) => {
        if (!p || p === co) return p
        try {
          sessionStorage.removeItem(sc.key)
        } catch {}
        return ''
      })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [scope, sc])
  const choose = (id: string) => {
    setPick(id)
    try {
      if (id) sessionStorage.setItem(sc.key, id)
      else sessionStorage.removeItem(sc.key)
    } catch {}
  }
  const valid = pick && cos.some((c) => c.id === pick) ? pick : ''
  const hidden = valid ? cos.filter((c) => c.id !== valid).reduce((s, c) => s + c.n, 0) : 0
  return (
    <>
      <div role="group" aria-label={sc.label} className="fade-x -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" {...d('cos', cos.length)}>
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
              {...d('co-chip', c.id || 'all')}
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
      {valid && <style>{`[data-${scope}-list] [data-${scope}-co]:not([data-${scope}-co="${valid}"]){display:none}`}</style>}
      <div
        key={valid || 'all'}
        className={valid ? 'animate-rise [animation-duration:250ms] motion-reduce:animate-none' : ''}
        {...d('list', true)}
        {...d('picked', valid || undefined)}
      >
        {children}
      </div>
      {hidden > 0 && (
        <button type="button" onClick={() => choose('')} className="tap mt-2 block w-full text-center text-xs font-semibold text-sub" {...d('hidden', hidden)}>
          다른 회사 {sc.noun} {hidden}건은 숨겨 뒀어요 · <span className="text-brand-600">전체 보기</span>
        </button>
      )}
    </>
  )
}
