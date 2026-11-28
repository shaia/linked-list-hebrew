/**
 * The course map: every chapter, every lesson and every learning objective.
 *
 * Linked Lists in C# — converted from the original Hebrew Polyglot Jupyter Notebook
 * (linked_lists_csharp_notebook_he.ipynb) into an interactive living book, while keeping
 * the notebook live as a hands-on C# lab via GitHub Codespaces / Binder / VS Code.
 */

export interface Objective {
  id: string;
  text: string;
}

export interface PlannedLesson {
  id: string;
  title: string;
  objectives: Objective[];
  enrichment?: boolean;
}

export interface Chapter {
  n: number;
  title: string;
  blurb: string;
  beyondSyllabus?: boolean;
  lessons: PlannedLesson[];
}

const L = (id: string, title: string, texts: string[], extra: { enrichment?: boolean } = {}): PlannedLesson => ({
  id,
  title,
  objectives: texts.map((text, i) => ({ id: `OBJ-${id}-${i + 1}`, text })),
  ...extra,
});

export const chapters: Chapter[] = [
  {
    n: 1,
    title: 'רשימות מקושרות ב-C#',
    blurb: 'מהו צומת ואיך הפניות מחברות שרשרת בזיכרון, מתי בוחרים רשימה מקושרת, איך מעצבים API נקי, איך מממשים ב-C#, ואיך הופכים רשימה במקום.',
    lessons: [
      L('1.1', 'מבוא: מהי רשימה מקושרת ואיך הפניות עובדות', [
        'לתאר את המבנה של צומת (ערך והפניה לצומת הבא) ואת תפקיד ה-null בסוף השרשרת',
        'להסביר איך שינוי הפניה מחבר או מנתק צמתים ב-C#, ולמה חשוב לא לאבד את המשך הרשימה',
        'להשוות רשימה מקושרת למערך ול-List מבחינת זמן גישה, הוספה בראש, מקומיות מטמון ו-GC',
      ]),
      L('1.2', 'שימושים נפוצים ורשימה דו-כיוונית', [
        'להסביר כיצד מממשים מחסנית (Stack) ותור (Queue) בעזרת רשימה מקושרת בסיבוכיות O(1)',
        'לתאר את תפקיד הרשימה הדו-כיוונית במבנים כמו LRU Cache והיסטוריית Undo/Redo',
        'לבחור בצורה מנומקת בין רשימה מקושרת לבין מערך דינמי לפי דפוס הפעולות',
      ]),
      L('1.3', 'ממשק (API) והחלטות עיצוב', [
        'להבדיל בין המימוש הפנימי (Node) לבין הממשק החיצוני (LinkedList), ולהסביר למה מסתירים צמתים',
        'לקבוע את סיבוכיות הזמן של פעולות הליבה עם ובלי מצביע זנב (Tail) ומונה (Count)',
        'להשוות בין גישת חריגות לגישת Try בטיפול ברשימה ריקה, ולהסביר את חשיבות IEnumerable',
      ]),
      L('1.4', 'מימוש ב-C#: בנייה, מעבר, הוספה ומחיקה', [
        'לממש צומת גנרי ופונקציות עזר לבניית רשימה, מעבר עליה והדפסה בטוחה מפני מעגלים',
        'לממש הוספה בראש (PushFront) והוספה בזנב (Append) ולהבחין במקרה הקצה של רשימה ריקה',
        'לממש מחיקת מופע ראשון (RemoveFirst) תוך טיפול נכון בראש הרשימה, באמצע ובערך שלא קיים',
      ]),
      L('1.5', 'היפוך רשימה במקום ואלגוריתמי מצביעים', [
        'להתחקות צעד אחר צעד אחר אלגוריתם היפוך רשימה במקום עם שלושת המצביעים prev, curr ו-next',
        'להוכיח שההיפוך רץ בזמן O(n) ובזיכרון נוסף O(1), ולהסביר מה קורה אם הופכים את סדר ההשמות',
        'להשתמש בטכניקת מצביע איטי ומהיר (slow/fast) למציאת אמצע הרשימה ולזיהוי מעגל (Floyd)',
      ]),
    ],
  },
];

/** "1.5" → "1-5": lesson ids contain a dot, URLs do not. */
export const lessonSlug = (id: string) => id.replace('.', '-');

export function chapterOf(id: string): Chapter | undefined {
  const n = Number(id.split('.')[0]);
  return chapters.find((c) => c.n === n);
}

/** All planned lessons in course order. */
export const lessonOrder: PlannedLesson[] = chapters.flatMap((c) => c.lessons);

/** Every objective of the course, in course order. */
export const allObjectives: Objective[] = lessonOrder.flatMap((l) => l.objectives);

/** The objectives of one chapter, in course order. */
export const chapterObjectives = (n: number): Objective[] =>
  chapters.find((c) => c.n === n)?.lessons.flatMap((l) => l.objectives) ?? [];
