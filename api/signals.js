export const config = { runtime: 'edge' };

const HN_URL = 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=30';
const REDDIT_SUBS = ['startups', 'SaaS', 'SomebodyMakeThis', 'Entrepreneur'];

const STOP = new Set(('the a an and or but of to in on for with at by from is are was were be been being will would could should can may might must this that these those i me my your you we us our they them their it its what why how when where who which not no yes do does did has have had get got make makes made just like also more most much very really new now then so as up down out over here there about into than then them through during because while if any all some any one two three high low big small good bad best better worst more most less least good bad app apps web site ai api use using used uses build building built create created creating help need want know think feel time year month week day today yesterday tomorrow people person thing things stuff way ways really kind sort thing things stuff way ways look see show tell ask let').split(/\s+/));

const tokenize = (text) => {
  if (!text) return [];
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && w.length <= 20 && !STOP.has(w) && !/^\d+$/.test(w));
};

const safeFetch = async (url, opts = {}) => {
  try {
    const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
};

async function fetchHN() {
  const data = await safeFetch(HN_URL);
  if (!data?.hits) return [];
  const now = Date.now() / 1000;
  return data.hits.map(h => {
    const ageH = Math.max(1, (now - h.created_at_i) / 3600);
    return {
      source: 'hn',
      title: h.title || '',
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      score: h.points || 0,
      comments: h.num_comments || 0,
      age_hours: Math.round(ageH * 10) / 10,
      velocity: Math.round(((h.points || 0) / ageH) * 10) / 10,
      tokens: tokenize(h.title),
    };
  });
}

async function fetchGitHub() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const url = `https://api.github.com/search/repositories?q=created:%3E${since}&sort=stars&order=desc&per_page=20`;
  const data = await safeFetch(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'signal-os' },
  });
  if (!data?.items) return [];
  const now = Date.now();
  return data.items.map(it => {
    const created = new Date(it.created_at).getTime();
    const ageH = Math.max(1, (now - created) / 3600000);
    return {
      source: 'github',
      title: `${it.full_name}${it.description ? ' — ' + it.description : ''}`,
      url: it.html_url,
      score: it.stargazers_count || 0,
      comments: it.open_issues_count || 0,
      age_hours: Math.round(ageH * 10) / 10,
      velocity: Math.round(((it.stargazers_count || 0) / ageH) * 10) / 10,
      tokens: tokenize((it.description || '') + ' ' + it.full_name.replace(/[-/_]/g, ' ')),
    };
  });
}

async function fetchReddit() {
  const all = [];
  await Promise.all(REDDIT_SUBS.map(async sub => {
    const data = await safeFetch(`https://www.reddit.com/r/${sub}/top.json?t=day&limit=15`, {
      headers: { 'User-Agent': 'signal-os/1.0 (+https://signal.psyverse.fun)' },
    });
    if (!data?.data?.children) return;
    const now = Date.now() / 1000;
    data.data.children.forEach(c => {
      const d = c.data;
      if (!d?.title) return;
      const ageH = Math.max(1, (now - d.created_utc) / 3600);
      all.push({
        source: 'reddit',
        subreddit: sub,
        title: d.title,
        url: 'https://reddit.com' + d.permalink,
        score: d.ups || 0,
        comments: d.num_comments || 0,
        age_hours: Math.round(ageH * 10) / 10,
        velocity: Math.round(((d.ups || 0) / ageH) * 10) / 10,
        tokens: tokenize(d.title + ' ' + (d.selftext || '').slice(0, 240)),
      });
    });
  }));
  return all;
}

export default async function handler() {
  const t0 = Date.now();
  const [hn, gh, rd] = await Promise.all([fetchHN(), fetchGitHub(), fetchReddit()]);
  const all = [...hn, ...gh, ...rd];

  const tokenSrc = {};
  all.forEach(s => {
    const seen = new Set();
    s.tokens.forEach(t => {
      if (seen.has(t)) return;
      seen.add(t);
      (tokenSrc[t] ||= new Set()).add(s.source);
    });
  });

  const maxScore = Math.max(1, ...all.map(s => s.score));
  const maxVel = Math.max(1, ...all.map(s => s.velocity));

  all.forEach(s => {
    const strength = Math.log(s.score + 1) / Math.log(maxScore + 1);
    const growth = s.velocity / maxVel;
    const align = (s.tokens.reduce((m, t) => Math.max(m, (tokenSrc[t]?.size || 1)), 1)) / 3;
    const competition = Math.min(1, s.comments / 250);
    s.opportunity = Math.round((strength * 0.30 + growth * 0.30 + align * 0.25 - competition * 0.15) * 100);
    s.scores = {
      strength: Math.round(strength * 100),
      growth: Math.round(growth * 100),
      alignment: Math.round(Math.min(1, align) * 100),
      competition: Math.round(competition * 100),
    };
    delete s.tokens;
  });

  const topics = Object.entries(tokenSrc)
    .filter(([, srcs]) => srcs.size >= 2)
    .map(([topic, srcs]) => ({ topic, sources: [...srcs].sort(), count: srcs.size }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
    .slice(0, 18);

  const signals = all.sort((a, b) => b.opportunity - a.opportunity).slice(0, 24);

  return new Response(JSON.stringify({
    generated_at: new Date().toISOString(),
    fetch_ms: Date.now() - t0,
    status: {
      hn: { ok: hn.length > 0, count: hn.length },
      github: { ok: gh.length > 0, count: gh.length },
      reddit: { ok: rd.length > 0, count: rd.length },
    },
    total: all.length,
    signals,
    topics,
  }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
