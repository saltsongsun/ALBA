'use client'

// ✏️ 정기 개선 2026-11-30 12:36: 새로 만든 파일 — 여러 회사를 맡은 관리자가 창(탭)을 둘 띄워 두었을 때
// 고른 회사는 브라우저에 하나라서, 다른 창에서 회사를 바꾸면 이 창은 옛 회사 화면인 채로 저장하면 '바꾼 회사'에 들어감
// → 이 창 아래에 '다른 창에서 회사를 바꿨어요' 막대 + 그동안 이 화면의 저장(폼 보내기)을 막음 (위 머리글의 회사 고르기·로그아웃은 그대로)
// 서버·권한 규칙은 그대로 (화면에서만 미리 막음)

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { switchCompany } from '@/app/actions/company'

const KEY = 'alba_admin_company'

type Co = { id: string; name: string }

// ✏️ 정기 개선 2026-11-30 20:36: '계속'을 누르면 회사를 다시 고르느라 화면이 새로 열림 → 그 전에 고치던 칸을 이 창에 잠깐 적어 두고
// 같은 회사 · 같은 화면으로 돌아오면 그대로 다시 채움 (예전: 고친 내용이 사라지고 메뉴 목록으로 감)
const DRAFT = 'alba_guard_draft'
type Field = { n: string; v: string; c?: boolean; k: 'v' | 'c' }
type Draft = { co: string; path: string; t: number; forms: { id: string; fields: Field[] }[] }

/** 저장하지 않은 변경이 있는 화면(UnsavedBar가 표시)의 이름 있는 칸 (숨은 칸·파일·비밀번호는 빼고) */
function takeDraft(co: string): Draft | null {
  if (document.documentElement.dataset.unsavedForm !== '1') return null
  const forms = [...document.querySelectorAll<HTMLFormElement>('main form[id]')].map((f) => ({
    id: f.id,
    fields: [...f.elements].flatMap((el): Field[] => {
      if (el instanceof HTMLInputElement) {
        if (!el.name || el.name.startsWith('$') || ['hidden', 'file', 'password', 'submit', 'button'].includes(el.type)) return []
        if (el.type === 'checkbox' || el.type === 'radio') return [{ n: el.name, v: el.value, c: el.checked, k: 'c' }]
        return [{ n: el.name, v: el.value, k: 'v' }]
      }
      if ((el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) && el.name) return [{ n: el.name, v: el.value, k: 'v' }]
      return []
    }),
  }))
  return forms.some((f) => f.fields.length) ? { co, path: location.pathname, t: Date.now(), forms } : null
}

/** 적어 둔 칸을 다시 채움 (화면의 입력 처리도 그대로 돌게 · 채운 칸 수) */
function putDraft(d: Draft): number {
  let n = 0
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  for (const { id, fields } of d.forms) {
    const form = document.getElementById(id)
    if (!(form instanceof HTMLFormElement)) continue
    for (const f of fields) {
      const els = [...form.elements].filter((el) => (el as HTMLInputElement).name === f.n) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[]
      if (f.k === 'c') {
        const el = els.find((e) => e instanceof HTMLInputElement && e.value === f.v) as HTMLInputElement | undefined
        if (!el || el.checked === f.c) continue
        el.click()
        n++
        continue
      }
      const el = els[0]
      if (!el || el.value === f.v) continue
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, f.v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
      // 다시 채운 칸 둘레가 잠깐 진해짐 (0.3초 · 움직임 줄이기면 없음)
      if (!calm) el.animate?.([{ boxShadow: '0 0 0 3px rgb(59 130 246 / 0.45)' }, { boxShadow: '0 0 0 0 rgb(59 130 246 / 0)' }], { duration: 300 })
      n++
    }
  }
  return n
}

/** 이 화면이 그려진 회사를 알리고, 다른 창이 다른 회사를 알리면 막대를 띄움 */
export default function CompanyTabGuard({ id, name, at }: { id: string; name: string; at: number }) {
  const path = usePathname()
  const [other, setOther] = useState<Co | null>(null)
  // 막힌 저장을 누를 때마다 막대를 한 번 흔듦
  const [tries, setTries] = useState(0)
  // ✏️ 정기 개선 2026-11-30 20:36: '계속' 뒤 다시 채운 칸 수 (잠깐 '고친 내용을 그대로 옮겨 왔어요')
  const [restored, setRestored] = useState(0)
  // ✏️ 정기 개선 2026-12-01 02:36: 고치던 내용이 있을 때 '○○ 보기'를 한 번 누른 때 (4초 안에 한 번 더 누르면 열림 · 예전: 바로 열려 고친 내용이 말없이 사라짐)
  const [armOpen, setArmOpen] = useState(0)
  useEffect(() => {
    if (!armOpen) return
    const t = window.setTimeout(() => setArmOpen(0), 4000)
    return () => window.clearTimeout(t)
  }, [armOpen])

  // ✏️ 정기 개선 2026-11-30 20:36: '계속'으로 돌아온 화면이면 고치던 칸을 다시 채움 (같은 회사 · 같은 화면 · 2분 안 · 한 번만)
  useEffect(() => {
    let raw: string | null = null
    try {
      raw = sessionStorage.getItem(DRAFT)
      if (raw) sessionStorage.removeItem(DRAFT)
    } catch {}
    if (!raw) return
    let d: Draft | null = null
    try {
      d = JSON.parse(raw) as Draft
    } catch {}
    if (!d || d.co !== id || d.path !== location.pathname || Date.now() - d.t > 120_000) return
    const draft = d
    // 화면(폼)이 다 그려지고(불러오는 모양 다음) 저장하지 않은 변경 안내(UnsavedBar)가 처음 값을 잡은 뒤에 채워야
    // '저장하지 않은 변경'으로 보임 → 폼이 보일 때까지 0.15초마다 확인 (최대 6초)
    let tries = 0
    let seen = false
    const t1 = window.setInterval(() => {
      const ready = draft.forms.every((f) => document.getElementById(f.id) instanceof HTMLFormElement)
      if (ready && seen) {
        window.clearInterval(t1)
        setRestored(putDraft(draft))
      } else if (ready) seen = true
      else if (++tries > 40) window.clearInterval(t1)
    }, 150)
    return () => window.clearInterval(t1)
  }, [id, at])
  useEffect(() => {
    if (!restored) return
    const t = window.setTimeout(() => setRestored(0), 3500)
    return () => window.clearTimeout(t)
  }, [restored])

  useEffect(() => {
    setOther(null)
    try {
      localStorage.setItem(KEY, JSON.stringify({ id, name, t: at }))
    } catch {}
    const read = (raw: string | null) => {
      try {
        const v = raw ? JSON.parse(raw) : null
        if (!v || typeof v.id !== 'string') return
        setOther(v.id === id ? null : { id: v.id, name: String(v.name ?? '') })
      } catch {}
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) read(e.newValue)
    }
    // 휴대폰에서 뒤에 있던 창은 알림을 못 받을 수 있어서, 다시 볼 때 한 번 더 확인
    const onShow = () => {
      if (document.visibilityState !== 'visible') return
      try {
        read(localStorage.getItem(KEY))
      } catch {}
    }
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onShow)
    window.addEventListener('focus', onShow)
    return () => {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onShow)
      window.removeEventListener('focus', onShow)
    }
  }, [id, name, at])

  // 막대가 떠 있는 동안: 이 화면의 저장(폼 보내기)을 막음 — 머리글(회사 고르기·로그아웃)과 이 막대의 버튼만 그대로
  useEffect(() => {
    if (!other) return
    const stop = (e: Event) => {
      const f = e.target
      if (!(f instanceof HTMLFormElement) || f.closest('[data-app-header], [data-tab-guard]')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      setTries((n) => n + 1)
      navigator.vibrate?.(30)
    }
    window.addEventListener('submit', stop, true)
    return () => window.removeEventListener('submit', stop, true)
  }, [other])

  // ✏️ 정기 개선 2026-11-30 20:36: 다시 채웠다는 짧은 알림 (0.25초 톡 · 움직임 줄이기면 없음)
  // 위쪽에는 '○○ 화면으로 바꿨어요' 안내가 있고 아래 탭 바로 위에는 저장 바가 있어서, 그 위에 띄움
  if (!other)
    return restored
      ? createPortal(
          <div data-vv="pin" role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-space)+76px)] z-40 px-3 sm:bottom-20">
            <p
              className="glass mx-auto w-fit animate-pop rounded-full px-4 py-2.5 text-[13px] font-semibold text-brand-700 [animation-duration:250ms] motion-reduce:animate-none"
              data-tab-guard-restored={restored}
            >
              고친 내용을 그대로 옮겨 왔어요 · 저장을 눌러 주세요
            </p>
          </div>,
          document.body,
        )
      : null
  // '…보기': 그 회사로 새로 열기 (공고·사람 같은 한 건 화면이면 그 메뉴 목록으로 — 그 회사 것이 아니라서)
  const section = path === '/admin/jobs/new' ? path : (/^\/admin\/[a-z]+/.exec(path)?.[0] ?? '/admin')
  return createPortal(
    <div
      data-vv="pin"
      data-tab-guard={other.id}
      data-tab-guard-tries={tries}
      role="alert"
      className="no-print fixed inset-x-0 bottom-[calc(var(--tabbar-space)+8px)] z-40 px-3 sm:bottom-4"
    >
      <div
        key={tries}
        className={`glass mx-auto max-w-md space-y-2 rounded-[22px] p-3 pl-4 ring-1 ring-amber-300 ${tries ? 'animate-shake' : 'animate-slide-up [animation-duration:250ms]'} motion-reduce:animate-none`}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-amber-700">다른 창에서 회사를 바꿨어요</p>
          <p className="flex min-w-0 items-center gap-1 text-xs text-sub" data-tab-guard-names>
            <span className="shrink-0">이 화면</span>
            <b className="min-w-0 truncate font-semibold text-ink">{name}</b>
            <span aria-hidden className="shrink-0 text-mute">→</span>
            <span className="shrink-0">지금</span>
            <b className="min-w-0 truncate font-semibold text-ink">{other.name}</b>
          </p>
          {/* ✏️ 정기 개선 2026-12-01 02:36: '보기'를 한 번 누른 동안은 고친 내용이 사라진다고 (남기려면 '계속' — 같은 화면·같은 칸으로 돌아옴) */}
          {armOpen ? (
            <p key={armOpen} className="animate-pop text-xs font-semibold text-rose-600 [animation-duration:250ms] motion-reduce:animate-none" data-tab-guard-lose>
              고친 내용은 사라져요 · 남기려면 ‘계속’
            </p>
          ) : (
            <p className="text-xs text-mute">섞이지 않게 이 화면의 저장은 막아 뒀어요</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-primary btn-sm relative min-w-0 flex-1 overflow-hidden"
            onClick={() => {
              // ✏️ 정기 개선 2026-12-01 02:36: 저장하지 않은 변경이 있으면 한 번 멈춤 (4초 안에 한 번 더)
              if (document.documentElement.dataset.unsavedForm === '1' && !armOpen) {
                setArmOpen(Date.now())
                navigator.vibrate?.(20)
                return
              }
              window.location.assign(section)
            }}
            data-tab-guard-open={armOpen ? 'armed' : ''}
          >
            {armOpen ? (
              <span className="truncate">한 번 더 누르면 열어요</span>
            ) : (
              <>
                <span className="truncate">{other.name}</span>
                <span className="shrink-0">보기</span>
              </>
            )}
            {/* 한 번 더 누를 수 있는 4초가 버튼 아래에서 줄어듦 (근무 종료 버튼과 같은 모양 · 움직임 줄이기면 없음) */}
            {armOpen > 0 && (
              <span
                key={armOpen}
                aria-hidden
                data-tab-guard-drain
                className="absolute inset-x-0 bottom-0 h-1 origin-left animate-grow bg-white/70 [animation-delay:0ms] [animation-direction:reverse] [animation-duration:4000ms] [animation-timing-function:linear] motion-reduce:hidden"
              />
            )}
          </button>
          {/* 이 화면의 회사로 다시 고르기 (그러면 다른 창에 이 막대가 뜸) */}
          {/* ✏️ 정기 개선 2026-11-30 20:36: 보던 화면 그대로 돌아오게 'open'(이 회사 공고·대화 등만 서버가 받아 줌 · 아니면 예전처럼 그 메뉴) + 고치던 칸을 잠깐 적어 둠 */}
          <form
            action={switchCompany}
            className="min-w-0 flex-1"
            onSubmit={(e) => {
              const f = e.currentTarget
              const q = new URLSearchParams(location.search)
              q.delete('m')
              const open = f.elements.namedItem('open')
              if (open instanceof HTMLInputElement) open.value = `${location.pathname}${q.size ? `?${q}` : ''}`
              try {
                const d = takeDraft(id)
                if (d) sessionStorage.setItem(DRAFT, JSON.stringify(d))
              } catch {}
            }}
          >
            <input type="hidden" name="company" value={id} />
            <input type="hidden" name="back" value={path} />
            <input type="hidden" name="open" defaultValue="" />
            <button className="btn-gray btn-sm w-full min-w-0" data-tab-guard-keep>
              <span className="truncate">{name}</span>
              <span className="shrink-0">계속</span>
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  )
}
