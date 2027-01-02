'use client'

/**
 * ✏️ 정기 개선 2027-01-02 22:35 — 새 파일 (예전: 회원 탈퇴 칸은 비밀번호 칸 + '탈퇴하기' 한 번 누름)
 *
 * 내 정보 › 회원 탈퇴 칸 안쪽 (비밀번호 칸 · 남은 일 · 탈퇴 버튼).
 * · 확정된 근무가 남아 있으면 먼저 알려 줌: '확정된 근무 n건이 남아 있어요' + 가장 가까운 근무 + '먼저 ‘못 가요’로 알리기 ›'
 *   (탈퇴해도 확정은 취소되지 않아 담당자가 기다림 — 서버 규칙은 그대로) · 이때 '탈퇴하기'는 두 번 눌러야 (6초 · 막대가 줄어듦)
 *   · 첫 누름에 남은 근무 칸이 0.25초 흔들리며 테두리 강조
 * · 지원 중인 것은 '지원 중 n건은 함께 취소돼요' 한 줄
 * · 비밀번호가 6자리가 안 되면 보내지 않음 (틀린 횟수 5번이면 15분 막히는데 덜 쓴 채 눌러 한 번을 날리지 않게 · 비밀번호 변경과 같은 기회를 씀)
 * · 비밀번호가 틀리면 칸을 비우고 커서 · 흔들림 + 빨간 테두리 (다시 쓰면 없어짐)
 * 움직임 줄이기면 흔들림·막대 없이 색만. 탈퇴 서버(withdraw)·비밀번호 확인·DB는 그대로.
 */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import type { WithdrawLeft } from '@/lib/withdrawLeft'
import { haptic } from './ui'

type State = { error?: string; ok?: string } | null | undefined

const ARM_MS = 6000

export default function WithdrawFields({ state, left }: { state: State; left: WithdrawLeft | null }) {
  const pinRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [bad, setBad] = useState(false)
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { pending } = useFormStatus()
  const approved = left?.approved ?? 0
  const applied = left?.applied ?? 0

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  // 서버 답이 오면 두 번 누르기는 처음부터 (틀린 뒤 한 번만 눌러 바로 보내지지 않게)
  useEffect(() => {
    if (!state) return
    if (timer.current) clearTimeout(timer.current)
    setArmed(false)
  }, [state])

  // 서버 답: 비밀번호가 틀리면 칸을 비우고 다시 쓰게
  useEffect(() => {
    if (!state?.error || !/비밀번호가 맞지/.test(state.error)) return
    const el = pinRef.current
    if (!el) return
    el.value = ''
    el.focus({ preventScroll: true })
    el.classList.remove('animate-shake')
    void el.offsetWidth
    el.classList.add('animate-shake')
    setBad(true)
    setHint(null)
  }, [state])

  const shakeBox = () => {
    const el = boxRef.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }],
      { duration: 250, easing: 'ease-out' },
    )
  }

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const n = (pinRef.current?.value ?? '').replace(/\D/g, '').length
    if (n < 6) {
      e.preventDefault()
      setHint(n ? `비밀번호는 6자리예요 · 지금 ${n}자리` : '비밀번호 6자리를 넣어 주세요')
      pinRef.current?.focus({ preventScroll: true })
      return
    }
    if (approved > 0 && !armed) {
      e.preventDefault()
      haptic(10)
      setArmed(true)
      shakeBox()
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setArmed(false), ARM_MS)
    }
  }

  const warn = !!hint || bad
  return (
    <div className="space-y-3" data-withdraw>
      {approved > 0 && left?.next && (
        <div
          ref={boxRef}
          className={`animate-rise rounded-xl border bg-amber-50 px-3.5 py-3 text-sm [animation-duration:250ms] motion-reduce:animate-none ${
            armed ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-200'
          }`}
          data-withdraw-left={approved}
          data-armed={armed ? '' : undefined}
        >
          <p className="font-bold text-amber-900">확정된 근무 {approved}건이 남아 있어요</p>
          <p className="mt-0.5 truncate text-amber-900/80" data-withdraw-next>
            {left.next.day} · {left.next.company ? `${left.next.company} · ` : ''}
            {left.next.title}
          </p>
          <p className="mt-1 text-xs text-amber-900/70">탈퇴해도 확정은 취소되지 않아 담당자가 기다려요</p>
          <Link
            href={left.next.href}
            className="mt-2 inline-flex items-center rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-amber-900 ring-1 ring-amber-200 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
            data-withdraw-cant
          >
            먼저 ‘못 가요’로 알리기 ›
          </Link>
        </div>
      )}
      {applied > 0 && (
        <p className="text-sm text-sub" data-withdraw-applied>
          지원 중 {applied}건은 함께 취소돼요
        </p>
      )}
      <input
        ref={pinRef}
        name="pin"
        type="password"
        inputMode="numeric"
        maxLength={6}
        className={`input [animation-duration:250ms] ${
          warn ? 'border-rose-400 ring-2 ring-rose-200 focus:border-rose-400 focus:ring-rose-200 motion-reduce:animate-none' : ''
        } ${bad ? 'animate-shake' : ''}`}
        placeholder="비밀번호 확인"
        autoComplete="current-password"
        aria-invalid={warn ? true : undefined}
        aria-describedby={hint ? 'withdraw-hint' : undefined}
        onInput={(e) => {
          const el = e.currentTarget
          const d = el.value.replace(/\D/g, '')
          if (d !== el.value) el.value = d
          setBad(false)
          if (hint) setHint(null)
        }}
        required
      />
      {hint && (
        <p id="withdraw-hint" className="animate-pop text-sm font-bold text-rose-600 [animation-duration:200ms] motion-reduce:animate-none" aria-live="polite" data-withdraw-hint>
          {hint}
        </p>
      )}
      <button
        type="submit"
        className={`btn-danger ${armed && !pending ? 'relative overflow-hidden' : ''}`}
        disabled={pending}
        aria-busy={pending}
        data-track="탈퇴하기"
        data-confirm={armed ? 'armed' : 'idle'}
        onClick={onClick}
      >
        {pending ? '처리 중…' : armed ? `확정 근무 ${approved}건 · 그래도 탈퇴하려면 한 번 더` : '탈퇴하기'}
        {armed && !pending && (
          <span
            aria-hidden
            data-withdraw-drain
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left animate-grow bg-current opacity-40 [animation-delay:0ms] [animation-direction:reverse] [animation-duration:6000ms] [animation-timing-function:linear] motion-reduce:hidden"
          />
        )}
      </button>
    </div>
  )
}
