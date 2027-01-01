'use client'

import { smsHead } from '@/lib/format'
import Icon from '@/components/Icon'
import { useActionState, useEffect, useRef, useState } from 'react'
import { announceToJob } from '@/app/actions/chat'
import Fold from './Fold'
import { GroupContact } from './GroupContact'
import { FormMessage, keepInputs, SubmitButton } from './ui'
import Link from 'next/link' // ✏️ 정기 개선 2027-01-01 22:35 (새로 더함): 보낸 뒤 '다음 공고' 링크
import NoticeNextCo, { type NextCo } from './NoticeNextCo' // ✏️ 정기 개선 2027-01-02 01:35 (새로 더함): 다 보낸 뒤 '내 다른 회사'도 이어서 (새 파일)

export type Recipient = { phone: string; dates: string[] | null; position: string | null; name?: string } // ✏️ 정기 개선 2026-12-10 12:35: name 추가 (받는 사람 이름 한 줄) · 예전: phone, dates, position

// 자주 쓰는 공지 첫머리 (누르면 입력칸에 채워짐)
const TEMPLATES = ['집결 장소·시간이 바뀌었어요: ', '내일 근무 잊지 마세요. 집결 ', '날씨 때문에 일정이 바뀌었어요: ', '준비물 안내: ']

// ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 쓰던 공지 지키기
//   긴 공지를 쓰다가 카톡·지도에서 집결 장소를 보러 다녀오면 휴대폰이 화면을 새로 띄워 글이 사라짐 →
//   이 탭 저장소(sessionStorage · 탭을 닫으면 사라짐)에 공고마다(announce-draft:공고 id) 글·받는 사람만 잠깐 남겼다가
//   다시 열면 빈 입력칸에만 채우고 접힌 칸을 펼침 + '↩ 쓰던 공지를 불러왔어요 · 지우기' · 지우면 5초 되돌리기
//   · 보내면 바로 지움 (보낸 글이 다시 채워져 또 보내지 않게) · 3시간 지나면 버림 · 받는 사람은 지금 고를 수 있는 것만 (없으면 전체)
//   · 서버·보내기 규칙은 그대로 (화면에서만)
const DRAFT_TTL = 3 * 60 * 60 * 1000
const DRAFT_UNDO_MS = 5000
/** ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 글 줄 수만큼 입력칸 높이 (3~8줄 · 넘치면 안에서 스크롤) */
function fitRows(el: HTMLTextAreaElement) {
  el.rows = 3
  while (el.rows < 8 && el.scrollHeight > el.clientHeight + 1) el.rows++
}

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
  fill = false, // ✏️ 정기 개선 2027-01-01 21:35 (새로 더함)
  next, // ✏️ 정기 개선 2027-01-01 22:35 (새로 더함)
  nextCo = null, // ✏️ 정기 개선 2027-01-02 01:35 (새로 더함)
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
  /** ✏️ 정기 개선 2027-01-01 21:35: 대시보드 '공지 안 보냄 · 내일 근무'에서 왔으면 '📋 공고 내용 넣기' 버튼을 주황 테두리로 짚어 줌 (누르면 사라짐) */
  fill?: boolean
  /** ✏️ 정기 개선 2027-01-01 22:35 — 새로 추가: 대시보드 '공지 안 보냄 · 내일 근무'에서 왔을 때만 — 보낸 뒤 같은 날 시작하는 이 회사 다음 공고
   *  (undefined: 대시보드에서 안 왔거나 못 읽음 → 줄 없음 · to null: 다 보냄 → '다 보냈어요 · 홈으로')
   *  left: 지금 공고 빼고 남은 공고 수 · total: 그날 확정자 있는 공고 수 (지금 공고 포함 · 진행 점) */
  next?: { to: { id: string; title: string } | null; left: number; total: number }
  /** ✏️ 정기 개선 2027-01-02 01:35 — 새로 추가: 이 회사는 다 보냈을 때 '내 다른 회사'(최고 관리자 권한으로만 보이는 회사 제외) 중 내일 근무 공지를 안 보낸 첫 회사
   *  (서버가 회사마다 noticeLeftOn으로 확인 · null이면 줄 없음 · 다 보냄 줄 아래에만) */
  nextCo?: NextCo | null
}) {
  const [state, action] = useActionState(announceToJob.bind(null, jobId), null)
  const [target, setTarget] = useState('all')
  const [sent, setSent] = useState<{ body: string; target: string } | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const lastBody = useRef('')
  // ✏️ 정기 개선 2026-12-10 12:35: 자주 쓰는 첫머리만 넣고 보내려 할 때 (뒤 내용을 안 씀) — 그 첫머리 · 입력칸을 한 번 흔듦
  const [bare, setBare] = useState<string | null>(null)
  // ✏️ 정기 개선 2027-01-01 21:35 — 새로 추가: '공고 내용 넣기' 짚어 주기 (대시보드에서 fill=1로 왔을 때 · 한 번 누르면 끝)
  const [nudgeFill, setNudgeFill] = useState(fill)
  // ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 쓰던 공지 지키기 (restored = 다시 열어 채운 글이 입력칸에 있음 · cleared = 방금 지운 글, 5초 되돌리기)
  const draftKey = `announce-draft:${jobId}`
  const [restored, setRestored] = useState(false)
  const [cleared, setCleared] = useState<{ body: string; target: string } | null>(null)
  const targetRef = useRef(target)
  const saveT = useRef(0)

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

  // ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 쓰던 공지 남기기·불러오기·지우기
  const okTarget = (t: string) =>
    t === 'all' || (t.startsWith('date:') && dates.length > 1 && dates.some((d) => `date:${d.value}` === t)) || (t.startsWith('pos:') && positions.includes(t.slice(4)))
  const flashEl = (el: HTMLElement) => {
    el.removeAttribute('data-filled')
    void el.offsetWidth
    el.setAttribute('data-filled', '')
  }
  const saveDraft = (el: HTMLTextAreaElement | null = bodyRef.current, t: string = targetRef.current) => {
    window.clearTimeout(saveT.current)
    saveT.current = 0
    if (!el) return
    try {
      if (el.value.trim()) sessionStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), body: el.value.slice(0, 2000), target: t }))
      else sessionStorage.removeItem(draftKey)
    } catch {}
  }
  const saveSoon = () => {
    window.clearTimeout(saveT.current)
    saveT.current = window.setTimeout(() => saveDraft(), 300)
  }
  const clearDraft = () => {
    const el = bodyRef.current
    if (!el) return
    setCleared({ body: el.value, target })
    el.value = ''
    el.rows = 3
    setTarget('all')
    targetRef.current = 'all'
    setRestored(false)
    setBare(null)
    saveDraft(el, 'all')
  }
  const undoClear = () => {
    const el = bodyRef.current
    if (el && cleared && !el.value.trim()) {
      el.value = cleared.body
      fitRows(el)
      const t = okTarget(cleared.target) ? cleared.target : 'all'
      setTarget(t)
      targetRef.current = t
      setRestored(true)
      flashEl(el)
      saveDraft(el, t)
    }
    setCleared(null)
  }

  // 보냈으면 입력칸을 비우고, 문자로도 보낼 수 있게 내용을 남겨 둠
  useEffect(() => {
    if (!state?.ok) return
    setSent({ body: lastBody.current, target })
    if (bodyRef.current) bodyRef.current.value = ''
    if (bodyRef.current) bodyRef.current.rows = 3 // ✏️ 정기 개선 2026-12-10 12:35: 공고 내용 넣기로 늘어난 입력칸을 다시 3줄로
    // ✏️ 정기 개선 2027-01-01 20:35: 보냈으면 남겨 둔 글도 지움 (다시 열었을 때 보낸 공지가 또 채워지지 않게)
    window.clearTimeout(saveT.current)
    saveT.current = 0
    try {
      sessionStorage.removeItem(draftKey)
    } catch {}
    setRestored(false)
    setCleared(null)
  }, [state])

  // ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 다시 열었을 때 빈 입력칸에만 쓰던 공지를 채움 (받는 사람도 · 접힌 칸은 펼침) + 다른 앱으로 넘어가는 순간·화면을 떠날 때 남김
  useEffect(() => {
    const el0 = bodyRef.current
    let d: { at?: unknown; body?: unknown; target?: unknown } | null = null
    try {
      d = JSON.parse(sessionStorage.getItem(draftKey) || 'null')
    } catch {}
    if (d && (typeof d.body !== 'string' || !d.body.trim() || typeof d.at !== 'number' || Date.now() - d.at > DRAFT_TTL)) {
      try {
        sessionStorage.removeItem(draftKey)
      } catch {}
      d = null
    }
    if (d && el0 && !el0.value.trim()) {
      const det = el0.closest('details')
      if (det && !det.open) det.open = true
      el0.value = (d.body as string).slice(0, 2000)
      fitRows(el0)
      const t = typeof d.target === 'string' && okTarget(d.target) ? d.target : 'all'
      setTarget(t)
      targetRef.current = t
      setRestored(true)
      flashEl(el0)
    }
    const away = () => {
      if (document.visibilityState === 'hidden') saveDraft(el0)
    }
    const leave = () => saveDraft(el0)
    document.addEventListener('visibilitychange', away)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', away)
      window.removeEventListener('pagehide', leave)
      saveDraft(el0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey])

  // ✏️ 정기 개선 2027-01-01 20:35: 받는 사람을 바꾸면 같이 남김 (글이 있을 때만)
  useEffect(() => {
    targetRef.current = target
    if (bodyRef.current?.value.trim()) saveSoon()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  // ✏️ 정기 개선 2027-01-01 20:35: '지웠어요 · 되돌리기'는 5초 뒤 저절로 사라짐
  useEffect(() => {
    if (!cleared) return
    const t = window.setTimeout(() => setCleared(null), DRAFT_UNDO_MS)
    return () => window.clearTimeout(t)
  }, [cleared])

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
              // ✏️ 정기 개선 2027-01-01 21:35: 대시보드 '공지 안 보냄'에서 왔고 쓰던 글을 불러오지 않았으면 주황 테두리 + 두 번 퍼짐 (globals.css [data-fill-nudge]) · 누르면 끝
              data-fill-nudge={nudgeFill && !restored ? '' : undefined}
              className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[13px] font-semibold text-emerald-700 transition active:scale-95"
              // ✏️ 정기 개선 2027-01-01 21:35: 누르면 짚어 주기 끝 · 예전: onClick={fillFacts}
              onClick={() => {
                setNudgeFill(false)
                fillFacts()
              }}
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
        {/* ✏️ 정기 개선 2027-01-01 20:35 — 새로 추가: 다시 열어 쓰던 공지를 채웠으면 입력칸 바로 위 한 줄 '↩ 쓰던 공지를 불러왔어요 · 지우기'
            지우면 '쓰던 공지를 지웠어요 · 되돌리기' 5초 (줄어드는 막대) · 0.2초 톡 · 움직임 줄이기면 없음 · 360px 한 줄 */}
        {cleared ? (
          <div className="relative overflow-hidden rounded-xl bg-ink py-1.5 pl-3 pr-1.5 text-xs text-white animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-notice-draft="cleared" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">쓰던 공지를 지웠어요</span>
              <button type="button" onClick={undoClear} data-notice-draft-undo className="shrink-0 rounded-full px-2.5 py-1 font-bold text-amber-300 transition active:scale-95 motion-reduce:transition-none">
                되돌리기
              </button>
            </div>
            <span aria-hidden className="flash-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/40 motion-reduce:hidden" style={{ animationDuration: `${DRAFT_UNDO_MS}ms` }} />
          </div>
        ) : restored ? (
          <div className="-mb-1.5 flex min-w-0 animate-pop items-center gap-1.5 pl-1 text-xs font-semibold text-sub [animation-duration:200ms] motion-reduce:animate-none" data-notice-draft="restored" aria-live="polite">
            <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded bg-bg text-[11px] leading-none">
              ↩
            </span>
            <span className="min-w-0 truncate">쓰던 공지를 불러왔어요</span>
            <button
              type="button"
              onClick={clearDraft}
              data-notice-draft-clear
              className="-my-1 ml-auto shrink-0 rounded-full px-2.5 py-1.5 font-bold text-brand-600 transition active:scale-95 active:bg-brand-50 motion-reduce:transition-none"
            >
              지우기
            </button>
          </div>
        ) : null}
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
          // ✏️ 정기 개선 2027-01-01 20:35: 쓸 때마다 남기기(0.3초 모아서) + 줄 수만큼 입력칸 늘리기(3~8줄) + 다 지우면 '불러왔어요' 줄 닫기
          //   예전: onInput={() => bare && setBare(null) /* ✏️ 정기 개선 2026-12-10 12:35 */}
          onInput={(e) => {
            if (bare) setBare(null) /* ✏️ 정기 개선 2026-12-10 12:35 */
            const el = e.currentTarget
            fitRows(el)
            if (!el.value.trim()) setRestored(false)
            saveSoon()
          }}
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
          {/* ✏️ 정기 개선 2027-01-01 22:35 — 새로 추가: 대시보드 '공지 안 보냄'에서 왔으면 다음 공고로 바로 (공고마다 홈으로 돌아가지 않게)
              · 같은 날 시작 · 확정자 있음 · 공지 한 번도 안 보냄 (대시보드 할 일과 같은 규칙, 이 회사 것만) · 다 보냈으면 '홈으로'
              · 0.25초 올라옴 · 움직임 줄이기면 없음
              ✏️ 정기 개선 2027-01-01 23:35: '내일 근무 공지 n/m 보냄' + 진행 점(방금 보낸 칸 튀어나옴) · 다 보냈으면 체크가 그려짐 (22:35 첫 모양: 'n개 더' 글자 · ✓ 글자) */}
          {next !== undefined && (
            <Link
              href={next.to ? `/admin/jobs/${next.to.id}?tab=apps&notice=1&fill=1#announce` : '/admin'}
              className={`tap mt-2 flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 font-semibold animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none ${next.to ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'}`}
              data-notice-next={next.to ? 'next' : 'done'}
            >
              {next.to ? (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                      <span data-notice-progress>
                        내일 근무 공지 {Math.max(0, next.total - next.left)}/{next.total} 보냄
                      </span>
                      <NoticeDots done={Math.max(0, next.total - next.left)} total={next.total} tone="amber" />
                    </span>
                    <span className="block truncate">다음: ‘{next.to.title}’</span>
                  </span>
                  <span aria-hidden className="shrink-0 text-base">›</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]" />
                  </svg>
                  <span className="min-w-0 flex-1">
                    내일 근무 공고에 공지를 다 보냈어요
                    {next.total > 1 && <NoticeDots done={next.total} total={next.total} tone="emerald" className="mt-1" />}
                  </span>
                  <span className="shrink-0 text-xs font-medium">홈으로 ›</span>
                </>
              )}
            </Link>
          )}
          {/* ✏️ 정기 개선 2027-01-02 01:35 — 새로 추가: 이 회사는 다 보냈고 내 다른 회사에 아직 안 보낸 내일 근무 공고가 있으면 그 회사로 이어서
              (위 '다 보냈어요 · 홈으로' 줄은 그대로 · 회사 바꾸기는 서버가 다시 확인) */}
          {next !== undefined && !next.to && nextCo && <NoticeNextCo to={nextCo} />}
        </div>
      )}
    </Fold>
  )
}

/** ✏️ 정기 개선 2027-01-01 23:35 — 새로 추가: '내일 근무 공지 n/m 보냄' 진행 점 (보낸 칸은 색 · 방금 보낸 칸은 0.25초 튀어나옴 · 움직임 줄이기면 없음)
 *  1개뿐이거나 9개부터는 점을 안 그림 (글자만) */
function NoticeDots({ done, total, tone, className = '' }: { done: number; total: number; tone: 'amber' | 'emerald'; className?: string }) {
  if (total < 2 || total > 8) return null
  const on = tone === 'amber' ? 'bg-amber-500' : 'bg-emerald-500'
  const off = tone === 'amber' ? 'bg-white ring-1 ring-inset ring-amber-300' : 'bg-white ring-1 ring-inset ring-emerald-300'
  return (
    <span className={`flex items-center gap-1 ${className}`} aria-hidden data-notice-dots>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          data-dot={i < done ? 'on' : 'off'}
          className={`size-1.5 shrink-0 rounded-full ${i < done ? on : off} ${i === done - 1 ? 'animate-[pop_0.25s_var(--ease-spring)_0.15s_both] motion-reduce:animate-none' : ''}`}
        />
      ))}
    </span>
  )
}
