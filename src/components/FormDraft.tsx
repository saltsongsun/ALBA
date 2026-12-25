'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * ✏️ 정기 개선 2026-12-25 06:35: 가입 중 적던 내용 이어 쓰기 (새로 추가)
 * 계좌번호·사업자등록증을 보러 다른 앱에 다녀오는 사이 휴대폰이 화면을 새로 띄우면 적던 칸이 다 비어 버림 →
 * 이 탭 저장소(sessionStorage · 탭을 닫으면 사라짐)에 정해 둔 칸(fields)만 잠깐 남겼다가, 다시 열리면 빈 칸에만 채우고
 * '아까 적던 내용을 불러왔어요 · 지우기'. 채운 칸은 테두리가 한 번 퍼짐([data-filled] 0.3초 · 움직임 줄이기면 없음)
 * · 주민등록번호·비밀번호·계좌번호·사진·동의 체크는 fields에 넣지 않음 (민감 정보 · 동의는 다시 직접)
 * · 3시간 지나면 버림 · 가입이 끝나 다른 화면으로 가면 지움 · '지우기'는 5초 안에 되돌리기
 * · 서버·가입 규칙은 그대로 (화면에서만)
 */
const TTL = 3 * 60 * 60 * 1000
const UNDO_MS = 5000

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
type Draft = { at: number; v: Record<string, string> }

const isField = (el: unknown): el is Field => el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement

function readDraft(key: string): Draft | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const d = JSON.parse(raw) as Draft
    if (!d || typeof d.at !== 'number' || !d.v || typeof d.v !== 'object' || Date.now() - d.at > TTL) {
      sessionStorage.removeItem(key)
      return null
    }
    return d
  } catch {
    return null
  }
}

/** 칸 값을 바꾸고 화면 쪽(휴대폰 ✓·진행률·사업자번호 확인 등)도 알게 input·change를 보냄 */
function fill(el: Field, v: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  if (el instanceof HTMLSelectElement) el.dispatchEvent(new Event('change', { bubbles: true }))
}

/** 휴대폰 칸은 11자리가 차면 다음 칸으로 커서를 옮기는데, 불러올 때는 커서·스크롤이 그대로여야 함 */
function keepPlace(before: Element | null, y: number) {
  const now = document.activeElement
  if (now !== before) {
    if (before instanceof HTMLElement && before !== document.body) before.focus({ preventScroll: true })
    else if (now instanceof HTMLElement) now.blur()
  }
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
}

function flash(el: Field) {
  el.removeAttribute('data-filled')
  void el.offsetWidth
  el.setAttribute('data-filled', '')
  window.setTimeout(() => el.removeAttribute('data-filled'), 400)
}

export default function FormDraft({ storeKey, fields }: { storeKey: string; fields: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  // 불러온 칸 (이름 → 값): 줄이 보이는 동안만
  const [restored, setRestored] = useState<Record<string, string> | null>(null)
  // 방금 지운 칸 (되돌리기용 · 5초)
  const [cleared, setCleared] = useState<Record<string, string> | null>(null)
  const keys = fields.join(',')

  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const names = keys.split(',')
    const path = window.location.pathname
    const pick = () => names.map((n) => [n, form.elements.namedItem(n)] as const).filter((p): p is readonly [string, Field] => isField(p[1]))

    // 불러오기: 빈 칸에만 (이미 뭔가 적혀 있거나 고를 수 없는 값이면 그대로)
    const d = readDraft(storeKey)
    if (d) {
      const got: Record<string, string> = {}
      const y = window.scrollY
      const before = document.activeElement
      for (const [n, el] of pick()) {
        const v = d.v[n]
        if (typeof v !== 'string' || !v.trim() || el.value.trim()) continue
        if (el instanceof HTMLSelectElement && ![...el.options].some((o) => o.value === v)) continue
        fill(el, v.slice(0, 200))
        got[n] = el.value
        flash(el)
      }
      keepPlace(before, y)
      if (Object.keys(got).length) setRestored(got)
    }

    // 남기기: 칸을 고칠 때마다 (0.3초 모아서) · 다른 앱으로 넘어가는 순간엔 바로
    let t = 0
    const save = () => {
      window.clearTimeout(t)
      t = 0
      const v: Record<string, string> = {}
      for (const [n, el] of pick()) if (el.value.trim()) v[n] = el.value.slice(0, 200)
      try {
        if (Object.keys(v).length) sessionStorage.setItem(storeKey, JSON.stringify({ at: Date.now(), v }))
        else sessionStorage.removeItem(storeKey)
      } catch {}
    }
    const soon = (e: Event) => {
      const n = (e.target as Field | null)?.name
      if (!n || !names.includes(n)) return
      window.clearTimeout(t)
      t = window.setTimeout(save, 300)
    }
    const away = () => {
      if (t && document.visibilityState === 'hidden') save()
    }
    const leave = () => {
      if (t) save()
    }
    form.addEventListener('input', soon)
    form.addEventListener('change', soon)
    document.addEventListener('visibilitychange', away)
    window.addEventListener('pagehide', leave)
    return () => {
      form.removeEventListener('input', soon)
      form.removeEventListener('change', soon)
      document.removeEventListener('visibilitychange', away)
      window.removeEventListener('pagehide', leave)
      if (t) save()
      // 가입이 끝나(또는 로그인 등) 다른 화면으로 갔으면 지움 · 같은 화면(유형 다시 고르기 등)이면 그대로
      window.setTimeout(() => {
        if (window.location.pathname !== path) {
          try {
            sessionStorage.removeItem(storeKey)
          } catch {}
        }
      }, 60)
    }
  }, [storeKey, keys])

  // 되돌리기 줄은 5초 뒤 저절로 사라짐
  useEffect(() => {
    if (!cleared) return
    const t = window.setTimeout(() => setCleared(null), UNDO_MS)
    return () => window.clearTimeout(t)
  }, [cleared])

  const form = () => ref.current?.closest('form') ?? null

  const clear = () => {
    const f = form()
    if (!f || !restored) return
    const y = window.scrollY
    const before = document.activeElement
    const took: Record<string, string> = {}
    for (const [n, v] of Object.entries(restored)) {
      const el = f.elements.namedItem(n)
      // 불러온 뒤 직접 고친 칸은 그대로 둠
      if (isField(el) && el.value === v) {
        fill(el, '')
        took[n] = v
      }
    }
    keepPlace(before, y)
    setRestored(null)
    setCleared(Object.keys(took).length ? took : null)
  }

  const undo = () => {
    const f = form()
    if (!f || !cleared) return
    const y = window.scrollY
    const before = document.activeElement
    const back: Record<string, string> = {}
    for (const [n, v] of Object.entries(cleared)) {
      const el = f.elements.namedItem(n)
      if (isField(el) && !el.value.trim()) {
        fill(el, v)
        back[n] = el.value
        flash(el)
      }
    }
    keepPlace(before, y)
    setCleared(null)
    setRestored(Object.keys(back).length ? back : null)
  }

  return (
    <div ref={ref} aria-live="polite" hidden={!restored && !cleared} data-form-draft={restored ? 'restored' : cleared ? 'cleared' : 'none'}>
      {restored && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 py-2 pl-3.5 pr-2 text-[13px] text-emerald-800 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
          <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
          <span className="min-w-0 flex-1 truncate font-semibold">아까 적던 내용을 불러왔어요</span>
          <button
            type="button"
            onClick={clear}
            data-draft-clear
            className="shrink-0 rounded-full px-2.5 py-1 font-semibold text-emerald-700 transition hover:bg-emerald-100 active:scale-95 motion-reduce:transition-none"
          >
            지우기
          </button>
        </div>
      )}
      {cleared && (
        // 경력 '지웠어요 · 되돌리기'와 같은 모양 (CareerEditor)
        <div className="relative overflow-hidden rounded-xl bg-ink py-2 pl-3.5 pr-2 text-sm text-white animate-pop [animation-duration:200ms] motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate">불러온 내용을 지웠어요</span>
            <button type="button" onClick={undo} data-draft-undo className="shrink-0 rounded-full px-2.5 py-1 font-bold text-amber-300 transition active:scale-95 motion-reduce:transition-none">
              되돌리기
            </button>
          </div>
          {/* 5초가 줄어드는 막대 (움직임 줄이기면 안 보임) */}
          <span aria-hidden className="flash-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/40 motion-reduce:hidden" style={{ animationDuration: `${UNDO_MS}ms` }} />
        </div>
      )}
    </div>
  )
}
