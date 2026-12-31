'use client'

import Link from 'next/link'
// ✏️ 정기 개선 2027-01-01 01:35: useRef 추가 (예전: import { useEffect, useState } from 'react')
import { useEffect, useRef, useState } from 'react'
import { XP_RULES, type XpState } from '@/lib/xp'
// ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수 (새로 추가)
// ✏️ 정기 개선 2027-01-01 01:35: WorkScoreTone 추가 (회사마다 보는 점수 색) — 예전: …, scoreTip, type WorkScore }
// ✏️ 정기 개선 2027-01-01 03:35: scoreAfterOnTime·toneOf 추가 (다음 근무 제시간이면 몇 점 · 그 점수 색) — 예전: …, SCORE_TEXT, scoreTip, type WorkScore, type WorkScoreTone }
import { SCORE_BADGE, SCORE_BAR, SCORE_MIN, SCORE_RULE, SCORE_TEXT, scoreAfterOnTime, scoreTip, toneOf, type WorkScore, type WorkScoreTone } from '@/lib/workScore'
import ScoreDots from '@/components/ScoreDots' // ✏️ 정기 개선 2027-01-01 02:35: 점수 생기기 전 점 3개 (새로 추가)

const SEEN = 'xp-level-seen'
const SCORE_SEEN = 'work-score-seen' // ✏️ 사용자 요청 2027-01-01: 지난번에 본 성실 점수 (이 휴대폰 · 숫자만)
// ✏️ 정기 개선 2027-01-01 03:35 (새로 추가): 점수가 생기기 전 '근무 n/3' 점을 이 휴대폰에서 본 적 있음 (표시만 · '1'만 저장) → 점수가 생긴 첫 화면에서 한 번 축하
const SCORE_WAIT = 'work-score-wait'

/**
 * 내 근무 화면의 병아리 레벨 카드 (1단계: 재미용 기록 · 급여·확정과 무관).
 * 레벨이 오른 뒤 처음 열면 병아리가 톡 튀고 '레벨 업!' (이 휴대폰에서 마지막으로 본 레벨과 비교)
 * 디자인 (사용자 요청 2026-11-07 "좀 더 디자인 깔끔하게"): 병아리는 둥근 바탕에 얼굴만(스티커 위 글씨는 잘라냄) ·
 * 레벨은 작은 배지 · 얇은 막대 · 한 줄 안내 '근무 n번 더 하면 Lv.n' · 점수 얻는 법은 아래 가는 줄로 접어 둠
 */
// ✏️ 사용자 요청 2027-01-01 "점수도 넣어서 레벨시스템 고도화": 레벨(경험치) 아래에 성실 점수 줄 (100점 만점 · 출근·정시 기록으로) ·
//   base = 지금까지 근무한 날 + 노쇼한 날 (점수가 생기기 전 'n/3'). 예전: export default function LevelCard({ s }: { s: XpState })
// ✏️ 정기 개선 2027-01-01 01:35 (여러 회사): cos = 회사마다 보는 성실 점수 (2곳 이상일 때만 · 접힌 칸 안 한 줄)
//   예전: export default function LevelCard({ s, base = 0 }: { s: XpState; base?: number }) {
export type CoScore = { name: string; full: string; score: number | null; tone: WorkScoreTone | null; n: number }
export default function LevelCard({ s, base = 0, cos = [] }: { s: XpState; base?: number; cos?: CoScore[] }) {
  const [up, setUp] = useState(false)
  // 병아리를 누르면 톡 뛰고 말풍선 한마디 (이용 기록: 병아리 그림을 여러 번 누름 — 눌러도 반응이 없었음)
  const [say, setSay] = useState<{ n: number; text: string } | null>(null)
  const lines = [
    '삐약! 👋',
    s.toNext > 0 ? `근무 ${s.shiftsToNext}번 더 하면 Lv.${s.level + 1}!` : '최고 레벨이에요 👑',
    '오늘도 화이팅!',
    '근무 끝나면 종료 꼭 눌러 줘요',
  ]
  const tap = () => setSay((p) => {
    const n = (p?.n ?? -1) + 1
    return { n, text: lines[n % lines.length] }
  })
  useEffect(() => {
    if (!say) return
    const t = setTimeout(() => setSay(null), 1800)
    return () => clearTimeout(t)
  }, [say])
  useEffect(() => {
    try {
      const prev = Number(localStorage.getItem(SEEN) ?? 0)
      if (prev > 0 && s.level > prev) {
        setUp(true)
        const t = setTimeout(() => setUp(false), 3500)
        localStorage.setItem(SEEN, String(s.level))
        return () => clearTimeout(t)
      }
      localStorage.setItem(SEEN, String(s.level))
    } catch {}
  }, [s.level])
  const pct = Math.round(Math.min(1, Math.max(0, s.progress)) * 100)
  return (
    <section className="card relative p-0" data-xp-card data-level={s.level}>
      <div className="flex items-center gap-3.5 px-4 pt-3.5 pb-3">
        {/* 둥근 바탕 안에 병아리만 (스티커 위쪽 글씨는 살짝 확대하고 위로 올려 잘라냄 · 다섯 단계 스티커 모두 확인) · 누르면 톡 뛰고 한마디 */}
        <button
          type="button"
          onClick={tap}
          aria-label="병아리 (누르면 한마디)"
          data-xp-chick
          className="relative size-14 shrink-0 rounded-full transition-transform active:scale-95"
        >
          <span
            key={say?.n ?? 'idle'}
            className={`absolute inset-0 overflow-hidden rounded-full bg-amber-50 ring-1 ring-amber-100 ${say ? 'animate-hop' : up ? 'animate-pop' : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.stage.img} alt="" className="absolute inset-0 size-full -translate-y-[15%] scale-[1.35] object-cover" />
          </span>
        </button>
        {/* 말풍선: 병아리 오른쪽 위 · 카드 위쪽 가장자리에 걸쳐 레벨 글자를 가리지 않게 (1.8초 뒤 사라짐) */}
        {say && (
          <span
            key={say.n}
            role="status"
            data-xp-say
            className="pointer-events-none absolute -top-2.5 left-[3.9rem] z-10 max-w-[calc(100%-5.5rem)] animate-pop truncate rounded-2xl rounded-bl-sm bg-ink px-2.5 py-1 text-xs font-semibold text-white shadow-md"
          >
            {say.text}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5">
            <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-700 tabular-nums" data-xp-level>
              Lv.{s.level}
            </span>
            <b className="min-w-0 truncate text-[15px]">{s.stage.name}</b>
            {/* ✏️ 사용자 요청 2027-01-01: 성실 '점수'와 헷갈리지 않게 레벨 숫자는 '경험치' (예전: {s.xp.toLocaleString('ko-KR')}점) */}
            <span className="ml-auto shrink-0 text-xs font-semibold text-mute tabular-nums" data-xp-num>경험치 {s.xp.toLocaleString('ko-KR')}</span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="다음 레벨까지">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#fbbf24,#f59e0b)] transition-[width] duration-700" style={{ width: `${Math.max(pct, 4)}%` }} />
          </div>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-sub">
            <span className="min-w-0 truncate" data-xp-next>
              {s.toNext > 0 ? (
                <>
                  근무 <b className="text-ink tabular-nums">{s.shiftsToNext}번</b> 더 하면 Lv.{s.level + 1}
                </>
              ) : (
                '최고 레벨이에요 👑'
              )}
            </span>
            {/* 놀이터(배지·퀴즈·운세) 바로 가기 — 사용자 요청 2026-11-20 '게임과 커뮤니티 기능' */}
            <Link href="/community/play" className="ml-auto shrink-0 font-semibold text-amber-700" data-xp-play>
              🏅 배지 보기 ›
            </Link>
          </p>
        </div>
      </div>
      {/* ✏️ 사용자 요청 2027-01-01: 성실 점수 줄 (새로 추가 · 점수를 못 읽었으면 없음) */}
      {s.score !== undefined && <ScoreRow sc={s.score} base={base} />}
      {/* 점수 얻는 법: 카드 아래 가는 줄로 접어 둠 */}
      <details className="border-t border-line px-4 py-2.5 text-xs" data-xp-rules>
        {/* ✏️ 사용자 요청 2027-01-01: 경험치와 성실 점수를 같이 설명 (예전: '점수 얻는 법') */}
        <summary className="tap cursor-pointer font-semibold text-mute">경험치·점수 얻는 법</summary>
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sub">
          {XP_RULES.map((r) => (
            <li key={r.key} className="flex justify-between gap-2">
              <span className="truncate">{r.label}</span>
              <b className="shrink-0 text-amber-700 tabular-nums">+{r.xp}</b>
            </li>
          ))}
        </ul>
        {/* ✏️ 사용자 요청 2027-01-01 — 새로 추가: 다음 병아리 단계 · 성실 점수 셈법 (짧게 두 줄) */}
        <div className="mt-2.5 space-y-1 border-t border-dashed border-line pt-2 text-[11px] leading-snug text-mute">
          {s.nextStage && (
            <p className="truncate" data-xp-next-stage>
              다음 병아리 · <b className="font-semibold text-sub">Lv.{s.nextStage.from} {s.nextStage.name}</b>
            </p>
          )}
          <p data-score-rule>
            <b className="font-semibold text-sub">성실 점수</b> · {SCORE_RULE} · 레벨과 따로 셈
          </p>
          {/* ✏️ 정기 개선 2027-01-01 01:35 (여러 회사) — 새로 추가: 회사마다 보는 점수 (그 회사 관리자는 그 회사 기록으로 센 점수만 봄)
              회사 이름은 짧게 · 한 회사는 한 덩어리로 줄바꿈 (점수 없는 회사는 '기록 n/3') */}
          {cos.length >= 2 && (
            <p data-score-cos title="회사 관리자는 그 회사에서 일한 기록으로 센 점수만 봐요">
              <b className="font-semibold text-sub">회사마다 보는 점수</b>
              {cos.slice(0, 4).map((c) => (
                <span key={c.full} className="whitespace-nowrap" data-score-co={c.score ?? 'none'} title={c.full}>
                  {' · '}
                  {c.name}{' '}
                  {c.score != null && c.tone ? (
                    <b className={`font-bold tabular-nums ${SCORE_TEXT[c.tone]}`}>{c.score}점</b>
                  ) : (
                    <span className="tabular-nums">
                      기록 {Math.min(c.n, SCORE_MIN)}/{SCORE_MIN}
                    </span>
                  )}
                </span>
              ))}
              {cos.length > 4 && <span className="whitespace-nowrap"> · 외 {cos.length - 4}곳</span>}
            </p>
          )}
        </div>
      </details>
      {up && (
        <p role="status" data-level-up className="absolute -top-3 right-3 animate-pop rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-white shadow-md">
          🎉 레벨 업! Lv.{s.level}
        </p>
      )}
    </section>
  )
}

// ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화) — 새로 추가: 성실 점수 줄
//   숫자는 크게 · 막대 하나 · 설명은 한 줄 (출근 n/m일 · 정시 n/m) · 95점 아래일 때만 올리는 방법 한 줄
//   지난번에 본 점수와 다르면 '▲2' 톡 (0.25초 · 움직임 줄이기 설정이면 멈춤) · 이 휴대폰에 숫자만 기억
function ScoreRow({ sc, base }: { sc: WorkScore | null; base: number }) {
  const [delta, setDelta] = useState(0)
  // ✏️ 정기 개선 2027-01-01 01:35 — 새로 추가: 점수가 바뀌었으면 지난번 점수에서 지금 점수까지 숫자·막대가 0.3초 동안 따라감 (움직임 줄이기 설정이면 바로)
  const [shown, setShown] = useState<number | null>(null)
  const [moved, setMoved] = useState(false) // 한 번 따라가기 시작하면 처음 차오름(grow)은 다시 안 함
  const rowRef = useRef<HTMLDivElement>(null) // 점수 줄이 화면에 들어올 때 따라가기 시작 (화면 밖에서 미리 끝나지 않게)
  const score = sc?.score
  // ✏️ 정기 개선 2027-01-01 03:35 — 새로 추가: 점 3개(근무 n/3)를 본 뒤 처음 점수가 생기면 '🎉 근무 3번을 채워서 성실 점수가 생겼어요' 한 번 (다음에 열면 없음)
  const [fresh, setFresh] = useState(false)
  useEffect(() => {
    try {
      if (score == null) {
        if (base > 0) localStorage.setItem(SCORE_WAIT, '1')
      } else if (localStorage.getItem(SCORE_WAIT)) {
        localStorage.removeItem(SCORE_WAIT)
        setFresh(true)
      }
    } catch {}
  }, [score, base])
  useEffect(() => {
    if (score == null) return
    let raf = 0
    let io: IntersectionObserver | null = null
    try {
      const prev = localStorage.getItem(SCORE_SEEN)
      const n = prev == null ? NaN : Number(prev)
      if (Number.isFinite(n) && n !== score) {
        setDelta(score - n)
        // ✏️ 정기 개선 2027-01-01 01:35: 숫자 올라가는 효과 (예전: ▲▼만)
        if (n >= 0 && n <= 100 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const run = () => {
            const t0 = performance.now()
            const step = (t: number) => {
              const k = Math.min(1, (t - t0) / 300)
              const e = 1 - (1 - k) ** 3
              setShown(k >= 1 ? null : Math.round(n + (score - n) * e))
              if (k < 1) raf = requestAnimationFrame(step)
            }
            raf = requestAnimationFrame(step)
          }
          setShown(n)
          setMoved(true)
          const el = rowRef.current
          if (el && 'IntersectionObserver' in window) {
            io = new IntersectionObserver(
              (es) => {
                if (!es.some((x) => x.isIntersecting)) return
                io?.disconnect()
                io = null
                run()
              },
              { threshold: 0.6 },
            )
            io.observe(el)
          } else run()
        }
      }
      localStorage.setItem(SCORE_SEEN, String(score))
    } catch {}
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [score])
  if (!sc)
    return (
      <p className="flex items-center gap-1.5 border-t border-line px-4 py-2.5 text-xs text-mute" data-work-score="none">
        <b className="shrink-0 font-semibold text-sub">성실 점수</b>
        <span className="min-w-0 truncate">근무 {SCORE_MIN}번 하면 생겨요</span>
        {/* ✏️ 정기 개선 2027-01-01 02:35: 'n/3' 앞에 점 3개 (채운 점 = 기록된 날 · 하나씩 톡) — 예전: 'n/3' 글자만 (글자는 그대로) */}
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          <ScoreDots n={base} />
          <span className="tabular-nums" data-work-score-base>
            {Math.min(base, SCORE_MIN)}/{SCORE_MIN}
          </span>
        </span>
      </p>
    )
  const tip = scoreTip(sc)
  const total = sc.worked + sc.noShow
  // ✏️ 정기 개선 2027-01-01 03:35 (새로 추가): 다음 근무를 제시간에 하면 몇 점 (100점이거나 안 오르면 없음) · 막대에 연한 칸으로도 보임
  const next = scoreAfterOnTime(sc)
  return (
    // ✏️ 정기 개선 2027-01-01 01:35: ref 추가 (화면에 들어올 때 숫자 따라가기) — 예전: ref 없음
    <div ref={rowRef} className="border-t border-line px-4 py-2.5" data-work-score={sc.score} data-tone={sc.tone}>
      <p className="flex items-center gap-2 text-xs">
        <span className="shrink-0 font-semibold text-mute">성실 점수</span>
        <b className={`shrink-0 text-lg font-extrabold leading-none tabular-nums ${SCORE_TEXT[sc.tone]}`} data-work-score-num>
          {/* ✏️ 정기 개선 2027-01-01 01:35: 따라가는 동안은 그 숫자 (예전: {sc.score}) */}
          {shown ?? sc.score}
          <span className="ml-px text-[11px] font-bold">점</span>
        </b>
        {delta !== 0 && (
          <span
            className={`shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] text-[11px] font-bold tabular-nums ${delta > 0 ? 'text-emerald-600' : 'text-rose-500'}`}
            data-work-score-delta
            title="지난번에 본 점수와 비교"
          >
            {delta > 0 ? '▲' : '▼'}
            {Math.abs(delta)}
          </span>
        )}
        {/* 100점 막대 (0.25초 동안 차오름 · 움직임 줄이기 설정이면 바로) */}
        {/* ✏️ 정기 개선 2027-01-01 03:35: relative 추가 (다음 근무 몫 연한 칸을 겹쳐 그림) — 예전: className="h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-bg" */}
        <span className="relative h-1.5 min-w-8 flex-1 overflow-hidden rounded-full bg-bg" role="meter" aria-valuenow={sc.score} aria-valuemin={0} aria-valuemax={100} aria-label="성실 점수">
          {/* ✏️ 정기 개선 2027-01-01 01:35: 따라가는 동안은 지난 점수 자리에서 지금 자리로 (처음 차오름 대신) — 예전: 늘 animate-[grow…] · width = 지금 점수 */}
          <span
            className={`block h-full origin-left rounded-full ${moved ? '' : 'animate-[grow_0.25s_ease-out_both]'} ${SCORE_BAR[sc.tone]}`}
            style={{ width: `${Math.max(shown ?? sc.score, 3)}%` }}
            data-work-score-bar
          />
          {/* ✏️ 정기 개선 2027-01-01 03:35 — 새로 추가: 다음 근무를 제시간에 하면 오를 몫 (같은 색 연하게 · 숫자가 따라가는 동안은 숨김 · 0.25초 늦게 차오름 · 움직임 줄이기면 바로) */}
          {next != null && shown == null && (
            <span
              aria-hidden
              className={`absolute inset-y-0 origin-left rounded-r-full opacity-35 animate-[grow_0.25s_ease-out_0.25s_both] motion-reduce:animate-none ${SCORE_BAR[sc.tone]}`}
              style={{ left: `${Math.max(sc.score, 3)}%`, width: `${next - Math.max(sc.score, 3)}%` }}
              data-work-score-ghost={next}
            />
          )}
        </span>
        <span className={`badge shrink-0 ${SCORE_BADGE[sc.tone]}`} data-work-score-grade>
          {sc.grade}
        </span>
      </p>
      <p className="mt-1 truncate text-[11px] text-mute tabular-nums" data-work-score-detail>
        확정 {total}일 중 {sc.worked}일 출근 · 정시 {sc.onTime}번{sc.dismissed ? ` · 귀가 조치 ${sc.dismissed}번` : ''}
      </p>
      {tip && (
        <p className="mt-0.5 truncate text-[11px] font-semibold text-amber-700" data-work-score-tip>
          💡 {tip}
        </p>
      )}
      {/* ✏️ 정기 개선 2027-01-01 03:35 — 새로 추가: 점수가 처음 생긴 화면 한 번만 축하 (0.25초 톡 · 움직임 줄이기면 바로) — 이때는 아래 '다음 근무' 줄은 쉼 */}
      {fresh ? (
        <p className="mt-0.5 truncate text-[11px] font-bold text-emerald-700 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-work-score-new>
          🎉 근무 {SCORE_MIN}번을 채워서 성실 점수가 생겼어요
        </p>
      ) : (
        next != null && (
          /* ✏️ 정기 개선 2027-01-01 03:35 — 새로 추가: '다음 근무 제시간에 출근하면 76점 +3' (한 줄 · 막대의 연한 칸과 같은 뜻) */
          <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[11px] text-mute tabular-nums" data-work-score-next={next}>
            <span className="min-w-0 truncate">⏱ 다음 근무 제시간에 출근하면</span>{' '}
            <b className={`shrink-0 font-bold ${SCORE_TEXT[toneOf(next)]}`}>{next}점</b>{' '}
            <span className="shrink-0 font-bold text-emerald-600 animate-[pop_0.25s_var(--ease-spring)_0.25s_both] motion-reduce:animate-none" data-work-score-gain>
              +{next - sc.score}
            </span>
          </p>
        )
      )}
    </div>
  )
}
