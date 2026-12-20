import { useCallback, useEffect, useState } from 'react';
import type { Attempt, Lesson, Sentence } from '../../db/schema';
import { getLesson, getVideo, listAttempts, listSentences } from '../../db/db';

export interface LessonData { lesson: Lesson; sentences: Sentence[]; videoUrl: string; attempts: Attempt[] }

/** Nạp bài, câu, video và các lượt thử của bài. null khi đang nạp; 'missing' nếu không dùng được. */
export function useLessonData(lessonId: string) {
  const [data, setData] = useState<LessonData | null | 'missing'>(null);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    void (async () => {
      const lesson = await getLesson(lessonId);
      const video = lesson?.videoId ? await getVideo(lesson.videoId) : undefined;
      if (cancelled) return;
      if (!lesson || !video || lesson.status !== 'ready') { setData('missing'); return; }
      url = URL.createObjectURL(video.blob);
      const [sentences, attempts] = await Promise.all([listSentences(lessonId), listAttempts({ lessonId })]);
      if (cancelled) { URL.revokeObjectURL(url); return; }
      setData({ lesson, sentences, videoUrl: url, attempts });
    })();
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [lessonId]);

  const addLocalAttempt = useCallback((a: Attempt) => {
    setData((d) => (d && d !== 'missing' ? { ...d, attempts: [...d.attempts, a] } : d));
  }, []);

  return { data, addLocalAttempt };
}
