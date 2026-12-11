'use client'

import { useEffect, useRef, useState } from 'react'
import { bankMismatch } from '@/lib/bankPaste'
import { roJosa } from '@/lib/format'

/**
 * ✏️ 정기 개선 2026-12-12 01:35: 계좌번호와 고른 은행이 엇갈려 보이면 한 줄로 알려 줌 (새로 만든 칸 · 예전: 없음)
 * 예) 앞자리 3333인 13자리인데 은행 칸이 '은행 선택'·NH농협 → '카카오뱅크 계좌 같아요' + '카카오뱅크로 고르기'
 * 은행을 잘못 고르면 입금이 되돌아와 급여가 늦어짐 → 저장 전에 한 번에 고치게. 막지는 않음 ('그대로'로 닫기)
 * 같은 양식의 bank_account·bank_name 칸을 스스로 읽어서, 양식 쪽 코드는 그대로 둠 (가입·내 정보 둘 다 같은 이름)
 * 짐작은 틀리기 어려운 번호 모양만 (lib/bankPaste guessBank) · 나타날 때·고친 뒤 ✓ 줄은 톡 0.25초 (움직임 줄이기면 안 움직임)
 */
export default function BankGuess() {
  const ref = useRef<HTMLDivElement>(null)
  // typed: 처음 열 때부터 엇갈린 계좌는 조용히 보이고, 쓰다가 엇갈리면 톡
  const [s, setS] = useState({ acct: '', bank: '', typed: false })
  const [skip, setSkip] = useState('')
  const [fixed, setFixed] = useState('')
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const read = (typed: boolean) => {
      const a = form.elements.namedItem('bank_account')
      const b = form.elements.namedItem('bank_name')
      const acct = a instanceof HTMLInputElement ? a.value : ''
      const bank = b instanceof HTMLSelectElement ? b.value : ''
      setS((p) => (p.acct === acct && p.bank === bank ? p : { acct, bank, typed: typed || p.typed }))
    }
    read(false)
    const on = () => read(true)
    form.addEventListener('input', on)
    form.addEventListener('change', on)
    // 저장 뒤 양식을 다시 채울 때(reset)도 새 값으로
    const onReset = () => setTimeout(() => read(false))
    form.addEventListener('reset', onReset)
    return () => {
      form.removeEventListener('input', on)
      form.removeEventListener('change', on)
      form.removeEventListener('reset', onReset)
    }
  }, [])
  const key = `${s.acct.replace(/\D/g, '')}|${s.bank}`
  const g = bankMismatch(s.acct, s.bank)
  const pick = () => {
    const form = ref.current?.closest('form')
    const select = form?.elements.namedItem('bank_name')
    if (!g || !(select instanceof HTMLSelectElement) || ![...select.options].some((o) => o.value === g.bank)) return
    select.value = g.bank
    select.dispatchEvent(new Event('change', { bubbles: true }))
    select.dispatchEvent(new Event('input', { bubbles: true }))
    // 바뀐 은행 칸이 잠깐 반짝 (계좌 붙여 넣기와 같은 표시)
    select.removeAttribute('data-flash')
    void select.offsetWidth
    select.setAttribute('data-flash', '')
    setTimeout(() => select.removeAttribute('data-flash'), 3200)
    setFixed(`${s.acct.replace(/\D/g, '')}|${g.bank}`)
    select.focus({ preventScroll: true })
  }
  return (
    <div ref={ref} aria-live="polite">
      {g && skip !== key ? (
        <div
          data-bank-guess={g.bank}
          className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ${s.typed ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
        >
          <p className="min-w-0 flex-1 basis-40">
            <b>{g.bank}</b> 계좌 같아요
            <span className="block text-xs text-amber-800/90">
              앞자리 {g.head} · {g.len}자리 · 지금 고른 은행: {s.bank || '없음'}
            </span>
          </p>
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={pick}
              data-bank-guess-pick
              className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-white transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
            >
              {g.bank}
              {roJosa(g.bank)} {s.bank ? '바꾸기' : '고르기'}
            </button>
            <button
              type="button"
              onClick={() => setSkip(key)}
              data-bank-guess-skip
              className="rounded-lg px-2 py-1.5 text-xs font-semibold whitespace-nowrap text-amber-800"
            >
              그대로
            </button>
          </span>
        </div>
      ) : fixed && fixed === key ? (
        <p
          data-bank-guess-done
          className="mt-1 animate-pop text-xs font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none"
        >
          ✓ {s.bank}
          {roJosa(s.bank)} 골랐어요
        </p>
      ) : null}
    </div>
  )
}
