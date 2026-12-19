import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Lesson } from '../../db/schema';
import { listAttempts, listLessons, listSentences, listVideoIds } from '../../db/db';
import { lessonProgressForKid, visibleLessons } from '../../lesson/rolePlay';
import { useSettings } from '../settingsContext';
import { PRESETS } from '../../scoring/formula';

interface Card { lesson: Lesson; progress: number; cover: string | null; speakers: string[] }

export function LibraryPage() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [open, setOpen] = useState<Card | null>(null);
  const [choosingRole, setChoosingRole] = useState(false);
  const [role, setRole] = useState('B');
  const { settings } = useSettings();
  const navigate = useNavigate();
  const formula = settings?.formula ?? PRESETS.beginner;

  useEffect(() => {
    const urls: string[] = [];
    void (async () => {
      const lessons = visibleLessons(await listLessons(), new Set(await listVideoIds()));
      const out: Card[] = [];
      for (const lesson of lessons) {
        const [sentences, attempts] = await Promise.all([listSentences(lesson.id), listAttempts({ lessonId: lesson.id })]);
        const cover = lesson.coverImage ? URL.createObjectURL(lesson.coverImage) : null;
        if (cover) urls.push(cover);
        const speakers = [...new Set([...Object.keys(lesson.speakerNames), ...sentences.map((s) => s.speaker)])].sort();
        out.push({ lesson, progress: lessonProgressForKid(sentences, attempts, formula), cover, speakers });
      }
      setCards(out);
    })();
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [formula]);

  const pick = (c: Card) => {
    setOpen(c);
    setChoosingRole(false);
    setRole(c.speakers.includes('B') ? 'B' : c.speakers[c.speakers.length - 1] ?? 'B');
  };

  return (
    <div className="kid">
      <Link to="/me" className="kid-corner">Chỗ của mẹ ⚙</Link>
      <div className="page stack">
        <h1>Hôm nay con học bài nào? 🌟</h1>
        {cards && cards.length === 0 && (
          <div className="card center-text stack">
            <p className="kid-msg">Chưa có bài nào.</p>
            <p>Nhờ mẹ vào "Chỗ của mẹ" để thêm bài nhé!</p>
          </div>
        )}
        <div className="lesson-grid">
          {cards?.map((c) => (
            <button key={c.lesson.id} className={`lesson-card${open?.lesson.id === c.lesson.id ? ' selected' : ''}`} onClick={() => pick(c)}>
              {c.cover ? <img src={c.cover} alt="" /> : <div className="lesson-card-noimg">🎬</div>}
              <span className="lesson-card-title">{c.lesson.title}</span>
              <span className="progress" aria-hidden="true"><span style={{ width: `${Math.round(c.progress * 100)}%` }} /></span>
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(null)}>
          <div className="modal card stack center-text" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={open.lesson.title}>
            <h2>{open.lesson.title}</h2>
            {!choosingRole ? (
              <div className="row center wrap-gap">
                <button className="btn btn-primary btn-big" onClick={() => navigate(`/hoc/${open.lesson.id}/tung-cau`)}>🎧 Luyện từng câu</button>
                <button className="btn btn-primary btn-big" style={{ background: '#9b51e0', boxShadow: '0 4px 0 #7a3cb8' }}
                  onClick={() => setChoosingRole(true)}>🎭 Nhập vai</button>
              </div>
            ) : (
              <div className="stack">
                <p className="kid-msg">Con muốn đóng vai ai?</p>
                <div className="row center wrap-gap" role="radiogroup">
                  {open.speakers.map((sp) => (
                    <label key={sp} className={`role-choice${role === sp ? ' on' : ''}`}>
                      <input type="radio" name="role" value={sp} checked={role === sp} onChange={() => setRole(sp)} />
                      {open.lesson.speakerNames[sp] || sp}
                    </label>
                  ))}
                </div>
                <button className="btn btn-primary btn-big" onClick={() => navigate(`/hoc/${open.lesson.id}/nhap-vai/${role}`)}>▶ Bắt đầu nhập vai</button>
              </div>
            )}
            <button className="btn-link" onClick={() => setOpen(null)}>Đóng</button>
          </div>
        </div>
      )}
    </div>
  );
}
