# Health For Life Pharmaceutical — Qena Pediatrics Conference Quiz & Raffle

تطبيق ويب تفاعلي لمؤتمر الأطفال في قنا لشركة **Health For Life Pharmaceutical**، يتيح للأطباء تسجيل بياناتهم أولاً ثم الإجابة على أسئلة المنتجات والدخول في السحب العشوائي، مع حفظ البيانات في **Supabase** و **Google Sheets** معاً، ولوحة تحكم `/admin` لتعديل الأسئلة وإجراء السحب.

## المميزات
1. **تسجيل الطبيب أولاً** (الاسم، رقم التليفون، عنوان العيادة، عنوان المستشفى) مع منع تكرار نفس رقم التليفون.
2. **واجهة Quiz سريعة ومناسبة للموبايل** باللوجو وألوان الشركة، مع إظهار الإجابة الصحيحة والملاحظة الطبية فور الإجابة.
3. **حفظ مزدوج**: في قاعدة بيانات **Supabase** + إضافة صف تلقائي في **Google Sheets**.
4. **لوحة تحكم `/admin`** محمية بكلمة سر:
   - عرض المشاركين وتصديرهم كملف **Excel / CSV**.
   - **شاشة السحب العشوائي (Raffle Draw)** لايف في الستاند.
   - **إدارة الأسئلة (Questions Manager)** لإضافة أو تعديل أو حذف الأسئلة والإجابات في أي وقت بدون تعديل الكود.
   - **مولد QR Code** جاهز للطباعة بصيغة PNG.

---

## خطوات التجهيز والرفع على Vercel

### 1. إعداد Supabase
1. أنشئ مشروعاً مجانياً على [Supabase](https://supabase.com).
2. افتح **SQL Editor** والصق محتوى ملف `supabase-schema.sql` ثم اضغط **Run**.
3. من **Project Settings → API** انسخ:
   - `Project URL` → ضعه في `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key → ضعه في `SUPABASE_SERVICE_ROLE_KEY`

### 2. إعداد Google Sheets
1. أنشئ Google Sheet جديد وانسخ الـ **Spreadsheet ID** من الرابط (الجزء بين `/d/` و `/edit`) → ضعه في `GOOGLE_SHEETS_ID`.
2. من [Google Cloud Console](https://console.cloud.google.com):
   - فعّل **Google Sheets API**.
   - أنشئ **Service Account** وحمّل ملف JSON للمفتاح.
   - انسخ `client_email` → ضعه في `GOOGLE_SERVICE_ACCOUNT_EMAIL`.
   - انسخ `private_key` → ضعه في `GOOGLE_PRIVATE_KEY`.
3. افتح الـ Google Sheet واضغط **Share** وشارك الشيت مع إيميل الـ Service Account بصلاحية **Editor**.

### 3. الرفع على Vercel
1. ارفع المشروع على GitHub ثم استورده في [Vercel](https://vercel.com) (أو استخدم `vercel` CLI).
2. أضف متغيرات البيئة (Environment Variables) من ملف `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GOOGLE_SHEETS_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`
   - `ADMIN_PASSWORD` (كلمة سر لوحة التحكم، الافتراضي: `hfl-qena-2026`)
3. بعد النشر، افتح `/admin` → تبويب **Booth QR Code** وحمّل صورة الـ QR لطباعتها على الستاند.
