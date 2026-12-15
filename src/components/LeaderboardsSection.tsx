import React, { useState } from 'react';
import { Building2, MapPin, Flame } from 'lucide-react';
import { MOCK_LEADERBOARD } from '../data/content';

export const LeaderboardsSection: React.FC = () => {
  const [activeScope, setActiveScope] = useState<'NATIONAL' | 'STATE' | 'COLLEGES'>('NATIONAL');

  return (
    <section id="leaderboard" className="w-full py-12 bg-transparent ">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl p-6 mb-6 shadow-[0_20px_50px_-15px_rgba(255,85,0,0.146)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FF5500] text-[#F5F6FA] font-mono-code font-bold text-xs px-2.5 py-0.5 border border-black uppercase">
                O2 & O3 SPECS
              </span>
              <span className="text-xs font-mono-code text-[#FFAA00]">
                ALL-INDIA & REGIONAL RANKS
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-[#F5F6FA]">
              LEADERBOARDS & GYM GUILDS
            </h2>
          </div>

          {/* Scope Filters */}
          <div className="flex items-center gap-1.5 font-mono-code text-xs font-bold">
            <button
              onClick={() => setActiveScope('NATIONAL')}
              className={`px-3 py-1.5 border border-black cursor-pointer transition-all ${
                activeScope === 'NATIONAL' ? 'bg-[#FF5500] text-[#F5F6FA]' : 'bg-[#050509] text-[#767CA3] hover:text-[#F5F6FA]'
              }`}
            >
              ALL-INDIA
            </button>
            <button
              onClick={() => setActiveScope('STATE')}
              className={`px-3 py-1.5 border border-black cursor-pointer transition-all ${
                activeScope === 'STATE' ? 'bg-[#FF5500] text-[#F5F6FA]' : 'bg-[#050509] text-[#767CA3] hover:text-[#F5F6FA]'
              }`}
            >
              STATE
            </button>
            <button
              onClick={() => setActiveScope('COLLEGES')}
              className={`px-3 py-1.5 border border-black cursor-pointer transition-all ${
                activeScope === 'COLLEGES' ? 'bg-[#FF5500] text-[#F5F6FA]' : 'bg-[#050509] text-[#767CA3] hover:text-[#F5F6FA]'
              }`}
            >
              GYMS & COLLEGES
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#0A0B14] border border-[#B4B9D6]/10 rounded-2xl shadow-[0_16px_40px_-15px_rgba(5,5,9,0.764)] overflow-hidden">
          <div className="bg-[#050509] text-[#767CA3] font-mono-code text-xs font-bold px-4 py-3 border-b border-[#B4B9D6]/10 grid grid-cols-12 gap-2 uppercase">
            <div className="col-span-1 text-center">POS</div>
            <div className="col-span-5 sm:col-span-4">ATHLETE & UID</div>
            <div className="col-span-3 sm:col-span-3 hidden sm:block">AFFILIATION</div>
            <div className="col-span-3 sm:col-span-2 text-center">RATING</div>
            <div className="col-span-3 sm:col-span-2 text-right">WIN STREAK</div>
          </div>

          <div className="divide-y divide-[#232742] font-mono-code text-xs">
            {MOCK_LEADERBOARD.map((user) => (
              <div
                key={user.rank}
                className="grid grid-cols-12 gap-2 items-center px-4 py-3 hover:bg-[#111322] transition-colors"
              >
                <div className="col-span-1 text-center">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 font-bold border border-black text-xs ${
                      user.rank === 1
                        ? 'bg-[#FF5500] text-[#F5F6FA]'
                        : user.rank === 2
                        ? 'bg-[#FFAA00] text-[#050509]'
                        : user.rank === 3
                        ? 'bg-[#5E68B8] text-[#F5F6FA]'
                        : 'bg-[#050509] text-[#767CA3]'
                    }`}
                  >
                    #{user.rank}
                  </span>
                </div>

                <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[#FF5500]/25 border border-[#FF5500] shrink-0 flex items-center justify-center font-bold text-[#FFAA00] text-xs">
                    {user.username.slice(0, 2)}
                  </div>
                  <div className="truncate">
                    <div className="font-bold text-[#F5F6FA] text-xs truncate flex items-center gap-1.5">
                      <span>{user.username}</span>
                      {user.rank <= 3 && <Flame className="w-3.5 h-3.5 text-[#FFAA00] inline" />}
                    </div>
                    <span className="text-[10px] text-[#767CA3]">
                      {user.badge}
                    </span>
                  </div>
                </div>

                <div className="col-span-3 sm:col-span-3 hidden sm:flex flex-col text-[#B4B9D6]">
                  <div className="text-[#F5F6FA] text-xs truncate flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-[#FFAA00] shrink-0" />
                    <span>{user.gym}</span>
                  </div>
                  <div className="text-[10px] text-[#767CA3] flex items-center gap-1">
                    <MapPin className="w-2.5 h-2.5" />
                    <span>{user.state}</span>
                  </div>
                </div>

                <div className="col-span-3 sm:col-span-2 text-center">
                  <div className="font-bold text-xs text-[#FFAA00]">{user.rating} RP</div>
                  <div className="text-[10px] text-[#767CA3]">{user.totalReps.toLocaleString()} REPS</div>
                </div>

                <div className="col-span-3 sm:col-span-2 text-right">
                  <span className="inline-block bg-[#050509] text-[#FFAA00] border border-[#FF5500]/40 px-2 py-0.5 font-bold text-xs">
                    {user.winStreak}W
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
