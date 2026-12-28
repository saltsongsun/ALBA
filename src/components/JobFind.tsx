'use client'
// ✏️ 정기 개선 2026-12-28 08:35 — 새 파일: 홈 '공고 찾기' 칸 (근무자 휴대폰에서 공고가 많을 때 글자로 바로 줄이기)
// · 이미 화면에 그려진 공고 카드([data-job-list] 안의 카드)만 글자로 거름 — 서버에서 새로 읽지 않음, 회사 구분·거르기 칩은 그대로
// · 행사 이름·장소·회사·역할·특징 등 카드에 보이는 글자로 찾음 (띄어쓰기·대소문자 무시) · 한글 초성만 쳐도 찾음 (ㅇㅎ → 음향)
// · 맞는 공고 수 '‘음향’ 공고 n개' (0.2초 톡) · 없으면 '맞는 공고가 없어요 · 지우기' (0.2초 내려옴) · 움직임 줄이기면 그냥 보임
// · 엔터(검색): 자판을 닫고 첫 공고로 · Esc/✕: 지우기 · '더 보기'로 카드가 늘어나도(sig) 다시 거름
// ✏️ 정기 개선 2026-12-28 09:35 (더함): 공고를 열어 보고 '뒤로' 오면 찾던 글자와 보던 공고가 그대로
// · 화면(주소+거르기)마다 찾던 글자·마지막으로 누른 공고 주소만 이 탭에 30분 기억 (sessionStorage · 이름·번호 같은 개인 정보 없음)
// · '뒤로'로 돌아왔을 때만 되살림 — 홈 탭을 새로 누르거나 새로 고치면 빈 칸으로 시작 (예전 기억은 지움)
// · 되살리면 보던 공고 카드로 바로 가고 테두리가 짧게 한 번 반짝 (0.3초 · 움직임 줄이기면 반짝임 없음) · 글자를 지우면 기억도 지움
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

// ✏️ 정기 개선 2026-12-28 09:35 (새로 추가): '뒤로'로 돌아왔는지 알기 — 찾는 중에 공고를 누르면 지금 화면의 방문 기록 칸(history.state)에 표시를 남김
// · 뒤로 오면 그 칸이 그대로 돌아와서 표시가 보임 · 홈 탭·주소로 새로 들어오면 새 칸이라 표시 없음 (Next 길잡이 값은 그대로 둠)
const MARK = 'jobFindBack'
function setMark(on: boolean) {
  try {
    const st = { ...(history.state ?? {}) }
    if (on) st[MARK] = true
    else delete st[MARK]
    history.replaceState(st, '')
  } catch {}
}
type Saved = { q: string; href?: string }
const KEEP_MS = 30 * 60e3
const keyOf = () => `job-find:${location.pathname}${location.search}`
/** 이 화면에 기억해 둔 찾던 글자 (30분 지나면 없음) */
function readSaved(): Saved | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(keyOf()) ?? 'null')
    return v && typeof v.q === 'string' && typeof v.at === 'number' && Date.now() - v.at < KEEP_MS ? { q: v.q, href: typeof v.href === 'string' ? v.href : undefined } : null
  } catch {
    return null
  }
}
/** 찾던 글자가 있으면 기억, 비었으면 지움 (저장이 막힌 브라우저면 그냥 넘어감) */
function writeSaved(v: Saved | null) {
  try {
    if (v?.q.trim()) sessionStorage.setItem(keyOf(), JSON.stringify({ q: v.q, href: v.href, at: Date.now() }))
    else sessionStorage.removeItem(keyOf())
  } catch {}
}

// co = 회사 공고 모음(?co=)이면 카드에 회사 이름이 안 보이니 안내 글에서 '회사'를 뺌
export default function JobFind({ sig, more = false, co = false }: { sig: string; more?: boolean; co?: boolean }) {
  const [q, setQ] = useState('')
  const [hit, setHit] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  // ✏️ 정기 개선 2026-12-28 09:35 (새로 추가): 기억할 글자·누른 공고 / 돌아와서 내려갈 공고 / 처음 그릴 때는 기억을 안 건드림
  const saved = useRef<Saved>({ q: '' })
  const land = useRef<string | null>(null)
  const mounted = useRef(false)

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
    // ✏️ 정기 개선 2026-12-28 09:35 (더함): '뒤로' 돌아와 글자를 되살렸으면 보던 공고 카드로 바로 내려가 테두리 한 번 (화면 맨 위로 가는 기본 동작 뒤에)
    const href = land.current
    if (term && href) {
      land.current = null
      const card = list.find((el) => el.style.display !== 'none' && (el.getAttribute('href') === href || el.querySelector(`a[href="${CSS.escape(href)}"]`)))
      if (card) {
        const t = window.setTimeout(() => {
          card.scrollIntoView({ block: 'center', behavior: 'auto' })
          card.setAttribute('data-ring-once', '')
          card.setAttribute('data-job-find-back', '')
          window.setTimeout(() => card.removeAttribute('data-ring-once'), 700)
        }, 60)
        return () => window.clearTimeout(t)
      }
    }
  }, [q, sig])

  // ✏️ 정기 개선 2026-12-28 09:35 (새로 추가): 처음 그릴 때 — '뒤로'로 왔으면 찾던 글자를 되살리고, 새로 들어왔으면 예전 기억을 지움
  useEffect(() => {
    const back = history.state?.[MARK] === true
    // 표시는 한 번 쓰면 지움 (되살린 뒤 새로 고치면 빈 칸으로)
    if (back) setMark(false)
    const v = back ? readSaved() : null
    if (v?.q.trim()) {
      saved.current = v
      land.current = v.href ?? null
      setQ(v.q)
    } else writeSaved(null)
  }, [])

  // ✏️ 정기 개선 2026-12-28 09:35 (새로 추가): 글자가 바뀌면 기억도 바꿈 (다른 글자를 치면 예전에 누른 공고는 잊음 · 다 지우면 기억도 지움)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (q !== saved.current.q) saved.current = { q }
    writeSaved(saved.current)
  }, [q])

  // ✏️ 정기 개선 2026-12-28 09:35 (새로 추가): 찾는 중에 공고 카드를 누르면 그 공고 주소를 기억 (돌아왔을 때 그 카드로)
  useEffect(() => {
    const root = box.current?.parentElement
    if (!root) return
    const on = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('[data-job-list] a[href]')
      if (!a || !saved.current.q.trim()) return
      saved.current = { ...saved.current, href: a.getAttribute('href') ?? undefined }
      writeSaved(saved.current)
      setMark(true)
    }
    root.addEventListener('click', on, true)
    return () => root.removeEventListener('click', on, true)
  }, [])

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
