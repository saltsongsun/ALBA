'use client'
// ✏️ 정기 개선 2026-12-28 08:35 — 새 파일: 홈 '공고 찾기' 칸 (근무자 휴대폰에서 공고가 많을 때 글자로 바로 줄이기)
// · 이미 화면에 그려진 공고 카드([data-job-list] 안의 카드)만 글자로 거름 — 서버에서 새로 읽지 않음, 회사 구분·거르기 칩은 그대로
// · 행사 이름·장소·회사·역할·특징 등 카드에 보이는 글자로 찾음 (띄어쓰기·대소문자 무시) · 한글 초성만 쳐도 찾음 (ㅇㅎ → 음향)
// · 맞는 공고 수 '‘음향’ 공고 n개' (0.2초 톡) · 없으면 '맞는 공고가 없어요 · 지우기' (0.2초 내려옴) · 움직임 줄이기면 그냥 보임
// · 엔터(검색): 자판을 닫고 첫 공고로 · Esc/✕: 지우기 · '더 보기'로 카드가 늘어나도(sig) 다시 거름
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
/** '음향' → 'ㅇㅎ' (한글 글자만 초성으로) */
const toCho = (s: string) =>
  [...s]
    .map((c) => {
      const code = c.charCodeAt(0) - 0xac00
      return code >= 0 && code < 11172 ? CHO[Math.floor(code / 588)] : c
    })
    .join('')
const squash = (s: string) => s.replace(/\s+/g, '').toLowerCase()
const isCho = (s: string) => /^[ㄱ-ㅎ]+$/.test(s)

/** 카드 글자에 찾는 글자가 있거나, 초성만 쳤으면 카드 글자의 초성에 있으면 맞음 */
export function jobFindMatch(text: string, raw: string) {
  const q = squash(raw)
  if (!q) return true
  const t = squash(text)
  if (t.includes(q)) return true
  return isCho(q) && toCho(t).includes(q)
}

// co = 회사 공고 모음(?co=)이면 카드에 회사 이름이 안 보이니 안내 글에서 '회사'를 뺌
export default function JobFind({ sig, more = false, co = false }: { sig: string; more?: boolean; co?: boolean }) {
  const [q, setQ] = useState('')
  const [hit, setHit] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  // 같은 화면의 공고 카드들 (이 칸과 같은 부모 아래 [data-job-list]의 바로 아래 카드)
  const cards = () => {
    const root = box.current?.parentElement
    return root ? [...root.querySelectorAll<HTMLElement>('[data-job-list] > *')] : []
  }

  useEffect(() => {
    const list = cards()
    const term = q.trim()
    let n = 0
    for (const el of list) {
      const ok = jobFindMatch(el.textContent ?? '', term)
      el.style.display = ok ? '' : 'none'
      if (ok) n++
    }
    // '오늘 근무가 끝난 공고' 묶음은 보이는 카드가 없으면 제목까지 숨김
    const root = box.current?.parentElement
    root?.querySelectorAll<HTMLElement>('[data-done-today]').forEach((sec) => {
      const any = [...sec.querySelectorAll<HTMLElement>('[data-job-list] > *')].some((el) => el.style.display !== 'none')
      sec.style.display = any ? '' : 'none'
    })
    setHit(term ? n : null)
  }, [q, sig])

  // 화면을 떠날 때 숨긴 카드를 되돌림 (같은 카드가 다시 쓰일 때 안 보이는 일이 없게)
  useEffect(
    () => () => {
      const root = box.current?.parentElement
      root?.querySelectorAll<HTMLElement>('[data-job-list] > *, [data-done-today]').forEach((el) => (el.style.display = ''))
    },
    [],
  )

  const clear = () => {
    setQ('')
    input.current?.focus()
  }
  const term = q.trim()

  return (
    <div ref={box} className="-mt-1 mb-3" data-job-find>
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
              first?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
            }
          }}
          placeholder={co ? '공고 찾기 · 행사·장소 이름' : '공고 찾기 · 행사·장소·회사 이름'}
          aria-label="공고 찾기"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:hidden"
          data-job-find-input
        />
        {q && (
          <button
            type="button"
            onClick={clear}
            aria-label="찾는 글자 지우기"
            className="grid size-6 shrink-0 animate-[pop_0.2s_ease-out_both] place-items-center rounded-full bg-bg text-xs font-bold text-sub transition active:scale-90 motion-reduce:animate-none"
            data-job-find-clear
          >
            ✕
          </button>
        )}
      </label>
      {term && hit != null && hit > 0 && (
        <p key={`hit-${hit}`} className="mt-1.5 animate-[pop_0.2s_ease-out_both] truncate px-1 text-xs text-sub motion-reduce:animate-none" data-job-find-count={hit}>
          ‘<b className="text-ink">{term}</b>’ 공고 <b className="tabular-nums text-brand-700">{hit}</b>개{more ? ' · 불러온 공고에서 찾았어요' : ''}
        </p>
      )}
      {term && hit === 0 && (
        <p className="mt-2 flex animate-[slide-down_0.2s_ease-out_both] items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 text-sm text-sub ring-1 ring-line motion-reduce:animate-none" data-job-find-none>
          <span className="min-w-0">
            ‘<b className="text-ink">{term}</b>’에 맞는 공고가 없어요
          </span>
          <button type="button" onClick={clear} className="tap shrink-0 font-semibold text-brand-600" data-job-find-reset>
            지우기
          </button>
        </p>
      )}
    </div>
  )
}
