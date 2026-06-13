import { motion } from 'motion/react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from 'recharts';
import { useSakhiStore, BADGE_DEFINITIONS } from '../store';
import { Award, Flame, Calendar, Sparkles, LayoutGrid, CheckCircle } from 'lucide-react';

export default function MoodJourney() {
  const journals = useSakhiStore((state) => state.journals);
  const user = useSakhiStore((state) => state.userProfile);
  const achievements = useSakhiStore((state) => state.achievements);

  // 1. Prepare Mood Journey Timeline
  // Translate journals to graph coordinate points
  const moodHistory = [...journals]
    .reverse()
    .slice(-7) // last 7 journals
    .map((j) => {
      const date = new Date(j.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' });
      
      // Calculate a "motivation level" scalar 1 to 5 based on keywords
      const trend = j.analysis?.motivationTrend;
      let score = 3; // stable
      if (trend === 'rising') score = 5;
      if (trend === 'dipping') score = 1.5;

      const emotionsStr = j.analysis?.emotions ? j.analysis.emotions.join(', ') : 'Calm';

      return {
        date,
        Motivation: score,
        emotions: emotionsStr,
      };
    });

  // Fallback if no entries
  const defaultMoodData = [
    { date: 'Initial', Motivation: 3, emotions: 'Neutral' },
  ];
  const chartData = moodHistory.length > 0 ? moodHistory : defaultMoodData;

  // 2. Prepare Consistency Data (Count entries by weekdays)
  const weekdaysObj = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  journals.forEach((j) => {
    const day = new Date(j.createdAt).toLocaleDateString([], { weekday: 'short' });
    if (day in weekdaysObj) {
      weekdaysObj[day as keyof typeof weekdaysObj] += 1;
    }
  });
  const consistencyData = Object.entries(weekdaysObj).map(([day, count]) => ({
    day,
    Journals: count,
  }));

  return (
    <div className="space-y-6" id="dashboard-tab-content">
      {/* Upper stats grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Streak card */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-slate-500 font-mono text-xs uppercase tracking-wider">
              Study Streak
            </span>
            <h4 className="text-3xl font-bold font-sans text-indigo-300">
              {user?.streak || 0} consecutive days
            </h4>
            <p className="text-slate-450 text-xs font-sans">
              Consistently training for {user?.examType || 'your dream'}
            </p>
          </div>
          <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400">
            <Flame className="w-6 h-6 animate-pulse fill-indigo-400/20" />
          </div>
        </div>

        {/* Total logs */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-slate-500 font-mono text-xs uppercase tracking-wider">
              Journaling Consistency
            </span>
            <h4 className="text-3xl font-bold font-sans text-purple-300">
              {journals.length} logs
            </h4>
            <p className="text-slate-450 text-xs font-sans">
              Emotional vents submitted to Sakhi
            </p>
          </div>
          <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-full flex items-center justify-center text-purple-400">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Milestones badge count */}
        <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-slate-500 font-mono text-xs uppercase tracking-wider">
              Milestone Accomplishments
            </span>
            <h4 className="text-3xl font-bold font-sans text-pink-300">
              {achievements.length} Badges
            </h4>
            <p className="text-slate-450 text-xs font-sans">
              Unlocked rewards for persistence
            </p>
          </div>
          <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 rounded-full flex items-center justify-center text-pink-400">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Graphs block */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Motivation level timeline */}
        <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-md font-sans font-semibold text-indigo-200">
              Emotional Growth Timeline
            </h4>
            <p className="text-slate-500 text-xs">
              Tracing structural support & motivation indexes (rising vs dipping)
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMot" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis stroke="#475569" fontSize={11} domain={[0, 5]} tickCount={6} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                  labelStyle={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: '11px' }}
                  itemStyle={{ color: '#818cf8', fontSize: '13px' }}
                  formatter={(value: any, name: string, props: any) => [
                    `Motivation Score: ${value}/5`,
                    `Feelings: ${props.payload.emotions}`,
                  ]}
                />
                <Area type="monotone" dataKey="Motivation" stroke="#818cf8" strokeWidth={2} fillOpacity={1} fill="url(#colorMot)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Frequency Bar Chart */}
        <div className="bg-slate-900/30 border border-slate-800/80 p-5 rounded-2xl space-y-4">
          <div className="space-y-0.5">
            <h4 className="text-md font-sans font-semibold text-purple-200">
              Journal Weekday Frequency
            </h4>
            <p className="text-slate-500 text-xs">
              Week-wise count of journal completions & reflection actions
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={consistencyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
                  itemStyle={{ color: '#c084fc', fontSize: '13px' }}
                />
                <Bar dataKey="Journals" radius={[4, 4, 0, 0]}>
                  {consistencyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.Journals > 0 ? '#c084fc' : '#334155'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Badges Achievement Library */}
      <div className="bg-slate-900/20 border border-slate-800/60 p-6 rounded-2xl space-y-4">
        <h4 className="text-md font-sans font-semibold text-indigo-200">
          Unlocked Sanctuary Seals (Achievements)
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {BADGE_DEFINITIONS.map((def) => {
            const unlocked = achievements.find((a) => a.badgeType === def.badgeType);
            return (
              <div
                key={def.badgeType}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  unlocked
                    ? 'bg-indigo-950/20 border-indigo-500/40 text-indigo-100 shadow-inner'
                    : 'bg-slate-950/40 border-slate-900 text-slate-600'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono tracking-wider font-semibold uppercase text-slate-500">
                      Seal
                    </span>
                    {unlocked ? (
                      <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                        UNLOCKED
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-700 font-mono">
                        LOCKED
                      </span>
                    )}
                  </div>
                  <h5 className={`font-sans font-bold text-sm ${unlocked ? 'text-indigo-200' : 'text-slate-500'}`}>
                    {def.title}
                  </h5>
                  <p className="text-xs font-sans leading-relaxed text-slate-400">
                    {def.description}
                  </p>
                </div>

                {unlocked && (
                  <div className="mt-4 pt-2 border-t border-indigo-500/10 text-[10px] font-mono text-slate-500 flex items-center justify-between">
                    <span>Unlocked At</span>
                    <span>{new Date(unlocked.unlockedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
