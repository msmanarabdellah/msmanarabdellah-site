# موقع ملخصات منار عبد اللاه — الموقع + لوحة التحكم

الموقع بيتبني على Cloudflare Pages من الريبو ده، ولوحة التحكم (/admin) بتكتب في نفس الريبو عن طريق GitHub API.

## الشكل

```
content/site.json   بيانات الكروت (الصفوف + الملفات)
files/*.pdf         ملفات الطلبة (PDF فقط)
thumbs/*.jpg        صور الكروت
trash/              المحذوفات المؤقتة (مش بتتنشر على الموقع)
site/style.css      ستايل الموقع
admin/              لوحة التحكم (HTML + JS + pdf.js)
functions/api/      الـAPI: login, logout, state, upload, save
src/build.mjs       بيبني dist/ من content + files + thumbs + admin
```

## إعداد Cloudflare Pages

- Build command: `node src/build.mjs`
- Build output directory: `dist`
- Environment variables (Secrets):
  - `ADMIN_PASSWORD` — كلمة سر لوحة التحكم
  - `SESSION_SECRET` — نص عشوائي طويل لتوقيع كوكي الجلسة
  - `GITHUB_TOKEN` — fine-grained token على الريبو ده (Contents: Read and write)
  - `GH_OWNER` — اسم المستخدم على GitHub
  - `GH_REPO` — اسم الريبو
  - `GH_BRANCH` — `main`

## ملاحظات

- الملف الواحد على Cloudflare Pages أقصى حاجة ٢٥ ميجا.
- كل تعديل = commit = build جديد (دقيقة تقريبًا).
- الحذف مؤقت: الملف بيروح `trash/` والكارت بيختفي، وينفع يترجع من اللوحة.
