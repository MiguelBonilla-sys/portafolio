import type { Locale } from "../i18n/routing.ts";
import data from "../data/videos.json" with { type: "json" };

export interface VideoText {
  title: string;
  /** Shorter title for <title>: the layout adds " | Miguel Bonilla" */
  metaTitle: string;
  description: string;
  summary: string;
  thumbnailAlt: string;
  chapters: { title: string; lines: { who: string; text: string }[] }[];
}

export interface Video {
  slug: string;
  youtubeId: string;
  /** Date, time and zone YouTube published it */
  published: string;
  seconds: number;
  /** Spoken language */
  language: Locale;
  thumbnail: string;
  /** Second each chapter starts at; the same in every language */
  chapterStarts: number[];
  /** Slugs of the articles that go deeper; the ones still in draft are not shown */
  related: string[];
  text: Record<Locale, VideoText>;
}

/** Newest first */
export const videos = data as Video[];

export const getVideo = (slug: string) => videos.find((v) => v.slug === slug);

export const watchUrl = (video: Pick<Video, "youtubeId">) => `https://www.youtube.com/watch?v=${video.youtubeId}`;

/** YouTube's player without cookies until the visitor plays the video */
export const playerUrl = (video: Pick<Video, "youtubeId">) => `https://www.youtube-nocookie.com/embed/${video.youtubeId}`;

const parts = (seconds: number) => [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60];

/** 100 → "PT1M40S" */
export function isoDuration(seconds: number): string {
  const [h, m, s] = parts(seconds);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s ? `${s}S` : ""}`;
}

/** 100 → "1:40" */
export function clock(seconds: number): string {
  const [h, m, s] = parts(seconds);
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Each chapter with its start and end; a chapter ends where the next one starts */
export function chapterClips(video: Video, locale: Locale) {
  return video.text[locale].chapters.map((chapter, i) => ({
    ...chapter,
    start: video.chapterStarts[i],
    end: video.chapterStarts[i + 1] ?? video.seconds,
  }));
}
