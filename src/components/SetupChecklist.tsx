'use client'

import { useEffect, useRef, useState } from 'react'
import { SETUP_ITEMS, type SetupKey } from '@/lib/setup'
import { haptic } from './ui'
import { isBizNo } from '@/lib/validate' // ✏️ 정기 개선 2026-12-06 23:35: 사업자등록번호 숫자 확인 (아래 칸 안내와 같은 계산법)

/** 그 항목의 입력칸(직인은 직인 칸)으로 가서 바로 쓸 수 있게 */
function jump(form: HTMLFormElement, key: SetupKey) {
  const target = key === 'seal' ? form.querySelector<HTMLElement>('#seal') : form.querySelector<HTMLInputElement>(`input[name="${key}"]`)
  if (!target) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  const focusEl = key === 'seal' ? target.querySelector<HTMLElement>('input[type=file], button, label') : target
  focusEl?.focus({ preventScroll: true })
  target.classList.remove('animate-pop')
  void target.offsetWidth
  target.classList.add('animate-pop')
}

/**
 * 회사 설정 맨 위: 계약서에 들어가는 정보 4가지가 채워졌는지 (쓰는 대로 바로 ✓).
 * 빈 항목을 누르면 그 칸으로 가서 커서, 빈 칸에는 노란 테두리. 다 채우면 '모두 채웠어요'가 톡.
 * 주소 끝 #business_no 처럼 오면(대시보드 안내) 그 칸으로 바로
 */
// ✏️ 정기 개선 2026-12-06 23:35: bizBad — 사업자등록번호를 채웠지만 숫자가 맞지 않음 (10자리가 아니거나 끝자리 검증 숫자가 다름)
//   예전: 채우기만 하면 ✓ (아래 칸은 '번호를 다시 확인해 주세요'인데 위 목록은 ✓) → 이제 그 항목만 주황 '!' + '숫자 확인 →'
//   몇 칸 채웠는지(n/4)는 예전처럼 채운 칸 수 · 처음부터 다 채운 회사는 예전처럼 목록이 안 보임
export default function SetupChecklist({ initial, bizBad: bizBadAtFirst = false }: { initial: Record<SetupKey, boolean>; bizBad?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const sealAtFirst = useRef(initial.seal)
  const [filled, setFilled] = useState(initial)
  const [bizBad, setBizBad] = useState(bizBadAtFirst)
  const bizRef = useRef(bizBadAtFirst)
  // 쓰다가 맞음↔다름이 바뀐 뒤에만 아이콘이 톡 (처음 화면에서는 가만히)
  const [bizFlipped, setBizFlipped] = useState(false)
  const allAtFirst = useRef(SETUP_ITEMS.every((it) => initial[it.key]))
  const done = SETUP_ITEMS.filter((it) => filled[it.key]).length
  const complete = done === SETUP_ITEMS.length

  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const read = () => {
      const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? ''
      const removeSeal = (form.elements.namedItem('remove_seal') as HTMLInputElement | null)?.checked ?? false
      const next = {
        business_no: !!val('business_no'),
        company_address: !!val('company_address'),
        seal: !!val('seal_data') || (sealAtFirst.current && !removeSeal),
        contact_phone: !!val('contact_phone'),
      }
      // 빈 칸 표시 (노란 테두리)
      for (const it of SETUP_ITEMS) {
        if (it.key === 'seal') continue
        form.querySelector(`input[name="${it.key}"]`)?.toggleAttribute('data-missing', !next[it.key])
      }
      // ✏️ 정기 개선 2026-12-06 23:35: 숫자가 맞는지도 같이 (빈 칸이면 '채우기'라서 확인은 안 함)
      const biz = val('business_no')
      const bad = !!biz && !isBizNo(biz)
      if (bad !== bizRef.current) {
        bizRef.current = bad
        setBizBad(bad)
        setBizFlipped(true)
      }
      setFilled((prev) => {
        if (SETUP_ITEMS.every((it) => prev[it.key] === next[it.key])) return prev
        if (SETUP_ITEMS.every((it) => next[it.key]) && !SETUP_ITEMS.every((it) => prev[it.key])) haptic([10, 40, 14])
        return next
      })
    }
    read()
    // (직인 칸은 그림을 다 만든 뒤 change를 알려 줌 — SealField)
    form.addEventListener('input', read)
    form.addEventListener('change', read)
    // 대시보드에서 '#빈 항목'으로 왔으면 그 칸으로
    const hash = decodeURIComponent(location.hash.slice(1)) as SetupKey
    if (SETUP_ITEMS.some((it) => it.key === hash)) setTimeout(() => jump(form, hash), 250)
    return () => {
      form.removeEventListener('input', read)
      form.removeEventListener('change', read)
    }
  }, [])

  // 처음부터 다 채운 회사는 안 보여 줌
  if (allAtFirst.current && complete) return null
  return (
    <div ref={ref} className="card space-y-3 p-4" data-setup-checklist>
      {complete ? (
        <>
          <p className="flex animate-pop items-center gap-2 font-bold text-emerald-700" data-setup-complete>
            <span className="grid size-7 place-items-center rounded-full bg-emerald-500 text-sm text-white">✓</span>
            계약서에 들어갈 정보를 모두 채웠어요. 아래 &lsquo;저장&rsquo;을 눌러 주세요
          </p>
          {/* ✏️ 정기 개선 2026-12-06 23:35: 다 채웠어도 사업자등록번호 숫자가 맞지 않으면 위 항목과 같은 모양으로 한 줄 '! 사업자등록번호 · 숫자 확인 →' (누르면 그 칸으로) — 0.2초 내려옴 · 움직임 줄이기면 바로 */}
          {bizBad && (
            <button
              type="button"
              onClick={() => {
                const form = ref.current?.closest('form')
                if (form) jump(form, 'business_no')
              }}
              className="flex w-full animate-slide-down items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-left text-sm font-semibold text-amber-800 transition [animation-duration:200ms] active:scale-[0.98] motion-reduce:animate-none"
              data-setup-bizcheck
            >
              <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-amber-400 text-[11px] text-white">
                !
              </span>
              <span className="min-w-0 flex-1 truncate">사업자등록번호</span>
              <span className="shrink-0 text-xs text-amber-700">숫자 확인 →</span>
            </button>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">계약서·명세서에 들어가는 정보</h2>
            <span className="text-sm font-bold text-brand-700 tabular-nums">
              {done}/{SETUP_ITEMS.length}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-brand-500 transition-[width] duration-300" style={{ width: `${(done / SETUP_ITEMS.length) * 100}%` }} />
          </div>
          {/* 휴대폰은 한 줄에 하나 (항목 이름이 잘리지 않게), 넓은 화면은 두 줄 */}
          <ul className="grid gap-2 sm:grid-cols-2">
            {SETUP_ITEMS.map((it) => {
              // ✏️ 정기 개선 2026-12-06 23:35: 사업자등록번호를 채웠지만 숫자가 맞지 않으면 주황 '!' + '숫자 확인 →' (채운 칸이라 n/4에는 그대로 셈)
              //   바뀔 때 바탕색이 0.2초에 걸쳐 바뀌고(예전: 네 항목 모두 0.15초) 아이콘이 톡 (움직임 줄이기면 바로)
              const check = it.key === 'business_no' && filled[it.key] && bizBad
              const ok = filled[it.key] && !check
              return (
                <li key={it.key}>
                  <button
                    type="button"
                    data-setup-item={it.key}
                    data-done={filled[it.key] ? '' : undefined}
                    data-check={check ? '' : undefined}
                    onClick={() => {
                      const form = ref.current?.closest('form')
                      if (form) jump(form, it.key)
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition duration-200 active:scale-[0.98] ${
                      ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    <span
                      key={it.key === 'business_no' ? (check ? 'check' : 'plain') : undefined}
                      aria-hidden
                      className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] text-white ${ok ? 'bg-emerald-500' : 'bg-amber-400'} ${
                        it.key === 'business_no' && bizFlipped && filled[it.key] ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''
                      }`}
                    >
                      {ok ? '✓' : '!'}
                    </span>
                    <span className="min-w-0 truncate">{it.label}</span>
                    {!filled[it.key] && <span className="ml-auto shrink-0 text-xs text-amber-700">채우기 →</span>}
                    {check && <span className="ml-auto shrink-0 text-xs text-amber-700">숫자 확인 →</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="hint">빈 항목을 누르면 그 칸으로 가요.</p>
        </>
      )}
    </div>
  )
}
