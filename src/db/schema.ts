export type Locale = 'en-US' | 'en-GB';
/** 'A', 'B' (cho phép 'C'… nếu video có hơn hai người) */
export type SpeakerId = string;
export type Component = 'accuracy' | 'completeness' | 'fluency' | 'prosody';

/** Thời gian tuyệt đối trong video (giây). */
export interface WordTiming { text: string; startSec: number; endSec: number }

export interface Sentence {
  id: string; lessonId: string; order: number; speaker: SpeakerId;
  startSec: number; endSec: number; text: string;
  /** null = chữ đã sửa, thời gian từng từ không còn tin được */
  words: WordTiming[] | null;
}

/** Tỷ lệ 0..1 của khung hình video. */
export interface SubtitleCover { enabled: boolean; x: number; y: number; w: number; h: number }

export interface Lesson {
  id: string; title: string; status: 'draft' | 'ready'; createdAt: number; updatedAt: number;
  videoId: string | null; videoFileName: string; rangeStartSec: number; rangeEndSec: number;
  coverImage: Blob | null; speakerNames: Record<SpeakerId, string>; locale: Locale; subtitleCover: SubtitleCover;
}

export interface StoredVideo {
  id: string; blob: Blob; fileName: string; mimeType: string;
  /** Để nhận ra cùng một file khi tạo nhiều bài từ một video (bản cũ không có). */
  size?: number; lastModified?: number;
}

export interface ScoreComponents { accuracy: number; completeness: number; fluency: number; prosody: number | null }

/** errorType như Azure trả: 'None' | 'Mispronunciation' | 'Omission' | 'Insertion' | … */
export interface WordScore { word: string; accuracy: number; errorType: string }

export type Mode = 'practice' | 'roleplay';

export interface Attempt {
  id: string; lessonId: string; sentenceId: string; sentenceText: string; locale: Locale;
  mode: Mode; createdAt: number; durationSec: number; recordingId: string | null;
  status: 'scored' | 'pending'; components: ScoreComponents | null; words: WordScore[]; raw: unknown;
}

export interface ScoreFormula {
  enabled: Record<Component, boolean>; weights: Record<Component, number>; passThreshold: number;
}

export interface AppSettings {
  /** 'local': nghe và chấm trên máy (mặc định); 'azure': dùng Azure Speech nếu có khoá. */
  engine: 'local' | 'azure';
  azureKey: string; azureRegion: string; formula: ScoreFormula;
  lastBackupAt: number | null; lastDataChangeAt: number | null; setupDone: boolean;
}
