<div dir="rtl">

# 📚 רשימות מקושרות ב-C# — ספר לימוד חי + מעבדת Jupyter

קורס אינטראקטיבי בעברית ללימוד **רשימות מקושרות** (Linked Lists) בשפת C#, הבנוי על פלטפורמת **"הספר החי"** (Astro 7 + Preact + MDX + KaTeX) יחד עם **מחברת Jupyter חיה של .NET (C#)** שניתנת להרצה ישירות בדפדפן דרך **GitHub Codespaces** או **MyBinder**.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/shaia/linked-list-hebrew?quickstart=1)
[![Binder](https://mybinder.org/badge_logo.svg)](https://mybinder.org/v2/gh/shaia/linked-list-hebrew/HEAD?labpath=linked_lists_csharp_notebook_he.ipynb)

## 🎯 מה כולל הקורס

- **5 שיעורים אינטראקטיביים ("ספר חי")** עם איורי מצביעים חיים (השוואת מערך מול Heap, פעולות `PushFront` / `Append` / `RemoveFirst` עם ובלי `Tail`, רשימה דו-כיוונית ו-`LRU Cache`, ואנימציית היפוך במקום + `Slow/Fast` + אלגוריתם פלויד).
- **מערכת תרגול ומעקב ("המסלול שלי"):** שאלות הבנה לכל שיעור, שאלות חזרה, שאלות מבחן עם מחוון, מילון מונחים, דף סיבוכיות ו-API וסיכום פרק.
- **מעבדת C# אינטראקטיבית:** המחברת [`linked_lists_csharp_notebook_he.ipynb`](linked_lists_csharp_notebook_he.ipynb) נשארת זמינה ומקושרת מכל שיעור דרך כרטיסיית המעבדה.

## 📑 תוכן העניינים

| שיעור | נושא |
|:---:|:-----|
| **1.1** | מבוא — מהי רשימה מקושרת, הפניות בזיכרון ומערך מול רשימה |
| **1.2** | שימושים נפוצים — Stack, Queue, HashMap, LRU Cache, Free-List |
| **1.3** | ממשק (API) והחלטות עיצוב — כימוס `Node`, `Tail`, `Count`, `Try...` |
| **1.4** | מימוש ב-C# — `Node<T>`, פונקציות עזר, `PushFront`, `Append`, `RemoveFirst` |
| **1.5** | היפוך רשימה במקום ($O(n)$ / $O(1)$), אנימציה, `FindMiddle`, `HasCycle` |

## 🚀 איך מריצים את מחברת ה-C# (לסטודנטים)

### אופציה 1: GitHub Codespaces (מומלץ — בדפדפן, ללא התקנה)
1. לחצו על הכפתור **Open in GitHub Codespaces** למעלה (או מכרטיסיית המעבדה בכל שיעור).
2. ההגדרה ב-`.devcontainer/devcontainer.json` מתקינה אוטומטית `.NET 8` + **Polyglot Notebooks** ופותחת את `linked_lists_csharp_notebook_he.ipynb` מוכנה להרצה בדפדפן.

### אופציה 2: MyBinder (ללא התחברות)
👉 [פתחו ב-Binder](https://mybinder.org/v2/gh/shaia/linked-list-hebrew/HEAD?labpath=linked_lists_csharp_notebook_he.ipynb)

### אופציה 3: VS Code מקומי
1. התקינו את ההרחבה [Polyglot Notebooks](https://marketplace.visualstudio.com/items?itemName=ms-dotnettools.dotnet-interactive-vscode).
2. פתחו את `linked_lists_csharp_notebook_he.ipynb` ובחרו קרנל `.NET (C#)`.

## 🛠️ פיתוח אתר הספר החי (מקומי)

```powershell
npm install
npm run dev            # http://localhost:4321
npm test               # Vitest unit tests
npm run lint:content   # schemas, TeX, objectives, glossary & question-bank checks
npm run check          # astro check (TypeScript)
npm run build          # static site -> dist/
```

## 📄 רישיון

MIT

</div>
