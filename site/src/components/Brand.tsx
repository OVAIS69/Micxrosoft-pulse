import { ChevronRight } from 'lucide-react';
import { DOWNLOAD_SETUP } from '../lib/downloads';

type LogoMarkProps = {
  className?: string;
};

/** Abstract four-quadrant pulse mark. */
export function LogoMark({ className = 'w-8 h-8' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M 0 128 C 70.692 128 128 185.308 128 256 L 64 256 C 64 220.654 35.346 192 0 192 Z M 256 192 C 220.654 192 192 220.654 192 256 L 128 256 C 128 185.308 185.308 128 256 128 Z M 128 0 C 128 70.692 70.692 128 0 128 L 0 64 C 35.346 64 64 35.346 64 0 Z M 192 0 C 192 35.346 220.654 64 256 64 L 256 128 C 185.308 128 128 70.692 128 0 Z" />
    </svg>
  );
}

type WindowsMarkProps = {
  className?: string;
};

/** Minimal four-pane Windows mark. */
export function WindowsMark({ className = 'w-4 h-4' }: WindowsMarkProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M3 4.65 10.1 3.65v7.55H3V4.65Zm8.05-1.14L21 2v9.2h-9.95V3.51ZM3 12.8h7.1v7.55L3 19.35V12.8Zm8.05 0H21V22l-9.95-1.4v-7.8Z" />
    </svg>
  );
}

type DownloadButtonProps = {
  label?: string;
  href?: string;
  full?: boolean;
  className?: string;
  external?: boolean;
};

export function DownloadButton({
  label = 'Download PulseFX',
  href = DOWNLOAD_SETUP,
  full = false,
  className = '',
  external = false,
}: DownloadButtonProps) {
  const isRemoteFile = /^https?:\/\//i.test(href) && !external;
  return (
    <a
      href={href}
      {...(external
        ? { target: '_blank', rel: 'noreferrer' }
        : isRemoteFile
          ? {}
          : { download: '' })}
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-3 transition-all hover:bg-white/90 active:scale-[0.98] ${
        full ? 'w-full' : ''
      } ${className}`}
    >
      <WindowsMark className="w-4 h-4" />
      <span>{label}</span>
      <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-px" />
    </a>
  );
}

type SectionEyebrowProps = {
  label: string;
  tag?: string;
};

export function SectionEyebrow({ label, tag }: SectionEyebrowProps) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">
        {label}
      </span>
      {tag ? (
        <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/50 text-[11px] font-medium">
          {tag}
        </span>
      ) : null}
    </div>
  );
}
