import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSakhiStore } from '../store';
import { isFirebaseActive } from '../firebase';
import { Sparkles, ArrowRight, ArrowLeft, Gamepad2, Compass, Award, ShieldAlert, Heart } from 'lucide-react';

export default function Onboarding() {
  const onboardUser = useSakhiStore((state) => state.onboardUser);
  const firebaseUser = useSakhiStore((state) => state.firebaseUser);
  const loginWithGoogle = useSakhiStore((state) => state.loginWithGoogle);
  const isAuthLoading = useSakhiStore((state) => state.isAuthLoading);
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');

  // Pre-fill name from Google Auth when logged in
  useEffect(() => {
    if (firebaseUser?.displayName && !name) {
      setName(firebaseUser.displayName);
    }
  }, [firebaseUser, name]);
  const [examType, setExamType] = useState<'JEE' | 'NEET' | 'UPSC' | 'CAT' | 'GATE' | 'CUET' | 'Other' | ''>('');
  const [targetDate, setTargetDate] = useState('');
  const [dreamGoal, setDreamGoal] = useState('');
  const [stressFactors, setStressFactors] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [welcomeLetter, setWelcomeLetter] = useState('');

  const EXAM_OPTIONS = ['JEE', 'NEET', 'UPSC', 'CAT', 'GATE', 'CUET', 'Other'];
  const STRESS_OPTIONS = [
    'Mock Tests',
    'Time Management',
    'Difficult Subjects',
    'Family Expectations',
    'Self-Doubt',
    'Lack of Motivation',
  ];

  const toggleStress = (option: string) => {
    if (stressFactors.includes(option)) {
      setStressFactors(stressFactors.filter((item) => item !== option));
    } else {
      setStressFactors([...stressFactors, option]);
    }
  };

  const handleNext = async () => {
    if (step === 1 && !name.trim()) return;
    if (step === 2 && (!examType || !targetDate)) return;
    if (step === 3 && !dreamGoal.trim()) return;
    if (step === 4 && stressFactors.length === 0) return;

    if (step === 4) {
      setIsGenerating(true);
      setStep(5);
      // Simulate generating beautiful warm AI greeting
      setTimeout(() => {
        setWelcomeLetter(
          `Hey ${name}, \n\nI am really excited to be part of your ${examType} journey. \n\nWhenever things feel overwhelming, remember you don't have to go through it alone. I'll always be here, for every mock test, every setback, and every victory. Let's make your dream of reaching "${dreamGoal}" a beautiful reality together. \n\nYour companion,\nSakhi 🌸`
        );
        setIsGenerating(false);
      }, 1800);
    } else if (step === 5) {
      // onboard state triggers
      await onboardUser(name, examType as any, targetDate, dreamGoal, stressFactors);
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 overflow-hidden select-none">
      {/* Decorative Blob Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-900/10 rounded-full blur-[120px] animate-pulse-soft pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-900/10 rounded-full blur-[140px] animate-pulse-soft pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl">
        {/* Sleek Step capsules indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                s === step
                  ? 'w-10 bg-gradient-to-r from-indigo-500 to-purple-550 shadow-[0_0_10px_rgba(99,102,241,0.4)]'
                  : s < step
                  ? 'w-2.5 bg-indigo-500/55'
                  : 'w-2.5 bg-slate-800'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 1: WELCOME */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl space-y-8 relative overflow-hidden"
              id="onboarding-step-1"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500" />
              <div className="space-y-4">
                <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 border border-indigo-400/20 text-2xl">
                  🌸
                </div>
                <h1 className="text-4xl md:text-5xl font-sans font-extrabold tracking-tight bg-gradient-to-r from-slate-100 via-indigo-200 to-slate-200 bg-clip-text text-transparent">
                  I'm Sakhi.
                </h1>
                <p className="text-slate-400 text-base md:text-lg leading-relaxed font-sans font-light">
                  I am your compassionate study-partner. I'll stay with you through deep mechanical analysis of mock stress, daily burnout tracking, and your dreams. Let's start with your name.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono font-medium tracking-wider text-indigo-400 uppercase block text-left">
                  Your display name / निकनेम
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Kabir or Priya"
                  className="w-full bg-slate-950/80 border border-slate-800/80 focus:border-indigo-500/80 focus:ring-4 focus:ring-indigo-500/10 rounded-2xl px-5 py-4 outline-none text-slate-100 font-sans transition-all placeholder:text-slate-700 text-md focus:shadow-[0_0_20px_rgba(99,102,241,0.05)]"
                  autoFocus
                />
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleNext}
                  disabled={!name.trim()}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-sans font-semibold py-4 rounded-2xl transition-all shadow-xl hover:shadow-indigo-500/10 flex items-center justify-center gap-2 cursor-pointer cursor-pointer hover:scale-[1.01]"
                  id="btn-next-st1"
                >
                  Proceed to details <ArrowRight className="w-4.5 h-4.5" />
                </button>

                {isFirebaseActive && !firebaseUser && (
                  <div className="p-5 bg-indigo-500/5 border border-indigo-550/10 rounded-2xl text-center space-y-3.5">
                    <p className="text-xs text-slate-450 leading-relaxed">
                      Sync live stats: Connect your Google account to secure your emotional milestones and exam logs in the cloud.
                    </p>
                    <button
                      onClick={async () => {
                        try {
                          await loginWithGoogle();
                        } catch (err) {
                          console.error(err);
                        }
                      }}
                      disabled={isAuthLoading}
                      className="w-full bg-slate-950 hover:bg-slate-900 text-xs font-sans font-semibold text-slate-300 border border-slate-800 hover:border-indigo-500/30 py-3 px-4 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 shadow-inner"
                    >
                      {isAuthLoading ? (
                        <div className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <span>Connect Google Account</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 2: EXAM TARGET */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl space-y-6 relative overflow-hidden"
              id="onboarding-step-2"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500" />
              <div className="space-y-2 text-left">
                <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest block font-semibold">
                  Exam Milestone
                </span>
                <h2 className="text-3xl font-sans font-bold tracking-tight text-white">
                  Which battle are you in?
                </h2>
                <p className="text-slate-450 text-sm leading-relaxed">
                  Choose the high-stakes competitive goal you are training for to customize your companion whispers.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 py-1">
                {EXAM_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setExamType(opt as any)}
                    className={`px-4 py-3.5 rounded-2xl border text-sm font-sans font-semibold transition-all cursor-pointer ${
                      examType === opt
                        ? 'bg-indigo-600/25 border-indigo-400 text-indigo-100 shadow-[0_0_15px_rgba(99,102,241,0.15)] ring-1 ring-indigo-400'
                        : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:border-slate-750 hover:bg-slate-900/80 hover:text-slate-200'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="space-y-2 text-left">
                <label className="text-xs font-mono text-indigo-450 uppercase tracking-wider block font-semibold">
                  Target Exam Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-850/80 focus:border-indigo-500/80 focus:ring-4 focus:ring-indigo-500/15 rounded-2xl px-4 py-3.5 outline-none text-slate-100 transition-all font-sans text-sm focus:shadow-[0_0_20px_rgba(99,102,241,0.05)]"
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  onClick={handleBack}
                  className="bg-slate-950/60 border border-slate-850 hover:bg-slate-900 border-slate-800 text-slate-450 hover:text-slate-200 p-4 rounded-2xl transition-all cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  disabled={!examType || !targetDate}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-sans font-semibold px-6 py-4 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
                >
                  Ambition Parameters <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: DREAM GOAL */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl space-y-6 relative overflow-hidden"
              id="onboarding-step-3"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500" />
              <div className="space-y-2 text-left">
                <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest block font-semibold">
                  Beacon Light
                </span>
                <h2 className="text-3xl font-sans font-bold tracking-tight text-white animate-pulse-slow">
                  What is your absolute dream goal?
                </h2>
                <p className="text-slate-450 text-sm leading-relaxed">
                  Be bold, Kabir. IIT Bombay, IAS Officer, or AIIMS Delhi? This acts as our emotional North Star on the darkest cram nights.
                </p>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  value={dreamGoal}
                  onChange={(e) => setDreamGoal(e.target.value)}
                  placeholder="e.g., IIT Bombay CSE, Rank Under 500, AIIMS Delhi"
                  className="w-full bg-slate-950/80 border border-slate-850/80 focus:border-indigo-500/80 focus:ring-4 focus:ring-indigo-500/15 rounded-2xl px-5 py-4 outline-none text-slate-100 font-sans transition-all text-lg placeholder:text-slate-700 text-left focus:shadow-[0_0_25px_rgba(99,102,241,0.05)]"
                  autoFocus
                />
                <div className="text-xs text-slate-500 font-sans space-y-2 text-left bg-slate-950/30 p-3 rounded-xl border border-slate-900">
                  <span className="font-medium text-indigo-455">Popular beacons to inspire you:</span>
                  <div className="flex flex-wrap gap-1.5 font-mono pt-1">
                    <span className="bg-slate-950/80 border border-slate-850 px-2 py-1 rounded text-[10px] text-slate-400">IIT Bombay Computer Science</span>
                    <span className="bg-slate-950/80 border border-slate-850 px-2 py-1 rounded text-[10px] text-slate-400">IAS Officer / Under 50 Rank</span>
                    <span className="bg-slate-950/80 border border-slate-850 px-2 py-1 rounded text-[10px] text-slate-400">AIIMS New Delhi Merit Seat</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleBack}
                  className="bg-slate-950/60 border border-slate-850 hover:bg-slate-905 text-slate-450 hover:text-slate-200 p-4 rounded-2xl transition-colors cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  disabled={!dreamGoal.trim()}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-sans font-semibold px-6 py-4 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
                >
                  Define Stressors <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: STRESS CHANNELS */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl space-y-6 relative overflow-hidden"
              id="onboarding-step-4"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500" />
              <div className="space-y-2 text-left">
                <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest block font-semibold">
                  Vulnerability Check
                </span>
                <h2 className="text-3xl font-sans font-bold tracking-tight text-white">
                  What triggers your anxiety?
                </h2>
                <p className="text-slate-450 text-sm leading-relaxed">
                  Let's call them out. We'll monitor these closely through daily study entries to protect you from heavy exhaustion. (Select all that apply)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 py-1">
                {STRESS_OPTIONS.map((opt) => {
                  const isChecked = stressFactors.includes(opt);
                  return (
                    <button
                      key={opt}
                      onClick={() => toggleStress(opt)}
                      className={`text-left p-4 rounded-2xl border font-sans text-sm transition-all flex items-center justify-between cursor-pointer ${
                        isChecked
                          ? 'bg-indigo-950/25 border-indigo-500 text-indigo-200/90 shadow-inner'
                          : 'bg-slate-950/60 border-slate-850 text-slate-400 hover:border-slate-750 hover:bg-slate-900/90 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-medium">{opt}</span>
                      <div
                        className={`w-4 h-4 rounded-full border transition-all flex items-center justify-center ${
                          isChecked ? 'border-indigo-455 bg-indigo-500' : 'border-slate-700 bg-transparent'
                        }`}
                      >
                        {isChecked && (
                          <div className="w-1.5 h-1.5 bg-slate-950 rounded-full" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleBack}
                  className="bg-slate-950/60 border border-slate-850 hover:bg-slate-900 text-slate-450 hover:text-slate-200 p-4 rounded-2xl transition-colors cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  disabled={stressFactors.length === 0}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-505 disabled:opacity-30 text-white font-sans font-semibold px-6 py-4 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
                >
                  Meet My Sakhi <ArrowRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 5: PERSONALIZED GREETING LETTER */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="bg-slate-900/45 backdrop-blur-2xl border border-slate-800/80 p-8 rounded-3xl shadow-2xl shadow-indigo-550/5 text-center space-y-6 relative overflow-hidden"
              id="onboarding-step-5"
            >
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500" />
              {isGenerating ? (
                <div className="py-14 space-y-6 flex flex-col items-center">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-indigo-500/10 border-t-indigo-500 rounded-full animate-spin" />
                    <Sparkles className="w-6 h-6 text-indigo-400 absolute top-5 left-5 animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-sans font-semibold text-indigo-200 tracking-tight">
                      Weaving our companion link...
                    </h3>
                    <p className="text-slate-500 text-xs font-mono">
                      Forming personalized emotional parameters in active memory
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="w-14 h-14 bg-pink-500/10 border border-pink-500/20 rounded-full flex items-center justify-center mx-auto text-pink-400">
                    <Heart className="w-6 h-6 fill-pink-500/20 animate-pulse" />
                  </div>

                  <h3 className="text-2xl font-bold font-sans text-slate-100 tracking-tight">
                    Sakhi is Ready
                  </h3>

                  {/* Elegant editorial card envelope represent */}
                  <div className="bg-gradient-to-b from-slate-950 to-slate-900/90 border border-slate-800 p-6 md:p-8 rounded-2xl text-left font-serif text-slate-350 text-sm md:text-base leading-relaxed whitespace-pre-line shadow-inner max-h-72 overflow-y-auto selection:bg-pink-500/20">
                    <div className="text-[10px] font-mono tracking-widest text-[#94a3b8]/50 uppercase mb-4 border-b border-slate-800/50 pb-2">
                      Personalized Welcome Sealed 🌸
                    </div>
                    {welcomeLetter}
                  </div>

                  <button
                    onClick={handleNext}
                    className="w-full bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 hover:from-indigo-400 hover:to-purple-500 text-white font-sans font-bold px-6 py-4 rounded-xl transition-all shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2 text-md hover:scale-[1.01] cursor-pointer"
                  >
                    Enter My Sanctuary <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
