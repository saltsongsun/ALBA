'use client'

import { useEffect, useMemo, useRef, useState } from 'react' // ✏️ 정기 개선 2026-12-10 09:35: useRef 추가 (이름 찾기 칸) · 예전: useEffect, useMemo, useState
import Avatar from './Avatar'
import KeepAwake from './KeepAwake' // ✏️ 정기 개선 2026-12-29 11:35: 화면 켜두기 줄 (예전: 없음)
import Icon from './Icon'
import { ConfirmSubmit, haptic } from './ui'

export type RollPerson = {
  id: string
  name: string
  photoAt: string | null
  pos: string
  /** 미출근 · 근무 중 · 종료 */
  state: 'absent' | 'working' | 'done'
  /** 미출근인데 늦는다고 알렸거나 출근 확인을 요청한 경우 */
  hint?: string
  /** ✏️ 사용자 요청 2026-12-12: 미출근인데 지금 이 회사 다른 공고에서 근무 중이면 그 공고 제목 (카드를 고를 수 없음 · 서버도 건너뜀) */
  busy?: string
}

/**
 * 출석 체크: 현장 입구에서 얼굴을 보며 온 사람을 눌러 체크 → 한 번에 '근무 시작'.
 * 끝날 때는 근무 중인 사람을 골라 한 번에 '근무 종료'. 종료한 사람은 고를 수 없음
 */
export default function RollCall({
  people,
  start,
  end,
  startTime,
  startPassed,
}: {
  people: RollPerson[]
  start: (form: FormData) => Promise<void>
  end: (form: FormData) => Promise<void>
  /** 근무 시작 시각 'HH:MM' */
  startTime: string
  /** 근무 시작 시각이 이미 지났는지 (지났으면 '시작 시각으로' 기록할 수 있음) */
  startPassed: boolean
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [at, setAt] = useState<'now' | 'start'>('now')
  // 처리하고 돌아오면 (상태가 바뀌면) 고른 것은 비움
  const sig = people.map((p) => `${p.id}:${p.state}`).join(',')
  useEffect(() => setPicked(new Set()), [sig])

  const stateOf = useMemo(() => new Map(people.map((p) => [p.id, p.state])), [people])
  const absent = people.filter((p) => p.state === 'absent')
  const working = people.filter((p) => p.state === 'working')
  const finished = people.filter((p) => p.state === 'done')
  const toStart = [...picked].filter((id) => stateOf.get(id) === 'absent')
  const toEnd = [...picked].filter((id) => stateOf.get(id) === 'working')

  const toggle = (id: string) => {
    haptic(8)
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  // ✏️ 정기 개선 2026-12-10 09:35: 이름 찾기 — 사람이 많으면(미출근+근무 중 8명 이상) 위에 찾기 칸.
  // 이름·배치 일부나 초성(ㄱㅁㅅ)으로 줄여 보고, 한 명만 남으면 엔터(완료)로 바로 체크 → 칸 비우고 다음 사람
  // 체크한 사람은 목록에서 가려져도 그대로 체크돼 있음 (아래 처리 칸 숫자에 그대로 셈) · 예전: 찾기 칸 없이 카드만
  const [q, setQ] = useState('')
  const [flash, setFlash] = useState<string | null>(null)
  const [last, setLast] = useState<{ name: string; on: boolean; n: number } | null>(null)
  const qRef = useRef<HTMLInputElement>(null)
  useEffect(() => setLast(null), [sig])
  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 400)
    return () => clearTimeout(t)
  }, [flash])
  const active = [...absent, ...working]
  const searchable = active.length >= 8
  // 사람이 줄어 찾기 칸이 사라지면 찾던 글자도 비움 (칸 없이 걸러진 채로 남지 않게)
  useEffect(() => {
    if (!searchable) setQ('')
  }, [searchable])
  const shown = q.trim() ? active.filter((p) => rollMatch(p, q)) : active
  const finishedShown = q.trim() ? finished.filter((p) => rollMatch(p, q)) : finished
  const pickOne = () => {
    const v = qRef.current?.value ?? q
    if (!v.trim()) return
    const hits = active.filter((p) => rollMatch(p, v))
    if (hits.length !== 1 || hits[0].busy) return // ✏️ 사용자 요청 2026-12-12: 다른 공고 근무 중인 사람은 엔터로도 체크 안 함 (예전: hits.length !== 1만)
    const p = hits[0]
    setLast((l) => ({ name: p.name, on: !picked.has(p.id), n: (l?.n ?? 0) + 1 }))
    toggle(p.id)
    setFlash(p.id)
    setQ('')
    qRef.current?.focus()
  }

  const pickAll = (list: RollPerson[]) => {
    haptic(10)
    setPicked((s) => new Set([...[...s].filter((id) => !list.some((p) => p.id === id)), ...list.map((p) => p.id)]))
  }

  if (!people.length) return <div className="card py-10 text-center text-mute">이날 근무 명단이 없어요.</div>

  return (
    <div className="space-y-3" data-roll-call>
      <div className="rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-700 ring-1 ring-brand-100">
        <p className="font-bold">온 사람을 눌러 체크하세요</p>
        <ul className="mt-1 space-y-0.5 text-[13px] text-sub">
          <li>미출근자 체크 → 한 번에 <b className="text-ink">근무 시작</b></li>
          <li>근무 중인 사람 체크 → 한 번에 <b className="text-ink">근무 종료</b></li>
        </ul>
        {/* ✏️ 정기 개선 2026-12-29 11:35: 출석 받는 동안 휴대폰 화면이 꺼지지 않게 (되는 휴대폰만 보임 · 출석 체크는 오늘만 열림) · 예전: 없음 */}
        <KeepAwake />
      </div>

      <div className="fade-x flex gap-1.5 overflow-x-auto pb-1">
        {/* ✏️ 사용자 요청 2026-12-12: 다른 공고 근무 중인 사람은 '모두'에서 빼고 셈 (예전: absent 전체) */}
        {absent.filter((p) => !p.busy).length > 0 && (
          <button type="button" className="chip shrink-0" onClick={() => pickAll(absent.filter((p) => !p.busy))} data-pick="absent">
            미출근 {absent.filter((p) => !p.busy).length}명 모두
          </button>
        )}
        {working.length > 0 && (
          <button type="button" className="chip shrink-0" onClick={() => pickAll(working)} data-pick="working">
            근무 중 {working.length}명 모두
          </button>
        )}
        {picked.size > 0 && (
          <button type="button" className="chip shrink-0" onClick={() => setPicked(new Set())} data-pick="none">
            체크 해제
          </button>
        )}
      </div>

      {/* ✏️ 정기 개선 2026-12-10 09:35: 이름 찾기 칸 (8명 이상일 때만) · 예전: 없음 */}
      {searchable && (
        <div className="space-y-1.5">
          <form
            role="search"
            className="relative"
            onSubmit={(e) => {
              e.preventDefault()
              pickOne()
            }}
          >
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute" />
            <input
              ref={qRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="이름·배치·초성으로 찾기"
              aria-label="이름이나 배치로 찾기"
              enterKeyHint="done"
              autoComplete="off"
              className="input w-full pr-[4.75rem] pl-10 [&::-webkit-search-cancel-button]:hidden"
              data-roll-search
            />
            {q && (
              <span className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-0.5">
                <span
                  key={shown.length}
                  className={`animate-[pop_0.25s_var(--ease-spring)_both] text-xs font-bold tabular-nums motion-reduce:animate-none ${shown.length ? 'text-brand-700' : 'text-rose-600'}`}
                  data-roll-count
                >
                  {shown.length}명
                </span>
                <button
                  type="button"
                  aria-label="찾기 지우기"
                  className="grid size-8 place-items-center rounded-full text-mute transition-colors duration-200 hover:bg-bg motion-reduce:transition-none"
                  onClick={() => {
                    setQ('')
                    qRef.current?.focus()
                  }}
                  data-roll-clear
                >
                  <Icon name="close" />
                </button>
              </span>
            )}
          </form>
          {q.trim() && shown.length === 1 ? (
            <p className="px-1 text-xs text-mute" data-roll-enter>
              한 명 남았어요 · <b className="text-ink">엔터(완료)</b>를 누르면 바로 체크돼요
            </p>
          ) : (
            last && (
              <p
                key={last.n}
                className={`animate-[pop_0.25s_var(--ease-spring)_both] px-1 text-xs font-semibold motion-reduce:animate-none ${last.on ? 'text-brand-700' : 'text-sub'}`}
                data-roll-last={last.on ? 'on' : 'off'}
              >
                {last.on ? `✓ ${last.name} 체크했어요 · 다음 사람을 찾아요` : `${last.name} 체크를 풀었어요`}
              </p>
            )
          )}
        </div>
      )}

      {/* 작은 카드 3장씩 (사람이 많아도 위아래로 덜 길게) · 미출근 → 근무 중 순서 · 종료한 사람은 접어 둠 */}
      {/* ✏️ 정기 개선 2026-12-10 09:35: 찾는 중이면 맞는 사람만 · 맞는 글자 노란 표시 · 엔터로 체크한 카드는 테두리 한 번 · 예전: [...absent, ...working] 전부 */}
      {(shown.length > 0 || !q.trim()) && (
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-6" data-roll-grid>
          {shown.map((p) => (
            <Card key={p.id} p={p} on={picked.has(p.id)} onToggle={toggle} q={q} flash={flash === p.id} />
          ))}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-10 09:35: 찾는 사람이 없을 때 · 예전: 없음 */}
      {q.trim() && shown.length === 0 && (
        <div className="card animate-[pop_0.25s_var(--ease-spring)_both] py-6 text-center text-sm motion-reduce:animate-none" data-roll-empty>
          <p className="font-semibold text-sub">‘{q.trim()}’{waGwa(q.trim())} 맞는 사람이 없어요</p>
          {finishedShown.length > 0 && <p className="mt-1 text-xs text-mute">근무를 마친 사람 중에 {finishedShown.length}명 있어요 (아래 종료 칸)</p>}
          <button
            type="button"
            className="chip mt-3"
            onClick={() => {
              setQ('')
              qRef.current?.focus()
            }}
          >
            지우고 다시 찾기
          </button>
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-10 09:35: 찾는 중이면 종료 칸도 맞는 사람만 (finished → finishedShown) · 예전: 늘 종료 전원 */}
      {finishedShown.length > 0 && (
        <details className="group rounded-2xl bg-white ring-1 ring-line" data-roll-done>
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-semibold text-sub before:hidden [&::-webkit-details-marker]:hidden">
            종료 {finishedShown.length}명
            <span className="text-xs text-mute group-open:hidden">펼치기</span>
            <span className="hidden text-xs text-mute group-open:inline">접기</span>
          </summary>
          <div className="grid grid-cols-3 gap-1.5 p-1.5 pt-0 sm:grid-cols-5 lg:grid-cols-6">
            {finishedShown.map((p) => (
              <Card key={p.id} p={p} on={false} onToggle={toggle} q={q} />
            ))}
          </div>
        </details>
      )}

      {/* 고른 사람이 있으면 아래에 붙는 처리 칸 (휴대폰은 아래 탭 위) */}
      {picked.size > 0 && (
        <div className="sticky bottom-[calc(var(--tabbar-space)+8px)] z-10 animate-pop space-y-2 rounded-2xl bg-white p-3 shadow-[0_8px_30px_rgba(0,0,0,0.14)] ring-1 ring-line sm:bottom-3" data-roll-bar>
          {/* ✏️ 정기 개선 2026-12-29 12:35: 체크한 사람 이름 칩 — 누르기 전에 누구를 골랐는지 보고, ✕로 바로 풀기 (찾기로 가려진 사람도) · 예전: 없음 (버튼의 'n명'만) */}
          <PickedNames ids={[...picked]} people={people} onToggle={toggle} />
          {toStart.length > 0 && (
            <form action={start} className="space-y-2">
              {toStart.map((id) => (
                <input key={id} type="hidden" name="user_ids" value={id} />
              ))}
              <input type="hidden" name="at" value={at} />
              {startPassed && (
                <div className="flex gap-1 rounded-xl bg-bg p-1 text-[13px] font-semibold" role="radiogroup" aria-label="근무 시작 시각">
                  {(
                    [
                      ['now', '지금 시각으로'],
                      ['start', `시작 시각 ${startTime}으로`],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={at === v}
                      onClick={() => setAt(v)}
                      className={`flex-1 rounded-lg py-1.5 whitespace-nowrap transition ${at === v ? 'bg-white text-ink shadow-sm' : 'text-mute'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <ConfirmSubmit className="btn-primary w-full" confirmText={`한 번 더 누르면 ${toStart.length}명 근무 시작`}>
                <span data-roll-start>체크한 {toStart.length}명 근무 시작</span>
              </ConfirmSubmit>
            </form>
          )}
          {toEnd.length > 0 && (
            <form action={end}>
              {toEnd.map((id) => (
                <input key={id} type="hidden" name="user_ids" value={id} />
              ))}
              <ConfirmSubmit className="btn-primary w-full bg-ink shadow-none" confirmText={`한 번 더 누르면 ${toEnd.length}명 근무 종료`}>
                <span data-roll-end>근무 중 {toEnd.length}명 근무 종료</span>
              </ConfirmSubmit>
            </form>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-29 12:35 — 새 부분: 출석 체크 처리 칸 위 '체크한 사람' 이름 칩
 *   · 고른 순서대로 6명까지 + '외 n명' (근무 시작할 사람은 파란 칩 · 근무 종료할 사람은 진한 칩)
 *   · 칩을 누르면 그 사람 체크만 풀림 (카드를 다시 누른 것과 같음) — 이름 찾기로 카드가 가려져 있어도 여기서 확인·풀기
 *   · 새로 고른 칩만 0.2초 톡 (이미 있던 칩은 그대로) · 움직임 줄이기면 없음 · 칩이 많으면 줄바꿈 (360px 옆으로 안 밀림)
 *   · 보여 주기만 함 — 근무 시작·종료 처리(서버 규칙·두 번 누르기)는 그대로
 */
const PICKED_SHOW = 6
function PickedNames({ ids, people, onToggle }: { ids: string[]; people: RollPerson[]; onToggle: (id: string) => void }) {
  const byId = new Map(people.map((p) => [p.id, p]))
  const list = ids.map((id) => byId.get(id)).filter((p): p is RollPerson => !!p && p.state !== 'done')
  if (!list.length) return null
  const shown = list.slice(0, PICKED_SHOW)
  const more = list.length - shown.length
  return (
    <div className="flex flex-wrap items-center gap-1" data-roll-picked aria-label={`체크한 사람 ${list.length}명`}>
      {shown.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onToggle(p.id)}
          aria-label={`${p.name} 체크 풀기`}
          className={`inline-flex max-w-[9rem] animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-1 rounded-full py-1 pr-1.5 pl-2.5 text-xs font-semibold transition-transform duration-150 active:scale-95 motion-reduce:animate-none motion-reduce:transition-none ${
            p.state === 'working' ? 'bg-ink text-white' : 'bg-brand-50 text-brand-700 ring-1 ring-brand-100'
          }`}
          data-roll-picked-name={p.state === 'working' ? 'end' : 'start'}
        >
          <span className="min-w-0 truncate">{p.name}</span>
          <span aria-hidden className={`grid size-4 shrink-0 place-items-center rounded-full text-[10px] leading-none ${p.state === 'working' ? 'bg-white/20' : 'bg-white'}`}>
            ✕
          </span>
        </button>
      ))}
      {more > 0 && (
        <span className="px-1 text-xs font-semibold text-sub tabular-nums" data-roll-picked-more>
          외 {more}명
        </span>
      )}
    </div>
  )
}

// ✏️ 정기 개선 2026-12-10 09:35: 이름 찾기 도우미 — 초성 바꾸기 · 맞는지 보기 · 맞는 글자 표시 (예전: 없음)
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
/** '김민수' → 'ㄱㅁㅅ' (한글 글자만 초성으로, 나머지는 그대로 · 글자 수 그대로) */
function toCho(s: string) {
  return [...s].map((c) => {
    const code = c.charCodeAt(0) - 0xac00
    return code >= 0 && code < 11172 ? CHO[Math.floor(code / 588)] : c
  }).join('')
}
/** '와/과' (받침 있으면 '과' · 한글 글자가 아니면 '와') — ‘박서준’과 · ‘김민수’와 */
const waGwa = (s: string) => {
  const c = s.charCodeAt(s.length - 1) - 0xac00
  return c >= 0 && c < 11172 && c % 28 !== 0 ? '과' : '와'
}
const squash = (s: string) => s.replace(/\s+/g, '').toLowerCase()
const isCho = (s: string) => /^[ㄱ-ㅎ]+$/.test(s)
/** 이름이나 배치에 찾는 글자가 있거나, 초성만 쳤으면 이름 초성에 있으면 맞음 (띄어쓰기·대소문자 무시) */
function rollMatch(p: RollPerson, raw: string) {
  const q = squash(raw)
  if (!q) return true
  if (squash(p.name).includes(q) || squash(p.pos).includes(q)) return true
  return isCho(q) && toCho(squash(p.name)).includes(q)
}
/** 이름·배치에서 찾는 글자와 맞는 부분을 노랗게 (그대로 맞거나 초성으로 맞을 때) */
function Hl({ text, q }: { text: string; q: string }) {
  const t = q.trim().toLowerCase()
  if (!t) return <>{text}</>
  let i = text.toLowerCase().indexOf(t)
  if (i < 0 && isCho(t)) i = toCho(text).indexOf(t)
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-amber-200/70 text-inherit" data-roll-hl>
        {text.slice(i, i + t.length)}
      </mark>
      {text.slice(i + t.length)}
    </>
  )
}

/** 작은 얼굴 카드 (사진 56px · 이름 · 배치 · 상태 점) — 눌러서 체크, 종료한 사람은 못 고름 */
// ✏️ 정기 개선 2026-12-10 09:35: q(찾는 글자 노란 표시) · flash(엔터로 체크한 카드 테두리 한 번) 추가 · 예전: { p, on, onToggle }
// ✏️ 사용자 요청 2026-12-12: p.busy(다른 공고 근무 중)면 종료한 사람처럼 못 고르고 주황 '다른 공고 근무 중' (예전: 종료한 사람만 못 고름)
function Card({ p, on, onToggle, q = '', flash = false }: { p: RollPerson; on: boolean; onToggle: (id: string) => void; q?: string; flash?: boolean }) {
  const done = p.state === 'done' || !!p.busy
  const tone =
    p.busy ? 'text-amber-700' : p.state === 'absent' ? (p.hint ? 'text-amber-700' : 'text-rose-600') : p.state === 'working' ? 'text-emerald-700' : 'text-mute'
  const dot = p.busy ? 'bg-amber-500' : p.state === 'absent' ? (p.hint ? 'bg-amber-500' : 'bg-rose-500') : p.state === 'working' ? 'bg-emerald-500' : 'bg-gray-300'
  return (
    <button
      type="button"
      disabled={done}
      aria-pressed={on}
      data-roll={p.id}
      data-state={p.state}
      data-roll-busy={p.busy ? 'true' : undefined}
      title={p.busy ? `지금 「${p.busy}」에서 근무 중이에요 · 거기서 근무 종료한 뒤 체크할 수 있어요` : undefined}
      data-filled={flash || undefined}
      onClick={() => onToggle(p.id)}
      className={`card relative flex min-w-0 flex-col items-center px-1.5 py-2.5 text-center transition duration-150 active:scale-[0.96] disabled:opacity-60 ${
        on ? 'bg-brand-50 ring-2 ring-brand-500' : ''
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full text-[11px] text-white transition duration-150 ${
          on ? 'scale-100 bg-brand-600' : done ? 'scale-0' : 'scale-100 bg-white ring-2 ring-line'
        }`}
      >
        {on && <Icon name="check" className="animate-pop" />}
      </span>
      <Avatar id={p.id} name={p.name} photoAt={p.photoAt} size="lg" zoom={false} />
      {/* ✏️ 정기 개선 2026-12-10 09:35: 이름·배치에 찾는 글자 노란 표시 (<Hl>) · 예전: {p.name} / {p.pos || '\u00a0'} 그대로 */}
      <p className="mt-1.5 w-full truncate text-[14px] leading-tight font-bold"><Hl text={p.name} q={q} /></p>
      <p className="w-full truncate text-[11px] leading-tight font-semibold text-brand-700">{p.pos ? <Hl text={p.pos} q={q} /> : '\u00a0'}</p>
      <span className={`mt-1 inline-flex max-w-full items-center gap-1 text-[11px] font-bold ${tone}`}>
        <span className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span className="truncate">{p.busy ? '다른 공고 근무 중' : p.state === 'absent' ? (p.hint ?? '미출근') : p.state === 'working' ? '근무 중' : '종료'}</span>
      </span>
    </button>
  )
}
