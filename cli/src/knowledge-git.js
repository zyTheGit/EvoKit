// 知识库独立 git 提交（ADR 0009 §7）：不配 remote，只做本地版本化。
// 非仓库 / add 失败 / 身份缺失 / 其他失败一律仅警告跳过，不抛错——卡片已安全入库。

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { KNOWLEDGE_DIR } from './paths.js';

/**
 * 提交知识库全部改动（`git add -A` + `commit`）。
 * @param {string} message 提交信息（如 `learn: <title>` / `gc: archive 2 cards`）
 * @returns {{ committed: boolean, reason: 'not-repo' | 'add-failed' | 'no-identity' | 'commit-failed' | null, detail?: string }}
 */
export function commitKnowledge(message) {
  if (!existsSync(join(KNOWLEDGE_DIR, '.git'))) return { committed: false, reason: 'not-repo' };
  const add = spawnSync('git', ['-C', KNOWLEDGE_DIR, 'add', '-A'], { encoding: 'utf-8' });
  if (add.error || add.status !== 0) {
    const msg = ((add.stderr || '') + (add.error ? ` ${add.error.message}` : '')).trim();
    return { committed: false, reason: 'add-failed', detail: msg ? msg.split('\n')[0] : '未知原因' };
  }
  const c = spawnSync('git', ['-C', KNOWLEDGE_DIR, 'commit', '-m', message], { encoding: 'utf-8' });
  if (c.error || c.status !== 0) {
    const err = ((c.stderr || '') + (c.stdout || '')).trim();
    if (/ident|user\.name|user\.email|who you are/i.test(err)) {
      return { committed: false, reason: 'no-identity' };
    }
    return { committed: false, reason: 'commit-failed', detail: err ? err.split('\n')[0] : '未知原因' };
  }
  return { committed: true, reason: null };
}

/**
 * 统一的跳过提交提示文案（review 与 gc 共用）。
 * @param {{ reason?: string | null, detail?: string }} result commitKnowledge 的返回值
 * @returns {string}
 */
export function commitWarning({ reason, detail } = {}) {
  switch (reason) {
    case 'not-repo':
      return '⚠ 知识根不是 git 仓库（先 evokit knowledge init），跳过版本化提交';
    case 'add-failed':
      return `⚠ git add 失败，跳过提交：${detail}`;
    case 'no-identity':
      return '⚠ git 身份缺失（user.name/user.email），跳过提交（改动已完成，可稍后手动 commit）';
    case 'commit-failed':
      return `⚠ git commit 失败，跳过：${detail}`;
    default:
      return '⚠ git 提交跳过';
  }
}
