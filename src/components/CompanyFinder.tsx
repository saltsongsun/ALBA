'use client'

// ✏️ 정기 개선 2026-12-18 14:35 — 새 파일: 최고 관리자 '회사 관리'에서 회사 찾기 · 상태별로 골라 보기 · '+ 새 회사' 바로가기
//   회사가 늘면 카드가 길게 이어져 '그 회사가 어디 있지?'를 찾으려고 끝까지 내려야 했고, 맨 아래 '새 회사 만들기'까지 멀었음
//   - 회사가 4곳 이상일 때만 찾기 칸 (적으면 예전 그대로 · 칸 없음)
//   - 상태 칩(확인 대기 · 쓰는 중 · 사용 중지)은 두 가지 이상 섞여 있을 때만 · 0곳인 상태는 칩을 만들지 않음
//   - 화면을 다시 불러오지 않고 바로 거름 (카드는 숨기기만 · 지우지 않음) · 상태 칩만 이 창에서 기억
//   - 다른 칸의 '#company-…' 링크(확인할 회사 보기 · 같은 이름 회사 보기)로 갈 때 그 카드가 가려져 있으면 전체로 풀고 내려감
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'

type State = 'waiting' | 'active' | 'off'
type Row = { id: string; state: State; q: string }
const KEY = 'companies-f'
const LABEL: Record<State, string> = { waiting: '확인 대기', active: '쓰는 중', off: '사용 중지' }
const ORDER: State[] = ['waiting', 'active', 'off']

/** 찾는 말 끝 글자에 맞춰 '과/와' (한글 받침 · 숫자 읽기 · 그 밖은 '와') */
function gwa(s: string) {
  const ch = s.trim().slice(-1)
  if (!ch) return '와'
  const c = ch.charCodeAt(0) - 0xac00
  if (c >= 0 && c < 11172) return c % 28 !== 0 ? '과' : '와'
  if (/[013678]/.test(ch)) return '과'
  return '와'
}

/** 찾는 말 맞추기: 띄어쓰기·'-' 빼고 작은 글자로 (사업자번호를 '-' 없이 쳐도 찾게) */
const norm = (s: string) => s.toLowerCase().replace(/[\s-]/g, '')

export default function CompanyFinder({ list, children }: { list: Row[]; children: React.ReactNode }) {
  const [pick, setPick] = useState<State | ''>('')
  const [text, setText] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const show = list.length >= 4
  const counts = ORDER.map((s) => ({ s, n: list.filter((r) => r.state === s).length })).filter((x) => x.n > 0)
  const chips = counts.length >= 2
  const ids = list.map((r) => r.id).join(',')

  // 이 창에서 고른 상태 칩 기억 (방금 만든 회사로 왔거나 '#company-…'로 왔으면 그 카드가 가려지지 않게 전체)
  useEffect(() => {
    if (!show || location.hash.startsWith('#company-') || new URLSearchParams(location.search).has('new')) return
    try {
      const v = sessionStorage.getItem(KEY) as State | null
      if (v && ORDER.includes(v) && list.some((r) => r.state === v)) setPick(v)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, show])

  const t = norm(text)
  const match = (r: Row) => (!pick || r.state === pick) && (!t || r.q.includes(t))
  const visible = show ? list.filter(match) : list
  const hiddenIds = show ? list.filter((r) => !match(r)).map((r) => r.id) : []
  const filtering = show && (!!pick || !!t)

  const choose = (s: State | '') => {
    setPick(s)
    try {
      if (s) sessionStorage.setItem(KEY, s)
      else sessionStorage.removeItem(KEY)
    } catch {}
  }
  const reset = () => {
    choose('')
    setText('')
  }

  // '#company-…'로 가는데 그 카드가 가려져 있으면 전체로 풀고, 그려진 뒤 그 카드로 내려감 (테두리는 원래 :target 반짝임)
  const hiddenRef = useRef<string[]>([])
  useEffect(() => {
    hiddenRef.current = hiddenIds
  })
  useEffect(() => {
    if (!show) return
    const onHash = () => {
      const h = decodeURIComponent(location.hash.slice(1))
      if (!h.startsWith('company-') || !hiddenRef.current.includes(h.slice(8))) return
      setPick('')
      setText('')
      try {
        sessionStorage.removeItem(KEY)
      } catch {}
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView({ block: 'start' })))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [show])

  // 상태 칩을 바꾸면 남은 카드가 0.25초 살짝 올라오며 보임 (카드를 다시 그리지 않고 움직임만 · 쓰던 초대 칸이 지워지지 않게 · 움직임 줄이기면 없음)
  const listRef = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    listRef.current?.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 250, easing: 'ease-out' })
  }, [pick])

  // Enter: 한 곳만 남으면 그 회사 카드로 (부드럽게 · 움직임 줄이기면 바로) + 테두리 한 번
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape' && text) {
      e.preventDefault()
      setText('')
      return
    }
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (visible.length !== 1) return
    const el = document.getElementById(`company-${visible[0].id}`)
    if (!el) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' })
    el.removeAttribute('data-filled')
    void el.offsetWidth
    el.setAttribute('data-filled', '')
    setTimeout(() => el.removeAttribute('data-filled'), 400)
    box.current?.blur()
  }

  return (
    <>
      {show && (
        <div className="space-y-2" data-company-finder={list.length}>
          <label className="relative block">
            <span className="sr-only">회사 찾기</span>
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
            <input
              ref={box}
              type="search"
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
              onKeyDown={onKey}
              enterKeyHint="search"
              placeholder="회사 이름·대표·사업자번호로 찾기"
              className="input py-2 pr-10 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
              data-company-search
            />
            {text && (
              <button
                type="button"
                onClick={() => {
                  setText('')
                  box.current?.focus()
                }}
                aria-label="찾는 말 지우기"
                className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 animate-pop place-items-center rounded-full text-mute [animation-duration:150ms] active:scale-90 motion-reduce:animate-none"
                data-company-search-clear
              >
                <Icon name="close" />
              </button>
            )}
          </label>
          {chips && (
            <div role="group" aria-label="상태별로 보기" className="flex flex-wrap gap-1.5" data-company-chips>
              {[{ s: '' as const, n: list.length }, ...counts].map(({ s, n }) => {
                const on = s === pick
                return (
                  <button
                    key={s || 'all'}
                    type="button"
                    onClick={() => choose(s)}
                    aria-pressed={on}
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ring-1 transition active:scale-95 ${
                      on ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'
                    } ${on && s ? 'animate-pop [animation-duration:200ms] motion-reduce:animate-none' : ''}`}
                    data-company-chip={s || 'all'}
                  >
                    {/* 확인을 기다리는 회사가 있으면 주황 점 (할 일이 남았다는 표시) */}
                    {s === 'waiting' && <span className={`size-1.5 rounded-full ${on ? 'bg-amber-300' : 'bg-amber-500'}`} aria-hidden />}
                    {s ? LABEL[s] : '전체'}
                    <span className={`tabular-nums ${on ? 'text-white/80' : 'text-mute'}`}>{n}</span>
                  </button>
                )
              })}
            </div>
          )}
          {/* 거른 결과 한 줄 (읽어 주기에도 알림) · 숫자가 바뀌면 0.2초 톡 */}
          <p aria-live="polite" className="text-xs text-sub empty:hidden">
            {filtering && visible.length > 0 && (
              <span data-company-shown={visible.length}>
                <b key={visible.length} className="inline-block animate-pop font-bold text-ink tabular-nums [animation-duration:200ms] motion-reduce:animate-none">
                  {visible.length}곳
                </b>
                {' '}보여요 · 숨긴 회사 {list.length - visible.length}곳 ·{' '}
                <button type="button" onClick={reset} className="font-semibold text-brand-600 underline-offset-2 active:opacity-60">
                  모두 보기
                </button>
                {t && visible.length === 1 && <span className="text-mute"> · Enter로 그 회사로</span>}
              </span>
            )}
          </p>
          {filtering && visible.length === 0 && (
            <div className="card animate-rise py-6 text-center [animation-duration:250ms] motion-reduce:animate-none" data-company-none>
              <p className="text-sm font-semibold break-keep">
                {text.trim() ? (
                  <>
                    &lsquo;<span className="break-all">{text.trim()}</span>&rsquo;{gwa(text)} 맞는 {pick ? `${LABEL[pick]} ` : ''}회사가 없어요
                  </>
                ) : (
                  '맞는 회사가 없어요'
                )}
              </p>
              <button type="button" onClick={reset} className="btn-soft btn-sm mt-3">
                모두 보기
              </button>
            </div>
          )}
        </div>
      )}
      {/* 가린 카드만 숨김 (회사 id는 서버가 준 목록 안의 값만) */}
      {hiddenIds.length > 0 && <style>{hiddenIds.map((id) => `[id="company-${id}"]`).join(',') + '{display:none}'}</style>}
      <div ref={listRef} data-company-list data-company-pick={pick || undefined}>
        {children}
      </div>
    </>
  )
}

/**
 * 머리 오른쪽 '+ 새 회사': 맨 아래 '새 회사 만들기' 칸으로 내려가 회사 이름 칸에 바로 쓸 수 있게
 * (부드럽게 내려감 · 움직임 줄이기면 바로 · 칸 테두리 한 번) — 스크립트가 없으면 #new-company 링크로 그냥 내려감
 */
export function JumpToNewCompany() {
  return (
    <a
      href="#new-company"
      onClick={(e) => {
        const sec = document.getElementById('new-company')
        const input = sec?.querySelector<HTMLInputElement>('input[name=company_name]')
        if (!sec || !input) return
        e.preventDefault()
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
        sec.scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' })
        // 내려간 뒤에 커서 (먼저 두면 휴대폰이 그 칸으로 다시 끌어당겨 움직임이 겹침)
        setTimeout(() => {
          input.focus({ preventScroll: true })
          sec.removeAttribute('data-filled')
          void sec.offsetWidth
          sec.setAttribute('data-filled', '')
          setTimeout(() => sec.removeAttribute('data-filled'), 400)
        }, calm ? 0 : 300)
      }}
      className="chip h-8 shrink-0 px-3 text-xs font-bold text-brand-700 active:scale-95"
      data-jump-new-company
    >
      + 새 회사
    </a>
  )
}
