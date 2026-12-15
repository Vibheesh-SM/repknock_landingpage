import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, ShieldCheck, Flame, Zap, Crosshair, AlertTriangle } from 'lucide-react';

export const SplitScreenSim: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timeLeft, setTimeLeft] = useState<number>(94);
  const [playerReps, setPlayerReps] = useState<number>(31);
  const [rivalReps, setRivalReps] = useState<number>(29);
  const [playerDepth, setPlayerDepth] = useState<number>(88);
  const [rivalDepth, setRivalDepth] = useState<number>(76);
  const [repStatus, setRepStatus] = useState<'VALID' | 'HALF_REP' | 'SAGGING'>('VALID');
  const [streakCount, setStreakCount] = useState<number>(14);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 120));

      const randomPDepth = Math.floor(75 + Math.random() * 25);
      const randomRDepth = Math.floor(70 + Math.random() * 28);
      setPlayerDepth(randomPDepth);
      setRivalDepth(randomRDepth);

      if (Math.random() > 0.45) {
        setPlayerReps((r) => r + 1);
        setStreakCount((s) => s + 1);
        setRepStatus('VALID');
      } else if (Math.random() > 0.85) {
        setRepStatus(Math.random() > 0.5 ? 'HALF_REP' : 'SAGGING');
      }

      if (Math.random() > 0.5) {
        setRivalReps((r) => r + 1);
      }
    }, 1200);

    return () => clearInterval(timer);
  }, [isPlaying]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const resetSim = () => {
    setTimeLeft(120);
    setPlayerReps(0);
    setRivalReps(0);
    setStreakCount(0);
    setRepStatus('VALID');
    setIsPlaying(true);
  };

  return (
    <div id="arena-sim" className="w-full bg-[#080D1A] border-3 border-black p-4 sm:p-5 shadow-[8px_8px_0_0_#FF5500] relative overflow-hidden">
      {/* Top Console Bar */}
      <div className="bg-[#040711] text-[#9BB1E8] border border-[#142347] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 mb-3 font-mono-code text-xs">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 font-bold bg-[#0A1A3F] text-[#FF9900] px-2.5 py-0.5 border border-[#FF5500]/60">
            <span className="w-2 h-2 rounded-full bg-[#FF9900] animate-ping" />
            LIVE SIMULATION // 120S COMBAT
          </span>
          <span className="text-white hidden sm:inline">MATCH ID: #RK-8832</span>
          <span className="bg-[#FF5500] text-white px-2 py-0.5 font-bold">
            RANK: DIAMOND II
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-3 py-1 bg-[#FF5500] text-white font-bold flex items-center gap-1.5 border border-black hover:bg-[#CC4400] text-xs cursor-pointer shadow-[2px_2px_0_0_#000]"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'PAUSE' : 'RESUME'}
          </button>
          <button
            onClick={resetSim}
            className="px-3 py-1 bg-[#0C1630] text-[#C2D4FF] hover:text-white font-bold flex items-center gap-1 border border-black text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            RESET
          </button>
        </div>
      </div>

      {/* Center 2-Minute Timer Banner */}
      <div className="bg-[#040711] border-2 border-black p-2.5 flex items-center justify-between mb-3 text-white font-mono-code shadow-[3px_3px_0_0_#000]">
        <div className="flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-[#FF9900] animate-spin" />
          <span className="font-bold text-xs uppercase text-[#7A95D6]">MATCH COUNTDOWN</span>
        </div>
        <div className="text-2xl sm:text-3xl font-black text-[#FF9900] tracking-widest bg-[#080D1A] px-5 py-1 border border-[#FF5500]/50 shadow-[0_0_15px_rgba(255, 85, 0,0.3)]">
          {formatTime(timeLeft)}
        </div>
        <div className="text-right text-[11px] hidden sm:block">
          <span className="text-[#FF5500] font-black">AI JUDGE ENGAGED</span>
          <div className="text-[#64748B]">ON-DEVICE 60 FPS INFERENCE</div>
        </div>
      </div>

      {/* Split-Screen Battle HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Player 1 HUD (YOU) */}
        <div className="border-3 border-black bg-[#0B1224] p-3 relative shadow-[4px_4px_0_0_#FF5500]">
          {/* Header Strip */}
          <div className="flex items-center justify-between border-b border-black pb-2 mb-2 bg-[#FF5500] text-white p-2 font-mono-code font-bold text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-black text-[#FF9900] px-1.5 py-0.5 border border-black">YOU</span>
              <span className="tracking-wide">@TITAN_RAW (UID #8921)</span>
            </div>
            <div className="bg-black text-[#FF9900] px-2 py-0.5 text-[10px]">
              18MS PING
            </div>
          </div>

          {/* Viewport Mock */}
          <div className="relative w-full aspect-video bg-[#03060E] border-2 border-black flex flex-col justify-between p-2 overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#FF5500_1.5px,transparent_1.5px)] [background-size:16px_16px]" />
            
            {/* Skeletal Pose Simulation */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-[#FF9900] stroke-2" fill="none">
              <circle cx="35%" cy="38%" r="7" className="fill-[#FF5500]/40 stroke-[#FF9900] stroke-2" />
              <line x1="35%" y1="44%" x2="42%" y2="52%" strokeDasharray="3 3" />
              <line x1="42%" y1="52%" x2="52%" y2="56%" />
              <circle cx="42%" cy="52%" r="4" className="fill-[#FF5500]" />
              <line x1="52%" y1="56%" x2="60%" y2="70%" />
              <circle cx="52%" cy="56%" r="4" className="fill-[#FF9900]" />
              <line x1="60%" y1="70%" x2="68%" y2="78%" />
              <circle cx="60%" cy="70%" r="4" className="fill-[#FF5500]" />
              <line x1="10%" y1="80%" x2="90%" y2="80%" stroke="#FF5500" strokeWidth="1.5" strokeDasharray="4 4" />
            </svg>

            {/* Badges */}
            <div className="relative z-10 flex items-center justify-between">
              <span className="bg-[#040711]/90 text-[#FF9900] border border-[#FF5500]/60 px-2 py-0.5 font-mono-code text-[10px] font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#FF9900]" />
                33 NODES LOCKED
              </span>
              <span className={`px-2 py-0.5 font-mono-code text-[10px] font-bold border border-black ${
                repStatus === 'VALID' ? 'bg-[#FF5500] text-white' : 'bg-[#EF4444] text-white'
              }`}>
                {repStatus === 'VALID' ? 'CLEAN LOCKOUT' : repStatus === 'HALF_REP' ? 'HALF REP - NO COUNT' : 'FORM SAGGING'}
              </span>
            </div>

            {/* Depth meter bar */}
            <div className="relative z-10 bg-[#040711]/90 border border-[#142347] p-1.5 mt-auto">
              <div className="flex justify-between text-[10px] font-mono-code text-white font-bold mb-1">
                <span>DEPTH: {playerDepth}%</span>
                <span className={playerDepth >= 85 ? 'text-[#FF9900]' : 'text-[#EF4444]'}>
                  {playerDepth >= 85 ? '90° CRITERIA MET' : 'SHALLOW EXTENSION'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#080D1A] border border-black relative">
                <div
                  className={`h-full transition-all duration-300 ${
                    playerDepth >= 85 ? 'bg-[#FF5500]' : 'bg-[#EF4444]'
                  }`}
                  style={{ width: `${playerDepth}%` }}
                />
                <div className="absolute top-0 bottom-0 left-[85%] w-1 bg-white" />
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono-code">
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">VALID REPS</div>
              <div className="text-3xl font-black text-[#FF9900]">{playerReps}</div>
            </div>
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">REP STREAK</div>
              <div className="text-3xl font-black text-white flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 text-[#FF5500]" />
                {streakCount}
              </div>
            </div>
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">CADENCE</div>
              <div className="text-2xl font-black text-white">1.8s</div>
            </div>
          </div>
        </div>

        {/* Player 2 HUD (OPPONENT) */}
        <div className="border-3 border-black bg-[#0B1224] p-3 relative shadow-[4px_4px_0_0_#000]">
          {/* Header Strip */}
          <div className="flex items-center justify-between border-b border-black pb-2 mb-2 bg-[#0E1B38] text-white p-2 font-mono-code font-bold text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-black text-[#8EA8F5] px-1.5 py-0.5 border border-black">OPPONENT</span>
              <span className="tracking-wide">@SHADOW_FIST (UID #4402)</span>
            </div>
            <div className="bg-black text-[#8EA8F5] px-2 py-0.5 text-[10px]">
              24MS PING
            </div>
          </div>

          {/* Viewport Mock */}
          <div className="relative w-full aspect-video bg-[#03060E] border-2 border-black flex flex-col justify-between p-2 overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#FF5500_1.5px,transparent_1.5px)] [background-size:16px_16px]" />

            <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-[#4E6CB5] stroke-2" fill="none">
              <circle cx="38%" cy="40%" r="7" className="fill-[#FF5500]/20 stroke-[#4E6CB5] stroke-2" />
              <line x1="38%" y1="46%" x2="45%" y2="54%" strokeDasharray="3 3" />
              <line x1="45%" y1="54%" x2="54%" y2="58%" />
              <circle cx="45%" cy="54%" r="4" className="fill-[#FF5500]" />
              <line x1="54%" y1="58%" x2="62%" y2="72%" />
              <circle cx="54%" cy="58%" r="4" className="fill-[#4E6CB5]" />
              <line x1="62%" y1="72%" x2="70%" y2="80%" />
              <circle cx="62%" cy="72%" r="4" className="fill-[#FF5500]" />
              <line x1="10%" y1="80%" x2="90%" y2="80%" stroke="#FF5500" strokeWidth="1.5" strokeDasharray="4 4" />
            </svg>

            <div className="relative z-10 flex items-center justify-between">
              <span className="bg-[#040711]/90 text-[#8EA8F5] border border-[#142347] px-2 py-0.5 font-mono-code text-[10px] font-bold">
                AFFILIATION: CULT.FIT BLR
              </span>
              <span className="bg-[#FF5500]/20 text-[#FF9900] border border-[#FF5500]/60 px-2 py-0.5 font-mono-code text-[10px] font-bold">
                STREAK: 8
              </span>
            </div>

            {/* Depth meter bar */}
            <div className="relative z-10 bg-[#040711]/90 border border-[#142347] p-1.5 mt-auto">
              <div className="flex justify-between text-[10px] font-mono-code text-white font-bold mb-1">
                <span>DEPTH: {rivalDepth}%</span>
                <span className={rivalDepth >= 85 ? 'text-[#FF9900]' : 'text-[#8EA8F5]'}>
                  {rivalDepth >= 85 ? '90° CRITERIA MET' : 'SHALLOW'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#080D1A] border border-black relative">
                <div
                  className={`h-full transition-all duration-300 ${
                    rivalDepth >= 85 ? 'bg-[#FF5500]' : 'bg-[#4E6CB5]'
                  }`}
                  style={{ width: `${rivalDepth}%` }}
                />
                <div className="absolute top-0 bottom-0 left-[85%] w-1 bg-white" />
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono-code">
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">VALID REPS</div>
              <div className="text-3xl font-black text-white">{rivalReps}</div>
            </div>
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">DIFF DELTA</div>
              <div className={`text-2xl font-black ${playerReps >= rivalReps ? 'text-[#FF9900]' : 'text-[#EF4444]'}`}>
                {playerReps >= rivalReps ? `+${playerReps - rivalReps}` : `-${rivalReps - playerReps}`}
              </div>
            </div>
            <div className="bg-[#040711] border-2 border-black p-2">
              <div className="text-[10px] text-[#7A95D6]">FLAGGING</div>
              <button className="bg-[#0C1630] hover:bg-[#FF5500] text-[#C2D4FF] hover:text-white text-[10px] font-bold py-1 px-1.5 border border-black w-full transition-colors cursor-pointer flex items-center justify-center gap-1">
                <AlertTriangle className="w-3 h-3 text-[#FF9900]" />
                REPORT
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
