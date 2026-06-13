import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Heart, Activity, Play, Square, Volume2 } from 'lucide-react';

export default function BreathingExercise({ onClose }: { onClose?: () => void }) {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale' | 'holdOut'>('inhale');
  const [timeLeft, setTimeLeft] = useState(60); // 1 minute
  const [instruction, setInstruction] = useState('Press Play to seek stillness');

  useEffect(() => {
    let timer: any;
    let breathTimer: any;

    if (isActive) {
      // General 60s countdown
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsActive(false);
            setInstruction('Deep grounding complete. You are centered. 🌸');
            return 60;
          }
          return prev - 1;
        });
      }, 1000);

      // Box breathing cycle: 4s inhale, 4s hold, 4s exhale, 4s hold
      const runBreathingCycle = () => {
        setPhase('inhale');
        setInstruction('Breathe In deeply... Feel the strength fill you');
        
        breathTimer = setTimeout(() => {
          setPhase('hold');
          setInstruction('Hold it gently... Keep the energy still');
          
          breathTimer = setTimeout(() => {
            setPhase('exhale');
            setInstruction('Sigh it out entirely... Release the self-doubt');
            
            breathTimer = setTimeout(() => {
              setPhase('holdOut');
              setInstruction('Empty and peaceful... Just exist here');
            }, 4000);
          }, 4000);
        }, 4000);
      };

      runBreathingCycle();
      const intervalBreathing = setInterval(runBreathingCycle, 16000);

      return () => {
        clearInterval(timer);
        clearInterval(intervalBreathing);
        clearTimeout(breathTimer);
      };
    } else {
      setInstruction('Press Start to begin a 1-minute conscious breathing reset');
    }
  }, [isActive]);

  const handleStart = () => {
    setIsActive(true);
    setTimeLeft(60);
  };

  const handleStop = () => {
    setIsActive(false);
    setTimeLeft(60);
    setPhase('inhale');
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-indigo-500/20 p-6 rounded-3xl shadow-xl space-y-6 text-center text-slate-100 max-w-md mx-auto">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-1.5 text-indigo-400 font-mono text-xs uppercase tracking-wider">
          <Activity className="w-4 h-4 animate-pulse" />
          <span>Infinite Breath Grounder</span>
        </div>
        {timeLeft < 60 && (
          <span className="font-mono text-xs px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded text-indigo-300">
            {timeLeft}s remaining
          </span>
        )}
      </div>

      <div className="py-10 flex flex-col items-center justify-center relative">
        {/* Breathing Circle Animation */}
        <AnimatePresence>
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* outer expanding glow */}
            <motion.div
              animate={{
                scale: phase === 'inhale' ? 1.6 : phase === 'hold' ? 1.6 : 1.0,
                opacity: phase === 'inhale' ? 0.35 : phase === 'hold' ? 0.5 : 0.15,
              }}
              transition={{ duration: 4, ease: 'easeInOut' }}
              className="absolute inset-0 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full blur-xl"
            />

            {/* inner solid orb */}
            <motion.div
              animate={{
                scale: phase === 'inhale' ? 1.35 : phase === 'hold' ? 1.35 : 1.0,
              }}
              transition={{ duration: 4, ease: 'easeInOut' }}
              className="absolute w-28 h-28 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 border border-white/20 rounded-full shadow-lg flex items-center justify-center"
            >
              <Heart className={`w-10 h-10 text-white/95 ${isActive ? 'animate-pulse' : ''}`} />
            </motion.div>
          </div>
        </AnimatePresence>

        <p className="mt-8 text-base font-sans font-medium text-indigo-200 h-12 flex items-center justify-center px-4">
          {instruction}
        </p>
      </div>

      <div className="flex gap-3 justify-center">
        {!isActive ? (
          <button
            onClick={handleStart}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 px-6 py-3 rounded-xl font-sans font-medium hover:scale-[1.02] active:scale-[0.98] transition-all text-white text-sm shadow-md shadow-indigo-500/10"
          >
            <Play className="w-4 h-4 fill-white text-white" /> Start Grounding
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="flex items-center gap-2 bg-slate-950 border border-slate-800 hover:bg-slate-905 px-6 py-3 rounded-xl font-sans font-medium transition-colors text-slate-350 text-sm"
          >
            <Square className="w-4 h-4 fill-slate-350 text-slate-350" /> End Early
          </button>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 px-4 py-3 rounded-xl transition-colors font-sans text-sm"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
}
