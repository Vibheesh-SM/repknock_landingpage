import React, { useEffect, useState } from 'react';
import { Send, ShieldCheck, AlertCircle, Check, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  CALLSIGN_REGEX,
  checkCallsignAvailability,
  enrollWaitlistUser,
  EnrollmentError,
  normalizeCallsign,
  type EnrollmentReceipt,
  type Platform,
} from '../lib/enrollment';
import { SideEmergeBlock, TypeRevealText } from './TypeReveal';
import { EnrolledFaceCount } from './EnrolledFaceCount';
import { GOLDEN_PALETTE } from '../lib/goldenPalette';

type CallsignStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'offline';

interface PreRegisterSectionProps {
  defaultEmail?: string;
  onEnrolled?: (receipt: EnrollmentReceipt) => void;
  onViewCard?: () => void;
}

export const PreRegisterSection: React.FC<PreRegisterSectionProps> = ({
  defaultEmail = '',
  onEnrolled,
  onViewCard,
}) => {
  const [email, setEmail] = useState(defaultEmail);
  const [username, setUsername] = useState('');
  const [platform, setPlatform] = useState<Platform>('ANDROID');
  const [receipt, setReceipt] = useState<EnrollmentReceipt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [checkedCallsign, setCheckedCallsign] = useState<{
    value: string;
    status: 'available' | 'taken' | 'offline';
  } | null>(null);

  const normalizedCallsign = normalizeCallsign(username);
  const callsignStatus: CallsignStatus = !normalizedCallsign
    ? 'idle'
    : !CALLSIGN_REGEX.test(normalizedCallsign)
    ? 'invalid'
    : checkedCallsign?.value === normalizedCallsign
    ? checkedCallsign.status
    : 'checking';

  useEffect(() => {
    if (!normalizedCallsign || !CALLSIGN_REGEX.test(normalizedCallsign)) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkCallsignAvailability(normalizedCallsign);
        if (!cancelled && result !== 'invalid') {
          setCheckedCallsign({ value: normalizedCallsign, status: result });
        }
      } catch {
        if (!cancelled) {
          setCheckedCallsign({ value: normalizedCallsign, status: 'offline' });
        }
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [normalizedCallsign]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await enrollWaitlistUser({
        email,
        callsign: username,
        platform,
      });

      try {
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: [GOLDEN_PALETTE.orange, GOLDEN_PALETTE.amber, GOLDEN_PALETTE.ink],
        });
      } catch {
        // ignore
      }

      setReceipt(result);
      onEnrolled?.(result);
    } catch (err: unknown) {
      if (err instanceof EnrollmentError) {
        setErrorMessage(err.message);
        if (err.code === 'CALLSIGN_TAKEN') {
          setCheckedCallsign({ value: normalizedCallsign, status: 'taken' });
        }
      } else {
        setErrorMessage('Could not save your waitlist spot. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="pre-register"
      className="min-h-screen w-full flex items-center justify-center px-5 sm:px-8 py-20 overflow-x-hidden"
    >
      <SideEmergeBlock className="max-w-lg w-full">
        <TypeRevealText
          as="h2"
          text="Lock in your spot."
          className="font-display text-4xl sm:text-6xl font-extrabold text-[#F5F6FA]"
          charDelay={0.022}
        />

        <EnrolledFaceCount size="lg" className="mt-5" />

        {errorMessage && (
          <div className="mt-4 bg-[#1F090C]/90 border-l-2 border-[#FF3333] p-3 text-xs text-[#FFD2D2] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#FF3333] shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-6">
          {receipt ? (
            <div className="border-t border-[#B4B9D6]/15 pt-5 space-y-2">
              <div className="flex items-center gap-2.5 text-[#FFAA00]">
                <ShieldCheck className="w-5 h-5" />
                <span className="font-display text-lg font-bold text-[#F5F6FA]">
                  Joined waitlist
                </span>
              </div>
              <p className="text-xs text-[#B4B9D6] font-mono-code">
                Reserved <span className="text-[#F5F6FA]">@{receipt.callsign}</span> for{' '}
                <span className="text-[#F5F6FA]">{receipt.email}</span> ({receipt.platform}).
              </p>
              {!receipt.persisted && (
                <p className="text-[11px] font-mono-code text-[#767CA3]">
                  Local preview mode — configure Firebase in .env to persist signups.
                </p>
              )}
              {onViewCard && (
                <button
                  type="button"
                  onClick={onViewCard}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-[#FF5500] hover:bg-[#D94800] text-[#F5F6FA] font-mono-code text-xs font-bold tracking-[0.14em] uppercase cursor-pointer transition-colors"
                >
                  <span>View card</span>
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0A0B14] text-[#F5F6FA] placeholder:text-[#767CA3] px-4 py-3 border border-[#B4B9D6]/20 focus:border-[#FF5500] focus:outline-none text-sm font-mono-code transition-colors"
              />

              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={20}
                  placeholder="Callsign (e.g. TITAN_REP)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#0A0B14] text-[#F5F6FA] placeholder:text-[#767CA3] px-4 py-3 pr-24 border border-[#B4B9D6]/20 focus:border-[#FF5500] focus:outline-none text-sm uppercase font-mono-code transition-colors"
                />

                {callsignStatus !== 'idle' && callsignStatus !== 'offline' && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono-code text-[11px] flex items-center gap-1">
                    {callsignStatus === 'checking' && (
                      <span className="text-[#767CA3]">Checking...</span>
                    )}
                    {callsignStatus === 'available' && (
                      <span className="text-[#FFAA00] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Free
                      </span>
                    )}
                    {callsignStatus === 'taken' && (
                      <span className="text-[#FF3333] flex items-center gap-1">
                        <X className="w-3.5 h-3.5" /> Taken
                      </span>
                    )}
                    {callsignStatus === 'invalid' && (
                      <span className="text-[#767CA3]">3–20 A-Z 0-9 _</span>
                    )}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPlatform('ANDROID')}
                  className={`py-2.5 border text-xs font-mono-code font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    platform === 'ANDROID'
                      ? 'bg-[#FF5500] border-[#FF5500] text-[#F5F6FA]'
                      : 'bg-[#0A0B14] border-[#B4B9D6]/20 text-[#767CA3] hover:text-[#F5F6FA]'
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setPlatform('IOS')}
                  className={`py-2.5 border text-xs font-mono-code font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                    platform === 'IOS'
                      ? 'bg-[#FF5500] border-[#FF5500] text-[#F5F6FA]'
                      : 'bg-[#0A0B14] border-[#B4B9D6]/20 text-[#767CA3] hover:text-[#F5F6FA]'
                  }`}
                >
                  iOS
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || callsignStatus === 'taken'}
                className="w-full py-3.5 bg-[#FF5500] hover:bg-[#D94800] disabled:opacity-60 text-[#F5F6FA] font-mono-code text-xs font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_26px_-4px_rgba(255,85,0,0.618)] transition-all"
                style={{
                  clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
                }}
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Joining waitlist...' : 'Join waitlist'}</span>
              </button>
            </form>
          )}
        </div>
      </SideEmergeBlock>
    </section>
  );
};
