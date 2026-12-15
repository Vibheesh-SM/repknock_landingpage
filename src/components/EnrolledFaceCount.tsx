import React, { useEffect, useState } from 'react';
import { getBaseEnrolledOffset, subscribeToWaitlistStats } from '../lib/enrollment';

interface EnrolledFaceCountProps {
  count?: number;
  size?: 'md' | 'lg';
  className?: string;
}

interface FaceAvatarSpec {
  id: string;
  bg: string;
  ring: string;
  skin: string;
  hair: string;
  accent: string;
  hairVariant: 'fade' | 'buzz' | 'ponytail' | 'curls' | 'swept';
}

const ENROLLED_FACES: readonly FaceAvatarSpec[] = [
  {
    id: 'face-1',
    bg: '#0A0B14',
    ring: 'rgba(255, 85, 0, 0.618)',
    skin: '#E2B49A',
    hair: '#18181B',
    accent: '#FF5500',
    hairVariant: 'fade',
  },
  {
    id: 'face-2',
    bg: '#0E101D',
    ring: 'rgba(255, 170, 0, 0.618)',
    skin: '#8D5524',
    hair: '#09090B',
    accent: '#FFAA00',
    hairVariant: 'buzz',
  },
  {
    id: 'face-3',
    bg: '#0B0D18',
    ring: 'rgba(94, 104, 184, 0.618)',
    skin: '#F1C27D',
    hair: '#27272A',
    accent: '#FF5500',
    hairVariant: 'ponytail',
  },
  {
    id: 'face-4',
    bg: '#101220',
    ring: 'rgba(255, 85, 0, 0.618)',
    skin: '#C68642',
    hair: '#111113',
    accent: '#FFAA00',
    hairVariant: 'curls',
  },
  {
    id: 'face-5',
    bg: '#0A0B14',
    ring: 'rgba(180, 185, 214, 0.382)',
    skin: '#FFDBAC',
    hair: '#3F3F46',
    accent: '#FF9661',
    hairVariant: 'swept',
  },
];

function FaceAvatarSvg({ spec }: { spec: FaceAvatarSpec }) {
  return (
    <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
      <rect width="40" height="40" rx="20" fill={spec.bg} />
      <circle cx="20" cy="20" r="18.5" fill="none" stroke={spec.ring} strokeWidth="1.5" />
      {/* Shoulders / athletic collar */}
      <path d="M7 39c1.8-6.5 6.8-9.5 13-9.5s11.2 3 13 9.5" fill="#181B2C" />
      <path d="M14.5 31.2L20 34.5l5.5-3.3" fill="none" stroke={spec.accent} strokeWidth="1.4" strokeLinecap="round" />
      {/* Neck */}
      <rect x="17" y="24.5" width="6" height="6" rx="2.5" fill={spec.skin} />
      {/* Face */}
      <ellipse cx="20" cy="19.5" rx="7.2" ry="8.2" fill={spec.skin} />
      {/* Hair styles */}
      {spec.hairVariant === 'fade' && (
        <path d="M12.6 17.5c0-5 3.3-8.5 7.4-8.5s7.4 3.5 7.4 8.5c-1.5-2.6-4.2-3.7-7.4-3.7s-5.9 1.1-7.4 3.7z" fill={spec.hair} />
      )}
      {spec.hairVariant === 'buzz' && (
        <path d="M12.9 16.5c.6-4.5 3.4-7.2 7.1-7.2s6.5 2.7 7.1 7.2c-1.7-1.6-4.1-2.3-7.1-2.3s-5.4.7-7.1 2.3z" fill={spec.hair} />
      )}
      {spec.hairVariant === 'ponytail' && (
        <>
          <circle cx="26.5" cy="12" r="3.4" fill={spec.hair} />
          <path d="M12.6 18c0-5.2 3.4-8.8 7.4-8.8s7.4 3.6 7.4 8.8c-1.8-2.4-4.2-3.4-7.4-3.4s-5.6 1-7.4 3.4z" fill={spec.hair} />
        </>
      )}
      {spec.hairVariant === 'curls' && (
        <path d="M12 18.2c-.6-3.2 1.2-7.8 4.4-8.8 1.9-.7 5.3-.7 7.2 0 3.2 1 5 5.6 4.4 8.8-1.3-2.5-4.3-4.1-8-4.1s-6.7 1.6-8 4.1z" fill={spec.hair} />
      )}
      {spec.hairVariant === 'swept' && (
        <path d="M12.5 18c.2-5.4 3.8-9 8-9 3.6 0 6.8 2.8 7 7.6-2.4-2.1-5.4-2.2-8.4-1.2-2.6.8-4.8 1.5-6.6 2.6z" fill={spec.hair} />
      )}
      {/* Eyes & subtle expression */}
      <circle cx="17.3" cy="19.6" r="0.95" fill="#0A0B14" />
      <circle cx="22.7" cy="19.6" r="0.95" fill="#0A0B14" />
      <path d="M17.8 23.2c1.4.9 3 .9 4.4 0" fill="none" stroke="#0A0B14" strokeWidth="1.15" strokeLinecap="round" strokeOpacity="0.65" />
    </svg>
  );
}

/**
 * Overlapping athlete face stack paired with a live-synced enrollment counter.
 */
export const EnrolledFaceCount: React.FC<EnrolledFaceCountProps> = ({
  count,
  size = 'md',
  className = '',
}) => {
  const [liveCount, setLiveCount] = useState<number>(() => count ?? getBaseEnrolledOffset());

  useEffect(() => {
    if (count !== undefined) return;
    return subscribeToWaitlistStats((stats) => {
      setLiveCount(stats.displayTotal);
    });
  }, [count]);

  const displayedCount = count ?? liveCount;
  const isLarge = size === 'lg';

  return (
    <div
      className={`inline-flex items-center gap-4 sm:gap-5 ${className}`}
      aria-label={`${displayedCount} people enrolled`}
    >
      <div className="flex items-center -space-x-3 shrink-0" aria-hidden="true">
        {ENROLLED_FACES.map((face) => (
          <div
            key={face.id}
            className={`${
              isLarge ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-9 h-9 sm:w-11 sm:h-11'
            } rounded-full ring-2 ring-[#050509] overflow-hidden shadow-[0_4px_14px_rgba(5,5,9,0.764)]`}
          >
            <FaceAvatarSvg spec={face} />
          </div>
        ))}
      </div>

      <div className="flex items-baseline gap-2.5 sm:gap-3">
        <span
          className={`font-mono-code font-black tabular-nums leading-none text-[#F5F6FA] drop-shadow-[0_0_22px_rgba(255,85,0,0.382)] ${
            isLarge ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
          }`}
        >
          {displayedCount}
        </span>
        <div className="flex items-center gap-1.5 font-mono-code text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase text-[#B4B9D6] leading-tight">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#FF5500] animate-pulse shrink-0" />
          <span>People Enrolled</span>
        </div>
      </div>
    </div>
  );
};
