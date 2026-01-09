
import React, { useState } from 'react';
import { SpeechSegment } from '../types';
import { Play, Volume2, Info, ChevronRight, CheckCircle } from 'lucide-react';

interface SpeechCardProps {
  segment: SpeechSegment;
  onPlay: (segment: SpeechSegment) => void;
  onGetTips: (segment: SpeechSegment) => void;
  isCompleted: boolean;
  onToggleComplete: () => void;
  isLoadingAudio: boolean;
}

const SpeechCard: React.FC<SpeechCardProps> = ({ 
  segment, 
  onPlay, 
  onGetTips, 
  isCompleted, 
  onToggleComplete,
  isLoadingAudio 
}) => {
  const [showPhonetic, setShowPhonetic] = useState(false);

  return (
    <div className={`p-6 rounded-2xl transition-all duration-300 border ${isCompleted ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Section: {segment.id}</span>
        <button 
          onClick={onToggleComplete}
          className={`p-1 rounded-full transition-colors ${isCompleted ? 'text-green-600 bg-green-100' : 'text-slate-300 hover:text-green-500'}`}
        >
          <CheckCircle size={24} fill={isCompleted ? "currentColor" : "none"} />
        </button>
      </div>

      <p className="text-lg md:text-xl font-medium leading-relaxed mb-4 text-slate-800">
        {segment.english}
      </p>

      {showPhonetic && segment.phoneticHints && (
        <p className="text-sm font-mono text-indigo-600 mb-4 bg-indigo-50 p-2 rounded">
          {segment.phoneticHints}
        </p>
      )}

      <p className="text-sm text-slate-500 mb-6 italic">
        {segment.chinese}
      </p>

      <div className="flex flex-wrap gap-3">
        <button 
          onClick={() => onPlay(segment)}
          disabled={isLoadingAudio}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {isLoadingAudio ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <Volume2 size={18} />}
          <span>Hear Model</span>
        </button>
        <button 
          onClick={() => onGetTips(segment)}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg transition-colors"
        >
          <Info size={18} />
          <span>Contest Tips</span>
        </button>
        <button 
          onClick={() => setShowPhonetic(!showPhonetic)}
          className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 px-2 py-2 transition-colors text-sm font-medium"
        >
          {showPhonetic ? "Hide IPA" : "Show IPA"}
        </button>
      </div>
    </div>
  );
};

export default SpeechCard;
