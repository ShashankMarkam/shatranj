import type { Lesson } from '../chess/exercise/types';

// Lesson files are bundled (and precached later), so lessons work offline.
const files = import.meta.glob<Lesson>('./lessons/*.json', { eager: true, import: 'default' });

const lessons: Lesson[] = Object.values(files).sort(
  (a, b) => a.level - b.level || a.unitId.localeCompare(b.unitId) || a.order - b.order,
);

export function getLesson(id: string): Lesson | null {
  return lessons.find((l) => l.id === id) ?? null;
}

/** Every written lesson, in course order. */
export function availableLessons(): Lesson[] {
  return lessons;
}

/** The next written lesson after `id`, or null at the end. */
export function nextLessonId(id: string): string | null {
  const i = lessons.findIndex((l) => l.id === id);
  return i >= 0 && i + 1 < lessons.length ? lessons[i + 1].id : null;
}
