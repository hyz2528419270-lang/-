
import React, { useState, useRef, useEffect } from 'react';
import { DEFAULT_SPEECH } from './constants';
import { SpeechSegment, SpeechContent } from './types';
import { generateTTS, getPronunciationFeedback } from './services/geminiService';
import SpeechCard from './components/SpeechCard';
import { BookOpen, Mic2, Star, Trophy, List, HelpCircle, Sparkles, Volume2, XCircle } from 'lucide-react';

const App: React.FC = () => {
  const [speech, setSpeech] = useState<SpeechContent>(DEFAULT_SPEECH);
  const [completedSegments, setCompletedSegments] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'reading' | 'practice' | 'coach'>('reading');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<string | null>(null);
  const [coachFeedback, setCoachFeedback] = useState<{ id: string, text: string } | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const handlePlayAudio = async (segment: SpeechSegment) => {
    if (!audioContextRef.current) return;
    
    setIsGeneratingAudio(segment.id);
    const buffer = await generateTTS(segment.english, audioContextRef.current);
    setIsGeneratingAudio(null);

    if (buffer) {
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.start();
    }
  };

  const handleGetTips = async (segment: SpeechSegment) => {
    setCoachFeedback({ id: segment.id, text: "Consulting AI Coach..." });
    const feedback = await getPronunciationFeedback(segment.english);
    setCoachFeedback({ id: segment.id, text: feedback });
  };

  const toggleComplete = (id: string) => {
    const newSet = new Set(completedSegments);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setCompletedSegments(newSet);
  };

  const progress = Math.round((completedSegments.size / speech.segments.length) * 100);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Trophy className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">SpeechMaster</h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden md:flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Preparation Score</span>
                <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden mt-0.5">
                  <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
             </div>
             <span className="font-bold text-indigo-600">{progress}%</span>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-950 text-white py-12 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <span className="inline-block px-3 py-1 bg-indigo-500/30 text-indigo-200 text-xs font-bold rounded-full mb-4 uppercase tracking-widest border border-indigo-400/20">
            FLTRP Cup Semi-Finalist Coach
          </span>
          <h2 className="serif text-3xl md:text-5xl mb-6">Take with Moderation,<br/> Use with Restraint.</h2>
          <p className="text-indigo-100 text-lg opacity-90 max-w-xl mx-auto leading-relaxed">
            "取之有度，用之有节" — Master your contest speech with AI-powered pronunciation coaching and memorization maps.
          </p>
        </div>
      </section>

      <main className="max-w-4xl mx-auto px-4 mt-8">
        {/* Navigation Tabs */}
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200 mb-8">
          <button 
            onClick={() => setActiveTab('reading')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'reading' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <BookOpen size={18} />
            <span>Read & Master</span>
          </button>
          <button 
            onClick={() => setActiveTab('coach')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'coach' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Sparkles size={18} />
            <span>AI Coach Tips</span>
          </button>
          <button 
            onClick={() => setActiveTab('practice')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'practice' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Mic2 size={18} />
            <span>Full Preview</span>
          </button>
        </div>

        {/* Tab Content: Reading & Mastery */}
        {activeTab === 'reading' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-slate-500 mb-2 px-2">
              <HelpCircle size={16} />
              <p className="text-sm">Click sections to practice individual segments. Mark them as mastered as you go.</p>
            </div>
            {speech.segments.map((segment) => (
              <SpeechCard 
                key={segment.id}
                segment={segment}
                onPlay={handlePlayAudio}
                onGetTips={handleGetTips}
                isCompleted={completedSegments.has(segment.id)}
                onToggleComplete={() => toggleComplete(segment.id)}
                isLoadingAudio={isGeneratingAudio === segment.id}
              />
            ))}
          </div>
        )}

        {/* Tab Content: Coach Tips */}
        {activeTab === 'coach' && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-amber-100 text-amber-600 rounded-full">
                <Star size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">Performance Strategy</h3>
                <p className="text-slate-500 text-sm">Contest tips tailored for FLTRP Cup Semi-Finals</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                <h4 className="font-bold text-indigo-900 mb-2 flex items-center gap-2">
                  <Volume2 size={18} /> Vocal Dynamics
                </h4>
                <p className="text-sm text-indigo-800 leading-relaxed">
                  Start low and reflective. When you reach the quote "Take with moderation," use a firmer, authoritative tone to emphasize wisdom.
                </p>
              </div>
              <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                  <Mic2 size={18} /> Pacing Secret
                </h4>
                <p className="text-sm text-green-800 leading-relaxed">
                  A 2-minute limit is strict. Aim for 130 words per minute. Pause for exactly 2 seconds after your "Thank you!" for impact.
                </p>
              </div>
            </div>

            {coachFeedback && (
              <div className="mt-8 p-6 bg-slate-900 text-white rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Sparkles size={80} />
                </div>
                <div className="relative z-10">
                  <h4 className="text-indigo-400 font-bold mb-2 uppercase text-xs tracking-widest">Feedback for Segment: {coachFeedback.id}</h4>
                  <p className="text-lg italic leading-relaxed">"{coachFeedback.text}"</p>
                </div>
              </div>
            )}
            
            {!coachFeedback && (
              <div className="mt-8 text-center py-12 border-2 border-dashed border-slate-200 rounded-xl">
                <p className="text-slate-400">Click "Contest Tips" on any segment to see AI analysis here.</p>
              </div>
            )}
          </div>
        )}

        {/* Tab Content: Full Preview / Practice */}
        {activeTab === 'practice' && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="serif text-2xl text-slate-800 mb-8 text-center underline decoration-indigo-200 decoration-4 underline-offset-8">Final Script Preview</h3>
            <div className="prose prose-slate max-w-none">
              {speech.segments.map(s => (
                <div key={s.id} className="mb-6 pb-6 border-b border-slate-100 last:border-0">
                  <p className="text-xl font-medium text-slate-800 mb-2">{s.english}</p>
                  <p className="text-sm text-slate-500">{s.chinese}</p>
                </div>
              ))}
            </div>
            <div className="mt-10 flex flex-col items-center gap-4">
              <button 
                className="w-full md:w-auto bg-slate-900 text-white px-10 py-4 rounded-full font-bold flex items-center justify-center gap-3 hover:bg-black transition-colors shadow-lg"
                onClick={() => window.print()}
              >
                <List size={20} />
                Print Script for Recitation
              </button>
              <p className="text-xs text-slate-400">Pro tip: Record yourself on video and check if it fits in 120 seconds.</p>
            </div>
          </div>
        )}
      </main>

      {/* Floating Progress Bar for Mobile */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white px-6 py-3 rounded-full shadow-2xl border border-slate-100 flex items-center gap-4 z-40 md:hidden">
        <span className="text-xs font-bold text-slate-500">Progress</span>
        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-indigo-500" style={{ width: `${progress}%` }}></div>
        </div>
        <span className="text-sm font-bold text-indigo-600">{progress}%</span>
      </div>

      {/* Intro Modal */}
      {showIntro && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex justify-between items-start mb-6">
              <div className="bg-indigo-600 p-2 rounded-xl text-white">
                <Sparkles size={24} />
              </div>
              <button onClick={() => setShowIntro(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={24} />
              </button>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-3">Welcome to SpeechMaster</h3>
            <p className="text-slate-600 mb-6 leading-relaxed">
              I've prepared a high-quality speech for your FLTRP Cup semi-finals. 
              <br/><br/>
              Use this tool to:
              <ul className="list-disc ml-5 mt-2 space-y-1">
                <li>Hear native AI pronunciation</li>
                <li>Get specific intonation tips</li>
                <li>Track your memorization progress</li>
              </ul>
            </p>
            <button 
              onClick={() => setShowIntro(false)}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
            >
              Let's Start Practicing
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
