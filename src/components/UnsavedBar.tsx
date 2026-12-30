'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CompanyMark, { companyParts } from './CompanyMark' // ✏️ 정기 개선 2026-12-31 03:35: 여러 회사 관리자 — 저장 바에 지금 고치는 회사 (새로 추가)

/** 폼에 쓴 값 (파일은 이름·크기만) — 처음과 같은지 비교용 */
function snap(form: HTMLFormElement): string {
  const out: string[] = []
  new FormData(form).forEach((v, k) => {
    if (k.startsWith('$ACTION')) return
    out.push(`${k}=${typeof v === 'string' ? v : `file:${v.name}:${v.size}`}`)
  })
  return out.join('\u0000')
}

/** ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 칸 이름마다 쓴 값 — 어느 칸이 바뀌었는지 세고 그 칸으로 가는 데 씀 (위 snap은 그대로) */
function snapMap(form: HTMLFormElement): Map<string, string> {
  const m = new Map<string, string[]>()
  new FormData(form).forEach((v, k) => {
    if (k.startsWith('$ACTION')) return
    const list = m.get(k) ?? []
    list.push(typeof v === 'string' ? v : `file:${v.name}:${v.size}`)
    m.set(k, list)
  })
  return new Map([...m].map(([k, v]) => [k, v.join('\u0000')]))
}

/** ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 처음과 값이 다른 칸 이름 (체크를 끈 칸처럼 한쪽에만 있는 이름도 바뀐 것) */
function changedNames(base: Map<string, string>, now: Map<string, string>): string[] {
  const out: string[] = []
  for (const k of new Set([...base.keys(), ...now.keys()])) if (base.get(k) !== now.get(k)) out.push(k)
  return out
}

/** 쓴 내용이 있는데 위의 회사 고르기를 바꾸려 할 때 */
const SWITCH_WARN = '저장하지 않았어요 · 한 번 더 고르면 회사가 바뀌어요'

/**
 * 저장하지 않은 변경 안내: 긴 폼을 고친 뒤 '저장'을 잊고 나가지 않게
 * - 값이 처음과 달라지면 아래 탭 위에 '저장하지 않은 변경이 있어요 · 저장' 바가 올라옴 (원래대로 되돌리면 사라짐)
 * - 그 상태에서 다른 화면으로 가는 링크를 누르면 한 번은 멈추고 '한 번 더 누르면 저장 없이 나가요' (두 번 누르면 나감)
 * - 저장이 끝나면(오류가 아니면) 지금 값을 새 기준으로
 * - 바에서 저장하면 같은 자리에 '✓ 저장했어요'가 잠깐 (위쪽을 보고 있어도 저장된 걸 알게)
 * state: 폼의 useActionState 결과 (바뀔 때마다 저장 결과로 봄)
 * bar=false: 저장 버튼이 이미 늘 보이는 폼(공고 등록·수정)은 바 없이 '나가기 전 한 번 멈춤'만
 */
export default function UnsavedBar({
  formId,
  state,
  bar = true,
  warnText = '저장하지 않았어요 · 한 번 더 누르면 나가요',
  company, // ✏️ 정기 개선 2026-12-31 03:35: 새로 추가
}: {
  formId: string
  state: { error?: string } | null
  bar?: boolean
  /** bar=false일 때 나가려 하면 보이는 말 (서명: '서명 제출 전이에요 · …') */
  warnText?: string
  /** ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 여러 회사를 맡은 관리자의 회사 설정 — 바·'저장했어요'에 지금 고치는 회사 (첫 글자 동그라미 + 부르는 이름) · 없으면 예전 그대로 */
  company?: string
}) {
  const base = useRef<string | null>(null)
  // ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 칸마다 처음 값 + 지금 바뀐 칸 이름 (바 둘째 줄 '바뀐 칸 n개 ›')
  const baseMap = useRef<Map<string, string> | null>(null)
  const [changed, setChanged] = useState<string[]>([])
  const savingRef = useRef(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [warn, setWarn] = useState(false)
  // 무엇을 하려다 멈췄는지 (다른 화면 링크 · 위의 회사 고르기)
  const [warnFor, setWarnFor] = useState<'link' | 'switch'>('link')
  const [done, setDone] = useState(false)
  const [mounted, setMounted] = useState(false)

  // 처음 열었을 때와 저장이 끝났을 때 기준을 다시 잡음 (오류면 그대로 두어 계속 안내)
  useEffect(() => {
    setMounted(true)
    const form = document.getElementById(formId) as HTMLFormElement | null
    const wasSaving = savingRef.current
    savingRef.current = false
    setSaving(false)
    if (!form) return
    if (!state?.error) {
      // 저장 뒤 폼이 다시 채워진 다음에 잼
      const t = window.setTimeout(() => {
        base.current = snap(form)
        baseMap.current = snapMap(form) // ✏️ 정기 개선 2026-12-31 03:35: 새로 추가
        setChanged([]) // ✏️ 정기 개선 2026-12-31 03:35: 새로 추가
        setDirty(false)
      }, 0)
      // 저장이 끝났으면 잠깐 '✓ 저장했어요'
      let t2 = 0
      if (wasSaving && state && bar) {
        setDone(true)
        t2 = window.setTimeout(() => setDone(false), 1800)
      }
      return () => {
        window.clearTimeout(t)
        window.clearTimeout(t2)
      }
    }
  }, [formId, state, bar])

  useEffect(() => {
    const form = document.getElementById(formId) as HTMLFormElement | null
    if (!form) return
    const check = () => {
      if (base.current !== null) setDirty(snap(form) !== base.current)
      // ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 어느 칸이 바뀌었는지 (같은 칸이면 그대로 두어 숫자가 괜히 톡 하지 않게)
      if (baseMap.current) {
        const next = changedNames(baseMap.current, snapMap(form))
        setChanged((prev) => (prev.join('\u0000') === next.join('\u0000') ? prev : next))
      }
    }
    const onSubmit = () => {
      savingRef.current = true
      setSaving(true)
      setDone(false)
    }
    form.addEventListener('input', check)
    form.addEventListener('change', check)
    form.addEventListener('submit', onSubmit)
    return () => {
      form.removeEventListener('input', check)
      form.removeEventListener('change', check)
      form.removeEventListener('submit', onSubmit)
    }
  }, [formId])

  // 바뀐 채로 위의 회사 고르기를 바꾸면(CompanySwitcher) 한 번 멈춤: 회사를 바꾸면 이 화면을 떠나 쓴 내용이 사라짐
  useEffect(() => {
    if (!dirty) return
    const root = document.documentElement
    root.dataset.unsavedForm = '1'
    let t = 0
    const onSwitch = () => {
      setWarnFor('switch')
      setWarn(true)
      navigator.vibrate?.(30)
      window.clearTimeout(t)
      t = window.setTimeout(() => setWarn(false), 4000)
    }
    window.addEventListener('unsaved:switch', onSwitch)
    return () => {
      delete root.dataset.unsavedForm
      window.removeEventListener('unsaved:switch', onSwitch)
      window.clearTimeout(t)
    }
  }, [dirty])

  // 바뀐 채로 다른 화면 링크를 누르면 한 번 멈춤 (4초 안에 한 번 더 누르면 나감)
  useEffect(() => {
    if (!dirty) {
      setWarn(false)
      return
    }
    let armedUntil = 0
    let t = 0
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      // 같은 화면 안의 칸으로 가는 링크(#seal 등)·전화·문자는 그대로
      if (url.origin !== location.origin || url.pathname === location.pathname) return
      if (Date.now() < armedUntil) return
      e.preventDefault()
      e.stopPropagation()
      armedUntil = Date.now() + 4000
      setWarnFor('link')
      setWarn(true)
      navigator.vibrate?.(30)
      window.clearTimeout(t)
      t = window.setTimeout(() => setWarn(false), 4000)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.clearTimeout(t)
    }
  }, [dirty])

  // ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): '바뀐 칸 n개 ›' — 화면 위쪽부터 첫 번째 바뀐 칸으로 가서 커서 + 테두리 한 번 (0.3초 · 움직임 줄이기면 바로 가고 테두리 없음)
  //   숨은 칸(직인 그림 등)이 바뀌었으면 보이는 바깥 칸으로
  const jump = () => {
    const form = document.getElementById(formId) as HTMLFormElement | null
    if (!form || !changed.length) return
    const set = new Set(changed)
    const el = Array.from(form.querySelectorAll<HTMLElement>('[name]')).find((e) => set.has(e.getAttribute('name') ?? ''))
    let target: HTMLElement | null = el ?? null
    while (target && target !== form && target.getClientRects().length === 0) target = target.parentElement
    if (!target || target === form) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    if (target === el && el.matches('input:not([type=hidden]), textarea, select')) el.focus({ preventScroll: true })
    // 체크 칸은 작아서 둘레가 안 보임 → 감싼 줄(label)에 테두리
    const ring: HTMLElement = (target === el && el.matches('input[type=checkbox], input[type=radio]') && el.closest('label')) || target
    ring.removeAttribute('data-filled')
    void ring.offsetWidth
    ring.setAttribute('data-filled', '')
    window.setTimeout(() => ring.removeAttribute('data-filled'), 400)
  }
  const co = company ? companyParts(company).core.trim() || company : ''

  if (!mounted) return null
  // 저장 끝: 같은 자리에 잠깐 체크
  if (done && !dirty)
    return createPortal(
      <div data-vv="pin" data-saved-toast role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-space)+8px)] z-30 px-3 sm:bottom-4">
        <div className="glass mx-auto flex w-fit animate-slide-up items-center gap-2 rounded-full py-2.5 pr-4 pl-3 text-sm font-semibold text-emerald-700">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
          </svg>
          저장했어요
          {/* ✏️ 정기 개선 2026-12-31 03:35: 여러 회사 관리자 — 어느 회사에 저장했는지 (새로 추가 · 없으면 예전 그대로) */}
          {co && (
            <span data-saved-co className="max-w-[10rem] truncate font-medium text-sub">
              · {co}
            </span>
          )}
        </div>
      </div>,
      document.body,
    )
  if (!dirty || (!bar && !warn)) return null
  // 저장 버튼이 따로 늘 보이는 폼: 나가려 할 때만 짧은 안내
  if (!bar)
    return createPortal(
      <div data-vv="pin" data-unsaved="warn" role="status" className="no-print pointer-events-none fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top)+10px)] z-30 px-3">
        <p key={warnFor} className="glass mx-auto w-fit animate-shake rounded-full px-4 py-2.5 text-[13px] font-semibold text-amber-700">
          {warnFor === 'switch' ? SWITCH_WARN : warnText}
        </p>
      </div>,
      document.body,
    )
  return createPortal(
    <div
      data-vv="pin"
      data-unsaved={warn ? 'warn' : ''}
      role="status"
      className="no-print fixed inset-x-0 bottom-[calc(var(--tabbar-space)+8px)] z-30 px-3 sm:bottom-4"
    >
      {/* ✏️ 정기 개선 2026-12-31 03:35: 회사가 있으면 왼쪽 여백 pl-2.5 (동그라미 자리) — 예전: 늘 pl-4 */}
      <div key={warn ? 'warn' : 'calm'} className={`glass mx-auto flex max-w-md items-center gap-3 rounded-[22px] p-2 ${co ? 'pl-2.5' : 'pl-4'} ${warn ? 'animate-shake' : 'animate-slide-up'}`}>
        <p className={`min-w-0 flex-1 text-[13px] font-semibold ${warn || state?.error ? 'text-amber-700' : 'text-ink'}`}>
          {warn ? (warnFor === 'switch' ? SWITCH_WARN : '한 번 더 누르면 저장 없이 나가요') : state?.error ? '저장하지 못했어요 · 칸을 확인해 주세요' : '저장하지 않은 변경이 있어요'}
          {/* ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 둘째 줄 — '‘테스트’ 설정 · 바뀐 칸 2개 ›' (회사는 여러 회사 관리자만) · 누르면 첫 번째 바뀐 칸으로 · 숫자가 바뀌면 0.2초 톡 */}
          {(co || changed.length > 0) && (
            <button
              type="button"
              data-unsaved-jump={changed.length}
              onClick={jump}
              disabled={!changed.length}
              className="mt-0.5 flex max-w-full items-center gap-1 text-left text-[11.5px] font-medium text-mute transition-transform duration-150 active:scale-[0.97] disabled:active:scale-100 motion-reduce:transition-none"
            >
              {co && <span className="min-w-0 truncate">‘{co}’ 설정</span>}
              {co && changed.length > 0 && <span aria-hidden>·</span>}
              {changed.length > 0 && (
                <span className="shrink-0 whitespace-nowrap underline decoration-line underline-offset-2">
                  바뀐 칸{' '}
                  <b key={changed.length} className="inline-block animate-[pop_0.2s_var(--ease-spring)_both] font-bold text-sub motion-reduce:animate-none">
                    {changed.length}
                  </b>
                  개 ›
                </span>
              )}
            </button>
          )}
        </p>
        {/* ✏️ 정기 개선 2026-12-31 03:35 (새로 추가): 지금 고치는 회사의 첫 글자 동그라미 (위 회사 고르기와 같은 표시 · 0.25초 톡 · 움직임 줄이기면 없음)
            — 글 순서는 안내 글 뒤(바 글이 예전처럼 안내 글로 시작) · 화면에서는 order-first로 맨 왼쪽 */}
        {co && company && (
          <span data-unsaved-co title={company} className="order-first shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
            <CompanyMark name={company} className="size-8 rounded-full text-sm" />
          </span>
        )}
        <button type="submit" form={formId} className="btn-primary btn-sm shrink-0" disabled={saving} aria-busy={saving}>
          {saving ? '저장 중…' : '저장'}
        </button>
      </div>
    </div>,
    document.body,
  )
}
