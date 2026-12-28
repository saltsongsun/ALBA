'use client'
// ✏️ 정기 개선 2026-12-28 12:35 — 새 파일: 외주 관리 '업체' 탭 '업체 찾기' 칸 (업체가 많을 때 글자로 바로 줄이기)
// · 이미 화면에 그려진 이 회사 업체 카드([data-vendor-card])만 글자로 거름 — 서버에서 새로 읽지 않음
// · 상호·분야·담당자 이름으로 찾음 (띄어쓰기·대소문자 무시) · 한글 초성만 쳐도 찾음 (ㅇㅎ → 음향) — 공고 찾기와 같은 규칙(jobFindMatch)
// · 여러 회사: 같은 글자로 '내 다른 회사 업체 가져오기' 목록([data-vendor-import-row])도 함께 거름
//   → 이 회사엔 없고 내 다른 회사에만 있으면 '내 다른 회사에 n곳 있어요 · 가져오기 목록 보기 ›' (누르면 그 칸을 펴고 내려가 테두리 한 번)
//   → 그 목록은 서버가 이미 '내가 대표·관리자로 있는 다른 회사'(최고 관리자 권한으로만 보이는 회사 빼고)만 그려 둔 것 — 여기서 새로 읽는 회사 자료 없음
//   → 찾는 동안 맞는 업체가 없는 가져오기 칸은 잠깐 숨김 (지우면 그대로 돌아옴)
// · 맞는 수 '‘음향’ 업체 n곳' 0.2초 톡 · 없으면 '맞는 업체가 없어요 · 지우기' 0.2초 내려옴 · 움직임 줄이기면 그냥 보임
// · 엔터: 자판을 닫고 첫 업체로 · Esc/✕: 지우기
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { jobFindMatch } from '@/components/JobFind'

type Hit = { own: number; other: number }

export default function VendorFind() {
  const [q, setQ] = useState('')
  const [hit, setHit] = useState<Hit | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  // 같은 '업체' 탭 안의 이 회사 업체 카드 · 가져오기 줄 · 가져오기 칸
  const root = () => box.current?.parentElement ?? null
  const cards = () => [...(root()?.querySelectorAll<HTMLElement>('[data-vendor-card]') ?? [])]
  const rows = () => [...(root()?.querySelectorAll<HTMLElement>('[data-vendor-import-row]') ?? [])]
  const importFold = () => (root()?.querySelector('[data-vendor-import]')?.closest('details') as HTMLDetailsElement | null) ?? null
  const textOf = (el: HTMLElement) => el.dataset.find ?? el.textContent ?? ''
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const term = q.trim()
    let own = 0
    for (const el of cards()) {
      const ok = jobFindMatch(textOf(el), term)
      el.style.display = ok ? '' : 'none'
      if (ok) own++
    }
    let other = 0
    for (const el of rows()) {
      const ok = jobFindMatch(textOf(el), term)
      el.style.display = ok ? '' : 'none'
      if (ok) other++
    }
    const fold = importFold()
    if (fold) fold.style.display = term && other === 0 ? 'none' : ''
    setHit(term ? { own, other } : null)
  }, [q])

  // 화면을 떠날 때 숨긴 카드·줄·칸을 되돌림 (같은 카드가 다시 쓰일 때 안 보이는 일이 없게)
  useEffect(
    () => () => {
      for (const el of [...cards(), ...rows()]) el.style.display = ''
      const fold = importFold()
      if (fold) fold.style.display = ''
    },
    [],
  )

  const clear = () => {
    setQ('')
    input.current?.focus()
  }
  // 가져오기 칸을 펴고 그 칸으로 내려가 테두리 한 번 (움직임 줄이기면 바로 · 반짝임 없음)
  const openImport = () => {
    const fold = importFold()
    if (!fold) return
    fold.open = true
    window.setTimeout(() => {
      fold.scrollIntoView({ block: 'start', behavior: reduce() ? 'auto' : 'smooth' })
      fold.removeAttribute('data-ring-once')
      void fold.offsetWidth
      fold.setAttribute('data-ring-once', '')
      fold.setAttribute('data-vendor-find-landed', '')
    }, 30)
  }
  const term = q.trim()

  return (
    <div ref={box} data-vendor-find>
      <label className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-line transition-shadow duration-200 focus-within:ring-2 focus-within:ring-brand-300 motion-reduce:transition-none">
        <span aria-hidden className="shrink-0 text-mute">
          <Icon name="search" />
        </span>
        <input
          ref={input}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              setQ('')
            } else if (e.key === 'Enter') {
              e.preventDefault()
              input.current?.blur()
              const first = cards().find((el) => el.style.display !== 'none')
              if (first) first.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' })
              else if (hit?.other) openImport()
            }
          }}
          placeholder="업체 찾기 · 상호·분야·담당자"
          aria-label="업체 찾기"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:hidden"
          data-vendor-find-input
        />
        {q && (
          <button
            type="button"
            onClick={clear}
            aria-label="찾는 글자 지우기"
            className="grid size-6 shrink-0 animate-[pop_0.2s_ease-out_both] place-items-center rounded-full bg-bg text-xs font-bold text-sub transition active:scale-90 motion-reduce:animate-none"
            data-vendor-find-clear
          >
            ✕
          </button>
        )}
      </label>
      {/* 이 회사 업체가 있으면: 맞는 수 + 내 다른 회사에도 있으면 그 칸으로 가는 글자 */}
      {term && hit && hit.own > 0 && (
        <p
          key={`hit-${hit.own}-${hit.other}`}
          className="mt-1.5 flex min-w-0 animate-[pop_0.2s_ease-out_both] items-center gap-1 px-1 text-xs text-sub motion-reduce:animate-none"
          data-vendor-find-count={hit.own}
        >
          <span className="min-w-0 truncate">
            ‘<b className="text-ink">{term}</b>’ 업체 <b className="tabular-nums text-brand-700">{hit.own}</b>곳
          </span>
          {hit.other > 0 && (
            <button type="button" onClick={openImport} className="tap shrink-0 font-semibold whitespace-nowrap text-brand-700" data-vendor-find-other={hit.other}>
              · 내 다른 회사에 {hit.other}곳 ›
            </button>
          )}
        </p>
      )}
      {/* 이 회사엔 없음: 없다고 알리고 · 내 다른 회사에 있으면 가져오기 목록으로 */}
      {term && hit && hit.own === 0 && (
        <div className="mt-2 animate-[slide-down_0.2s_ease-out_both] rounded-2xl bg-white px-4 py-3 text-sm text-sub ring-1 ring-line motion-reduce:animate-none" data-vendor-find-none>
          <p className="flex items-center justify-between gap-2">
            <span className="min-w-0">
              ‘<b className="text-ink">{term}</b>’에 맞는 업체가 없어요
            </span>
            <button type="button" onClick={clear} className="tap shrink-0 font-semibold text-brand-600" data-vendor-find-reset>
              지우기
            </button>
          </p>
          {hit.other > 0 && (
            <button
              type="button"
              onClick={openImport}
              className="tap mt-2 flex w-full items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 text-left text-[13px] font-semibold text-brand-700 transition active:scale-[0.98] motion-reduce:transition-none"
              data-vendor-find-other={hit.other}
            >
              <span className="min-w-0">내 다른 회사에 {hit.other}곳 있어요 · 가져오기 목록 보기</span>
              <span aria-hidden className="shrink-0">
                ›
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
