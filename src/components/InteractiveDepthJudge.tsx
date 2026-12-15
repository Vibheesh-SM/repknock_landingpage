import React, { useState } from 'react';
import { Volume2, VolumeX, CheckCircle2, XCircle, Activity, Eye, ShieldCheck } from 'lucide-react';

export const InteractiveDepthJudge: React.FC = () => {
  const [depthPercent, setDepthPercent] = useState<number>(88);
  const [hasSagging, setHasSagging] = useState<boolean>(false);
  const [isHalfRepMode, setIsHalfRepMode] = useState<boolean>(false);
  const [audioFeedback, setAudioFeedback] = useState<boolean>(true);
  const [testCount, setTestCount] = useState<number>(14);

  const playBeep = (isSuccess: boolean) => {
    if (!audioFeedback) return;
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (isSuccess) {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
        osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.22);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.22);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        osc.frequency.setValueAtTime(164.81, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch {
      // AudioContext fallback
    }
  };

  const currentDepth = isHalfRepMode ? Math.min(depthPercent, 60) : depthPercent;
  const isDepthSufficient = currentDepth >= 85;
  const isValidRep = isDepthSufficient && !hasSagging;

  const triggerTestRep = () => {
    if (isValidRep) {
      setTestCount((c) => c + 1);
      playBeep(true);
    } else {
      playBeep(false);
    }
  };

  return (
    <div id="test-judge" className="w-full bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-5 sm:p-7 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)]">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#B4B9D6]/10 pb-4 mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-[#FF5500] text-[#F5F6FA] font-mono-code font-bold text-xs px-2.5 py-0.5 border border-black">
              TEST LAB // SPEC C5
            </span>
            <span className="text-xs font-mono-code text-[#FFAA00]">
              REAL-TIME FORM EVALUATION
            </span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl text-[#F5F6FA]">
            TEST THE AI REP JUDGE
          </h3>
        </div>

        {/* Audio Toggle */}
        <button
          onClick={() => setAudioFeedback(!audioFeedback)}
          className={`neo-white-btn px-3 py-1.5 text-xs font-mono-code flex items-center gap-2 cursor-pointer ${
            audioFeedback ? 'bg-[#FF5500] text-[#F5F6FA] border-black' : 'bg-[#050509] text-[#767CA3] border-[#B4B9D6]/10'
          }`}
        >
          {audioFeedback ? <Volume2 className="w-4 h-4 text-[#FFAA00]" /> : <VolumeX className="w-4 h-4" />}
          AUDIO: {audioFeedback ? 'ACTIVE' : 'MUTED'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls */}
        <div className="lg:col-span-6 space-y-4 font-mono-code">
          {/* Depth Slider */}
          <div className="bg-[#050509] border border-[#B4B9D6]/10 rounded-xl p-4 shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#B4B9D6]">CHEST DEPTH INCLINATION</span>
              <span className={`text-sm font-bold px-2 py-0.5 border border-black ${
                currentDepth >= 85 ? 'bg-[#FF5500] text-[#F5F6FA]' : 'bg-[#FF3333] text-[#F5F6FA]'
              }`}>
                {currentDepth}% {currentDepth >= 85 ? '(FULL EXTENSION)' : '(SHALLOW)'}
              </span>
            </div>
            <input
              type="range"
              min="30"
              max="100"
              value={isHalfRepMode ? 55 : depthPercent}
              disabled={isHalfRepMode}
              onChange={(e) => setDepthPercent(Number(e.target.value))}
              className="w-full h-3 bg-[#0A0B14] accent-[#FF5500] cursor-pointer border border-black"
            />
            <div className="flex justify-between text-[10px] text-[#767CA3] font-bold mt-1">
              <span>30% (High Plank)</span>
              <span className="text-[#FFAA00]">85% Threshold (90° Elbow)</span>
              <span>100% (Chest to Floor)</span>
            </div>
          </div>

          {/* Form Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setIsHalfRepMode(!isHalfRepMode)}
              className={`p-3 border border-[#B4B9D6]/10 rounded-xl font-bold text-xs text-left transition-all cursor-pointer shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] ${
                isHalfRepMode ? 'bg-[#FF5500] text-[#F5F6FA] translate-x-0.5 translate-y-0.5' : 'bg-[#050509] text-[#767CA3] hover:text-[#F5F6FA]'
              }`}
            >
              <div className={`text-[10px] mb-0.5 ${isHalfRepMode ? 'text-[#F5F6FA]/75' : 'text-[#767CA3]'}`}>SIMULATE DEFECT</div>
              <div className="flex items-center justify-between">
                <span>FORCE HALF REPS</span>
                <span className="text-[10px] bg-[#050509] px-1.5 py-0.5 text-[#FFAA00]">{isHalfRepMode ? 'ON' : 'OFF'}</span>
              </div>
            </button>

            <button
              onClick={() => setHasSagging(!hasSagging)}
              className={`p-3 border border-[#B4B9D6]/10 rounded-xl font-bold text-xs text-left transition-all cursor-pointer shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] ${
                hasSagging ? 'bg-[#FF5500] text-[#F5F6FA] translate-x-0.5 translate-y-0.5' : 'bg-[#050509] text-[#767CA3] hover:text-[#F5F6FA]'
              }`}
            >
              <div className={`text-[10px] mb-0.5 ${hasSagging ? 'text-[#F5F6FA]/75' : 'text-[#767CA3]'}`}>CHEST ILLUSION</div>
              <div className="flex items-center justify-between">
                <span>T-SHIRT SAGGING</span>
                <span className="text-[10px] bg-[#050509] px-1.5 py-0.5 text-[#FFAA00]">{hasSagging ? 'ON' : 'OFF'}</span>
              </div>
            </button>
          </div>

          {/* Push Action */}
          <button
            onClick={triggerTestRep}
            className={`w-full py-3.5 neo-blue-btn cursor-pointer flex items-center justify-center gap-2 text-sm ${
              isValidRep
                ? 'bg-[#FF5500] text-[#F5F6FA] hover:bg-[#D94800]'
                : 'bg-[#111322] text-[#767CA3] hover:bg-[#181B2C]'
            }`}
          >
            <Activity className="w-4 h-4 text-[#FFAA00]" />
            <span>TRIGGER REP COMPRESSION</span>
          </button>
        </div>

        {/* Verdict Display */}
        <div className="lg:col-span-6 bg-[#050509] border border-[#B4B9D6]/10 rounded-xl p-4 flex flex-col justify-between font-mono-code shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)]">
          <div>
            <div className="flex items-center justify-between border-b border-[#B4B9D6]/10 pb-2 mb-3">
              <span className="text-xs text-[#B4B9D6] font-bold flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#FFAA00]" />
                POSE INFERENCE SENSOR
              </span>
              <span className="text-xs text-[#FFAA00]">STATUS: MONITORING</span>
            </div>

            {/* Verdict Box */}
            <div className={`p-4 border rounded-xl mb-3 ${
              isValidRep ? 'bg-[#FF5500]/15 border-[#FF5500]' : 'bg-[#FF3333]/15 border-[#FF3333]'
            }`}>
              <div className="flex items-center gap-3">
                {isValidRep ? (
                  <CheckCircle2 className="w-8 h-8 text-[#FFAA00] shrink-0" />
                ) : (
                  <XCircle className="w-8 h-8 text-[#FF3333] shrink-0" />
                )}
                <div>
                  <div className={`text-lg font-black ${isValidRep ? 'text-[#FFAA00]' : 'text-[#FF3333]'}`}>
                    {isValidRep
                      ? 'REP ACCEPTED: 90° LOCKOUT'
                      : !isDepthSufficient
                      ? 'REP REJECTED: HALF REP'
                      : 'REP REJECTED: SAGGING DETECTED'}
                  </div>
                  <div className="text-xs text-[#B4B9D6] mt-0.5">
                    {isValidRep
                      ? 'Shoulder-to-elbow reached 90° extension with rigid torso alignment.'
                      : !isDepthSufficient
                      ? `Depth reached ${currentDepth}%. Did not break parallel threshold.`
                      : 'Skeletal vector indicates fabric sagging rather than chest descent.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Diagnostic Checklist */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between bg-[#0A0B14] p-2 border border-[#B4B9D6]/10">
                <span className="text-[#B4B9D6]">ELBOW FLEXION (&le; 90°):</span>
                <span className={isDepthSufficient ? 'text-[#FFAA00] font-bold' : 'text-[#FF3333] font-bold'}>
                  {isDepthSufficient ? 'PASS' : 'FAIL'}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#0A0B14] p-2 border border-[#B4B9D6]/10">
                <span className="text-[#B4B9D6]">PELVIC ALIGNMENT:</span>
                <span className={!hasSagging ? 'text-[#FFAA00] font-bold' : 'text-[#FF3333] font-bold'}>
                  {!hasSagging ? 'RIGID (PASS)' : 'SAG DETECTED (FAIL)'}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#0A0B14] p-2 border border-[#B4B9D6]/10">
                <span className="text-[#B4B9D6]">ANTI-SPOOF VIDEO CHECK:</span>
                <span className="text-[#FFAA00] font-bold">PASS (NO LOOPS)</span>
              </div>
            </div>
          </div>

          {/* Test Counter Metric */}
          <div className="mt-4 pt-3 border-t border-[#B4B9D6]/10 flex items-center justify-between text-xs">
            <span className="text-[#767CA3]">SESSION REPS:</span>
            <span className="bg-[#0A0B14] px-2.5 py-1 text-[#F5F6FA] border border-[#B4B9D6]/10">
              ACCEPTED: <strong className="text-[#FFAA00]">{testCount}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
