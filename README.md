# SignalOS · 信号操作系统

A bilingual EN ↔ 中文 signal intelligence system that detects trends, surfaces pain points, and generates opportunity ideas by correlating signals across 10 internet platforms.

## Modules

1. **Signal Ingestion** — 10 source platforms (Reddit, Google Trends, TikTok, Product Hunt, GitHub, Hacker News, X, Meta Ads, Quora, Pinterest Predicts)
2. **Pain Point Extractor** — NLP-categorized user complaints/unmet-needs/frustrations
3. **Trend Detection Engine** — 12 ranked trends with velocity + cross-platform consistency
4. **Idea Generator** — 6 startup/product/content opportunities with 4-axis scoring
5. **Signal Scoring System** — `Opportunity = +Strength·0.30 +Growth·0.30 +Alignment·0.25 −Competition·0.15`
6. **Cross-Signal Correlation** — 10 topics × 10 platforms graph with aligned-signal threshold
7. **Dashboard & Explorer** — 30-day signal chart, 7×24 heatmap, filters by industry/geography/time
8. **Future Projection** — weak-signal-based predictions for 2026-2028

## Features

- Bilingual EN ↔ 中文 instant toggle, localStorage-persisted
- Live SVG visualizations: trend bars, correlation network, signal timeline, attention heatmap
- AI-style trend-analyst commentary (why a trend matters, what to build)
- Disclaimer: illustrative samples; production deployment would integrate real platform APIs

## Stack

Plain HTML + CSS + vanilla JS — single file, zero build, Vercel static hosting. Manrope + Space Grotesk + IBM Plex Mono + Noto Sans/Serif SC on a signal-cyan / pulse-orange / gold palette.

## Links

- **Live:** [signal.psyverse.fun](https://signal.psyverse.fun)
- **Vercel:** [signal-os.vercel.app](https://signal-os.vercel.app)
- **GitHub:** [github.com/gewenbo888/signal-os](https://github.com/gewenbo888/signal-os)

## About

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun) (戈文波).
