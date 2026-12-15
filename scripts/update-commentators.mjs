#!/usr/bin/env node
/**
 * Daily updater for 5 top Canadian Real Estate YouTube commentators:
 *  - Ron Butler (Angry Mortgage Podcast)
 *  - Tom Storey (Toronto & GTA)
 *  - John Pasalis (Move Smartly — GTA Data & Condos)
 *  - Owen Bigland (Vancouver & BC)
 *  - Brad McCallum (Calgary & Alberta)
 *
 * Works with ZERO API keys via YouTube's official public Atom RSS feeds.
 * If YOUTUBE_API_KEY is set, also pulls top liked viewer comments across all 5 channels.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../public/data/commentators-feed.json');

const CHANNELS = [
  {
    id: 'ron-butler',
    name: 'Ron Butler',
    channelTitle: 'Angry Mortgage Podcast',
    region: 'National Mortgages & Ontario',
    stance: 'Blunt Mortgage Realist',
    channelId: 'UC8vl-_vvvf7VZcxKPJ-v-Xg',
    channelUrl: 'https://www.youtube.com/@angrymortgage',
  },
  {
    id: 'tom-storey',
    name: 'Tom Storey',
    channelTitle: 'Tom Storey',
    region: 'Toronto & GTA',
    stance: 'Data-First GTA Analyst',
    channelId: 'UCCtAWwBphu0Wh5I4ErLJVKg',
    channelUrl: 'https://www.youtube.com/@TomStorey',
  },
  {
    id: 'move-smartly',
    name: 'John Pasalis',
    channelTitle: 'Move Smartly',
    region: 'GTA / Ontario Data & Condos',
    stance: 'Research & Condo Analyst',
    channelId: 'UCXJ4bggy2Mc1gF7X2IwPMmA',
    channelUrl: 'https://www.youtube.com/@MoveSmartly',
  },
  {
    id: 'owen-bigland',
    name: 'Owen Bigland',
    channelTitle: 'Owen Bigland',
    region: 'Vancouver & BC',
    stance: 'West Coast Market Tracker',
    channelId: 'UCC-tgdyvEjcTFpRcPn-9uFw',
    channelUrl: 'https://www.youtube.com/@OwenBigland',
  },
  {
    id: 'brad-mccallum',
    name: 'Brad McCallum',
    channelTitle: 'Brad McCallum — Calgary',
    region: 'Calgary & Alberta',
    stance: 'Alberta / Calgary Specialist',
    channelId: 'UCvyPq6HwC332dfjW8DPuoKQ',
    channelUrl: 'https://www.youtube.com/@BradMcCallum',
  },
];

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

function classifyVideo(title, description, region) {
  const hay = `${title} ${description}`.toLowerCase();
  const tags = [];
  if (/\b(rate|bond|boc|bank of canada|fixed|variable|mortgage rate)\b/.test(hay)) tags.push('Interest Rates');
  if (/\b(condo|pre-?con|developer|tower|assignment)\b/.test(hay)) tags.push('Condos & Pre-Con');
  if (/\b(ontario|toronto|gta|brampton|mississauga)\b/.test(hay)) tags.push('Ontario / GTA');
  if (/\b(vancouver|bc|surrey|burnaby)\b/.test(hay)) tags.push('Vancouver / BC');
  if (/\b(calgary|alberta|edmonton)\b/.test(hay)) tags.push('Calgary / AB');
  if (/\b(renewal|renew|payment shock|amortization|delinquen|power of sale)\b/.test(hay)) tags.push('Renewals & Stress');
  if (/\b(crash|bad|disaster|worse|drop|fall|overpay|inflated|warning|unfortunate)\b/.test(hay)) tags.push('Caution');
  if (/\b(buyer'?s market|opportunity|new builder|deal|guide|right property)\b/.test(hay)) tags.push('Buyer Tip');
  if (tags.length === 0) tags.push(region.split(' ')[0] || 'Housing');
  return tags.slice(0, 3);
}

function detectVideoTone(title, description) {
  const hay = `${title} ${description}`.toLowerCase();
  if (/\b(crash|bad|disaster|worse|overpay|inflated|warning|nuts|unfortunate|drop|fall|trap|shock)\b/.test(hay)) {
    return 'cautious';
  }
  if (/\b(buyer'?s market|opportunity|new builder|deal|rebound|recovery|best)\b/.test(hay)) {
    return 'opportunity';
  }
  return 'balanced';
}

function isLowSignalShortTitle(title, description) {
  if (description && description.length >= 25) return false;
  const clean = title.trim();
  if (/^#/.test(clean)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}$/i.test(clean)) return true;
  return clean.length < 14;
}

function cleanSummary(desc, channelTitle) {
  const normalized = String(desc || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
  if (!normalized) return `Watch this episode directly on ${channelTitle} on YouTube for the full breakdown.`;
  return normalized.length > 175 ? `${normalized.slice(0, 172).trim()}...` : normalized;
}

function parseChannelRss(xmlText, ch) {
  const entries = [...xmlText.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]);
  const all = entries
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
        commentatorId: ch.id,
        commentatorName: ch.name,
        channelTitle: ch.channelTitle,
        region: ch.region,
        title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published,
        publishedDate: published ? published.slice(0, 10) : '',
        views,
        summary: cleanSummary(description, ch.channelTitle),
        hasRichDescription: description.length >= 25,
        tags: classifyVideo(title, description, ch.region),
        tone: detectVideoTone(title, description),
        lowSignalShort: isLowSignalShortTitle(title, description),
      };
    })
    .filter(Boolean);

  const primary = all.filter((v) => !v.lowSignalShort);
  return (primary.length >= 2 ? primary : all)
    .slice(0, 4)
    .map(({ lowSignalShort, ...rest }) => rest);
}

async function fetchTopComments(videos, apiKey) {
  if (!apiKey) return [];
  const seen = new Set();
  const picks = [];
  for (const v of videos) {
    if (!seen.has(v.commentatorId)) {
      seen.add(v.commentatorId);
      picks.push(v);
    }
  }
  const all = [];
  for (const vid of picks) {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
      vid.videoId
    )}&order=relevance&maxResults=2&textFormat=plainText&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const json = await res.json();
    for (const item of json.items || []) {
      const top = item?.snippet?.topLevelComment?.snippet;
      const text = String(top?.textDisplay || '').replace(/\s+/g, ' ').trim();
      if (text.length < 15) continue;
      all.push({
        commentatorId: vid.commentatorId,
        commentatorName: vid.commentatorName,
        videoId: vid.videoId,
        videoTitle: vid.title,
        author: top?.authorDisplayName || 'YouTube Viewer',
        likes: Number(top?.likeCount || 0),
        publishedDate: String(top?.publishedAt || '').slice(0, 10),
        text: text.length > 220 ? `${text.slice(0, 217).trim()}...` : text,
      });
    }
  }
  return all.sort((a, b) => b.likes - a.likes).slice(0, 8);
}

async function main() {
  console.log(`Scanning ${CHANNELS.length} Canadian real estate YouTube channels...`);
  const settled = await Promise.allSettled(
    CHANNELS.map(async (ch) => {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`, {
        headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
      });
      if (!res.ok) throw new Error(`${ch.name} HTTP ${res.status}`);
      const xml = await res.text();
      return parseChannelRss(xml, ch);
    })
  );

  const videos = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .sort((a, b) => (b.published || '').localeCompare(a.published || ''));

  if (videos.length === 0) {
    throw new Error('Zero videos fetched across all channels — refusing to overwrite cache.');
  }

  const apiKey = process.env.YOUTUBE_API_KEY || '';
  const topComments = await fetchTopComments(videos, apiKey);

  const toneCounts = {
    cautious: videos.filter((v) => v.tone === 'cautious').length,
    balanced: videos.filter((v) => v.tone === 'balanced').length,
    opportunity: videos.filter((v) => v.tone === 'opportunity').length,
  };

  const payload = {
    fetchedAt: videos[0]?.publishedDate || new Date().toISOString().slice(0, 10),
    commentsEnabled: Boolean(apiKey),
    channels: CHANNELS.map(({ id, name, channelTitle, region, stance, channelUrl }) => ({
      id,
      name,
      channelTitle,
      region,
      stance,
      channelUrl,
    })),
    toneCounts,
    videos,
    topComments,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved ${videos.length} episodes across ${CHANNELS.length} commentators to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Failed to update commentators feed:', err.message);
  process.exit(1);
});
