// KV Cache 友善的對話歷史管理：
// 歷史訊息一旦寫入就不再逐輪回頭改寫（避免每輪讓本機 llama.cpp / Ollama / LM Studio 的 KV Cache 全部失效）；
// 改在寫入當下先裁好上限，並等累積滿一整批（max）時才一次整塊滑動截斷到 keep，確保截斷後一定從 user 訊息開頭。
export const MAX_TOOL = 2400, MAX_QUIET = 600;

export function clipUser(content) {
  if (typeof content !== "string") return content;
  if ((content.startsWith("過了一會兒") || content.startsWith("你躺著，過了好一會兒")) && content.length > MAX_QUIET) {
    return content.slice(0, MAX_QUIET) + "…";
  }
  return content;
}

export function clipTool(content) {
  const s = String(content ?? "");
  return s.length > MAX_TOOL ? s.slice(0, MAX_TOOL) + "…" : s;
}

// 只在超過 max 時才整塊壓縮到 keep 則以內，並保證不留下孤立的 tool / assistant 開頭。
// 圖片陣列會在下一輪新事件進來時收成一句固定文字（只在有圖的那一輪動一次）。
export function compactTalk(talk, { max = 36, keep = 18 } = {}) {
  let changed = false;
  for (let i = 0; i < talk.length; i++) {
    if (Array.isArray(talk[i].content)) {
      talk[i] = { ...talk[i], content: "（之前看過的畫面，已經收起來了）" };
      changed = true;
    }
  }
  if (talk.length <= max) return { talk, compacted: changed };
  let cut = Math.max(0, talk.length - keep);
  while (cut < talk.length && talk[cut].role !== "user") cut++;
  if (cut >= talk.length) return { talk: [], compacted: true };
  return { talk: talk.slice(cut), compacted: true };
}

export function cachedTokensOf(resp) {
  return resp?.usage?.prompt_tokens_details?.cached_tokens
    ?? resp?.usage?.cached_tokens
    ?? resp?.timings?.cache_n
    ?? 0;
}
