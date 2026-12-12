'use client'

// ✏️ 정기 개선 2026-12-12 08:35: 새 파일 — 공고 화면 '근무를 못 하게 됐어요'(확정 근무 취소) 칸을 돕는 부품들
// - CancelScope: 취소하면 어떤 근무가 없어지는지 한 줄 (여러 날이면 '남은 근무 n일이 모두 취소돼요')
//   + 남은 날이 2일 이상이면 '하루만 못 가요? · 근무일 빼기 ›' → 취소 칸을 닫고 '근무일 빼기' 칸을 열어 줌 (하루 때문에 전부 취소하는 실수 막기)
// - SkipDays: 근무한 기록이 있어 취소가 안 되는 여러 날 근무 → '못 가는 날만 빼려면 · 근무일 빼기 ›'
// - CancelReasons: 예전 사유 칩 그대로 + '기타'를 고르면 짧게 적는 칸 (적은 말은 '기타 · …'로 함께 보냄 · 서버는 그대로 reason 한 칸만 읽음)
// 움직임: 칸 열 때 테두리 표시(data-hash-focus · 공고 화면 #cant와 같은 모양) · 적는 칸 0.2초 내려옴 · 움직임 줄이기면 없음

import { useState } from 'react'
import { fmtDate } from '@/lib/time'

/** 접힌 칸(details)을 열고 그쪽으로 내려가 테두리로 표시 · 지금 칸(close)은 닫음 */
export function openFold(id: string, close?: string) {
  const el = document.getElementById(id)
  if (!(el instanceof HTMLDetailsElement)) return
  const from = close ? document.getElementById(close) : null
  if (from instanceof HTMLDetailsElement) from.open = false
  document.querySelectorAll('[data-hash-focus]').forEach((e) => e.removeAttribute('data-hash-focus'))
  el.open = true
  el.setAttribute('data-hash-focus', '')
  // 펼쳐지는 0.28초(globals.css details-content)가 끝난 뒤에 가운데로 (HashFocus와 같은 이유)
  setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'instant' }), 320)
}

/** 날짜 여러 개를 짧게: '12/13(토), 12/14(일)' · 셋 넘으면 '12/13(토) 외 2일' (DateChange와 같은 모양) */
function daysText(ds: string[]) {
  const l = ds.map(fmtDate)
  return l.length > 2 ? `${l[0]} 외 ${l.length - 1}일` : l.join(', ')
}

/** 이 길로 열어 주는 '근무일 빼기' 칸 id (공고 화면의 details) */
export const DATES_FOLD = 'change-dates'

export function CancelScope({ days, time, canSkip }: { days: string[]; time: string; canSkip: boolean }) {
  if (!days.length) return null
  const many = days.length > 1
  return (
    <div className="animate-pop rounded-xl bg-white px-3 py-2.5 ring-1 ring-line [animation-duration:250ms] motion-reduce:animate-none" data-cancel-scope={days.length}>
      {many ? (
        <p className="text-[13px] leading-snug">
          <b className="font-bold text-rose-700">남은 근무 {days.length}일</b>이 모두 취소돼요
          <span className="block text-xs text-sub tabular-nums" data-cancel-scope-days>
            {daysText(days)}
          </span>
        </p>
      ) : (
        <p className="text-[13px] leading-snug">
          <span className="text-sub">취소되는 근무</span>{' '}
          <b className="font-bold whitespace-nowrap tabular-nums" data-cancel-scope-days>
            {fmtDate(days[0])} {time}
          </b>
        </p>
      )}
      {many && canSkip && (
        <button
          type="button"
          onClick={() => openFold(DATES_FOLD, 'cant')}
          className="mt-2 flex min-h-10 w-full items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 text-left text-[13px] transition duration-150 active:scale-[0.98]"
          data-cancel-skip
        >
          <span className="text-sub">하루만 못 가요?</span>
          <b className="shrink-0 font-bold text-brand-700">근무일 빼기 ›</b>
        </button>
      )}
    </div>
  )
}

export function SkipDays() {
  return (
    <button
      type="button"
      onClick={() => openFold(DATES_FOLD, 'cant-worked')}
      className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg bg-white px-3 text-left text-[13px] ring-1 ring-line transition duration-150 active:scale-[0.98]"
      data-cancel-skip
    >
      <span className="text-sub">못 가는 날만 빼려면</span>
      <b className="shrink-0 font-bold text-brand-700">근무일 빼기 ›</b>
    </button>
  )
}

/** 사유 칩 (예전과 같은 칩 · 이름 reason) + '기타'면 짧게 적는 칸 — 적은 말은 기타 칩의 값에 붙여 보냄 */
export function CancelReasons({ reasons }: { reasons: string[] }) {
  const [pick, setPick] = useState('')
  const [note, setNote] = useState('')
  const other = reasons.includes('기타') ? '기타' : ''
  const extra = note.replace(/\s+/g, ' ').trim()
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {reasons.map((r) => (
          <label key={r} className="cursor-pointer">
            <input
              type="radio"
              name="reason"
              value={r === other && extra ? `${r} · ${extra}` : r}
              checked={pick === r}
              onChange={() => setPick(r)}
              className="peer sr-only"
            />
            <span className="chip h-8 px-3 text-xs peer-checked:animate-pop peer-checked:bg-brand-600 peer-checked:text-white">{r}</span>
          </label>
        ))}
      </div>
      {!!other && pick === other && (
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={60}
          aria-label="취소 사유 직접 쓰기"
          placeholder="어떤 사정인지 짧게 (선택)"
          className="input animate-slide-down bg-white text-sm [animation-duration:200ms] motion-reduce:animate-none"
          data-cancel-note
        />
      )}
    </div>
  )
}
