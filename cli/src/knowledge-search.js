// 知识卡评分检索（ADR 0009 §5）：tags 全等 ×3 ＞ 标题子串 ×2 ＞ 正文子串 ×1；多 token 取最大分。
// 同分排序：score desc → 引用次数 desc → updated desc。
// 纯函数：不读配置、不写 references；是否记录引用由调用方决定（recall 记录，web 浏览不记录）。

import { tagsOf } from './knowledge-cards.js';

/**
 * 单 token 对一张卡的命中得分。
 * @param {{ front: Record<string, unknown>, body: string }} card
 * @param {string} token
 * @returns {number}
 */
export function tokenScore(card, token) {
  const t = token.toLowerCase();
  if (tagsOf(card.front).some((tag) => tag.toLowerCase() === t)) return 3;
  if (String(card.front.title ?? '').toLowerCase().includes(t)) return 2;
  if (String(card.body ?? '').toLowerCase().includes(t)) return 1;
  return 0;
}

/**
 * 评分检索：返回排好序的命中（不含任何 I/O）。
 * @param {Array<{ id: string, front: Record<string, unknown>, body: string }>} cards 候选卡（调用方已过滤 confirmed）
 * @param {string[]} tokens 查询分词
 * @param {Map<string, number>} [refCount] cardId → 引用次数（同分排序用；缺省视为 0）
 * @returns {Array<{ card: object, score: number }>}
 */
export function searchHits(cards, tokens, refCount = new Map()) {
  return cards
    .map((card) => ({ card, score: Math.max(0, ...tokens.map((tk) => tokenScore(card, tk))) }))
    .filter((h) => h.score > 0)
    .sort((a, b) =>
      b.score - a.score
      || (refCount.get(b.card.id) || 0) - (refCount.get(a.card.id) || 0)
      || String(b.card.front.updated ?? '').localeCompare(String(a.card.front.updated ?? '')));
}
