'use client'
// ✏️ 정기 개선 2026-12-30 15:35 — 새 파일: 근무자 '관심 공고 ♥' (이 휴대폰에만 저장 · 서버·DB·로그인과 상관없음)
//   · SaveJobButton: 공고 화면 제목 오른쪽 ♡ → 누르면 ♥ (0.25초 톡 + '담았어요 · 홈에서 모아 봐요' 말풍선 0.2초 (아래 링크 누름을 막지 않음) · 움직임 줄이기 설정이면 안 움직임)
//   · SavedJobsFilter: 홈 공고 목록 위 '♥ 관심 공고 n' 칩 → 누르면 담은 공고 카드만 (화면에 이미 있는 카드만 거름 · 서버에서 새로 읽지 않음)
//     + 담은 카드 오른쪽 위 작은 ♥ 표 + 지금 목록에 없는 관심 공고(마감·거르기·더 보기 아래) 바로가기 · 빼기
//   저장하는 것: 공고 id · 제목 · 시작/끝 날짜 · 회사 id (모두 공개된 공고 정보 · 개인 정보 없음) · 최대 30개 · 끝난 공고는 저절로 빠짐
// ✏️ 정기 개선 2026-12-30 16:35 (덧붙임): 지금 목록에 없는 관심 공고의 소식 — 줄마다 '모집 중 · 모집 마감 · 끝난 행사 · 취소됨 · 볼 수 없음' 칩 (0.2초 톡)
//   + 칩을 안 눌렀을 때도 '· 마감 n개' 알림 + '마감·취소된 n개 빼기' + ✕·빼기 뒤 5초 '되돌리기' (줄이 0.2초 흐려지며 빠짐 · 움직임 줄이기면 바로)
//   소식은 공고 화면에 공개된 상태·제목·날짜만 읽음(savedJobsInfo) · 10분 동안 이 탭에 기억 · 못 읽으면 칩 없이 예전 그대로
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { savedJobsInfo, type SavedJobInfo } from '@/app/actions/savedJobs' // ✏️ 정기 개선 2026-12-30 16:35 (새로 추가)

type Saved = { id: string; t: string; d: string; e: string; c?: string; at: number }

const KEY = 'hw-saved-jobs'
const EVT = 'hw-saved-jobs'
const MAX = 30
const ONLY = 'hw-saved-only:'
// ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 관심 공고 소식 기억 칸(이 탭만 · 10분) · 되돌리기 5초
const INFO = 'hw-saved-info'
const INFO_MS = 10 * 60_000
const UNDO_MS = 5000

/** 관심 공고 소식 칩 (글 · 색) */
const NEWS: Record<SavedJobInfo['s'], { label: string; cls: string; gone: boolean }> = {
  open: { label: '모집 중', cls: 'bg-emerald-50 text-emerald-700', gone: false },
  closed: { label: '모집 마감', cls: 'bg-bg text-sub', gone: true },
  done: { label: '끝난 행사', cls: 'bg-bg text-mute', gone: true },
  cancelled: { label: '취소됨', cls: 'bg-rose-50 text-rose-600', gone: true },
  ended: { label: '끝남', cls: 'bg-bg text-mute', gone: true },
  gone: { label: '볼 수 없음', cls: 'bg-bg text-mute', gone: true },
}

type InfoCache = Record<string, SavedJobInfo & { at: number }>
function readInfo(): InfoCache {
  try {
    const v = JSON.parse(sessionStorage.getItem(INFO) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

/** 오늘 날짜 (한국 시간 · YYYY-MM-DD) */
function today() {
  return new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
}

function readAll(): Saved[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is Saved => !!x && typeof x.id === 'string' && typeof x.t === 'string') : []
  } catch {
    return []
  }
}

/** 끝난 공고는 빼고 저장 (가장 최근에 담은 것부터 30개) */
function writeAll(list: Saved[]) {
  const t = today()
  const keep = list.filter((x) => !x.e || x.e >= t).slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(keep))
  } catch {
    /* 저장 못 하는 브라우저(사생활 보호 창 등)는 그냥 지나감 */
  }
  window.dispatchEvent(new Event(EVT))
}

/** 담은 공고 목록 (끝난 공고 제외) · 화면을 그리기 전에는 null · 다른 화면·탭에서 바꿔도 따라감 */
function useSaved(): Saved[] | null {
  const [list, setList] = useState<Saved[] | null>(null)
  useEffect(() => {
    const load = () => {
      const t = today()
      setList(readAll().filter((x) => !x.e || x.e >= t))
    }
    load()
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) load()
    }
    window.addEventListener(EVT, load)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(EVT, load)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  return list
}

function HeartIcon({ on, className = '' }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className={className} fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M12 20.3s-7.6-4.6-9.2-9.3C1.7 7.6 3.9 4.5 7.2 4.5c2 0 3.5 1.1 4.8 2.8 1.3-1.7 2.8-2.8 4.8-2.8 3.3 0 5.5 3.1 4.4 6.5-1.6 4.7-9.2 9.3-9.2 9.3z" />
    </svg>
  )
}

/** 공고 화면 제목 오른쪽 ♡ 버튼 */
export function SaveJobButton({ id, title, start, end, companyId }: { id: string; title: string; start: string; end: string; companyId: string }) {
  const list = useSaved()
  const on = !!list?.some((x) => x.id === id)
  const [pop, setPop] = useState(0)
  const [toast, setToast] = useState<'add' | 'del' | null>(null)
  const timer = useRef<number | undefined>(undefined)

  // 담아 둔 공고를 다시 열면 제목·날짜를 새로 맞춰 둠 (담당자가 고쳤을 때 홈 바로가기 글이 옛것으로 남지 않게)
  useEffect(() => {
    const cur = list?.find((x) => x.id === id)
    if (cur && (cur.t !== title || cur.d !== start || cur.e !== end || cur.c !== companyId)) {
      writeAll(readAll().map((x) => (x.id === id ? { ...x, t: title, d: start, e: end, c: companyId } : x)))
    }
  }, [list, id, title, start, end, companyId])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const toggle = () => {
    const all = readAll()
    if (all.some((x) => x.id === id)) {
      writeAll(all.filter((x) => x.id !== id))
      setToast('del')
    } else {
      writeAll([{ id, t: title, d: start, e: end, c: companyId, at: Date.now() }, ...all])
      setPop((n) => n + 1)
      setToast('add')
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2400)
  }

  return (
    <span className="relative -mt-0.5 shrink-0" data-save-job-wrap>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={on ? '관심 공고에서 빼기' : '관심 공고에 담기'}
        title={on ? '관심 공고에서 빼기' : '관심 공고에 담기 · 홈에서 모아 봐요'}
        className={`tap grid size-10 place-items-center rounded-full ring-1 transition-colors duration-200 active:scale-90 motion-reduce:transition-none ${
          on ? 'bg-rose-50 text-rose-500 ring-rose-200' : 'bg-white text-mute ring-line'
        }`}
        data-save-job={on ? 'on' : 'off'}
      >
        <HeartIcon key={pop} on={on} className={pop ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''} />
      </button>
      <span role="status" className="contents">
        {toast && (
          <span
            key={`${toast}${pop}`}
            className="pointer-events-none absolute top-full right-0 z-10 mt-1.5 animate-[rise_0.2s_ease-out_both] rounded-full bg-ink px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white shadow-lift motion-reduce:animate-none"
            data-save-toast={toast}
          >
            {toast === 'add' ? '♥ 담았어요 · 홈에서 모아 봐요' : '관심 공고에서 뺐어요'}
          </span>
        )}
      </span>
    </span>
  )
}

/** 카드 묶음 안의 카드 → 공고 id (카드가 링크이거나 안에 공고 링크가 있음) */
function idOf(el: Element): string | null {
  const href = el.getAttribute('href') ?? el.querySelector('a[href^="/jobs/"]')?.getAttribute('href') ?? ''
  const m = /^\/jobs\/([0-9a-f-]{36})(?:[/?#]|$)/i.exec(href)
  return m ? m[1] : null
}

function md(d: string) {
  const [, m, day] = d.split('-')
  return m && day ? `${Number(m)}/${Number(day)}` : ''
}

/** 홈 공고 목록 위 '♥ 관심 공고 n' 칩 (담은 공고가 있을 때만) */
export function SavedJobsFilter({ sig, co }: { sig: string; co?: string | null }) {
  const list = useSaved()
  const box = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLElement | null>(null)
  const [on, setOn] = useState(false)
  const [rendered, setRendered] = useState<string[] | null>(null)
  const [hit, setHit] = useState(0)
  // ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 관심 공고 소식 · 빼기 되돌리기
  const [info, setInfo] = useState<Record<string, SavedJobInfo>>({})
  const [undo, setUndo] = useState<{ items: { x: Saved; i: number }[]; key: number } | null>(null)
  const [leaving, setLeaving] = useState<string[]>([])
  const pending = useRef<string[]>([])
  const undoTimer = useRef<number | undefined>(undefined)
  const leaveTimer = useRef<number | undefined>(undefined)

  // '관심만 보기'는 이 화면 주소마다 기억 (공고를 눌렀다가 '뒤로' 와도 그대로)
  const memKey = () => ONLY + location.pathname + location.search
  useEffect(() => {
    try {
      if (sessionStorage.getItem(memKey()) === '1') setOn(true)
    } catch {
      /* 무시 */
    }
  }, [])
  const set = (v: boolean) => {
    setOn(v)
    try {
      if (v) sessionStorage.setItem(memKey(), '1')
      else sessionStorage.removeItem(memKey())
    } catch {
      /* 무시 */
    }
  }

  // 회사 공고 모음(?co=)에서는 그 회사 공고만 셈 (회사를 모르는 저장은 셈에 넣음)
  const mine = !list ? [] : co ? list.filter((x) => !x.c || x.c === co) : list
  const active = on && mine.length > 0
  const ids = mine.map((x) => x.id).join(',')
  useEffect(() => {
    const root = box.current?.parentElement
    if (!root || list === null) return
    rootRef.current = root
    const saved = new Set(ids ? ids.split(',') : [])
    const cards = [...root.querySelectorAll<HTMLElement>('[data-job-list] > *')]
    const seen: string[] = []
    let n = 0
    for (const el of cards) {
      const id = idOf(el)
      if (id) seen.push(id)
      const s = !!id && saved.has(id)
      if (s) n++
      el.toggleAttribute('data-saved', s)
      el.toggleAttribute('data-saved-hide', active && !s)
    }
    // '오늘 근무가 끝난 공고' 묶음은 관심 카드가 없으면 제목까지 숨김
    root.querySelectorAll<HTMLElement>('[data-done-today]').forEach((sec) => {
      const any = [...sec.querySelectorAll<HTMLElement>('[data-job-list] > *')].some((el) => el.hasAttribute('data-saved'))
      sec.toggleAttribute('data-saved-hide', active && !any)
    })
    setRendered(seen)
    setHit(n)
  }, [ids, active, sig, list])

  // 화면을 떠날 때 표·숨김을 되돌림
  useEffect(
    () => () => {
      rootRef.current?.querySelectorAll('[data-saved], [data-saved-hide]').forEach((el) => {
        el.removeAttribute('data-saved')
        el.removeAttribute('data-saved-hide')
      })
    },
    [],
  )

  // ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 지금 목록에 없는 관심 공고의 소식 읽기 — 공개된 상태·제목·날짜만 · 10분 동안 이 탭에 기억 · 못 읽으면 칩 없이 예전 그대로
  const missKey = rendered ? mine.filter((x) => !rendered.includes(x.id)).map((x) => x.id).sort().join(',') : ''
  useEffect(() => {
    if (!missKey) return
    const ids = missKey.split(',')
    const cache = readInfo()
    const fresh: Record<string, SavedJobInfo> = {}
    for (const id of ids) {
      const c = cache[id]
      if (c && Date.now() - c.at < INFO_MS) fresh[id] = c
    }
    setInfo(fresh)
    const need = ids.filter((id) => !fresh[id])
    if (need.length === 0) return
    let dead = false
    savedJobsInfo(need)
      .then((rows) => {
        if (dead || !rows) return
        const next = readInfo()
        for (const r of rows) next[r.id] = { ...r, at: Date.now() }
        try {
          sessionStorage.setItem(INFO, JSON.stringify(next))
        } catch {
          /* 무시 */
        }
        setInfo((prev) => ({ ...prev, ...Object.fromEntries(rows.map((r) => [r.id, r])) }))
        // 담당자가 제목·날짜를 고쳤으면 홈 바로가기 글도 새로 (날짜가 지난 공고는 writeAll이 저절로 뺌)
        let changed = false
        const upd = readAll().map((x) => {
          const r = rows.find((y) => y.id === x.id)
          if (!r?.t || (r.t === x.t && r.d === x.d && r.e === x.e)) return x
          changed = true
          return { ...x, t: r.t, d: r.d ?? x.d, e: r.e ?? x.e }
        })
        if (changed) writeAll(upd)
      })
      .catch(() => {
        /* 못 읽으면 칩 없이 예전 그대로 */
      })
    return () => {
      dead = true
    }
  }, [missKey])
  useEffect(
    () => () => {
      window.clearTimeout(undoTimer.current)
      window.clearTimeout(leaveTimer.current)
    },
    [],
  )

  // 담은 공고가 없으면 자리만 (숨김 · 카드 표를 지우려고 상자는 남겨 둠)
  // ✏️ 정기 개선 2026-12-30 16:35: 방금 뺀 것을 되돌릴 수 있는 5초 동안은 되돌리기 줄만 보여 줌 (예전: if (mine.length === 0) return …)
  if (mine.length === 0 && !undo) return <div ref={box} hidden data-saved-filter="none" />
  const inList = new Set(rendered ?? [])
  const missing = rendered ? mine.filter((x) => !inList.has(x.id)) : []
  // ✏️ 정기 개선 2026-12-30 16:35: 빼기 → 줄이 0.2초 흐려지며 빠지고 5초 '되돌리기' (움직임 줄이기면 바로) — 예전: const remove = (id) => writeAll(readAll().filter((x) => x.id !== id))
  const removeMany = (ids: string[]) => {
    if (ids.length === 0) return
    pending.current = [...new Set([...pending.current, ...ids])]
    const go = () => {
      const drop = pending.current
      pending.current = []
      const all = readAll()
      const items = all.map((x, i) => ({ x, i })).filter((o) => drop.includes(o.x.id))
      writeAll(all.filter((x) => !drop.includes(x.id)))
      setLeaving([])
      if (items.length > 0) {
        setUndo({ items, key: Date.now() })
        window.clearTimeout(undoTimer.current)
        undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS)
      }
    }
    window.clearTimeout(leaveTimer.current)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) go()
    else {
      setLeaving(pending.current)
      leaveTimer.current = window.setTimeout(go, 200)
    }
  }
  const remove = (id: string) => removeMany([id])
  const restore = () => {
    if (!undo) return
    const all = readAll().filter((x) => !undo.items.some((o) => o.x.id === x.id))
    for (const o of [...undo.items].sort((a, b) => a.i - b.i)) all.splice(Math.min(o.i, all.length), 0, o.x)
    writeAll(all)
    window.clearTimeout(undoTimer.current)
    setUndo(null)
  }
  // 마감·취소·끝남·볼 수 없음 (지금 목록에 없는 것만 · 소식을 읽은 것만)
  const goneIds = missing.filter((x) => info[x.id] && NEWS[info[x.id].s].gone).map((x) => x.id)
  const goneWord = [
    goneIds.some((id) => info[id].s !== 'cancelled') && '마감',
    goneIds.some((id) => info[id].s === 'cancelled') && '취소',
  ]
    .filter(Boolean)
    .join('·')

  return (
    <div ref={box} className="-mt-1 mb-3" data-saved-filter>
      {/* ✏️ 정기 개선 2026-12-30 16:35: 담은 공고가 다 빠졌어도 되돌리기 줄은 남기려고 칩 줄만 조건으로 감쌈 (칩 줄 내용은 그대로) */}
      {mine.length > 0 && (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button
          type="button"
          onClick={() => set(!on)}
          aria-pressed={on}
          className={`tap inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap ring-1 transition duration-200 select-none active:scale-95 motion-reduce:transition-none ${
            on ? 'bg-rose-500 text-white ring-rose-500' : 'bg-white text-rose-600 ring-rose-200'
          }`}
          data-saved-chip={on ? 'on' : 'off'}
        >
          <HeartIcon on className="size-4" />
          관심 공고
          <b key={mine.length} className="animate-pop tabular-nums [animation-duration:250ms] motion-reduce:animate-none" data-saved-count>
            {mine.length}
          </b>
        </button>
        {on ? (
          <span key="on" className="animate-[pt-fade_0.2s_ease-out_both] text-xs text-sub motion-reduce:animate-none" data-saved-note>
            관심 공고 <b className="tabular-nums">{hit}</b>개만 보여요 ·{' '}
            <button type="button" onClick={() => set(false)} className="tap font-semibold text-brand-600">
              전체 보기
            </button>
          </span>
        ) : (
          <span key="off" className="text-xs text-mute" data-saved-hint>
            눌러서 모아 보기
            {/* ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 칩을 안 눌러도 마감·취소 소식 한 마디 (0.25초 톡) */}
            {goneIds.length > 0 && (
              <>
                {' · '}
                <b key={goneIds.length} className="inline-block animate-pop font-semibold text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" data-saved-gone>
                  {goneWord} {goneIds.length}개
                </b>
              </>
            )}
          </span>
        )}
      </div>
      )}
      {on && mine.length > 0 && missing.length > 0 && (
        <div className="mt-2 animate-[slide-down_0.2s_ease-out_both] rounded-2xl bg-white px-3.5 py-2 ring-1 ring-line motion-reduce:animate-none" data-saved-missing>
          <p className="pt-0.5 text-xs font-semibold text-sub">
            지금 목록에 없는 관심 공고 <b className="tabular-nums">{missing.length}</b>개
            <span className="font-normal text-mute"> · 마감·거르기·더 보기 아래</span>
          </p>
          <ul className="divide-y divide-line">
            {missing.slice(0, 3).map((x) => (
              // ✏️ 정기 개선 2026-12-30 16:35: 빼는 줄은 0.2초 흐려지며 옆으로 (예전: <li className="flex items-center gap-1">)
              <li
                key={x.id}
                className={`flex items-center gap-1 transition duration-200 motion-reduce:transition-none ${leaving.includes(x.id) ? '-translate-x-2 opacity-0' : ''}`}
                data-saved-leaving={leaving.includes(x.id) ? '' : undefined}
              >
                <Link href={`/jobs/${x.id}`} className="tap flex min-w-0 flex-1 items-center gap-2 py-2 text-sm" data-saved-go>
                  <span className="shrink-0 text-xs text-mute tabular-nums">{md(x.d)}</span>
                  <span className="min-w-0 truncate font-semibold">{x.t}</span>
                  {/* ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 소식 칩 — 모집 중 · 모집 마감 · 끝난 행사 · 취소됨 · 볼 수 없음 (0.2초 톡) */}
                  {info[x.id] && (
                    <span
                      key={info[x.id].s}
                      className={`ml-auto shrink-0 animate-pop rounded-full px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap [animation-duration:200ms] motion-reduce:animate-none ${NEWS[info[x.id].s].cls}`}
                      data-saved-news={info[x.id].s}
                    >
                      {NEWS[info[x.id].s].label}
                    </span>
                  )}
                  {/* ✏️ 정기 개선 2026-12-30 16:35: 소식 칩이 있으면 칩이 오른쪽으로 밀어 줌 (예전: className="ml-auto shrink-0 text-brand-600") */}
                  <span aria-hidden className={`${info[x.id] ? '' : 'ml-auto '}shrink-0 text-brand-600`}>
                    ›
                  </span>
                </Link>
                <button type="button" onClick={() => remove(x.id)} aria-label={`${x.t} 관심 공고에서 빼기`} className="tap -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-mute" data-saved-del>
                  ✕
                </button>
              </li>
            ))}
          </ul>
          {missing.length > 3 && <p className="pb-1 text-xs text-mute">외 {missing.length - 3}개</p>}
          {/* ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 마감·취소된 관심 공고 한 번에 빼기 (5초 안에 되돌리기) */}
          {goneIds.length > 0 && (
            <div className="border-t border-line pt-1.5 pb-1">
              <button
                type="button"
                onClick={() => removeMany(goneIds)}
                className="tap -ml-1 rounded-full px-1 py-1 text-xs font-semibold text-sub transition active:scale-95 motion-reduce:transition-none"
                data-saved-clean
              >
                {goneWord}된 {goneIds.length}개 빼기
              </button>
            </div>
          )}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-30 16:35 (새로 추가): 방금 뺀 관심 공고 5초 되돌리기 (줄어드는 막대 · 움직임 줄이기면 막대 없음) — 경력·불러온 내용 '되돌리기'와 같은 모양 */}
      {undo && (
        <div
          key={undo.key}
          role="status"
          className="relative mt-2 animate-pop overflow-hidden rounded-xl bg-ink py-2 pr-2 pl-3.5 text-sm text-white [animation-duration:200ms] motion-reduce:animate-none"
          data-saved-undo
        >
          <div className="flex items-center justify-between gap-2">
            {undo.items.length === 1 ? (
              <span className="flex min-w-0">
                <span className="truncate">‘{undo.items[0].x.t}</span>
                <span className="shrink-0">’ 뺐어요</span>
              </span>
            ) : (
              <span className="min-w-0 truncate">관심 공고 {undo.items.length}개를 뺐어요</span>
            )}
            <button type="button" onClick={restore} className="tap shrink-0 rounded-full px-2.5 py-1 font-bold text-amber-300 transition active:scale-95 motion-reduce:transition-none" data-saved-restore>
              되돌리기
            </button>
          </div>
          <span aria-hidden className="flash-timer absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/40 motion-reduce:hidden" style={{ animationDuration: `${UNDO_MS}ms` }} />
        </div>
      )}
    </div>
  )
}
