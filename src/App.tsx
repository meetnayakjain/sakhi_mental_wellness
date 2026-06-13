import { useState, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSakhiStore } from './store';
import { isFirebaseActive, auth, onAuthStateChanged } from './firebase';
import Onboarding from './components/Onboarding';
import BreathingExercise from './components/BreathingExercise';
import SpeechJournalRecorder from './components/SpeechJournalRecorder';
import MoodJourney from './components/MoodJourney';
import {
  Sparkles,
  Heart,
  Flame,
  Calendar,
  MessageSquare,
  BookOpen,
  Mail,
  Compass,
  Award,
  CircleAlert,
  Send,
  Volume2,
  VolumeX,
  LogOut,
  RefreshCw,
  Clock,
  Mic,
  Smile,
} from 'lucide-react';

export default function App() {
  const {
    isOnboarded,
    userProfile,
    journals,
    conversations,
    memories,
    insights,
    achievements,
    futureLetters,
    isChatLoading,
    isJournalLoading,
    isLetterLoading,
    isInsightLoading,
    sendMessageToSakhi,
    addJournalEntry,
    generateFutureLetter,
    loadHiddenPatterns,
    toggleComfortMode,
    clearConversation,
    signUserOut,
    setFirebaseUser,
    triggerInitialSync,
  } = useSakhiStore();

  useEffect(() => {
    if (!isFirebaseActive || !auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await triggerInitialSync(user.uid);
      }
    });
    return () => unsubscribe();
  }, [setFirebaseUser, triggerInitialSync]);

  const [activeTab, setActiveTab] = useState<'chat' | 'journal' | 'future' | 'sanctuary'>('chat');
  const [chatInput, setChatInput] = useState('');
  const [journalText, setJournalText] = useState('');
  const [journalMode, setJournalMode] = useState<'write' | 'voice'>('write');
  const [showBreather, setShowBreather] = useState(false);

  // Confetti Canvas references for small win celebrations
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // Chat scroll to bottom
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [conversations, isChatLoading]);

  // Handle local time greetings
  const [greeting, setGreeting] = useState('');
  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting('Good Morning');
    else if (hours < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  // Exam Countdown calculation
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  useEffect(() => {
    if (userProfile?.targetDate) {
      const target = new Date(userProfile.targetDate).getTime();
      const now = new Date().getTime();
      const diff = target - now;
      if (diff > 0) {
        setDaysLeft(Math.ceil(diff / (1000 * 60 * 60 * 24)));
      } else {
        setDaysLeft(0);
      }
    }
  }, [userProfile?.targetDate]);

  // Confetti celebration animation loop
  useEffect(() => {
    if (showConfetti && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const particles: Array<{
        x: number;
        y: number;
        color: string;
        r: number;
        d: number;
        tilt: number;
        tiltAngleIncremental: number;
        tiltAngle: number;
      }> = [];

      const colors = ['#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#818cf8', '#6366f1', '#10b981', '#34d399'];

      for (let i = 0; i < 120; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height - canvas.height,
          color: colors[Math.floor(Math.random() * colors.length)],
          r: Math.random() * 6 + 4,
          d: Math.random() * canvas.height,
          tilt: Math.random() * 10 - 5,
          tiltAngleIncremental: Math.random() * 0.07 + 0.02,
          tiltAngle: 0,
        });
      }

      let animationId: number;
      let frameCount = 0;

      const draw = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        frameCount++;

        particles.forEach((p, idx) => {
          p.tiltAngle += p.tiltAngleIncremental;
          p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
          p.x += Math.sin(p.tiltAngle);
          p.tilt = Math.sin(p.tiltAngle - idx / 3) * 15;

          ctx.beginPath();
          ctx.lineWidth = p.r;
          ctx.strokeStyle = p.color;
          ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
          ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
          ctx.stroke();

          // Reset fallen particles
          if (p.y > canvas.height) {
            particles[idx] = {
              ...p,
              x: Math.random() * canvas.width,
              y: -20,
              tilt: Math.random() * 10 - 5,
            };
          }
        });

        if (frameCount < 180) {
          animationId = requestAnimationFrame(draw);
        } else {
          setShowConfetti(false);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      };

      draw();
      return () => cancelAnimationFrame(animationId);
    }
  }, [showConfetti]);

  const handleSendMessage = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;
    const msg = chatInput;
    setChatInput('');
    await sendMessageToSakhi(msg);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (isChatLoading) return;
    await sendMessageToSakhi(promptText);
  };

  const handleVoiceJournalComplete = async (base64Data: string, mimeType: string) => {
    const entry = await addJournalEntry('[Voice recording submitted]', 'voice', base64Data);
    if (entry) {
      // Trigger confetti celebration if small win exists
      if (entry.analysis.smallWin || entry.analysis.motivationTrend === 'rising') {
        setShowConfetti(true);
      }
      setActiveTab('chat');
    }
  };

  const handleTextJournalSubmit = async () => {
    if (!journalText.trim() || isJournalLoading) return;
    const txt = journalText;
    setJournalText('');
    const entry = await addJournalEntry(txt, 'text');
    if (entry) {
      if (entry.analysis.smallWin || entry.analysis.motivationTrend === 'rising') {
        setShowConfetti(true);
      }
      setActiveTab('chat');
    }
  };

  const handleFutureSelfClick = async () => {
    const letter = await generateFutureLetter();
    if (letter) {
      setShowConfetti(true);
    }
  };

  if (!isOnboarded) {
    return <Onboarding />;
  }

  // Choose the visual canvas colors based on Comfort Mode
  const themeBgClasses = userProfile?.comfortMode
    ? 'bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-rose-950/70'
    : 'bg-gradient-to-br from-indigo-950 via-slate-950 to-purple-950';

  const borderGlowClasses = userProfile?.comfortMode
    ? 'border-rose-500/25 shadow-rose-500/5'
    : 'border-indigo-500/20 shadow-indigo-505/5';

  return (
    <div className={`min-h-screen ${themeBgClasses} text-slate-100 flex flex-col font-sans transition-colors duration-1000 overflow-x-hidden relative`}>
      {/* Confetti overlay */}
      {showConfetti && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none z-50 w-full h-full"
        />
      )}

      {/* Background Floating Orbs */}
      <div className={`absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full blur-[160px] pointer-events-none duration-1000 ${
        userProfile?.comfortMode ? 'bg-rose-500/5 animate-pulse-soft' : 'bg-indigo-500/10'
      }`} />
      <div className={`absolute bottom-0 right-1/4 w-[600px] h-[600px] rounded-full blur-[180px] pointer-events-none duration-1000 ${
        userProfile?.comfortMode ? 'bg-indigo-500/5' : 'bg-purple-500/5 animate-pulse-soft'
      }`} />

      {/* Header Bar */}
      <header className="relative z-10 border-b border-slate-900/80 bg-slate-950/60 backdrop-blur-xl px-4 sm:px-6 py-4.5 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 via-pink-500 to-purple-600 flex items-center justify-center text-white text-xl shadow-[0_0_20px_rgba(168,85,247,0.25)] ring-1 ring-white/10 select-none animate-pulse-soft">
            🌸
          </div>
          <div className="text-left">
            <h1 className="text-2xl font-bold font-sans tracking-tight text-white flex items-center gap-2">
              Sakhi
              {userProfile?.comfortMode ? (
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300 font-mono">
                  comfort mode
                </span>
              ) : (
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-mono">
                  live support
                </span>
              )}
            </h1>
            <p className="text-[11px] text-slate-400 font-sans tracking-wide">
              Dedicated partner for <span className="text-slate-350 font-semibold">{userProfile?.examType}</span> • Goal: <span className="text-slate-350 font-semibold">{userProfile?.dreamGoal}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Comfort Mode Manual toggle switch */}
          <button
            onClick={() => toggleComfortMode(!userProfile?.comfortMode)}
            className={`px-3.5 py-2.5 border rounded-xl text-xs font-sans font-semibold tracking-wide transition-all cursor-pointer flex items-center gap-1.5 ${
              userProfile?.comfortMode
                ? 'bg-rose-950/20 border-rose-500/30 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.05)]'
                : 'bg-slate-950/80 border-slate-850 text-slate-400 hover:text-indigo-300 hover:border-slate-700 hover:bg-slate-900/40'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>{userProfile?.comfortMode ? 'Active Comfort' : 'Comfort Mode'}</span>
          </button>

          {/* Sign Out Button */}
          <button
            onClick={signUserOut}
            className="p-2.5 border border-slate-850 hover:border-slate-750 hover:bg-slate-900 text-slate-450 hover:text-slate-200 rounded-xl cursor-pointer transition-all"
            title="Disconnect"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        
        {/* Left Side: Student State Card & Watchdog Notices */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Student Status Card */}
          <div className={`bg-slate-900/40 backdrop-blur-2xl border ${borderGlowClasses} p-6.5 rounded-3xl shadow-2xl space-y-6 transition-all duration-1000 text-left`}>
            <div>
              <p className="text-[10px] font-mono tracking-widest text-[#818cf8] uppercase font-bold">
                Student Check-In
              </p>
              <h2 className="text-3xl font-extrabold font-sans text-slate-100 tracking-tight mt-1">
                {greeting}, {userProfile?.name}!
              </h2>
            </div>

            {/* Dashboard stats inline */}
            <div className="grid grid-cols-2 gap-3.5 font-sans">
              <div className="bg-slate-950/70 rounded-2xl p-4 border border-slate-850/80 hover:border-slate-800 transition-all shadow-inner">
                <span className="text-[10px] text-slate-500 font-mono tracking-wider block font-bold">EXAM COUNTDOWN</span>
                <span className="text-2xl font-black font-sans text-indigo-300 mt-1 block">
                  {daysLeft !== null ? `${daysLeft} Days` : '--'}
                </span>
                <span className="text-[9px] text-[#64748b] block mt-0.5">Until target bell</span>
              </div>
              <div className="bg-slate-950/70 rounded-2xl p-4 border border-slate-850/80 hover:border-slate-850 transition-all shadow-inner">
                <span className="text-[10px] text-slate-500 font-mono tracking-wider block font-bold">STUDY STREAK</span>
                <span className="text-2xl font-black font-sans text-pink-400 flex items-center gap-1.5 mt-1">
                  <Flame className="w-5 h-5 text-pink-500 fill-pink-500/10 animate-pulse-soft" />
                  {userProfile?.streak || 1} Days
                </span>
                <span className="text-[9px] text-[#64748b] block mt-0.5">Consecutive check-ins</span>
              </div>
            </div>

            {/* Daily Wisdom card */}
            <div className="p-5 bg-gradient-to-br from-indigo-950/40 to-slate-900/60 border border-slate-850/50 rounded-2xl relative overflow-hidden text-left shadow-md">
              <div className="absolute top-0 right-0 w-12 h-12 bg-pink-500/5 rounded-full blur-lg pointer-events-none" />
              <span className="text-[10px] font-mono tracking-widest text-indigo-400 block uppercase font-extrabold mb-2.5">
                COVENANT WHISPER • सखी का स्वर 🌸
              </span>
              <p className="text-sm text-slate-200 leading-relaxed font-serif italic text-left relative z-10 selection:bg-indigo-500/20">
                {userProfile?.comfortMode
                  ? `"You have been running so hard, virtual warrior. Let's rest the gear today. Your peace is completely non-negotiable. I am here to witness your breather."`
                  : `"आईआईटी या रैंक तो बस एक सफर का हिस्सा है, यार। असल जीत तुम्हारी मेहनत और खुद पर विश्वास में है। आज भी थोड़ा आगे बढ़ेंगे, साथ मिलकर।"`}
              </p>
            </div>
          </div>

          {/* Sakhi Notices / Stress Warnings */}
          <div className="bg-slate-900/20 backdrop-blur-xl border border-slate-800/80 p-5 rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-sans font-semibold text-indigo-200 uppercase tracking-wider flex items-center gap-1.5">
                <CircleAlert className="w-4 h-4 text-indigo-400" />
                Sakhi's Heart Notices
              </h3>
              <button
                onClick={loadHiddenPatterns}
                disabled={isInsightLoading}
                className="text-[10px] font-mono hover:text-indigo-300 text-slate-500 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isInsightLoading ? 'animate-spin' : ''}`} /> Scan triggers
              </button>
            </div>

            <div className="space-y-3">
              {insights.map((ins, idx) => (
                <div
                  key={ins.id || idx}
                  className={`p-3.5 rounded-2xl border text-xs leading-relaxed text-left ${
                    ins.type === 'burnout_warning'
                      ? 'bg-rose-950/20 border-rose-500/30 text-rose-300 shadow-sm'
                      : ins.type === 'study_win'
                      ? 'bg-emerald-950/15 border-emerald-500/20 text-emerald-300'
                      : 'bg-slate-950/60 border-slate-850 text-slate-350'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-mono tracking-wider uppercase text-slate-500">
                      {ins.type === 'burnout_warning' ? '⚠️ Burnout Watchdog' : '💡 Trigger Pattern'}
                    </span>
                    <span className="text-[9px] text-slate-600">
                      {new Date(ins.detectedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p>{ins.insightText}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Comfort Breather Toggle */}
          <div className="bg-slate-900/30 border border-slate-800/60 p-4 rounded-3xl text-left space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-sans font-bold text-slate-300">
                Grounding Breath Space
              </h4>
              <button
                onClick={() => setShowBreather(!showBreather)}
                className="text-xs font-sans text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                {showBreather ? 'Collapse' : 'Expand'}
              </button>
            </div>
            {showBreather ? (
              <BreathingExercise onClose={() => setShowBreather(false)} />
            ) : (
              <p className="text-xs text-slate-500 leading-relaxed font-sans">
                Feeling panic or mock test stress right now? Unlock the box-breathing metronome for instantaneous calm.
              </p>
            )}
          </div>
        </div>

        {/* Right Side: Tab Controls & Main Interactive Content */}
        <div className="lg:col-span-8 flex flex-col space-y-6">
          
          {/* Tab Navigation buttons */}
          <div className="flex border-b border-slate-900/80 gap-1.5 p-1 bg-slate-950/40 rounded-xl max-w-md">
            {[
              { id: 'chat', label: 'Conversations', icon: MessageSquare },
              { id: 'journal', label: 'Study Diary', icon: BookOpen },
              { id: 'future', label: 'Future Letters', icon: Mail },
              { id: 'sanctuary', label: 'Analytics', icon: Compass },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-sans font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Screen Panel based on Tab */}
          <div className="flex-1">
            <AnimatePresence mode="wait">
              
              {/* TAB 1: SAKHI CHAT */}
              {activeTab === 'chat' && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="bg-slate-900/30 border border-slate-850/80 rounded-3xl p-5 flex flex-col h-[520px] shadow-sm justify-between space-y-4"
                  id="tab-panels-chat"
                >
                  {/* Chat Timeline list */}
                  <div className="flex-1 overflow-y-auto space-y-4 pr-2 select-text">
                    {conversations.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center space-y-4 px-6">
                        <span className="text-3xl">🌸</span>
                        <div className="space-y-1">
                          <h4 className="text-md font-medium text-slate-300">
                            Your secure sanctuary is quiet.
                          </h4>
                          <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                            How are you carrying yourself? Vent about mock evaluations, Organic Chemistry, organic burnouts, or just tell me how your training went.
                          </p>
                        </div>

                        {/* Quick Prompt anchors */}
                        <div className="flex flex-wrap gap-2 justify-center pt-2">
                          {[
                            'Aaj mock test bahut kharab gaya yaar...',
                            'Feeling burned out and lonely, give me some hope.',
                            'Physics questions are stressing me out today.',
                          ].map((p, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleQuickPrompt(p)}
                              className="bg-slate-950 border border-slate-850 hover:border-slate-700 text-[11px] text-slate-400 font-sans px-3 py-2 rounded-xl transition-all cursor-pointer text-left max-w-xs"
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {conversations.map((msg) => (
                          <div
                            key={msg.id}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-pulse-soft`}
                          >
                            <div
                              className={`p-4 md:p-5 rounded-2xl text-sm leading-relaxed max-w-[85%] text-left whitespace-pre-line shadow-md border transition-all ${
                                msg.role === 'user'
                                  ? 'bg-slate-950 border-slate-800/80 text-slate-100 rounded-tr-none'
                                  : userProfile?.comfortMode
                                  ? 'bg-rose-950/20 border-rose-500/15 text-rose-200 rounded-tl-none font-serif italic'
                                  : 'bg-indigo-950/15 border-indigo-500/15 text-slate-200 rounded-tl-none'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 font-mono text-[9px] text-[#64748b] tracking-wider uppercase mb-1.5 pb-1 border-b border-white/5 font-semibold">
                                {msg.role === 'user' ? 'Me • छात्र' : 'Sakhi 🌸'}
                              </div>
                              <p className="font-sans font-light tracking-wide">{msg.message}</p>
                            </div>
                          </div>
                        ))}
                        {isChatLoading && (
                          <div className="flex justify-start">
                            <div className="bg-slate-950/40 border border-slate-900 p-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                              <span className="text-[10px] text-slate-500 font-mono">Sakhi is thinking...</span>
                              <div className="flex gap-1">
                                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-100" />
                                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-200" />
                                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-300" />
                              </div>
                            </div>
                          </div>
                        )}
                        <div ref={chatBottomRef} />
                      </div>
                    )}
                  </div>

                  {/* Input form */}
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={userProfile?.comfortMode ? "Speak to me, standard whisper..." : "Type anything... hinge and support"}
                      className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-3 outline-none text-slate-100 placeholder:text-slate-500 text-sm font-sans text-left transition-all"
                      disabled={isChatLoading}
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white p-3 rounded-xl cursor-pointer transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </form>
                </motion.div>
              )}

              {/* TAB 2: AI STUDY JOURNAL */}
              {activeTab === 'journal' && (
                <motion.div
                  key="journal"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="bg-slate-900/30 border border-slate-850/80 rounded-3xl p-6 space-y-6"
                  id="tab-panels-journal"
                >
                  <div className="space-y-1.5 text-left">
                    <h3 className="text-lg font-sans font-semibold text-slate-200">
                      Vulnerability Study Diary
                    </h3>
                    <p className="text-slate-450 text-xs">
                      Express yourself securely. Your feelings will be analysed emotionally by Gemini to find burnout traps.
                    </p>
                  </div>

                  {/* Mode switcher: Write text vs Voice */}
                  <div className="flex gap-2 border-b border-slate-800/60 pb-3">
                    <button
                      onClick={() => setJournalMode('write')}
                      className={`px-3 py-1.5 text-xs font-sans rounded-lg transition-all ${
                        journalMode === 'write' ? 'bg-indigo-600 text-white' : 'text-slate-450 hover:bg-slate-900'
                      }`}
                    >
                      Text Entry
                    </button>
                    <button
                      onClick={() => setJournalMode('voice')}
                      className={`px-3 py-1.5 text-xs font-sans rounded-lg transition-all ${
                        journalMode === 'voice' ? 'bg-indigo-600 text-white' : 'text-slate-450 hover:bg-slate-900'
                      }`}
                    >
                      Native Voice Diary 🎙️
                    </button>
                  </div>

                  {journalMode === 'write' ? (
                    <div className="space-y-3">
                      <textarea
                        value={journalText}
                        onChange={(e) => setJournalText(e.target.value)}
                        placeholder="Physics test went sideways today. I made calculation errors in mechanics sections despite practicing 50 questions yesterday. Feeling like giving up..."
                        className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl p-4 min-h-[160px] outline-none text-slate-100 placeholder:text-slate-650 text-sm font-sans text-left transition-all"
                        disabled={isJournalLoading}
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={handleTextJournalSubmit}
                          disabled={!journalText.trim() || isJournalLoading}
                          className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 disabled:opacity-45 text-white font-sans font-medium px-5 py-3 rounded-xl cursor-pointer transition-all shadow-md flex items-center gap-1.5"
                        >
                          {isJournalLoading ? (
                            <div className="w-4 h-4 border-2 border-slate-200 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-indigo-300" />
                          )}
                          Submit Diary
                        </button>
                      </div>
                    </div>
                  ) : (
                    <SpeechJournalRecorder
                      onRecordingComplete={handleVoiceJournalComplete}
                      isProcessing={isJournalLoading}
                    />
                  )}
                </motion.div>
              )}

              {/* TAB 3: FUTURE LETTERS */}
              {activeTab === 'future' && (
                <motion.div
                  key="future"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6 text-left"
                  id="tab-panels-future"
                >
                  <div className="bg-slate-900/30 border border-slate-850/80 rounded-3xl p-6 space-y-6">
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-sans font-semibold text-slate-200">
                        Letters from Your Future Self
                      </h3>
                      <p className="text-slate-450 text-xs text-left">
                        A unique sanctuary feature. Sakhi uses Gemini to draft a deeply moving personal letter from the 5-years-older you, looking back at your current struggles with gratitude and hope.
                      </p>
                    </div>

                    <div className="flex justify-center py-4">
                      <button
                        onClick={handleFutureSelfClick}
                        disabled={isLetterLoading}
                        className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 text-white font-sans font-medium px-6 py-4 rounded-xl transition-all shadow-md shadow-pink-500/10 flex items-center gap-2 cursor-pointer hover:scale-[1.02]"
                      >
                        {isLetterLoading ? (
                          <div className="w-5 h-5 border-2 border-slate-100 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Mail className="w-5 h-5 text-pink-200" />
                        )}
                        <span>Manifest Future self Letter</span>
                      </button>
                    </div>
                  </div>

                  {/* Letters display timeline */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {futureLetters.map((l) => (
                      <div
                        key={l.id}
                        className="bg-gradient-to-br from-indigo-950/20 to-slate-900/40 border border-indigo-500/20 p-6 rounded-2xl shadow-inner relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
                        <span className="text-[9px] font-mono tracking-wider text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2 py-0.5 rounded">
                          COLLECTIBLE CARD
                        </span>
                        <h4 className="text-base font-bold font-sans text-indigo-200 mt-3 mb-2">
                          {l.title}
                        </h4>
                        <p className="text-xs text-slate-350 leading-relaxed font-sans whitespace-pre-line max-h-60 overflow-y-auto">
                          {l.letterContent}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
                          <span>Dated 5 Years from now</span>
                          <span>Manifested {new Date(l.generatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* TAB 4: SANCTUARY INSIGHTS */}
              {activeTab === 'sanctuary' && (
                <motion.div
                  key="sanctuary"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                  id="tab-panels-sanctuary"
                >
                  <MoodJourney />
                </motion.div>
              )}

            </AnimatePresence>
          </div>

        </div>

      </main>

      {/* Footer Branding */}
      <footer className="py-8 text-center text-slate-500 text-xs border-t border-slate-900/60 relative z-10 font-sans tracking-wide">
        © {new Date().getFullYear()} Sakhi • Your Empathetic AI Companion for High-Pressure Exams
      </footer>
    </div>
  );
}
