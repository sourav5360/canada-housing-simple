#!/usr/bin/env node
/**
 * Daily updater for Ron Butler's Angry Mortgage Podcast YouTube feed.
 * - Always works with ZERO API keys via YouTube's official public Atom RSS feed.
 * - If YOUTUBE_API_KEY is set in env (free Google Cloud YouTube Data API v3 key,
 *   10,000 free units/day), also fetches the top liked viewer comments on his newest episodes!
 *
 * Writes validated JSON to public/data/ron-butler-feed.json.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../public/data/ron-butler-feed.json');
const CHANNEL_ID = 'UC8vl-_vvvf7VZcxKPJ-v-Xg';
const RSS_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

function decodeXml(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeXml(m[1]).trim() : '';
}

function classifyVideo(title, description) {
  const hay = `${title} ${description}`.toLowerCase();
  const tags = [];
  if (/\b(rate|bond|boc|bank of canada|fixed|variable|mortgage rate)\b/.test(hay)) tags.push('Interest Rates');
  if (/\b(condo|pre-?con|developer|tower|assignment)\b/.test(hay)) tags.push('Condos & Pre-Con');
  if (/\b(ontario|toronto|gta|brampton|mississauga|vancouver|bc)\b/.test(hay)) tags.push('Ontario / GTA');
  if (/\b(renewal|renew|payment shock|amortization|delinquen|power of sale)\b/.test(hay)) tags.push('Renewals & Stress');
  if (/\b(crash|bad|disaster|worse|drop|fall|recession|unemployment|economy)\b/.test(hay)) tags.push('Market Warning');
  if (tags.length === 0) tags.push('Housing Update');
  return tags.slice(0, 3);
}

function isLowSignalShortTitle(title, description) {
  if (description && description.length >= 25) return false;
  const clean = title.trim();
  if (/^#/.test(clean)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}$/i.test(clean)) return true;
  return clean.length < 14;
}

function cleanSummary(desc) {
  const normalized = String(desc || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Watch this episode directly on the Angry Mortgage Podcast YouTube channel for Ron Butler’s full breakdown.';
  return normalized.length > 180 ? `${normalized.slice(0, 177).trim()}...` : normalized;
}

async function fetchTopComments(videos, apiKey) {
  if (!apiKey) return [];
  const targets = videos.filter((v) => v.hasRichDescription).slice(0, 2);
  const picks = targets.length > 0 ? targets : videos.slice(0, 2);
  const all = [];

  for (const vid of picks) {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
      vid.videoId
    )}&order=relevance&maxResults=3&textFormat=plainText&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const json = await res.json();
    for (const item of json.items || []) {
      const top = item?.snippet?.topLevelComment?.snippet;
      const text = String(top?.textDisplay || '').replace(/\s+/g, ' ').trim();
      if (text.length < 15) continue;
      all.push({
        videoId: vid.videoId,
        videoTitle: vid.title,
        author: top?.authorDisplayName || 'YouTube Viewer',
        likes: Number(top?.likeCount || 0),
        publishedDate: String(top?.publishedAt || '').slice(0, 10),
        text: text.length > 220 ? `${text.slice(0, 217).trim()}...` : text,
      });
    }
  }
  return all.sort((a, b) => b.likes - a.likes).slice(0, 5);
}

async function main() {
  console.log('Fetching Angry Mortgage Podcast official YouTube RSS feed...');
  const res = await fetch(RSS_URL, {
    headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
  });
  if (!res.ok) throw new Error(`YouTube RSS HTTP ${res.status}`);
  const xmlText = await res.text();

  const entries = [...xmlText.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]);
  const allVideos = entries
    .map((block) => {
      const videoId = extractTag(block, 'yt:videoId');
      const title = extractTag(block, 'title');
      const published = extractTag(block, 'published');
      const description = extractTag(block, 'media:description');
      const viewsMatch = block.match(/<media:statistics[^>]*views="(\d+)"/i);
      const views = viewsMatch ? Number(viewsMatch[1]) : 0;
      if (!videoId || !title) return null;
      return {
        videoId,
        title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published,
        publishedDate: published ? published.slice(0, 10) : '',
        views,
        summary: cleanSummary(description),
        hasRichDescription: description.length >= 25,
        tags: classifyVideo(title, description),
        lowSignalShort: isLowSignalShortTitle(title, description),
      };
    })
    .filter(Boolean);

  if (allVideos.length === 0) {
    throw new Error('YouTube RSS returned zero videos — refusing to overwrite cache.');
  }

  const primary = allVideos.filter((v) => !v.lowSignalShort);
  const videos = (primary.length >= 4 ? primary : allVideos)
    .slice(0, 6)
    .map(({ lowSignalShort, ...rest }) => rest);

  const apiKey = process.env.YOUTUBE_API_KEY || '';
  const topComments = await fetchTopComments(videos, apiKey);

  const payload = {
    channelTitle: 'Angry Mortgage Podcast (Ron Butler)',
    channelId: CHANNEL_ID,
    channelUrl: 'https://www.youtube.com/@angrymortgage',
    fetchedAt: videos[0]?.publishedDate || new Date().toISOString().slice(0, 10),
    commentsEnabled: Boolean(apiKey),
    videos,
    topComments,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved ${videos.length} latest episodes (+ ${topComments.length} comments) to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Failed to update Ron Butler YouTube feed:', err.message);
  process.exit(1);
});
