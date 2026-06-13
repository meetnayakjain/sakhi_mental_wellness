import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Square, Trash2, Check, AlertCircle, Sparkles } from 'lucide-react';

interface SpeechRecorderProps {
  onRecordingComplete: (base64Data: string, mimeType: string) => void;
  isProcessing: boolean;
}

export default function SpeechJournalRecorder({ onRecordingComplete, isProcessing }: SpeechRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [waveHeights, setWaveHeights] = useState<number[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);

  // Generate random heights for a pulsing visual sound wave
  useEffect(() => {
    if (isRecording) {
      const interval = setInterval(() => {
        const heights = Array.from({ length: 24 }, () => Math.floor(Math.random() * 45) + 5);
        setWaveHeights(heights);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setWaveHeights(Array.from({ length: 24 }, () => 4));
    }
  }, [isRecording]);

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // webm codec opus is standard in browsers, supported seamlessly by modern Gemini
      const options = { mimeType: 'audio/webm;codecs=opus' };
      let mediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, options);
      } catch (e) {
        // Fallback for Safari/iOS
        mediaRecorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm;codecs=opus' });
        setRecordedBlob(audioBlob);
        setAudioUrl(URL.createObjectURL(audioBlob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(250); // Get data slices every 250ms
      setIsRecording(true);
      setDuration(0);

      timerIntervalRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Failed to access microphone:", err);
      alert("Microphone access is required for voice journaling. Please authorize mic permissions in metadata.json/browser.");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
  };

  const handleDiscard = () => {
    setRecordedBlob(null);
    setAudioUrl(null);
    setDuration(0);
    audioChunksRef.current = [];
  };

  const handleAnalyze = async () => {
    if (!recordedBlob) return;

    // Convert blob to base64
    const reader = new FileReader();
    reader.readAsDataURL(recordedBlob);
    reader.onloadend = () => {
      const result = reader.result as string;
      // Chop off "data:audio/webm;codecs=opus;base64," or similar
      const base64Data = result.split(',')[1];
      onRecordingComplete(base64Data, recordedBlob.type);
    };
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800/80 p-5 rounded-2xl space-y-4 shadow-inner">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-medium tracking-wide text-indigo-400">
          Vocal Heart Journal (Speech-to-Heart Analysis)
        </span>
        {isRecording && (
          <span className="flex items-center gap-1.5 text-red-400 font-mono text-xs animate-pulse">
            <span className="w-2 h-2 bg-red-500 rounded-full" />
            RECORDING {formatTime(duration)}
          </span>
        )}
      </div>

      <div className="bg-slate-950/80 border border-slate-900 rounded-xl p-6 flex flex-col items-center justify-center space-y-6">
        {/* Animated Sound Wave Bars */}
        <div className="flex items-center gap-1.5 justify-center h-16 w-full max-w-xs px-4">
          {waveHeights.map((h, idx) => (
            <motion.div
              key={idx}
              animate={{ height: `${h}%` }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className={`w-1 rounded-full transition-colors ${
                isRecording ? 'bg-gradient-to-t from-indigo-500 to-pink-500' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {audioUrl && !isRecording && (
          <div className="w-full max-w-sm space-y-2">
            <audio src={audioUrl} controls className="w-full h-8 outline-none rounded bg-slate-900 text-indigo-400" />
            <p className="text-center font-mono text-xs text-slate-500">
              Recorded successfully • {formatTime(duration)} minutes
            </p>
          </div>
        )}

        <div className="flex gap-4 justify-center items-center">
          {!audioUrl && !isRecording && (
            <button
              onClick={handleStartRecording}
              className="w-14 h-14 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center text-white cursor-pointer hover:scale-[1.05] active:scale-[0.95] transition-all shadow-lg"
            >
              <Mic className="w-6 h-6 animate-bounce" />
            </button>
          )}

          {isRecording && (
            <button
              onClick={handleStopRecording}
              className="w-14 h-14 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center text-white cursor-pointer active:scale-[0.95] transition-colors shadow-lg shadow-red-500/10"
            >
              <Square className="w-5 h-5 fill-white text-white" />
            </button>
          )}

          {audioUrl && !isRecording && (
            <div className="flex gap-3 justify-center items-center">
              <button
                onClick={handleDiscard}
                className="w-12 h-12 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                title="Discard audio"
              >
                <Trash2 className="w-5 h-5" />
              </button>

              <button
                onClick={handleAnalyze}
                disabled={isProcessing}
                className="px-6 h-12 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 disabled:opacity-40 text-white font-sans font-medium rounded-full flex items-center gap-2 cursor-pointer shadow-lg active:scale-[0.95] transition-all"
              >
                {isProcessing ? (
                  <div className="w-4 h-4 border-2 border-slate-200 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                )}
                <span>Sakhi, Read my Voice</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
