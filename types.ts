
export interface SpeechSegment {
  id: string;
  english: string;
  chinese: string;
  phoneticHints?: string;
  audioBuffer?: AudioBuffer | null;
}

export interface SpeechContent {
  title: string;
  segments: SpeechSegment[];
}

export interface Feedback {
  type: 'praise' | 'suggestion';
  text: string;
}
