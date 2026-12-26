import { useState } from 'react';
import { Check, ExternalLink, Play } from 'lucide-react';
import type { VideoTutorial } from '../data/videoTutorials';

interface DiagnosticVideoCardProps {
  video: VideoTutorial;
  whyText: string;
  watched: boolean;
  onToggleWatched: () => void;
}

export function DiagnosticVideoCard({
  video,
  whyText,
  watched,
  onToggleWatched,
}: DiagnosticVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const educatorColor =
    video.educator === 'Teacher Luke'
      ? 'bg-[#EEFBE4] text-[#2B6F00] border-[#C5E8A7]'
      : video.educator === 'Arno'
        ? 'bg-[#FFF5E5] text-[#A85200] border-[#FAD296]'
        : 'bg-[#EAF4FC] text-[#0D4675] border-[#BBDDF4]';

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.04)] flex flex-col">
      {/* 16:9 Watchable Video Area */}
      <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
        {playing ? (
          <iframe
            title={`${video.title} — ${video.educator}`}
            src={`${video.embedUrl}&autoplay=1`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative w-full h-full block text-left cursor-pointer"
            aria-label={`Play video: ${video.title} by ${video.educator}`}
          >
            {!thumbFailed ? (
              <img
                src={video.thumbnailUrl}
                alt={`${video.title} thumbnail`}
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1E3A5F] to-[#0F233D] flex flex-col items-center justify-center px-6 text-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-200 mb-1">
                  {video.educator}
                </span>
                <span className="text-sm font-semibold text-white line-clamp-2">
                  {video.title}
                </span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

            <div className="absolute inset-0 flex items-center justify-center">
              <span className="w-14 h-14 rounded-full bg-[#FF9600] text-white shadow-lg flex items-center justify-center border-2 border-white/90 group-hover:scale-110 transition-transform">
                <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
              </span>
            </div>

            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
              <span className="text-[11px] font-semibold bg-black/55 backdrop-blur-xs px-2 py-0.5 rounded">
                Watch &amp; Learn
              </span>
              <span className="text-[11px] font-medium bg-black/55 backdrop-blur-xs px-2 py-0.5 rounded">
                {video.educator}
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Metadata + Watch Checkbox */}
      <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${educatorColor}`}>
              {video.educator}
            </span>
            <span className="text-[11px] font-medium text-slate-500">{video.topic}</span>
          </div>
          <h4 className="text-sm font-semibold text-slate-900 leading-snug">{video.title}</h4>
          <p className="text-xs text-slate-600 leading-relaxed">{whyText}</p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleWatched}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-[#2B6F00] cursor-pointer group"
          >
            <span
              className={`w-4.5 h-4.5 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${
                watched
                  ? 'bg-[#58CC02] border-[#46A302] text-white'
                  : 'border-slate-300 bg-white group-hover:border-[#58CC02]'
              }`}
              aria-hidden="true"
            >
              {watched && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span className={watched ? 'text-[#2B6F00] font-semibold' : ''}>
              {watched ? 'Watched' : 'Mark video watched'}
            </span>
          </button>

          <div className="flex items-center gap-3">
            {video.channelSearchUrl && (
              <a
                href={video.channelSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A85200] hover:underline whitespace-nowrap"
              >
                More clips
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1466A6] hover:underline whitespace-nowrap"
            >
              YouTube
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
