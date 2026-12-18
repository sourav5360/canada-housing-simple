/**
 * Commentator "mood" counts, derived only from videos actually loaded
 * from the feed. There is deliberately no fallback count: before the feed
 * loads, or if it fails / carries no tone classification, this returns
 * null and the UI shows loading/unavailable instead of invented numbers.
 *
 * Each video's `tone` is set by the feed generator (scripts/
 * update-commentators.mjs and cloudflare/_worker.js) with a keyword match
 * on the video title + description: caution words are checked first, then
 * buyer/opportunity words, otherwise the video is "balanced". It does not
 * watch the video or measure the commentator's actual view.
 */
export function getCommentatorToneCounts(videos) {
  if (!Array.isArray(videos) || videos.length === 0) return null;

  const counts = { cautious: 0, balanced: 0, opportunity: 0 };
  for (const video of videos) {
    if (Object.prototype.hasOwnProperty.call(counts, video?.tone)) {
      counts[video.tone] += 1;
    }
  }

  const total = counts.cautious + counts.balanced + counts.opportunity;
  if (total === 0) return null;

  return { ...counts, total };
}
