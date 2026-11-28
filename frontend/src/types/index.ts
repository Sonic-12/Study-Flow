export type Mode = 'demo' | 'personal';
export interface Subject { id: string; name: string; target: number }
export interface ClassRecord { id: string; subjectId: string; date: string; slot: number; status: 'attended' | 'missed' }
export interface Note { title: string; points: string[] }
export interface Highlight { id: string; group: string; page: number; kind: 'underline' | 'highlight'; rects: number[][]; text: string }
export interface Material { id: string; name: string; subjectId: string | null; text: string; chunks: string[]; addedAt: string; notes: Note[]; concepts: string[]; highlights?: Highlight[] }
export interface Card { id: string; materialId: string; q: string; a: string; status: 'new' | 'learning' | 'known' }
export interface Answer { concept: string; question: string; correct: boolean }
export interface Attempt { id: string; materialId: string | null; subjectId: string | null; title: string; date: string; answers: Answer[] }
export interface Task { id: string; title: string; kind: 'assignment' | 'exam' | 'study' | 'revision'; due: string; priority: 'low' | 'medium' | 'high'; done: boolean; subjectId: string | null }
export interface Activity { id: string; date: string; label: string }
export interface Workspace { subjects: Subject[]; records: ClassRecord[]; materials: Material[]; cards: Card[]; attempts: Attempt[]; tasks: Task[]; activity: Activity[] }
export interface Question { id: string; concept: string; question: string; options: string[]; answer: string; source: string }
