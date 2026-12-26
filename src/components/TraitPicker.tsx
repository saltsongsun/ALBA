'use client'

// ✏️ 사용자 요청 2026-12-22 (새 파일): 공고 만들기 '일 특징' 칩 고르기 — 눌러서 켜고 끄기 (5개까지)
//   용어는 lib/traits 한곳에서 (힘쓰는 일 · 체력 필요 · 오래 서 있는 일 · 기술 필요 · 친절한 응대 · 아이 좋아하는 분 …)
//   '🔧 기술 필요'를 켜면 분야 한 칸이 아래로 열림 (전기·음향 등) · 고른 칩은 ✓가 톡 (0.25초 · 움직임 줄이기면 없음)
//   저장: hidden 'traits'(고른 키들) + 빈 'traits' 한 개(아무것도 안 골라도 서버가 '다 뺐다'를 알게) + 'trait_skill'
import { useState } from 'react'
import { TRAIT_MAX, TRAIT_SKILL_MAX, TRAITS, type PickedTrait, type TraitKey } from '@/lib/traits'

// ✏️ 정기 개선 2026-12-25 20:35: recent — 이 회사 지난 공고의 '일 특징' 묶음 (새 공고에서만 넘어옴 · 없으면 줄 자체가 없음) · 예전: ({ initial }: { initial: PickedTrait[] })
export default function TraitPicker({ initial, recent = [] }: { initial: PickedTrait[]; recent?: { keys: TraitKey[]; detail: string; title: string }[] }) {
  const [picked, setPicked] = useState<TraitKey[]>(() => initial.map((t) => t.key))
  const [skill, setSkill] = useState(() => initial.find((t) => t.key === 'skill')?.detail ?? '')
  // ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): '최근' 묶음을 누른 횟수 (누를 때마다 'n/5'가 0.25초 톡 · 처음 열 때는 안 움직임)
  const [applied, setApplied] = useState(0)
  const full = picked.length >= TRAIT_MAX
  const toggle = (k: TraitKey) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : p.length >= TRAIT_MAX ? p : [...p, k]))
  // ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): 묶음 한 번에 켜기 (고른 것은 그 묶음으로 바뀜 · 목록에 있는 키만 · 5개까지 · 기술 분야도 같이)
  const sameSet = (keys: TraitKey[]) => keys.length === picked.length && keys.every((k) => picked.includes(k))
  const applySet = (r: { keys: TraitKey[]; detail: string }) => {
    setPicked(TRAITS.filter((t) => r.keys.includes(t.key)).slice(0, TRAIT_MAX).map((t) => t.key))
    if (r.keys.includes('skill')) setSkill(r.detail.slice(0, TRAIT_SKILL_MAX))
    setApplied((n) => n + 1)
  }

  return (
    <div data-traits={picked.join(' ')}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-sub">일 특징</span>
        {/* ✏️ 정기 개선 2026-12-25 20:35: '최근' 묶음을 누르면 0.25초 톡 (key로 다시 그림 · 움직임 줄이기면 없음) · 예전: className={`text-xs tabular-nums …`} */}
        <span
          key={applied}
          className={`inline-block text-xs tabular-nums ${full ? 'font-semibold text-brand-700' : 'text-mute'} ${applied ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
          data-traits-count
        >
          {picked.length}/{TRAIT_MAX}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="일 특징 (5개까지)">
        {TRAITS.map((t) => {
          const on = picked.includes(t.key)
          const off = !on && full
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              disabled={off}
              title={t.hint}
              data-trait={t.key}
              onClick={() => toggle(t.key)}
              className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap ring-1 transition-[background-color,color,transform] duration-150 active:scale-[0.96] disabled:opacity-40 motion-reduce:transition-none ${
                on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-sub ring-line hover:bg-bg'
              }`}
            >
              <span aria-hidden>{t.emoji}</span>
              {t.label}
              {on && (
                <span aria-hidden className="animate-pop text-[11px] [animation-duration:250ms] motion-reduce:animate-none">
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>
      {/* ✏️ 정기 개선 2026-12-25 20:35 (새로 추가): '최근' — 이 회사 지난 공고에 고른 특징 묶음 (눌러서 한 번에 · 지금 고른 것과 같으면 ✓ · 2개까지 보이면 3개째부터 '외 n') */}
      {recent.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5" data-recent="traits">
          <span className="shrink-0 text-xs font-semibold text-mute">최근</span>
          {recent.map((r) => {
            const list = TRAITS.filter((t) => r.keys.includes(t.key))
            const on = sameSet(list.map((t) => t.key))
            return (
              <button
                key={`${r.keys.join(',')}|${r.detail}`}
                type="button"
                aria-pressed={on}
                title={r.title ? `‘${r.title}’ 공고에 고른 특징` : '지난 공고에 고른 특징'}
                data-recent-traits={list.map((t) => t.key).join(' ')}
                onClick={() => applySet(r)}
                className={`max-w-full truncate rounded-full border px-3 py-1.5 text-[13px] font-semibold transition active:scale-95 motion-reduce:transition-none ${
                  on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-sub hover:border-brand-500 hover:text-brand-700'
                }`}
              >
                {on && (
                  <>
                    <span className="inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-recent-check>
                      ✓
                    </span>{' '}
                  </>
                )}
                {list
                  .slice(0, 2)
                  .map((t) => `${t.emoji} ${t.label}`)
                  .join(' · ')}
                {list.length > 2 && <span className="font-medium text-mute"> 외 {list.length - 2}</span>}
              </button>
            )
          })}
        </div>
      )}
      {picked.includes('skill') && (
        <label className="mt-2 flex animate-slide-down items-center gap-2 [animation-duration:250ms] motion-reduce:animate-none" data-trait-skill-box>
          <span className="shrink-0 text-xs font-semibold text-sub">🔧 어떤 기술?</span>
          <input
            name="trait_skill"
            className="input py-2 text-sm"
            value={skill}
            maxLength={TRAIT_SKILL_MAX}
            placeholder="예) 전기·음향"
            onChange={(e) => setSkill(e.target.value)}
          />
        </label>
      )}
      <p className="hint mt-1.5">
        {full ? `${TRAIT_MAX}개까지 고를 수 있어요 · 바꾸려면 하나를 끄세요` : '지원자가 어떤 일인지 한눈에 보도록 공고·홈 카드에 칩으로 나와요'}
      </p>
      <input type="hidden" name="traits" value="" />
      {picked.map((k) => (
        <input key={k} type="hidden" name="traits" value={k} />
      ))}
    </div>
  )
}
