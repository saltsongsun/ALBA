'use client'

import { smsHead } from '@/lib/format'
import Icon from '@/components/Icon'
import { useActionState, useEffect, useRef, useState } from 'react'
import { announceToJob } from '@/app/actions/chat'
import Fold from './Fold'
import { GroupContact } from './GroupContact'
import { FormMessage, keepInputs, SubmitButton } from './ui'

export type Recipient = { phone: string; dates: string[] | null; position: string | null; name?: string } // ✏️ 정기 개선 2026-12-10 12:35: name 추가 (받는 사람 이름 한 줄) · 예전: phone, dates, position

// 자주 쓰는 공지 첫머리 (누르면 입력칸에 채워짐)
const TEMPLATES = ['집결 장소·시간이 바뀌었어요: ', '내일 근무 잊지 마세요. 집결 ', '날씨 때문에 일정이 바뀌었어요: ', '준비물 안내: ']

/** 공고 확정자에게 한 번에 공지: 앱 문의함으로 보내고, 같은 내용을 문자로도 보낼 수 있게 */
export default function Announce({
  jobId,
  jobTitle,
  company = '',
  open = false,
  recipients,
  dates,
  last = null,
  facts = null,
  today = '',
}: {
  jobId: string
  jobTitle: string
  /** 문자 머리에 회사 이름 (여러 회사에서 일하는 사람이 알아보게) */
  company?: string
  /** 대시보드 '공지 안 읽음'에서 왔으면 펼친 채로 */
  open?: boolean
  recipients: Recipient[]
  /** 여러 날 행사면 날짜별로 골라 보냄 */
  dates: { value: string; label: string }[]
  /** 마지막으로 보낸 공지 (언제 · 글) — 접힌 칸에 한 줄로, 펼치면 '지난 공지 불러오기' */
  last?: {
    body: string
    when: string
    recent: boolean
    /** 그 공지를 지금 확정자 중 몇 명이 읽었는지 · 안 읽은 사람 */
    reads?: { read: number; total: number; unread: { name: string; phone: string; pushOff?: boolean }[] } | null
  } | null
  /** ✏️ 정기 개선 2026-12-10 12:35: '공고 내용 넣기' — 이 공고에 적힌 시간·집결·복장·준비물·현장 담당 (빈 칸은 빼고) */
  facts?: { time: string; meeting?: string | null; dress?: string | null; supplies?: string | null; manager?: string | null } | null
  /** ✏️ 정기 개선 2026-12-10 12:35: 오늘 (공고 내용 첫 줄에 '오늘'·'내일'을 붙이려고) */
  today?: string
}) {
  const [state, action] = useActionState(announceToJob.bind(null, jobId), null)
  const [target, setTarget] = useState('all')
  const [sent, setSent] = useState<{ body: string; target: string } | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const lastBody = useRef('')
  // ✏️ 정기 개선 2026-12-10 12:35: 자주 쓰는 첫머리만 넣고 보내려 할 때 (뒤 내용을 안 씀) — 그 첫머리 · 입력칸을 한 번 흔듦
  const [bare, setBare] = useState<string | null>(null)

  const reads = last?.reads ?? null
  const allRead = !!reads && reads.read >= reads.total
  const positions = [...new Set(recipients.map((r) => r.position).filter((p): p is string => !!p))]
  const pick = (t: string) =>
    recipients.filter((r) =>
      t === 'all' ? true : t.startsWith('date:') ? !r.dates || r.dates.includes(t.slice(5)) : (r.position ?? '') === t.slice(4),
    )

  // ✏️ 정기 개선 2026-12-10 12:35: 공고 내용 넣기 · 받는 사람 이름 · 첫머리만 보내기 막기
  //   · 날짜: 하루짜리 공고나 날짜를 골랐으면 그 날 ('오늘'·'내일'이면 앞에 붙임) · 여러 날 공고를 전체·배치로 보내면 날짜 없이 (사람마다 근무일이 달라서)
  //   · 입력칸에 이미 글이 있으면 그 아래에 줄만 이어 붙임 (예: '집결 장소·시간이 바뀌었어요:' 다음 줄에) · 이미 들어 있으면 다시 붙이지 않음
  const factLines = facts
    ? [
        `· 시간 ${facts.time}`,
        facts.meeting && `· 집결 ${facts.meeting}`,
        facts.dress && `· 복장 ${facts.dress}`,
        facts.supplies && `· 준비물 ${facts.supplies}`,
        facts.manager && `· 현장 담당 ${facts.manager}`,
      ]
        .filter(Boolean)
        .join('\n')
    : ''
  const canFill = !!facts && !!(facts.meeting || facts.dress || facts.supplies || facts.manager)
  const nextDay = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  const factHead = (t: string) => {
    const day = t.startsWith('date:') ? dates.find((d) => d.value === t.slice(5)) : dates.length === 1 ? dates[0] : undefined
    const when = !day ? '' : today && day.value === today ? `오늘 ${day.label} ` : today && day.value === nextDay(today) ? `내일 ${day.label} ` : `${day.label} `
    return `${when}근무 안내예요.`
  }
  const fillFacts = () => {
    const el = bodyRef.current!
    const cur = el.value.trim()
    if (!cur.includes(factLines)) el.value = cur ? `${cur}\n${factLines}` : `${factHead(target)}\n${factLines}`
    // 넣은 내용이 한눈에 보이게 입력칸을 줄 수만큼 (3~8줄)
    el.rows = Math.max(3, Math.min(8, el.value.split('\n').length))
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
    setBare(null)
    // 채워졌다는 표시 (지난 공지 불러오기와 같은 반짝 · 움직임 줄이기면 없음)
    el.removeAttribute('data-filled')
    void el.offsetWidth
    el.setAttribute('data-filled', '')
  }
  const bareOf = (v: string) => TEMPLATES.find((t) => v === t.trim() || v === t.replace(/[:\s]+$/, ''))
  // 받는 사람 이름 (고른 대상 그대로 · 3명까지 + 외 n명) — 배치·날짜를 잘못 골라 엉뚱한 사람에게 가지 않게
  const picked = pick(target)
  const names = picked.map((r) => r.name).filter((n): n is string => !!n)

  // 보냈으면 입력칸을 비우고, 문자로도 보낼 수 있게 내용을 남겨 둠
  useEffect(() => {
    if (!state?.ok) return
    setSent({ body: lastBody.current, target })
    if (bodyRef.current) bodyRef.current.value = ''
    if (bodyRef.current) bodyRef.current.rows = 3 // ✏️ 정기 개선 2026-12-10 12:35: 공고 내용 넣기로 늘어난 입력칸을 다시 3줄로
  }, [state])

  return (
    <Fold
      id="announce"
      open={open}
      flash={open}
      title={
        <span className="inline-flex items-center gap-1.5">
          <Icon name="megaphone" className="text-brand-600" /> 확정자에게 공지
        </span>
      }
      badge={
        // 마지막 공지를 몇 명이 읽었는지 (접혀 있어도) — 짧게
        reads ? (
          <span className={`badge tabular-nums ${allRead ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`} data-notice-read-count>
            {allRead ? '모두 읽음' : `읽음 ${reads.read}/${reads.total}`}
          </span>
        ) : undefined
      }
      summary={
        last ? (
          // 마지막 공지를 접힌 채로도 (같은 공지를 또 보내지 않게) — 한 줄 · 넘치면 …
          <span data-last-notice={last.recent ? 'recent' : 'old'}>
            <b className={last.recent ? 'text-amber-700' : 'text-sub'}>마지막 공지 {last.when}</b> · {last.body.replace(/\s+/g, ' ')}
          </span>
        ) : (
          // 360px에서 한 줄 (예전 '… · 문자로도 보낼 수 있어요'는 끝이 잘려 '…'로 보였음)
          `확정 ${recipients.length}명에게 앱·문자로 한 번에`
        )
      }>
      {/* 마지막 공지 읽음: 막대가 차오름 · 안 읽은 사람만 골라 같은 내용을 문자로 */}
      {reads && last && (
        <div className="rounded-xl bg-bg px-3.5 py-3 text-sm" data-notice-reads>
          <p className="flex items-center justify-between gap-2">
            <span className="min-w-0 font-semibold">
              마지막 공지 읽음 <b className={`tabular-nums ${allRead ? 'text-emerald-600' : 'text-amber-600'}`}>{reads.read}</b>/{reads.total}명
            </span>
            <span className="shrink-0 text-xs text-mute">{last.when}</span>
          </p>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <span
              className={`block h-full origin-left animate-grow rounded-full [animation-delay:0ms] [animation-duration:300ms] ${allRead ? 'bg-emerald-500' : 'bg-amber-400'}`}
              style={{ width: `${Math.round((reads.read / reads.total) * 100)}%` }}
              data-read-bar
            />
          </span>
          {reads.unread.length > 0 ? (
            <>
              {/* 안 읽은 사람: 누르면 바로 전화 · 알림을 꺼 둔 사람(🔕)이 먼저 — 앱 공지를 못 봤을 수 있음 */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5" data-unread-names>
                <span className="text-xs font-semibold text-sub">안 읽음</span>
                {reads.unread.slice(0, 6).map((u, i) => {
                  const tel = u.phone.replace(/\D/g, '')
                  return (
                    <a
                      key={`${u.name}-${i}`}
                      href={tel ? `tel:${tel}` : undefined}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold text-ink ring-1 ring-line transition active:scale-95"
                      aria-label={`${u.name}${u.pushOff ? ' (알림 꺼짐)' : ''} 전화`}
                      data-unread-person={u.pushOff ? 'push-off' : ''}
                    >
                      <Icon name="phone" className="text-emerald-600" />
                      {u.name}
                      {u.pushOff && <span aria-hidden>🔕</span>}
                    </a>
                  )
                })}
                {reads.unread.length > 6 && <span className="text-xs text-mute">외 {reads.unread.length - 6}명</span>}
              </div>
              {/* 아래 줄: (알림 꺼진 사람이 있으면) 짧은 안내 + 안 읽은 사람에게만 같은 내용 문자 */}
              <div className="mt-2 flex items-center justify-between gap-2">
                {reads.unread.some((u) => u.pushOff) ? (
                  <span className="min-w-0 truncate text-xs text-mute" data-push-off-note>
                    🔕 알림을 꺼 둔 사람이에요
                  </span>
                ) : (
                  <span />
                )}
                <GroupContact
                  copy={false}
                  className="btn-white btn-sm shrink-0"
                  phones={reads.unread.map((u) => u.phone)}
                  label={`문자 ${reads.unread.length}명`}
                  body={`${smsHead(company, jobTitle)} ${last.body}`}
                />
              </div>
            </>
          ) : (
            <p className="mt-2 font-semibold text-emerald-700" data-all-read>
              ✓ 모두 읽었어요
            </p>
          )}
        </div>
      )}
      <form
        action={action}
        onReset={keepInputs}
        onSubmit={(e) => {
          // ✏️ 정기 개선 2026-12-10 12:35: 첫머리만 있고 뒤 내용이 없으면 보내지 않고 한 줄 안내 + 입력칸 흔들기 (예전: 그대로 보냄)
          const v = bodyRef.current?.value.trim() ?? ''
          const t = bareOf(v)
          if (t) {
            e.preventDefault()
            setBare(t.replace(/[:\s]+$/, ''))
            const el = bodyRef.current!
            el.focus()
            el.setSelectionRange(el.value.length, el.value.length)
            // 노란 테두리를 React가 그린 다음 프레임에 흔들기 (같은 때 넣으면 className이 덮여 지워짐)
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
              requestAnimationFrame(() => {
                el.classList.remove('animate-shake', '[animation-duration:250ms]')
                void el.offsetWidth
                el.classList.add('animate-shake', '[animation-duration:250ms]')
              })
            return
          }
          lastBody.current = v
        }}
        className="space-y-3"
      >
        <select name="target" className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="all">확정자 전체 {recipients.length}명</option>
          {dates.length > 1 &&
            dates.map((d) => (
              <option key={d.value} value={`date:${d.value}`}>
                {d.label} 근무자 {pick(`date:${d.value}`).length}명
              </option>
            ))}
          {positions.map((p) => (
            <option key={p} value={`pos:${p}`}>
              배치 {p} {pick(`pos:${p}`).length}명
            </option>
          ))}
        </select>
        {/* ✏️ 정기 개선 2026-12-10 12:35: 받는 사람 이름 한 줄 (고른 대상이 바뀌면 살짝 톡 0.2초 · 움직임 줄이기면 없음 · 넘치면 …) */}
        {names.length > 0 && (
          <p key={target} className="-mt-1.5 animate-[pop_0.2s_var(--ease-spring)_both] truncate px-1 text-xs text-sub motion-reduce:animate-none" data-notice-to>
            받는 사람 <b className="text-ink">{names.slice(0, 3).join(' · ')}</b>
            {names.length > 3 && ` 외 ${names.length - 3}명`}
          </p>
        )}
        <div className="fade-x flex gap-1.5 overflow-x-auto pb-0.5">
          {/* 지난 공지를 고쳐서 다시 보낼 때 (처음부터 다시 쓰지 않게) */}
          {last && (
            <button
              type="button"
              data-reuse-notice
              className="shrink-0 rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-semibold text-brand-700 transition active:scale-95"
              onClick={() => {
                const el = bodyRef.current!
                el.value = last.body
                el.focus()
                setBare(null) // ✏️ 정기 개선 2026-12-10 12:35
                // 입력칸이 한 번 퍼져 나가듯 반짝 (채워졌다는 표시 · 다시 눌러도 다시) — 움직임 줄이기면 없음
                el.removeAttribute('data-filled')
                void el.offsetWidth
                el.setAttribute('data-filled', '')
              }}
            >
              ↺ 지난 공지 불러오기
            </button>
          )}
          {/* ✏️ 정기 개선 2026-12-10 12:35: 공고에 적힌 시간·집결·복장·준비물·현장 담당을 한 번에 (집결·복장·준비물·담당 중 하나라도 적혀 있을 때 · 지난 공지 불러오기 다음, 자주 쓰는 첫머리 앞) */}
          {canFill && (
            <button
              type="button"
              data-fill-facts
              className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[13px] font-semibold text-emerald-700 transition active:scale-95"
              onClick={fillFacts}
            >
              📋 공고 내용 넣기
            </button>
          )}
          {TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              className="shrink-0 rounded-full bg-bg px-3 py-1.5 text-[13px] font-semibold text-sub transition active:scale-95"
              onClick={() => {
                const el = bodyRef.current!
                el.value = t
                el.focus()
                setBare(null) // ✏️ 정기 개선 2026-12-10 12:35
              }}
            >
              {t.replace(/[:\s]+$/, '')}
            </button>
          ))}
        </div>
        <textarea
          ref={bodyRef}
          name="body"
          rows={3}
          maxLength={2000}
          required
          className="input" // ✏️ 정기 개선 2026-12-10 15:35: 노란 테두리는 data-missing으로 (초점이 있어도 파란 테두리에 안 가려지게) · 예전(12:35): {`input ${bare ? 'ring-2 ring-amber-300' : ''}`}
          data-missing={bare ? '' : undefined} // ✏️ 정기 개선 2026-12-10 15:35: 빈 칸 안내와 같은 노란 테두리 (globals.css .input[data-missing])
          onAnimationEnd={(e) => {
            e.currentTarget.removeAttribute('data-filled')
            e.currentTarget.classList.remove('animate-shake', '[animation-duration:250ms]') // ✏️ 정기 개선 2026-12-10 12:35
          }}
          onInput={() => bare && setBare(null) /* ✏️ 정기 개선 2026-12-10 12:35 */}
          placeholder="예) 내일 집결이 08:30 촉석문 앞 운영본부로 바뀌었어요."
        />
        {/* ✏️ 정기 개선 2026-12-10 12:35: 첫머리만 넣고 보내려 할 때 (보내지 않음) */}
        {bare && (
          <p role="alert" className="animate-[pop_0.2s_var(--ease-spring)_both] rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 motion-reduce:animate-none" data-notice-bare>
            &lsquo;{bare}&rsquo; 뒤에 내용을 적어 주세요
          </p>
        )}
        <FormMessage state={state} />
        <SubmitButton className="btn-primary w-full" pendingText="보내는 중…">
          {/* ✏️ 정기 개선 2026-12-10 12:35: 받는 사람 수가 바뀌면 숫자가 살짝 톡 (0.2초 · 움직임 줄이기면 없음) · 예전: 앱으로 보내기 ({pick(target).length}명) */}
          {/* 한 덩어리로 (버튼 안 칸 사이 간격 때문에 '( 5 명)'처럼 벌어지지 않게) */}
          <span>
            앱으로 보내기 (
            <span key={picked.length} className="inline-block animate-[pop_0.2s_var(--ease-spring)_both] tabular-nums motion-reduce:animate-none" data-notice-count>
              {picked.length}
            </span>
            명)
          </span>
        </SubmitButton>
      </form>
      {sent && (
        <div className="animate-pop rounded-xl bg-bg p-3 text-sm">
          <p className="mb-2 text-sub">앱을 잘 안 보는 사람도 있으니 같은 내용을 문자로도 보낼 수 있어요.</p>
          <GroupContact
            copy={false}
            className="btn-soft btn-sm"
            phones={pick(sent.target).map((r) => r.phone)}
            label={`같은 내용 문자로 보내기 (${pick(sent.target).length}명)`}
            body={`${smsHead(company, jobTitle)} ${sent.body}`}
          />
        </div>
      )}
    </Fold>
  )
}
