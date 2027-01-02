'use client'

/**
 * ✏️ 정기 개선 2027-01-02 21:35 — 새 파일 (예전: 내 정보 '비밀번호 변경'은 칸 세 개만 · 누르기 전에는 아무 안내 없음)
 *
 * 내 정보 › 비밀번호 변경 칸 (현재 · 새 · 확인).
 * · 누르기 전에 미리 확인: 현재 비밀번호가 6자리가 안 되면 보내지 않음 (틀린 횟수 5번이면 15분 막히는데, 덜 쓴 채 눌러 한 번을 날리지 않게)
 *   · 새 비밀번호가 6자리가 안 되거나 확인이 다르면 보내지 않고 그 칸으로 (서버도 같은 규칙으로 막음 — 규칙은 그대로)
 *   · 쉬운 번호(123456 등)·지금과 같은 번호는 쓰는 중에 한 줄로 알려 줌 (막지는 않음 · 서버가 판단)
 * · 칸 상태: 확인이 같으면 칸 안 ✓ (0.25초 톡) · 다르면 0.25초 흔들림 + 주황 테두리
 * · 현재 비밀번호가 틀리면 그 칸만 비우고 커서 · 흔들림 + 빨간 테두리 (다시 쓰기 시작하면 없어짐)
 * · 쉬운 번호라 서버가 거절하면 새 비밀번호 두 칸을 비우고 첫 칸으로
 * · 바꾸면 세 칸을 모두 비움 (바꾼 비밀번호가 칸에 남지 않게)
 * · 👁 한 번에 세 칸 보기·숨기기
 * 움직임 줄이기면 흔들림·톡 없이 색만
 */
import { useEffect, useRef, useState } from 'react'
import { weakPin } from '@/lib/validate'

type State = { error?: string; ok?: string } | null | undefined
type Hint = { tone: 'count' | 'ok' | 'warn'; text: string; stop?: number; at?: 'current' | 'pin' | 'pin2' }

const NAMES = ['current', 'pin', 'pin2'] as const

const onlyDigits = (e: React.FormEvent<HTMLInputElement>) => {
  const el = e.currentTarget
  const d = el.value.replace(/\D/g, '')
  if (d !== el.value) el.value = d
}

/** 숫자만 남기고, 6자리를 다 쓰면 data-next 칸으로 (현재 → 새 → 확인) */
const digitsThenNext = (e: React.FormEvent<HTMLInputElement>) => {
  onlyDigits(e)
  const el = e.currentTarget
  if (el.dataset.next && el.value.length === el.maxLength) (el.form?.elements.namedItem(el.dataset.next) as HTMLElement | null)?.focus()
}

export default function PinChangeFields({ state }: { state: State }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hint, setHint] = useState<Hint | null>(null)
  const [match, setMatch] = useState<'ok' | 'bad' | null>(null)
  const [curBad, setCurBad] = useState(false)
  const [shown, setShown] = useState(false)

  const input = (n: string) => {
    const el = ref.current?.closest('form')?.elements.namedItem(n)
    return el instanceof HTMLInputElement ? el : null
  }

  // 쓰는 동안 바로 확인 + 보내기 전에 한 번 더
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const val = (n: string) => {
      const el = form.elements.namedItem(n)
      return el instanceof HTMLInputElement ? el.value.replace(/\D/g, '') : ''
    }
    const check = (e: Event) => {
      if ((e.target as HTMLInputElement | null)?.name === 'current') setCurBad(false)
      const c = val('current')
      const p = val('pin')
      const p2 = val('pin2')
      setMatch(p.length === 6 && p2.length === 6 ? (p === p2 ? 'ok' : 'bad') : null)
      if (!p.length) return setHint(null)
      if (p.length < 6) return setHint({ tone: 'count', text: `새 비밀번호 6자리 · 지금 ${p.length}자리` })
      const weak = weakPin(p)
      if (weak) return setHint({ tone: 'warn', text: weak, at: 'pin' })
      if (c.length === 6 && c === p) return setHint({ tone: 'warn', text: '지금 비밀번호와 같은 번호예요', at: 'pin' })
      if (p2.length === 6 && p2 !== p) return setHint({ tone: 'warn', text: '확인이 달라요 · 같은 번호를 한 번 더', at: 'pin2' })
      setHint({ tone: 'ok', text: p2.length === 6 ? '쓸 수 있는 번호예요 · 확인도 같아요' : '쓸 수 있는 번호예요 · 확인 칸에 한 번 더' })
    }
    const onSubmit = (e: SubmitEvent) => {
      if (e.defaultPrevented) return
      const c = val('current')
      const p = val('pin')
      const p2 = val('pin2')
      const stop = (text: string, at: 'current' | 'pin' | 'pin2') => {
        e.preventDefault()
        setHint({ tone: 'warn', text, stop: Date.now(), at })
        const el = form.elements.namedItem(at)
        if (el instanceof HTMLInputElement) {
          el.focus({ preventScroll: true })
          el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        }
      }
      if (c.length > 0 && c.length < 6) return stop(`현재 비밀번호는 6자리예요 · 지금 ${c.length}자리`, 'current')
      if (p.length > 0 && p.length < 6) return stop(`새 비밀번호는 6자리예요 · 지금 ${p.length}자리`, 'pin')
      if (p.length === 6 && p2.length > 0 && p2 !== p) return stop('확인이 달라요 · 같은 번호를 한 번 더', 'pin2')
    }
    form.addEventListener('input', check)
    form.addEventListener('submit', onSubmit)
    return () => {
      form.removeEventListener('input', check)
      form.removeEventListener('submit', onSubmit)
    }
  }, [])

  // 서버 답을 받은 뒤
  useEffect(() => {
    if (!state) return
    if (state.ok) {
      for (const n of NAMES) {
        const el = input(n)
        if (el) el.value = ''
      }
      setShown(false)
      setHint(null)
      setMatch(null)
      setCurBad(false)
      return
    }
    if (!state.error) return
    if (/현재 비밀번호가 맞지/.test(state.error)) {
      const el = input('current')
      if (el) {
        el.value = ''
        el.focus({ preventScroll: true })
        // 같은 오류가 또 와도 다시 흔들리게 (클래스를 뺐다가 다시)
        el.classList.remove('animate-shake')
        void el.offsetWidth
        el.classList.add('animate-shake')
      }
      setCurBad(true)
      return
    }
    if (/쓸 수 없어요|다른 번호로 정해/.test(state.error)) {
      for (const n of ['pin', 'pin2']) {
        const el = input(n)
        if (el) el.value = ''
      }
      input('pin')?.focus({ preventScroll: true })
      setHint(null)
      setMatch(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  // 칸 type은 shown으로 정해요 (React가 다시 그릴 때 직접 바꾼 type을 되돌려서)
  const toggle = () => setShown((v) => !v)

  const okMark = match === 'ok' && hint?.tone === 'ok'
  return (
    <div ref={ref} className="space-y-3" data-pin-change>
      <div className="relative">
        <input
          name="current"
          type={shown ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={6}
          className={`input pr-11 tracking-[0.3em] placeholder:tracking-normal [animation-duration:250ms] ${
            curBad
              ? 'animate-shake border-rose-400 ring-2 ring-rose-200 focus:border-rose-400 focus:ring-rose-200 motion-reduce:animate-none'
              : hint?.at === 'current'
                ? 'border-amber-400 ring-2 ring-amber-200 focus:border-amber-400 focus:ring-amber-200'
                : ''
          }`}
          placeholder="현재 비밀번호"
          autoComplete="current-password"
          onInput={digitsThenNext}
          data-next="pin"
          data-cur-bad={curBad ? '' : undefined}
          aria-invalid={curBad ? true : undefined}
          required
        />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={shown}
          aria-label={shown ? '비밀번호 숨기기' : '비밀번호 보기'}
          title={shown ? '세 칸 모두 숨기기' : '세 칸 모두 보기'}
          data-pin-change-reveal
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-base transition-transform duration-150 active:scale-90 motion-reduce:transition-none"
        >
          <span aria-hidden>{shown ? '🙈' : '👁'}</span>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input
          name="pin"
          type={shown ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={6}
          className={`input tracking-[0.3em] placeholder:tracking-normal ${hint?.at === 'pin' ? 'border-amber-400 ring-2 ring-amber-200 focus:border-amber-400 focus:ring-amber-200' : ''}`}
          placeholder="새 비밀번호 6자리"
          autoComplete="new-password"
          onInput={digitsThenNext}
          data-next="pin2"
          required
        />
        <div className="relative">
          <input
            name="pin2"
            type={shown ? 'text' : 'password'}
            inputMode="numeric"
            maxLength={6}
            className={`input tracking-[0.3em] placeholder:tracking-normal ${
              match === 'bad' || hint?.at === 'pin2'
                ? 'animate-shake border-amber-400 ring-2 ring-amber-200 [animation-duration:250ms] focus:border-amber-400 focus:ring-amber-200 motion-reduce:animate-none'
                : okMark
                  ? 'border-emerald-400 pr-9 ring-2 ring-emerald-100 focus:border-emerald-400 focus:ring-emerald-100'
                  : ''
            }`}
            placeholder="새 비밀번호 확인"
            autoComplete="new-password"
            onInput={onlyDigits}
            data-pin-change-match={match ?? undefined}
            aria-invalid={match === 'bad' ? true : undefined}
            required
          />
          {okMark && (
            <span aria-hidden data-pin-change-ok className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-base font-bold text-emerald-600">
              <span className="inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none">✓</span>
            </span>
          )}
        </div>
      </div>
      <p
        key={hint?.stop ?? 0}
        aria-live="polite"
        data-pin-change-hint={hint ? (hint.stop ? 'stop' : hint.tone) : 'rule'}
        className={`text-xs break-keep ${
          hint
            ? hint.tone === 'count'
              ? 'text-sub tabular-nums'
              : hint.tone === 'ok'
                ? 'font-semibold text-emerald-700'
                : 'font-semibold text-amber-700'
            : 'text-mute'
        } ${hint?.stop ? 'animate-shake [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
      >
        {hint ? `${hint.tone === 'ok' ? '✓ ' : hint.tone === 'warn' ? '⚠ ' : ''}${hint.text}` : '생년월일·전화번호·123456은 안 돼요'}
      </p>
    </div>
  )
}
