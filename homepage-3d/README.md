# HyrZilla 3D homepage (prototype)

A scroll-driven 3D homepage. Scrolling moves a camera through one continuous scene that follows a job application, then the page continues with plans, employers, questions and the enquiry form.

```
npm install
npm run build
```

The build writes `dist/index.html`, a single file that works offline.

- `src/world.js`: the 3D scene, camera path and animation
- `src/main.js`: scroll, plan totals and page behaviour
- `src/index.html`: text, layout and styles

This branch's `vercel.json` serves this page instead of the main site. Do not merge that file into `main` unless the 3D page should replace the live homepage.

The enquiry form opens the visitor's email app. It is not connected to Supabase yet. Résumé, job and offer content is sample data.
