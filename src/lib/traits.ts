// ✏️ 사용자 요청 2026-12-22 (새 파일): 공고 '일 특징' — 지원자가 어떤 일인지 한눈에 알도록 짧은 칩으로
//   용어는 여기 한곳에서만 정함 (관리자 공고 만들기 · 공고 화면 · 홈 공고 카드 · 단톡방 모집 문구가 모두 같은 말을 씀)
//   DB 칸을 새로 만들지 않고 공고의 '추가 조건'(jobs.conditions) 안에 '일 특징' 한 줄로 담음
//   → 예전 공고·다른 화면은 그대로 · 값은 사람이 읽을 수 있는 글('💪 힘쓰는 일 · 🔧 기술 필요(음향)')이라 모집 문구에도 그대로 나옴
import type { JobCondition } from './types'

export const TRAIT_LABEL = '일 특징'
/** 한 공고에 고를 수 있는 특징 수 (많으면 오히려 안 읽혀서 · 저장 글자 수 100자 안에 들게) */
export const TRAIT_MAX = 5
/** '🔧 기술 필요' 뒤에 붙이는 분야 (예: 전기·음향) 글자 수 */
export const TRAIT_SKILL_MAX = 12

export type TraitKey = 'power' | 'stamina' | 'stand' | 'skill' | 'kind' | 'kids' | 'outdoor' | 'drive' | 'lang' | 'easy'

/** label: 칩에 보이는 짧은 말 · hint: 지원자에게 보이는 한 줄 설명 */
export const TRAITS: { key: TraitKey; emoji: string; label: string; hint: string }[] = [
  { key: 'power', emoji: '💪', label: '힘쓰는 일', hint: '무거운 짐을 나르고 옮겨요' },
  { key: 'stamina', emoji: '🏃', label: '체력 필요', hint: '많이 걷고 계속 움직여요' },
  { key: 'stand', emoji: '⏳', label: '오래 서 있는 일', hint: '오래 버티는 지구력이 필요해요' },
  { key: 'skill', emoji: '🔧', label: '기술 필요', hint: '전기·음향 같은 기술이 있으면 좋아요' },
  { key: 'kind', emoji: '😊', label: '친절한 응대', hint: '손님을 맞고 웃으며 안내해요' },
  { key: 'kids', emoji: '🧒', label: '아이 좋아하는 분', hint: '아이들과 함께하는 일이에요' },
  { key: 'outdoor', emoji: '☀️', label: '야외 근무', hint: '밖에서 일해요 · 날씨에 맞춰 옷을 챙겨요' },
  { key: 'drive', emoji: '🚗', label: '운전', hint: '운전면허가 있어야 해요' },
  { key: 'lang', emoji: '🌏', label: '외국어', hint: '외국인 손님을 맞아요' },
  { key: 'easy', emoji: '🙂', label: '처음도 OK', hint: '처음 해도 할 수 있어요' },
]

export type PickedTrait = { key: TraitKey; emoji: string; label: string; hint: string; detail?: string }

const clean = (s: string) => s.replace(/[()]/g, '').replace(/\s+/g, ' ').trim().slice(0, TRAIT_SKILL_MAX)

/** 고른 특징 → 저장할 글 ('💪 힘쓰는 일 · 🔧 기술 필요(음향)') · 모르는 키는 버림 · 순서는 목록 순서 · 없으면 '' */
export function traitValue(keys: string[], skillDetail = ''): string {
  const set = new Set(keys)
  const d = clean(skillDetail)
  return TRAITS.filter((t) => set.has(t.key))
    .slice(0, TRAIT_MAX)
    .map((t) => `${t.emoji} ${t.label}${t.key === 'skill' && d ? `(${d})` : ''}`)
    .join(' · ')
}

/** 저장된 글 → 고른 특징 (글자만 같으면 됨 · 이모지가 없어도 읽음) */
export function parseTraits(value: string | null | undefined): PickedTrait[] {
  const v = value ?? ''
  if (!v.trim()) return []
  const out: PickedTrait[] = []
  const base = v.replace(/\([^)]*\)/g, '') // 괄호 안 분야 글('운전' 등)이 다른 특징으로 잘못 읽히지 않게
  for (const t of TRAITS) {
    if (!base.includes(t.label)) continue
    const m = t.key === 'skill' ? v.match(/기술 필요\(([^)]*)\)/) : null
    out.push({ ...t, ...(m?.[1]?.trim() ? { detail: m[1].trim() } : {}) })
  }
  return out.slice(0, TRAIT_MAX)
}

/** 공고의 추가 조건을 '일 특징'과 나머지로 나눔 (공고 화면·조건 편집에서 같은 줄을 두 번 보이지 않게) */
export function splitTraits(conditions: JobCondition[] | null | undefined): { traits: PickedTrait[]; rest: JobCondition[] } {
  const all = Array.isArray(conditions) ? conditions : []
  const row = all.find((c) => c?.label === TRAIT_LABEL)
  return { traits: parseTraits(row?.value), rest: all.filter((c) => c?.label !== TRAIT_LABEL) }
}

/** 칩 한 개 글자: '🔧 기술 필요 · 음향' */
export const traitText = (t: PickedTrait) => `${t.emoji} ${t.label}${t.detail ? ` · ${t.detail}` : ''}`

// ✏️ 정기 개선 2026-12-25 16:35 (새로 추가): 홈 공고 목록 '일 특징'으로 거르기 (?trait=easy)
/** 주소창 값이 목록에 있는 특징 키인지 (꾸민 값·여러 개는 무시) */
export const isTraitKey = (v: unknown): v is TraitKey => typeof v === 'string' && TRAITS.some((t) => t.key === v)
/** 공고에 고른 '일 특징' 키 모음 (홈 거르기·칩 수 세기 · 공고 화면과 같은 읽기) */
export const traitKeysOf = (conditions: JobCondition[] | null | undefined): Set<TraitKey> => new Set(splitTraits(conditions).traits.map((t) => t.key))
