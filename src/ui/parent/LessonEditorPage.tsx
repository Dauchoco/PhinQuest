import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Lesson, Sentence } from '../../db/schema';
import { getLesson, getVideo, listSentences, replaceSentences, saveLesson } from '../../db/db';
import { replaceLessonVideo } from '../../lesson/importVideo';
import { useSettings } from '../settingsContext';
import { deleteSentence, mergeWithPrevious, setSpeaker, setText, setTimes, splitSentence } from '../../lesson/edit';
import { formatTime } from '../../lesson/time';
import { SegmentPlayer, type SegmentPlayerHandle } from '../common/SegmentPlayer';
import { Banner } from '../common/Banner';
import { useHistory, useUndoKeys } from '../common/useHistory';
import { UndoButtons } from '../common/UndoButtons';

const SPEAKER_CYCLE = ['A', 'B'];

interface EditorState { lesson: Lesson; sentences: Sentence[] }

/** Không đổi gì thì không thành bước hoàn tác. Ảnh bìa là Blob nên so theo tham chiếu. */
function sameEditor(a: EditorState | null, b: EditorState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const { coverImage: ca, ...la } = a.lesson;
  const { coverImage: cb, ...lb } = b.lesson;
  return ca === cb && JSON.stringify(la) === JSON.stringify(lb) && JSON.stringify(a.sentences) === JSON.stringify(b.sentences);
}

export function LessonEditorPage() {
  const { lessonId = '' } = useParams();
  const navigate = useNavigate();
  const hist = useHistory<EditorState | null>(null, sameEditor);
  const lesson = hist.value?.lesson ?? null;
  const sentences = hist.value?.sentences ?? [];
  /** Sửa danh sách câu; group: các lần sửa liền nhau cùng nhóm (gõ một ô, kéo ô che) là một bước hoàn tác. */
  const editSentences = (f: (ss: Sentence[]) => Sentence[], group?: string) =>
    hist.set((st) => st && { ...st, sentences: f(st.sentences) }, group);
  const patch = (p: Partial<Lesson> | ((l: Lesson) => Partial<Lesson>), group?: string) =>
    hist.set((st) => st && { ...st, lesson: { ...st.lesson, ...(typeof p === 'function' ? p(st.lesson) : p) } }, group);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [splitting, setSplitting] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const { settings } = useSettings();
  const azure = !!settings && settings.engine === 'azure' && !!settings.azureKey;
  const [saving, setSaving] = useState(false);
  const undo = () => { hist.undo(); setSplitting(null); };
  const redo = () => { hist.redo(); setSplitting(null); };
  useUndoKeys(undo, redo, !!lesson && !saving);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const player = useRef<SegmentPlayerHandle>(null);

  useEffect(() => {
    let url: string | null = null;
    void (async () => {
      const l = await getLesson(lessonId);
      if (!l) { setNotFound(true); return; }
      hist.reset({ lesson: l, sentences: await listSentences(lessonId) });
      const v = l.videoId ? await getVideo(l.videoId) : undefined;
      if (v) { url = URL.createObjectURL(v.blob); setVideoUrl(url); } else setMissing(true);
    })();
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [lessonId]);

  useEffect(() => {
    if (!lesson?.coverImage) { setCoverPreview(null); return; }
    const u = URL.createObjectURL(lesson.coverImage);
    setCoverPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [lesson?.coverImage]);

  const speakers = useMemo(() => {
    const set = new Set([...Object.keys(lesson?.speakerNames ?? {}), ...sentences.map((s) => s.speaker)]);
    return [...set].sort();
  }, [lesson, sentences]);

  if (notFound) return <div className="card"><p>Không tìm thấy bài này.</p></div>;
  if (!lesson) return null;

  const nextSpeaker = (cur: string) => {
    const cycle = speakers.length > 2 ? speakers : SPEAKER_CYCLE;
    return cycle[(cycle.indexOf(cur) + 1) % cycle.length];
  };
  const now = () => player.current?.currentTime() ?? 0;

  async function save() {
    if (!lesson) return;
    setSaving(true);
    const names = { ...lesson.speakerNames };
    for (const sp of speakers) if (!names[sp]?.trim()) names[sp] = sp;
    await replaceSentences(lesson.id, sentences);
    await saveLesson({ ...lesson, speakerNames: names, status: 'ready', updatedAt: Date.now() });
    navigate('/me');
  }

  async function replaceVideo(f: File | undefined) {
    if (!f || !lesson) return;
    setVideoError(null);
    try {
      const next = await replaceLessonVideo(lesson, f);
      // Video đã lưu ngay, không hoàn tác được: mọi bước cũ cũng mang video mới.
      hist.mapAll((st) => st && { ...st, lesson: { ...st.lesson, videoId: next.videoId, videoFileName: next.videoFileName, updatedAt: next.updatedAt } });
      setVideoUrl(URL.createObjectURL(f));
      setMissing(false);
    } catch (e) {
      setVideoError((e as Error).message);
    }
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row">
          <h1 style={{ margin: 0 }}>Cài đặt bài</h1>
          {lesson.status === 'draft' && <span className="badge">Chưa lưu — bé chưa thấy bài này</span>}
          <span className="spacer" />
          <UndoButtons canUndo={hist.canUndo && !saving} canRedo={hist.canRedo && !saving} onUndo={undo} onRedo={redo} />
          <button className="btn btn-primary btn-big" onClick={save} disabled={saving || sentences.length === 0}>Lưu bài</button>
        </div>
        <div className="editor-top">
          <div className="stack">
            <div className="field">
              <label htmlFor="lesson-title">Tên bài</label>
              <input id="lesson-title" value={lesson.title} onFocus={hist.breakGroup} onChange={(e) => patch({ title: e.target.value }, 'title')} />
            </div>
            <div className="row">
              {speakers.map((sp) => (
                <div className="field" key={sp}>
                  <label htmlFor={`speaker-${sp}`}>Tên vai {sp}</label>
                  <input id={`speaker-${sp}`} aria-label={`Tên vai ${sp}`} value={lesson.speakerNames[sp] ?? sp} style={{ width: 160 }}
                    onFocus={hist.breakGroup}
                    onChange={(e) => { const v = e.target.value; patch((l) => ({ speakerNames: { ...l.speakerNames, [sp]: v } }), `speaker-${sp}`); }} />
                </div>
              ))}
            </div>
            <div className="field">
              <label htmlFor="lesson-locale">Giọng chấm điểm</label>
              <select id="lesson-locale" value={lesson.locale} onChange={(e) => patch({ locale: e.target.value as Lesson['locale'] })}>
                <option value="en-US">{azure ? 'Giọng Mỹ (en-US) — có chấm ngữ điệu' : 'Giọng Mỹ (en-US)'}</option>
                <option value="en-GB">{azure ? 'Giọng Anh (en-GB) — không chấm ngữ điệu' : 'Giọng Anh (en-GB)'}</option>
              </select>
              {!azure && <span className="muted small">Đang chấm trên máy: ngữ điệu chỉ chấm khi dùng Azure.</span>}
            </div>
            <div className="row">
              {coverPreview ? <img src={coverPreview} alt="Ảnh bìa" className="cover-thumb" /> : <div className="cover-thumb empty">Chưa có ảnh bìa</div>}
              <button className="btn" disabled={!videoUrl}
                onClick={async () => { const b = await player.current?.snapshot(); if (b) patch({ coverImage: b }); }}>
                Dùng khung hình đang dừng làm ảnh bìa
              </button>
            </div>
          </div>
          <div className="stack">
            {missing && (
              <Banner kind="warn">
                <div className="stack">
                  <span>Bài này chưa có video (khôi phục từ bản sao lưu gọn). Hãy chọn lại file "{lesson.videoFileName}".</span>
                  <input type="file" accept="video/*" aria-label="Chọn lại file video" onChange={(e) => replaceVideo(e.target.files?.[0])} />
                </div>
              </Banner>
            )}
            {videoError && <Banner kind="error">{videoError}</Banner>}
            {videoUrl && (
              <SegmentPlayer ref={player} src={videoUrl} cover={lesson.subtitleCover} editableCover showControls
                range={{ start: lesson.rangeStartSec, end: lesson.rangeEndSec }}
                onCoverDragStart={hist.breakGroup} onCoverChange={(c) => patch({ subtitleCover: c }, 'cover')} />
            )}
            <label className="row">
              <input type="checkbox" checked={lesson.subtitleCover.enabled}
                onChange={(e) => patch({ subtitleCover: { ...lesson.subtitleCover, enabled: e.target.checked } })} />
              <span><strong>Che phụ đề</strong> — kéo ô xám đè lên chỗ có chữ, kéo góc dưới phải để đổi cỡ</span>
            </label>
          </div>
        </div>
      </div>

      <div className="card stack">
        <h2>Các câu ({sentences.length})</h2>
        <p className="muted small">Bấm ▶ để nghe thử. Bấm vào ô người nói để đổi A ↔ B. Dùng −/+ để nhích 0,1 giây, ⦿ để đặt theo chỗ video đang dừng.</p>
        {sentences.map((s, i) => (
          <div key={s.id} className="sentence-row" data-testid="sentence-row">
            <span className="num">{i + 1}</span>
            <button className={`speaker-chip sp-${s.speaker}`} aria-label={`Người nói câu ${i + 1}: ${s.speaker}`}
              onClick={() => editSentences((ss) => setSpeaker(ss, s.id, nextSpeaker(s.speaker)))}>
              {lesson.speakerNames[s.speaker] || s.speaker}
            </button>
            <div className="times">
              <TimeEdit label="Đầu" value={s.startSec}
                onChange={(v) => editSentences((ss) => setTimes(ss, s.id, v, s.endSec))} onHere={() => editSentences((ss) => setTimes(ss, s.id, now(), s.endSec))} />
              <TimeEdit label="Cuối" value={s.endSec}
                onChange={(v) => editSentences((ss) => setTimes(ss, s.id, s.startSec, v))} onHere={() => editSentences((ss) => setTimes(ss, s.id, s.startSec, now()))} />
            </div>
            <input className="sentence-text" aria-label={`Lời thoại câu ${i + 1}`} value={s.text}
              onFocus={hist.breakGroup}
              onChange={(e) => { const v = e.target.value; editSentences((ss) => setText(ss, s.id, v), `text-${s.id}`); }} />
            <div className="row actions">
              <button className="btn-icon" aria-label={`Nghe thử câu ${i + 1}`} onClick={() => player.current?.playSegment(s.startSec, s.endSec)}>▶</button>
              <button className="btn-icon" aria-label={`Tách câu ${i + 1}`} onClick={() => setSplitting(splitting === s.id ? null : s.id)}>✂</button>
              <button className="btn-icon" aria-label={`Gộp câu ${i + 1} với câu trên`} disabled={i === 0}
                onClick={() => editSentences((ss) => mergeWithPrevious(ss, s.id))}>⤒</button>
              <button className="btn-icon" aria-label={`Xoá câu ${i + 1}`} onClick={() => editSentences((ss) => deleteSentence(ss, s.id))}>🗑</button>
            </div>
            {splitting === s.id && (
              <div className="split-picker">
                <span className="small muted">Bấm vào từ sẽ bắt đầu câu mới:</span>
                {s.text.trim().split(/\s+/).map((w, wi) => wi === 0 ? <span key={wi} className="word-static">{w}</span> : (
                  <button key={wi} className="word-btn" aria-label={`Tách trước "${w}"`}
                    onClick={() => { editSentences((ss) => splitSentence(ss, s.id, wi)); setSplitting(null); }}>{w}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="row">
          <span className="spacer" />
          <button className="btn btn-primary btn-big" onClick={save} disabled={saving || sentences.length === 0}>Lưu bài</button>
        </div>
      </div>
    </div>
  );
}

function TimeEdit({ label, value, onChange, onHere }: { label: string; value: number; onChange: (v: number) => void; onHere: () => void }) {
  return (
    <span className="time-edit">
      <span className="small muted">{label}</span>
      <button className="btn-icon" aria-label={`${label} lùi 0,1 giây`} onClick={() => onChange(value - 0.1)}>−</button>
      <span className="time">{formatTime(value, true)}</span>
      <button className="btn-icon" aria-label={`${label} tiến 0,1 giây`} onClick={() => onChange(value + 0.1)}>+</button>
      <button className="btn-icon" aria-label={`${label}: đặt tại chỗ video đang dừng`} title="Đặt tại chỗ video đang dừng" onClick={onHere}>⦿</button>
    </span>
  );
}
