'use client'

import { startTransition, useActionState, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import type { FormState } from '@/app/actions/auth'
import { stickerToken } from '@/lib/stickers'
import { buttonToken, type ChatButton } from '@/lib/chatButtons'
import Icon from './Icon'
import StickerPicker, { StickerToggle } from './StickerPicker'
import { FormMessage, haptic, keepInputs } from './ui'
import { phoneFmt } from '@/lib/format' // ✏️ 정기 개선 2026-12-06 14:35: 빠른 질문 답의 현장 담당 번호
import CompanyMark, { companyParts } from './CompanyMark' // ✏️ 정기 개선 2027-01-01 18:35: '‘본사’ 이름으로 보내요' 줄 (새로 추가)

// ✏️ 정기 개선 2027-01-01 18:35: ready 더함 — 입력칸이 비어 있으면 연한 버튼(눌러도 보낼 글이 없음), 글을 쓰면 진한 파란 버튼 + 화살표 0.2초 톡
//   (움직임 줄이기면 톡 없음 · 색만 바뀜 · disabled는 그대로 보내는 중일 때만 · 넘기지 않으면 예전과 같음)
//   예전: function SendButton() { … className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white shadow-md shadow-brand-600/30 transition active:scale-90 disabled:opacity-60" … <svg … className="size-5 -translate-x-px translate-y-px" …>
function SendButton({ ready = true }: { ready?: boolean }) {
  const { pending } = useFormStatus()
  const on = ready || pending
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="보내기"
      data-track="메시지 보내기"
      data-send-ready={on ? '1' : '0'}
      className={`grid size-11 shrink-0 place-items-center rounded-full transition duration-200 active:scale-90 disabled:opacity-60 ${on ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30' : 'bg-brand-100 text-brand-500 shadow-none'}`}
    >
      {pending ? (
        <span aria-hidden className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
      ) : (
        <svg viewBox="0 0 24 24" className={`size-5 -translate-x-px translate-y-px${ready ? ' animate-pop [animation-duration:200ms] motion-reduce:animate-none' : ''}`} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
        </svg>
      )}
    </button>
  )
}

/**
 * 문의 입력칸. 쓰는 만큼 늘어나고(최대 5줄), 보내기에 성공하면 비워지고 맨 아래로 내려감.
 * 오류가 나면 쓴 내용은 그대로 둠.
 * Enter = 보내기 · Shift+Enter = 줄바꿈 (한글을 조합하는 중에 누른 Enter는 글자만 확정 — 두 번 보내지 않게)
 */
/** 쓰던 글을 넣어 두는 이름 (대화 주소를 뒤에 붙임) · 보관 시간 */
export const DRAFT_PREFIX = 'chat-draft:'
const DRAFT_TTL = 30 * 60_000
/** ✏️ 정기 개선 2027-01-01 19:35 (새로 추가): 불러온 글을 '지우기'한 뒤 되돌릴 수 있는 시간 */
const DRAFT_UNDO_MS = 5000
/** 이보다 긴 첫 빠른 답장(준비해 둔 글)은 칩 줄 위에 한 줄 전체로 (360px 칩 줄에서 뒤가 잘리지 않게) */
const LEAD_MIN = 20

/**
 * ✏️ 정기 개선 2026-12-06 14:35 (새로 추가 · 예전: 없음)
 * 빠른 질문에 공고가 이미 답하고 있으면 (근무자 문의): k = 무엇 ('쉬는 시간') · v = 공고에 적힌 글 그대로 · tel = 전화 · at = 어느 근무 ('12/6(일) 근무')
 */
export type QuickAnswer = { k: string; v: string; tel?: string; at?: string }

export default function ChatComposer({
  action,
  placeholder,
  quickReplies = [],
  context,
  extra,
  mentions,
  buttons,
  leadNote,
  answers,
  suggest,
  sendAs,
}: {
  /**
   * ✏️ 정기 개선 2027-01-01 18:35 — 새로 추가: 여러 회사를 맡은 관리자의 문의 답장에서 '지금 어느 회사 이름으로 보내는지'
   * name = 지금 보는 회사 (보내면 근무자 앱의 그 회사 대화에 들어감) · 넘기지 않으면(한 회사만 맡은 관리자·근무자 화면) 예전과 같음
   */
  sendAs?: string
  /**
   * ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가: 오늘 근무 줄로 고른 '지금 보낼 버튼' (관리자 문의 대화)
   * key = 보낼 버튼 · label = 칩 글자 · lead = 입력칸이 비었을 때 함께 보낼 한 줄 · sent = 오늘 그 시각 뒤에 이미 보냈으면 보낸 시각·읽음
   */
  // ✏️ 정기 개선 2026-12-29 20:35: calm 더함 ('행사 끝날 때까지' 공고 · 예정 종료 3시간 안 → 파란 칩 · 고르기 칸 모서리 '끝나면') · 예전: { key, label, lead, sent }
  suggest?: { key: string; label: string; lead: string; sent: { at: string; read: boolean } | null; calm?: boolean }
  /** ✏️ 정기 개선 2026-12-06 14:35: 빠른 질문 글 → 공고에 적힌 답 (누르면 입력칸 위에 먼저 보여 줌) */
  answers?: Record<string, QuickAnswer>
  action: (state: FormState, form: FormData) => Promise<FormState>
  placeholder: string
  quickReplies?: string[]
  context?: React.ReactNode
  /** 입력칸 아래 추가 칸 (예: 공지로 고정) */
  extra?: React.ReactNode
  /** 단체방: '@이름'으로 부를 수 있는 사람 (나는 빼고) — '@'를 치거나 @ 버튼을 누르면 고르는 줄이 뜸 */
  mentions?: { id: string; name: string; admin?: boolean }[]
  /** 담당자 문의 답장: 보낼 수 있는 바로 가기 버튼 (예: 근무 시작하러 가기) */
  buttons?: ChatButton[]
  /** ✏️ 정기 개선 2026-12-01 23:36: 첫 긴 답장 제안이 어디서 왔는지 한마디 (예: '공고에 적힌 대로') — 위에 작게 */
  leadNote?: string
}) {
  // ✏️ 정기 개선 2026-12-18 02:35: 세 번째 값(sending) 더함 — 제안 버튼을 보내는 동안 다시 못 누르게 · 예전: [state, formAction]
  const [state, formAction, sending] = useActionState(action, null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [picker, setPicker] = useState(false)
  // 이모티콘을 보낸 거면, 보낸 뒤에도 입력칸에 쓰던 글은 그대로 둠
  const stickerSent = useRef(false)
  // 이모티콘: 누르면 바로 보냄 (같은 폼의 다른 칸 — 공지 고정 등 — 은 그대로 함께)
  const sendSticker = (id: string) => {
    const form = formRef.current
    if (!form) return
    const fd = new FormData(form)
    fd.set('body', stickerToken(id))
    stickerSent.current = true
    setPicker(false)
    startTransition(() => formAction(fd))
  }

  // ── 바로 가기 버튼: 고르면 바로 보냄 (입력칸에 쓴 글이 있으면 그 글과 함께, 비어 있으면 기본 안내 한 줄과 함께) ──
  const [btnPicker, setBtnPicker] = useState(false)
  // ✏️ 정기 개선 2026-12-18 02:35: lead 더함 (제안 버튼은 '종료 시각(18:00)이 지났어요…' 한 줄과 함께) · 예전: (b) — 넘기지 않으면 예전과 같음
  const sendButton = (b: ChatButton, lead?: string) => {
    const form = formRef.current
    if (!form) return
    const fd = new FormData(form)
    fd.set('body', `${textRef.current?.value.trim() || lead || b.lead}\n${buttonToken(b.key)}`)
    setBtnPicker(false)
    haptic(8)
    startTransition(() => formAction(fd))
  }

  // ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가: '지금 보낼 버튼' 칩
  //   아직 안 보냄 → 한 번 누르면 바로 보냄 · 이미 보냄 → 같은 안내가 두 번 가지 않게 한 번 더 눌러야 다시 보냄 (4초 안에)
  const sugBtn = suggest ? (buttons?.find((b) => b.key === suggest.key) ?? null) : null
  const [again, setAgain] = useState(false)
  const againTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (againTimer.current) clearTimeout(againTimer.current) }, [])
  // 보낸 뒤(서버가 '보냄'으로 바꿔 주면) 다시 누르기 상태는 풀기
  useEffect(() => setAgain(false), [suggest?.sent?.at])
  const pressSuggest = () => {
    if (!suggest || !sugBtn || sending) return
    if (suggest.sent && !again) {
      setAgain(true)
      haptic(8)
      if (againTimer.current) clearTimeout(againTimer.current)
      againTimer.current = setTimeout(() => setAgain(false), 4000)
      return
    }
    if (againTimer.current) clearTimeout(againTimer.current)
    setAgain(false)
    sendButton(sugBtn, suggest.lead)
  }
  const suggestChip = suggest && sugBtn && (
    <button
      // 상태가 바뀌면 새로 그려서 0.25초 톡 (보냄 → 읽음도)
      key={`sug-${suggest.sent ? `${suggest.sent.at}-${suggest.sent.read ? 'r' : 's'}` : 'new'}`}
      type="button"
      onClick={pressSuggest}
      disabled={sending}
      data-suggest-button={suggest.key}
      data-suggest-sent={suggest.sent?.at}
      data-suggest-read={suggest.sent?.read ? '' : undefined}
      data-suggest-again={again ? '' : undefined}
      aria-label={suggest.sent ? (again ? '한 번 더 누르면 다시 보내요' : `${suggest.sent.at}에 ${suggest.sent.read ? '보냈고 읽었어요' : '보냈어요'} · 다시 보내기`) : suggest.label}
      className={`flex shrink-0 animate-pop items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold ring-1 transition-[background-color,color,transform] duration-200 [animation-duration:250ms] active:scale-95 disabled:opacity-60 motion-reduce:animate-none ${
        // ✏️ 정기 개선 2026-12-29 20:35: calm이면 파란 칩 (급하지 않음) · 예전: 늘 주황 'bg-amber-50 text-amber-800 ring-amber-200'
        again ? 'bg-amber-500 text-white ring-amber-500' : suggest.sent ? 'bg-white text-sub ring-line' : suggest.calm ? 'bg-brand-50 text-brand-800 ring-brand-200' : 'bg-amber-50 text-amber-800 ring-amber-200'
      }`}
      data-suggest-calm={suggest.calm ? '' : undefined}
    >
      {sending ? (
        <span aria-hidden className="inline-block size-3 animate-spin rounded-full border-2 border-current border-r-transparent" />
      ) : suggest.sent && !again ? (
        <span aria-hidden className={`font-black ${suggest.sent.read ? 'text-emerald-600' : 'text-mute'}`}>✓</span>
      ) : (
        // ✏️ 정기 개선 2026-12-29 20:35: calm이면 파란 점 (예전: 늘 bg-amber-500)
        <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${again ? 'bg-white' : suggest.calm ? 'bg-brand-500' : 'bg-amber-500'}`} />
      )}
      {again ? (
        '한 번 더 누르면 다시 보내요'
      ) : suggest.sent ? (
        <>
          <span className="tabular-nums">{suggest.sent.at}</span> {suggest.sent.read ? '읽음' : '보냄'}
          <span className="font-semibold text-mute">· 다시 보내기</span>
        </>
      ) : (
        <>
          <Icon name={sugBtn.icon} className="shrink-0" />
          {suggest.label}
        </>
      )}
    </button>
  )

  // ── 사람 부르기(@이름): 커서 바로 앞이 '@글자'면 그 글자로 사람을 거름 ──
  const [mq, setMq] = useState<string | null>(null)
  const detect = () => {
    const el = textRef.current
    if (!el || !mentions?.length) return
    const before = el.value.slice(0, el.selectionStart ?? el.value.length)
    const m = before.match(/(^|\s)@([^\s@]{0,12})$/)
    setMq(m ? m[2] : null)
  }
  const candidates = mq === null || !mentions ? [] : mentions.filter((p) => p.name.includes(mq)).slice(0, 12)
  const pickMention = (name: string) => {
    const el = textRef.current
    if (!el) return
    const pos = el.selectionStart ?? el.value.length
    const head = el.value.slice(0, pos).replace(/@([^\s@]{0,12})$/, `@${name} `)
    el.value = head + el.value.slice(pos).replace(/^ /, '')
    el.focus()
    el.setSelectionRange(head.length, head.length)
    setMq(null)
    haptic(8)
    fit()
  }
  const startMention = () => {
    const el = textRef.current
    if (!el) return
    const pos = el.selectionStart ?? el.value.length
    const head = el.value.slice(0, pos)
    const add = head && !/\s$/.test(head) ? ' @' : '@'
    el.value = head + add + el.value.slice(pos)
    el.focus()
    el.setSelectionRange(pos + add.length, pos + add.length)
    detect()
    fit()
  }

  // Shift를 누른 채 Enter인지 (휴대폰 자판은 keydown 없이 '줄바꿈 넣기'만 오기도 해서 따로 기억)
  const shiftHeld = useRef(false)
  const send = () => {
    const form = formRef.current
    const el = textRef.current
    if (!form || !el || !el.value.trim()) return
    // 보내는 중이면 또 보내지 않음
    if (form.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled) return
    form.requestSubmit()
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    shiftHeld.current = e.shiftKey
    if (e.key === 'Escape' && mq !== null) {
      e.preventDefault()
      setMq(null)
      return
    }
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    e.preventDefault()
    // 부를 사람을 고르는 중이면 Enter는 첫 번째 사람 넣기
    if (candidates.length) pickMention(candidates[0].name)
    else send()
  }
  const onBeforeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const ne = e.nativeEvent as InputEvent
    if ((ne.inputType === 'insertLineBreak' || ne.inputType === 'insertParagraph') && !shiftHeld.current && !ne.isComposing) {
      e.preventDefault()
      if (candidates.length) pickMention(candidates[0].name)
      else send()
    }
  }

  // 단체방(이모티콘 + @ 버튼 두 개): 글을 쓰기 시작하면 두 버튼을 '›' 하나로 접어 입력 칸을 넓힘 (360px에서 한 줄에 10자 → 14자쯤)
  // '›'를 누르면 다시 펼침 · 글을 다 지우거나 보내면 처음대로
  const [hasText, setHasText] = useState(false)
  // 입력칸 글 (빠른 답장 칩이 '들어감 ✓'을 보이게)
  const [typed, setTyped] = useState('')
  const [toolsOpen, setToolsOpen] = useState(false)
  const compact = !!mentions?.length && hasText && !toolsOpen && !picker
  const fit = () => {
    const el = textRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`
    const filled = el.value.trim().length > 0
    setHasText(filled)
    setTyped(el.value)
    if (!filled) setToolsOpen(false)
  }
  // 쓰던 글: 보내기 전에 다른 화면에 다녀오거나 화면이 새로 열려도(휴대폰이 탭을 닫았다 다시 열 때) 남게
  // — 이 탭 안에서만 · 대화마다 따로 · 30분 지나면 버림 · 보내면 지움 (로그아웃할 때도 지움: LogoutButton)
  const draftKey = useRef('')
  // ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: 불러온 글 알림 줄 · 지운 뒤 5초 되돌리기
  //   restored = 방금 불러온 글 (from = 그 글을 쓰던 회사 이름 · 여러 회사를 맡은 관리자만 넣어 둠)
  //   cleared = '지우기'로 지운 글 (5초 안에 되돌리기 · 그사이 새로 쓴 글이 있으면 덮지 않음)
  const [restored, setRestored] = useState<{ from?: string } | null>(null)
  const [cleared, setCleared] = useState<{ v: string; r: { from?: string } | null } | null>(null)
  const sendAsRef = useRef(sendAs)
  useEffect(() => {
    sendAsRef.current = sendAs
  }, [sendAs])
  useEffect(() => {
    const el = textRef.current
    if (!el) return
    const key = `${DRAFT_PREFIX}${location.pathname}${location.search}`
    draftKey.current = key
    try {
      // ✏️ 정기 개선 2027-01-01 19:35: co 더함 (쓰던 회사 이름 · 관리자 문의 답장만) · 예전: { t: number; v: string }
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { t: number; v: string; co?: string } | null
      if (saved && typeof saved.v === 'string' && Date.now() - saved.t < DRAFT_TTL && !el.value) {
        el.value = saved.v.slice(0, 2000)
        el.dispatchEvent(new Event('input', { bubbles: true })) // 높이·보내기 버튼 상태를 맞춤
        // ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: '쓰던 글을 불러왔어요 · 지우기' 줄 (예전: 말없이 채우기만)
        if (saved.v.trim()) setRestored({ from: typeof saved.co === 'string' ? saved.co.slice(0, 80) : undefined })
      } else if (saved) sessionStorage.removeItem(key)
    } catch {}
    const save = () => {
      try {
        // ✏️ 정기 개선 2027-01-01 19:35: co 더함 (지금 보는 회사 이름 · 넘기지 않는 화면은 예전과 같음)
        //   예전: sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v: el.value }))
        if (el.value.trim()) sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v: el.value, ...(sendAsRef.current ? { co: sendAsRef.current } : {}) }))
        else sessionStorage.removeItem(key)
      } catch {}
      // ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: 직접 쓰기 시작하면 '불러왔어요' 줄은 닫음
      //   (다른 회사에서 쓰던 글이라는 주황 줄은 글을 다 지우거나 보낼 때까지 남김)
      setRestored((r) => (r && (!el.value.trim() || !r.from || !sendAsRef.current || r.from === sendAsRef.current) ? null : r))
    }
    el.addEventListener('input', save)
    return () => el.removeEventListener('input', save)
  }, [])
  // ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: '지우기' (불러온 글만 · 5초 안에 되돌리기)
  const clearDraft = () => {
    const el = textRef.current
    if (!el) return
    haptic(8)
    const v = el.value
    const r = restored
    el.value = ''
    el.dispatchEvent(new Event('input', { bubbles: true })) // 높이·보내기 버튼 · 보관 글 지움
    setRestored(null)
    if (v.trim()) setCleared({ v, r })
  }
  const undoClear = () => {
    const el = textRef.current
    if (!el || !cleared) return
    haptic(8)
    if (!el.value.trim()) {
      el.value = cleared.v
      el.dispatchEvent(new Event('input', { bubbles: true }))
      setRestored(cleared.r)
      // 다른 회사에서 쓰던 글이었으면 보관할 때도 그 회사 이름을 그대로 둠 (다시 열어도 주황 줄이 나오게)
      if (cleared.r?.from)
        try {
          sessionStorage.setItem(draftKey.current, JSON.stringify({ t: Date.now(), v: cleared.v, co: cleared.r.from }))
        } catch {}
    }
    setCleared(null)
  }
  useEffect(() => {
    if (!cleared) return
    const t = window.setTimeout(() => setCleared(null), DRAFT_UNDO_MS)
    return () => window.clearTimeout(t)
  }, [cleared])

  // 버튼이 접히거나 펼쳐지면 입력 칸 너비가 달라지니 높이를 다시 맞춤
  useEffect(() => {
    const el = textRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`
  }, [compact])

  useEffect(() => {
    if (!state) return
    const wasSticker = stickerSent.current
    stickerSent.current = false
    if (!state.ok || !textRef.current) return
    if (wasSticker) {
      haptic(10)
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
      return
    }
    textRef.current.value = ''
    setTyped('')
    // 보냈으니 쓰던 글은 지움 (이모티콘만 보낸 경우에는 쓰던 글이 입력칸에 남아 있으니 그대로 둠)
    try {
      sessionStorage.removeItem(draftKey.current)
    } catch {}
    setMq(null)
    // ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: 보냈으면 불러온 글·지운 글 줄도 닫음
    setRestored(null)
    setCleared(null)
    // 보낸 뒤에는 '공지로 고정' 같은 체크도 풀어 둠 (다음 글이 실수로 고정되지 않게)
    formRef.current?.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((c) => (c.checked = false))
    fit()
    haptic(10)
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
  }, [state])

  // 빠른 답장: 첫 말이 길면(준비해 둔 글) 한 줄 전체 버튼으로, 나머지는 옆으로 미는 칩 줄
  // ✏️ 정기 개선 2026-12-01 23:36: 출처 한마디(leadNote)가 있는 제안 답장은 짧아도 위에 한 줄로
  const lead = quickReplies[0] && (quickReplies[0].length > LEAD_MIN || !!leadNote) ? quickReplies[0] : null
  const rest = lead ? quickReplies.slice(1) : quickReplies
  // ✏️ 정기 개선 2026-12-06 14:35: 공고에 답이 있는 빠른 질문을 넣으면 입력칸 위에 그 답 (0.2초 아래로 · 움직임 줄이기면 바로)
  //   '알았어요 · 안 보내기' = 넣은 질문만 빼고 닫음 (0.15초 사라짐) · 질문을 지우거나 보내면 저절로 닫힘 · 그래도 궁금하면 그대로 보내면 됨
  const [ansQ, setAnsQ] = useState<string | null>(null)
  const [ansLeaving, setAnsLeaving] = useState(false)
  const ansTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (ansTimer.current) clearTimeout(ansTimer.current)
  }, [])
  const ans = ansQ && answers?.[ansQ] && typed.includes(ansQ) ? answers[ansQ] : null
  const ansOk = () => {
    const q = ansQ
    if (!q || ansLeaving) return
    haptic(8)
    const done = () => {
      ansTimer.current = null
      setAnsLeaving(false)
      setAnsQ(null)
      const el = textRef.current
      if (!el) return
      el.value = el.value.replace(q, '').replace(/\s{2,}/g, ' ').trim()
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done()
    setAnsLeaving(true)
    ansTimer.current = setTimeout(done, 150)
  }
  const quick = (q: string, wide: boolean) => {
    // 입력칸에 이미 들어간 말은 ✓ · 한 번 더 누르면 뺌 (같은 말이 두 번 들어가지 않게)
    const on = typed.includes(q)
    return (
      <button
        key={q}
        type="button"
        aria-pressed={on}
        data-quick-on={on ? '' : undefined}
        data-quick-lead={wide ? '' : undefined}
        className={`${wide ? 'flex w-full items-start gap-1 rounded-2xl px-3.5 py-2 text-left leading-snug' : 'shrink-0 rounded-full px-3 py-1.5'} text-[13px] font-semibold ring-1 transition-[background-color,color,transform] duration-200 active:scale-[0.97] ${on ? 'bg-brand-50 text-brand-700 ring-brand-200' : wide ? 'bg-white text-ink ring-brand-100' : 'bg-white text-sub ring-line'}`}
        onClick={() => {
          const el = textRef.current!
          el.value = on
            ? el.value.replace(q, '').replace(/\s{2,}/g, ' ').trim()
            : el.value.trim()
              ? `${el.value.trim()} ${q}`
              : q
          el.dispatchEvent(new Event('input', { bubbles: true })) // 높이·쓰던 글 저장·보내기 버튼을 맞춤
          el.focus()
          // ✏️ 정기 개선 2026-12-06 14:35: 공고에 답이 있는 질문이면 그 답을 입력칸 위에 (뺄 때는 닫음)
          if (!on && answers?.[q]) setAnsQ(q)
          else if (on && ansQ === q) setAnsQ(null)
        }}
      >
        {on ? <span className="mr-0.5 inline-block shrink-0 animate-[pop_0.2s_var(--ease-spring)_both]">✓</span> : wide && <Icon name="pen" className="mt-0.5 shrink-0 text-brand-600" />}
        {/* ✏️ 정기 개선 2026-12-06 14:35: 공고에 답이 적힌 질문은 앞에 작은 점 (누르면 답이 바로 보인다는 표시 · 넣으면 ✓로 바뀜) */}
        {!on && !wide && answers?.[q] && <span aria-hidden data-quick-has-answer className="mr-1.5 mb-px inline-block size-1.5 shrink-0 rounded-full bg-brand-500 align-middle" />}
        <span className={wide ? 'min-w-0' : undefined}>{q}</span>
      </button>
    )
  }

  return (
    <form ref={formRef} action={formAction} onReset={keepInputs} className="space-y-2">
      {/* 준비해 둔 긴 글(정산일 지남 문의 · 대금 문의 · 사과 답장 등)은 칩 줄에서 잘리지 않게 위에 한 줄 전체로 */}
      {/* ✏️ 정기 개선 2026-12-01 23:36: 제안 답장의 출처 한마디 (0.25초 올라옴 · 움직임 줄이기면 없음) */}
      {lead && leadNote && (
        <p className="flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-1 text-xs font-semibold text-mute motion-reduce:animate-none" data-quick-lead-note>
          <Icon name="pin" className="text-brand-600" />
          {leadNote}
        </p>
      )}
      {lead && quick(lead, true)}
      {(rest.length > 0 || !!buttons?.length) && (
        <div className="fade-x flex gap-1.5 overflow-x-auto pb-0.5" data-quick-replies>
          {suggestChip /* ✏️ 정기 개선 2026-12-18 02:35 — 새로 추가: 맨 앞 '지금 보낼 버튼' */}
          {!!buttons?.length && (
            <button
              type="button"
              aria-expanded={btnPicker}
              data-button-toggle
              onClick={() => {
                setBtnPicker((v) => !v)
                setPicker(false)
              }}
              className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-bold ring-1 transition active:scale-95 ${btnPicker ? 'bg-brand-600 text-white ring-brand-600' : 'bg-brand-50 text-brand-700 ring-brand-100'}`}
            >
              <Icon name="sparkle" /> 버튼 보내기
            </button>
          )}
          {rest.map((q) => quick(q, false))}
        </div>
      )}
      {context}
      {/* ✏️ 정기 개선 2026-12-06 14:35: 넣은 빠른 질문에 공고가 이미 답하고 있으면 — 무엇 · 적힌 글 그대로 · (현장 담당이면 전화) · '알았어요 · 안 보내기' */}
      {ans && (
        <div
          role="status"
          data-quick-answer={ans.k}
          className={`rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_4px_20px_rgba(0,0,0,0.06)] ring-1 ring-brand-100 transition-[opacity,transform] duration-150 motion-reduce:transition-none ${ansLeaving ? '-translate-y-1 opacity-0' : 'animate-slide-down [animation-duration:200ms] motion-reduce:animate-none'}`}
        >
          <p className="flex min-w-0 items-center gap-1 text-xs font-semibold text-brand-700">
            <Icon name="pin" className="shrink-0" />
            <span className="min-w-0 truncate">
              공고에 적힌 {ans.k}
              {ans.at && <span className="font-normal text-mute"> · {ans.at}</span>}
            </span>
          </p>
          <p className="mt-0.5 text-[15px] font-bold break-keep text-ink">
            <span data-quick-answer-text>{ans.v}</span>
            {/* 현장 담당: 번호는 이름 옆에 (아래 줄은 '전화'·'알았어요' 두 버튼만 — 360px에서 한 줄) */}
            {ans.tel && (
              <span className="ml-1.5 font-semibold whitespace-nowrap text-sub tabular-nums" data-quick-answer-phone>
                {phoneFmt(ans.tel)}
              </span>
            )}
          </p>
          <div className="mt-2 flex items-center gap-2">
            {ans.tel ? (
              <a href={`tel:${ans.tel}`} className="btn-soft btn-sm shrink-0" data-quick-answer-call>
                <Icon name="phone" className="text-emerald-600" /> 전화
              </a>
            ) : (
              <span className="min-w-0 flex-1 text-xs text-mute">더 궁금하면 그대로 보내세요</span>
            )}
            <button type="button" onClick={ansOk} className="btn-soft btn-sm ml-auto shrink-0" data-quick-answer-ok>
              알았어요 · 안 보내기
            </button>
          </div>
        </div>
      )}
      {state?.error && <FormMessage state={state} />}
      {btnPicker && !!buttons?.length && (
        // 바로 가기 버튼 고르기 (누르면 바로 보냄)
        <div className="animate-pop rounded-2xl bg-white p-3 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-1 ring-line" data-button-picker>
          <p className="text-sm font-bold">어떤 버튼을 보낼까요?</p>
          <p className="mb-2.5 text-xs text-mute">누르면 바로 보내요 · 입력칸에 쓴 글이 있으면 그 글과 함께</p>
          <div className="grid grid-cols-2 gap-1.5">
            {buttons.map((b) => {
              // ✏️ 정기 개선 2026-12-18 02:35: 지금 보낼 버튼이면 주황 테두리 + 모서리 '지금' (글자 칸은 그대로 · 보낼 때 그 안내 한 줄과 함께) · 예전: 모두 같은 모양
              const now = suggest?.key === b.key && !!sugBtn
              return (
                <button
                  key={b.key}
                  type="button"
                  data-button-option={b.key}
                  data-button-now={now ? '' : undefined}
                  onClick={() => sendButton(b, now ? suggest!.lead : undefined)}
                  // ✏️ 정기 개선 2026-12-29 20:35: calm이면 파란 테두리 · 모서리 '끝나면' (예전: 늘 주황 · '지금')
                  className={`relative flex min-w-0 items-center gap-1.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-ink transition active:scale-95 ${now ? (suggest?.calm ? 'bg-brand-50 ring-2 ring-brand-200' : 'bg-amber-50 ring-2 ring-amber-300') : 'bg-bg'}`}
                >
                  <Icon name={b.icon} className={`shrink-0 ${now && !suggest?.calm ? 'text-amber-600' : 'text-brand-600'}`} />
                  <span className="min-w-0 truncate">{b.label}</span>
                  {now && (
                    <span className={`absolute -top-1.5 -right-1 animate-pop rounded-full px-1.5 py-px text-[10px] leading-4 font-bold text-white [animation-duration:250ms] motion-reduce:animate-none ${suggest?.calm ? 'bg-brand-600' : 'bg-amber-500'}`} data-button-now-word>
                      {suggest?.calm ? '끝나면' : '지금'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {picker && (
        <StickerPicker
          onPick={sendSticker}
          onClose={() => {
            setPicker(false)
            formRef.current?.querySelector<HTMLButtonElement>('[data-sticker-toggle]')?.focus()
          }}
        />
      )}
      {/* '@'를 치면: 부를 사람 고르기 (이름으로 거름) */}
      {candidates.length > 0 && (
        <div className="animate-pop rounded-2xl bg-white p-2 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-1 ring-line" data-mention-list>
          <p className="px-1 pb-1.5 text-xs font-semibold text-mute">누구를 부를까요?</p>
          <div className="fade-x flex gap-1.5 overflow-x-auto">
            {candidates.map((p) => (
              <button
                key={p.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickMention(p.name)}
                className="flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-[13px] font-semibold text-brand-700 ring-1 ring-brand-100 transition active:scale-95"
              >
                @{p.name}
                {p.admin && <span className="rounded bg-white px-1 text-[10px] font-bold text-brand-700">담당자</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* ✏️ 정기 개선 2027-01-01 18:35 — 새로 추가: 여러 회사를 맡은 관리자가 글을 쓰기 시작하거나 버튼을 고를 때만 입력칸 바로 위에 한 줄
          '[본] ‘본사’ 이름으로 보내요' (회사를 잘못 고른 채 답장하지 않게 · 쓰기 전·다 지우면 숨김 · 0.2초 톡 · 움직임 줄이기면 없음) */}
      {/* ✏️ 정기 개선 2027-01-01 19:35 — 새로 추가: 화면을 다시 열어 쓰던 글을 채웠으면 '↩ 쓰던 글을 불러왔어요 · 지우기'
          (여러 회사를 맡은 관리자가 다른 회사 화면에서 쓰던 글이면 주황 '‘본사’ 화면에서 쓰던 글이에요' — 아래 '‘둘째’ 이름으로 보내요'와 함께)
          지우면 '쓰던 글을 지웠어요 · 되돌리기' 5초 (줄어드는 막대) · 0.2초 톡 · 움직임 줄이기면 없음 */}
      {cleared ? (
        <DraftCleared onUndo={undoClear} />
      ) : restored && typed.trim() ? (
        <DraftRestored from={restored.from && sendAs && restored.from !== sendAs ? restored.from : undefined} onClear={clearDraft} />
      ) : null}
      {sendAs && (typed.trim() || btnPicker) && <SendAsLine name={sendAs} />}
      <div className="flex items-end gap-1.5 rounded-3xl bg-white p-1.5 pl-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.08)] ring-1 ring-line">
        {compact ? (
          <button
            type="button"
            aria-label="이모티콘·사람 부르기 펼치기"
            data-tools-toggle
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setToolsOpen(true)}
            className="grid h-11 w-7 shrink-0 animate-pop place-items-center rounded-full text-2xl leading-none font-bold text-mute transition active:scale-90 active:bg-bg"
          >
            <span aria-hidden className="-mt-0.5">›</span>
          </button>
        ) : (
          <>
            <StickerToggle
              open={picker}
              className={toolsOpen ? 'animate-pop' : ''}
              onClick={() => {
                setPicker((v) => !v)
                setBtnPicker(false)
              }}
            />
            {!!mentions?.length && (
              <button
                type="button"
                aria-label="사람 부르기 (@)"
                data-mention-toggle
                onMouseDown={(e) => e.preventDefault()}
                onClick={startMention}
                className={`grid size-11 shrink-0 place-items-center rounded-full text-[19px] font-bold text-sub transition active:scale-90 active:bg-bg ${toolsOpen ? 'animate-pop' : ''}`}
              >
                @
              </button>
            )}
          </>
        )}
        <textarea
          ref={textRef}
          name="body"
          rows={1}
          maxLength={2000}
          required
          placeholder={placeholder}
          enterKeyHint="send"
          aria-keyshortcuts="Enter"
          onKeyDown={onKeyDown}
          onKeyUp={(e) => {
            shiftHeld.current = e.shiftKey
            if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') detect()
          }}
          onClick={detect}
          onBeforeInput={onBeforeInput}
          onInput={() => {
            fit()
            detect()
          }}
          className="max-h-32 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-ink outline-none placeholder:text-mute"
        />
        {/* ✏️ 정기 개선 2027-01-01 18:35: ready 더함 (글이 있으면 진한 버튼) · 예전: <SendButton /> */}
        <SendButton ready={!!typed.trim()} />
      </div>
      {extra}
    </form>
  )
}

/** 새 메시지가 오면 맨 아래로 (처음 열 때도) */
/**
 * 대화 화면: 처음 열 때·새 글이 올 때 맨 아래로.
 * 단, 위로 올려 지난 대화를 읽는 중이면 끌어내리지 않고 '새 메시지 n개 ↓' (누르면 부드럽게 맨 아래로 · 직접 내려가면 사라짐)
 * — 단체방은 5초마다 새로 받아서, 읽던 곳에서 자꾸 맨 아래로 끌려가던 것. 내가 쓰는 중(입력 칸에 커서)이면 그대로 맨 아래로
 */
export function ScrollToEnd({ count }: { count: number }) {
  const prev = useRef<number | null>(null)
  const [fresh, setFresh] = useState(0)
  const gap = () => document.documentElement.scrollHeight - (window.scrollY + window.innerHeight)
  useEffect(() => {
    const first = prev.current === null
    const added = first ? 0 : count - (prev.current ?? count)
    prev.current = count
    if (!first && added <= 0) return
    const typing = document.activeElement?.tagName === 'TEXTAREA'
    if (first || typing || gap() < 240) {
      window.scrollTo({ top: document.documentElement.scrollHeight })
      setFresh(0)
      return
    }
    setFresh((n) => n + added)
  }, [count])
  // 처리 안내(?m=)를 주소에서 지운 뒤 화면을 새로 받으면 Next.js가 화면을 맨 위로 올려 버림 (참여하기·답장 뒤 대화가 맨 위에서 보이던 것)
  // → 열고 3초 안에 사람이 손대지 않았는데 맨 위로 올라가면 다시 맨 아래로 (직접 올리거나 탭을 눌러 올린 건 그대로)
  useEffect(() => {
    let touched = false
    const mark = () => {
      touched = true
    }
    const onScroll = () => {
      if (!touched && window.scrollY < 4 && gap() > 240) window.scrollTo({ top: document.documentElement.scrollHeight })
    }
    const inputs = ['pointerdown', 'wheel', 'keydown', 'touchstart'] as const
    for (const e of inputs) window.addEventListener(e, mark, { passive: true, capture: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    const stop = setTimeout(mark, 3000)
    return () => {
      clearTimeout(stop)
      for (const e of inputs) window.removeEventListener(e, mark, { capture: true })
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  useEffect(() => {
    if (!fresh) return
    const onScroll = () => {
      if (gap() < 120) setFresh(0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [fresh])
  if (!fresh) return null
  return (
    <button
      type="button"
      key={fresh}
      onClick={() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
        setFresh(0)
      }}
      className="fixed bottom-[calc(var(--tabbar-space)+88px)] left-1/2 z-20 -translate-x-1/2 animate-pop rounded-full bg-ink px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white shadow-lg active:scale-95 sm:bottom-24"
      data-new-below
    >
      새 메시지 {fresh}개 ↓
    </button>
  )
}

/**
 * ✏️ 정기 개선 2027-01-01 18:35 (새로 추가 · 예전: 없음)
 * 관리자 문의 답장 입력칸 위 한 줄: 첫 글자 표시 + '‘본사’ 이름으로 보내요' — 부르는 이름만 굵게 (법인 표시는 1px 안쪽 · 길게 누르면 전체 이름)
 * 360px에서 한 줄 (이름만 줄어듦) · 0.2초 톡 · 움직임 줄이기면 없음
 */
function SendAsLine({ name }: { name: string }) {
  const p = companyParts(name)
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <p
      className="flex min-w-0 animate-pop items-center gap-1.5 px-1 text-xs font-semibold text-sub [animation-duration:200ms] motion-reduce:animate-none"
      data-send-as={p.core.trim()}
      title={name}
    >
      <CompanyMark name={name} className="size-4 rounded text-[10px]" />
      <span className="min-w-0 truncate">
        &lsquo;
        {p.pre && <span className={legal}>{p.pre}</span>}
        <b className="font-bold text-ink">{p.core}</b>
        {p.post && <span className={legal}>{p.post}</span>}
        &rsquo;
      </span>
      <span className="shrink-0">이름으로 보내요</span>
    </p>
  )
}

/**
 * ✏️ 정기 개선 2027-01-01 19:35 (새로 추가 · 예전: 없음)
 * 다시 연 대화에 쓰던 글을 채웠을 때 입력칸 위 한 줄: '↩ 쓰던 글을 불러왔어요 · 지우기'
 * from = 다른 회사 화면에서 쓰던 글이면 그 회사 이름 → 주황 '‘본사’ 화면에서 쓰던 글이에요' (부르는 이름만 굵게 · 법인 표시는 1px 안쪽)
 * 360px에서 한 줄 (이름만 줄어듦) · 0.2초 톡 · 움직임 줄이기면 없음
 */
function DraftRestored({ from, onClear }: { from?: string; onClear: () => void }) {
  const p = from ? companyParts(from) : null
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <div
      className={`flex min-w-0 animate-pop items-center gap-1.5 pl-1 text-xs font-semibold [animation-duration:200ms] motion-reduce:animate-none ${p ? 'text-amber-700' : 'text-sub'}`}
      data-chat-draft={p ? 'elsewhere' : 'restored'}
      aria-live="polite"
      title={from}
    >
      {p ? (
        <>
          <CompanyMark name={from!} className="size-4 rounded text-[10px]" />
          <span className="min-w-0 truncate">
            &lsquo;
            {p.pre && <span className={legal}>{p.pre}</span>}
            <b className="font-bold">{p.core}</b>
            {p.post && <span className={legal}>{p.post}</span>}
            &rsquo;
          </span>
          <span className="shrink-0">화면에서 쓰던 글이에요</span>
        </>
      ) : (
        <>
          <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded bg-bg text-[11px] leading-none">
            ↩
          </span>
          <span className="min-w-0 truncate">쓰던 글을 불러왔어요</span>
        </>
      )}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClear}
        data-chat-draft-clear
        className="-my-1 ml-auto shrink-0 rounded-full px-2.5 py-1.5 font-bold text-brand-600 transition active:scale-95 active:bg-brand-50 motion-reduce:transition-none"
      >
        지우기
      </button>
    </div>
  )
}

/** ✏️ 정기 개선 2027-01-01 19:35 (새로 추가): '쓰던 글을 지웠어요 · 되돌리기' — 5초 줄어드는 막대 (FormDraft와 같은 모양 · 움직임 줄이기면 막대 없음) */
function DraftCleared({ onUndo }: { onUndo: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-ink py-1.5 pl-3 pr-1.5 text-xs text-white animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-chat-draft="cleared" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate">쓰던 글을 지웠어요</span>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onUndo}
          data-chat-draft-undo
          className="shrink-0 rounded-full px-2.5 py-1 font-bold text-amber-300 transition active:scale-95 motion-reduce:transition-none"
        >
          되돌리기
        </button>
      </div>
      <span aria-hidden className="flash-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/40 motion-reduce:hidden" style={{ animationDuration: `${DRAFT_UNDO_MS}ms` }} />
    </div>
  )
}
