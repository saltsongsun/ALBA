'use client'

/**
 * ✏️ 정기 개선 2026-12-10 15:35 (새 파일): 공고 수정 — 저장 전에 '무엇이 바뀌어 누구에게 알림이 가는지' 미리 보기
 * · 서버(saveJob · jobChanges)가 확정자·지원자에게 보내는 항목과 같은 7가지만 비교: 날짜·시간·장소·집결·급여·복장·준비물
 * · 서버와 같은 조건일 때만 '보내요': 알리기 체크 · 모집 중/마감 · 아직 안 끝난 공고 · 확정·지원자가 있음
 * · 화면에만 보여 주는 것 (보내는 글·보내는 조건·계산은 서버 그대로)
 */
import type { Job } from '@/lib/types'
import { kstDate } from '@/lib/time'
import { changedDays } from '@/lib/dayTimes' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간이 바뀐 날 (서버와 같은 계산 · 새로 추가)
import { jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (새로 추가)

export type JobChange = { key: string; label: string; before: string; after: string }

const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d: string) => {
  const [, m, dd] = d.split('-').map(Number)
  return m && dd ? `${m}/${dd}(${WD[new Date(`${d}T12:00:00Z`).getUTCDay()]})` : d
}
const range = (s: string, e: string) => (s === e ? md(s) : `${md(s)}~${md(e)}`)
const t5 = (t: string | null | undefined) => (t ?? '').slice(0, 5)
const line = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/ {2,}/g, ' ').trim()
const money = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`
const numOf = (raw: string) => {
  const r = raw.replace(/,/g, '').trim()
  const n = Number(r)
  return r !== '' && Number.isFinite(n) ? Math.round(n) : null
}

/** 지금 입력값과 저장된 공고를 비교 (서버 jobChanges와 같은 항목 · 값이 비었거나 형식이 틀리면 그 줄은 건너뜀) */
export function changesOf(job: Job, fd: FormData | null): JobChange[] {
  if (!fd) return []
  const v = (k: string) => String(fd.get(k) ?? '').trim()
  const out: JobChange[] = []
  const push = (key: string, label: string, before: string, after: string) => before !== after && out.push({ key, label, before, after })
  const sd = v('start_date')
  const ed = v('end_date') || sd
  if (/^\d{4}-\d{2}-\d{2}$/.test(sd) && /^\d{4}-\d{2}-\d{2}$/.test(ed)) push('date', '날짜', range(job.start_date, job.end_date), range(sd, ed))
  const st = v('start_time')
  const et = v('end_time')
  if (st && et) push('time', '시간', `${t5(job.start_time)}~${t5(job.end_time)}`, `${t5(st)}~${t5(et)}`)
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 적은 시간이 바뀐 날 (서버 '날짜별 시간' 줄과 같은 날 · 2일까지 + 외 n일) — 새로 추가
  if (st && et && /^\d{4}-\d{2}-\d{2}$/.test(sd) && /^\d{4}-\d{2}-\d{2}$/.test(ed)) {
    let dt: Job['day_times'] = null
    try {
      const raw = v('day_times')
      dt = raw ? (JSON.parse(raw) as Job['day_times']) : null
    } catch {
      dt = null
    }
    const after = { start_date: sd, end_date: ed, start_time: st, end_time: et, day_times: dt }
    const diff = changedDays(job, after)
    if (diff.length) {
      const text = (j: Parameters<typeof jobDay>[0], d: string) => `${md(d)} ${t5(jobDay(j, d).start_time)}~${t5(jobDay(j, d).end_time)}`
      const more = diff.length > 2 ? ` 외 ${diff.length - 2}일` : ''
      push('daytimes', '날짜별', diff.slice(0, 2).map((d) => text(job, d)).join(', ') + more, diff.slice(0, 2).map((d) => text(after, d)).join(', ') + more)
    }
  }
  push('place', '장소', [job.location_name, job.address].filter(Boolean).join(' '), [v('location_name'), line(v('address'))].filter(Boolean).join(' '))
  push('meeting', '집결', job.meeting_point ?? '', v('meeting_point'))
  const daily = v('pay_type') === 'daily'
  const amount = numOf(v(daily ? 'daily_wage' : 'hourly_wage'))
  if (amount != null) push('pay', '급여', job.pay_type === 'daily' ? `일급 ${money(job.daily_wage)}` : `시급 ${money(job.hourly_wage)}`, `${daily ? '일급' : '시급'} ${money(amount)}`)
  push('dress', '복장', job.dress_code ?? '', v('dress_code'))
  push('supplies', '준비물', job.supplies ?? '', v('supplies'))
  return out
}

/** 알림이 실제로 가는지 (서버 조건과 같게) */
export function sendState(job: Job, fd: FormData | null, to: number): 'send' | 'off' | 'none' {
  if (!fd) return 'none'
  if (!fd.get('notify_change')) return 'off'
  const status = String(fd.get('status') ?? '')
  if (!['open', 'closed'].includes(status) || job.end_date < kstDate() || to <= 0) return 'none'
  return 'send'
}

/** 알리기 체크 아래: 바뀐 줄 (이전 → 변경) + 누구에게 가는지 */
export function ChangePreview({ changes, state, approved, applied, timeAsk }: { changes: JobChange[]; state: 'send' | 'off' | 'none'; approved: number; applied: number; timeAsk: boolean }) {
  if (!changes.length) {
    return (
      <p className="mt-2 text-xs text-mute" data-change-preview="none">
        아직 바뀐 내용이 없어요
      </p>
    )
  }
  const who = [approved ? `확정 ${approved}명` : '', applied ? `지원 ${applied}명` : ''].filter(Boolean).join(' · ')
  return (
    <div className="mt-2.5 space-y-1.5" data-change-preview={state}>
      <ul className="space-y-1 rounded-xl bg-bg px-3 py-2 text-xs">
        {changes.map((c) => (
          <li key={c.key} className="flex min-w-0 animate-[pop_0.2s_var(--ease-spring)_both] items-baseline gap-2 motion-reduce:animate-none" data-change-row={c.key}>
            <span className="w-10 shrink-0 font-semibold text-sub">{c.label}</span>
            <span className="min-w-0 truncate" title={`${c.before || '없음'} → ${c.after || '없음'}`}>
              <s className="text-mute">{c.before || '없음'}</s>
              <span className="text-mute"> → </span>
              <b className="text-ink">{c.after || '없음'}</b>
            </span>
          </li>
        ))}
      </ul>
      {state === 'send' ? (
        <p className="text-xs font-semibold text-brand-700" data-change-to>
          저장하면 {who}에게 알려요
          {timeAsk && <span className="block font-medium text-sub">확정 {approved}명에게는 바뀐 시간으로 계속할지 물어봐요</span>}
        </p>
      ) : state === 'off' ? (
        <p className="text-xs font-semibold text-amber-700" data-change-to>
          알리지 않고 저장해요 · 근무자는 공고를 열어야 알 수 있어요
        </p>
      ) : (
        <p className="text-xs text-mute" data-change-to>
          {approved + applied ? '끝났거나 임시저장인 공고라 알림은 안 가요' : '아직 확정·지원자가 없어 알림은 안 가요'}
        </p>
      )}
    </div>
  )
}

/** 저장 버튼 바로 위 한 줄 (아래 칸이 화면 밖이어도 보이게) · 누르면 미리 보기 칸으로 */
export function ChangePill({ n, state, to, targetId }: { n: number; state: 'send' | 'off' | 'none'; to: number; targetId: string }) {
  if (!n || state === 'none') return null
  const go = () => {
    const el = document.getElementById(targetId)
    if (!el) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    if (!reduce) {
      el.removeAttribute('data-filled')
      requestAnimationFrame(() => el.setAttribute('data-filled', ''))
    }
  }
  return (
    <button
      type="button"
      onClick={go}
      key={`${n}-${state}`}
      className={`mx-auto flex max-w-full animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ring-1 motion-reduce:animate-none ${
        state === 'send' ? 'bg-white text-brand-700 ring-brand-200' : 'bg-amber-50 text-amber-800 ring-amber-200'
      }`}
      data-change-pill={state}
    >
      <span className="truncate">
        {state === 'send' ? `📣 바뀐 것 ${n}개 · ${to}명에게 알려요` : `🔕 바뀐 것 ${n}개 · 알리지 않아요`}
      </span>
      <span aria-hidden className="text-mute">
        ›
      </span>
    </button>
  )
}
