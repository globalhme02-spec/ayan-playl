# Ayan Play — নিজস্ব সার্ভারে Live করার গাইড (Render + TiDB)

এই অ্যাপটি Manus-এর বাইরে নিজের সার্ভারে চালাতে হলে ২টি জিনিস লাগবে:
1. **Node সার্ভার** চালানোর জায়গা (Render — Docker web service)
2. **MySQL ডাটাবেস** (TiDB Cloud free tier — Render-এর নিজস্ব Postgres এখানে কাজ করবে না, কারণ অ্যাপটি MySQL ব্যবহার করে)

> Vercel এখানে কাজ করবে না — অ্যাপটি একটি long-running Node server + MySQL চায়, Vercel serverless।

---

## ধাপ ১: TiDB Cloud-এ ফ্রি MySQL তৈরি করা

1. https://tidbcloud.com এ গিয়ে ফ্রি অ্যাকাউন্ট খুলুন (GitHub/Google দিয়ে sign-up করা যায়)
2. **Create Cluster** → Serverless (free) টিয়ার বেছে নিন, region হিসেবে Singapore বাছলে বাংলাদেশ থেকে দ্রুত হবে
3. Cluster তৈরি হলে **Connect** বাটনে ক্লিক করুন → **Public connection** সিলেক্ট করুন
4. সেখানে দেওয়া connection string-টি কপি করুন — রূপ হবে:
   `mysql://<user>.<cluster>:<password>@gateway.<region>.tidbcloud.com:4000/<database>?ssl={"rejectUnauthorized":true}`
5. এই স্ট্রিংটিই হলো আপনার `DATABASE_URL` — পরের ধাপে লাগবে, কোথাও সেভ করে রাখুন

## ধাপ ২: কোড GitHub-এ তোলা (folder structure ঠিক রেখে)

এই ZIP-এর ভেতরের ফাইলগুলো GitHub repo-তে **folder structure সহ** তুলতে হবে
(`server/`, `client/src/`, `drizzle/` ইত্যাদি ঠিক জায়গায়)।

⚠️ আগের ভুল: ফাইলগুলো repo-র root-এ ফেললে (`db.ts`, `Login.tsx` root-এ) Render build fail করবে।
GitHub-এ **Add file → Upload files** করে এই ZIP unzip করা পুরো folder-টাই টেনে দিলে structure ঠিক থাকবে।

## ধাপ ৩: Render-এ deploy করা

**সহজ পথ (Blueprint):**
1. https://dashboard.render.com এ login করুন (আপনার Render login হয়ে গেছে — dashboard ফাঁকা দেখা যাচ্ছে)
2. **New +** → **Blueprint** → আপনার GitHub repo সিলেক্ট করুন
   - repo-র root-এ `render.yaml` থাকলে Render নিজে থেকেই Docker web service তৈরি করবে
   - Render `DATABASE_URL` ও `OWNER_OPEN_ID` চাইলে TiDB-র connection string পেস্ট করুন
3. **Apply** → deploy শুরু হবে (প্রথমবার ৩–৬ মিনিট লাগতে পারে)

**ম্যানুয়াল পথ:**
1. **New +** → **Web Service** → repo সিলেক্ট করুন → Runtime: **Docker**
2. Health Check Path: `/api/health`
3. Environment-এ যোগ করুন:
   - `DATABASE_URL` = TiDB connection string (ধাপ ১)
   - `OWNER_OPEN_ID` = আপনার Manus account-এর openId (admin অধিকারের জন্য)
   - `NODE_ENV` = `production` (Dockerfile-এ আগেই সেট করা আছে)
4. **Create Web Service** → deploy শুরু হবে

Dockerfile চালু হওয়ার সময় নিজে থেকেই `drizzle-kit migrate` চালিয়ে ডাটাবেস টেবিল তৈরি করে নেবে।

## ধাপ ৪: যাচাই করা

Deploy সফল হলে Render আপনার সাইটের URL দেবে (`https://ayan-play-xxxx.onrender.com`)। যাচাই করুন:

- `https://<your-url>/api/health` → `{"status":"ok"}` আসতে হবে
- `https://<your-url>/` → লবিতে ৩২টি গেম দেখতে পাবেন
- `https://<your-url>/games/crash` ইত্যাদি প্রতিটি গেম রুট খুলতে হবে

## ⚠️ গুরুত্বপূর্ণ সীমাবদ্ধতা — Login

এই অ্যাপের **user login Manus OAuth** দিয়ে চলে। নিজের Render সার্ভারে Manus platform-এর
OAuth portal credential (`MANUS_OAUTH_API_URL` ইত্যাদি) সাধারণত পাওয়া যায় না, তাই:

- Render সার্ভারে **সাইন-ইন কাজ নাও করতে পারে** — সাইটটি public-browse মোডে চলবে (গেম লিস্ট দেখা যাবে, খেলতে login লাগবে)
- নিজের সার্ভারে পূর্ণ login চালু করতে হলে নিজস্ব auth (যেমন email/password বা Better Auth) যোগ করতে হবে — সেটি আলাদা কাজ
- Manus-এর লাইভ লিংক (`ayanplay-8xfa6c5y.manus.space`) এ login সহ সবকিছু এখনই কাজ করে

মানে: **Render = নিজের সার্ভারে কোড চালানো শেখা/হোস্টিং; Manus লিংক = এখনই খেলার জন্য আসল জায়গা।**

## Environment variables সারসংক্ষেপ

| Key | কোথা থেকে পাবেন | দরকারি? |
|-----|------------------|----------|
| `DATABASE_URL` | TiDB Cloud Connect পেজ | ✅ আবশ্যক |
| `OWNER_OPEN_ID` | Manus account-এর openId | Admin-এর জন্য |
| `MANUS_JWT_SECRET` | Render নিজে generate করে (render.yaml) | ✅ (Blueprint-এ auto) |
| `PORT` | Render auto-set করে | — |
| `NODE_ENV` | Dockerfile-এ `production` | — |

## Troubleshooting

- **Deploy fail / build error**: GitHub-এ folder structure ঠিক আছে কিনা দেখুন (`server/_core/index.ts` root-এ নয়, `server/` folder-এ থাকতে হবে)
- **Health check fail**: Render Logs দেখুন — সাধারণত `DATABASE_URL` ভুল হলে সার্ভার চালু হয় না
- **Site খোলে কিন্তু login হয় না**: উপরের "Login সীমাবদ্ধতা" অংশটি দেখুন — এটি প্রত্যাশিত
- **Render free tier ঘুমিয়ে যায়**: 15 মিনিট idle থাকলে free service sleep করে, প্রথম visit-এ 30–50 সেকেন্ড লাগতে পারে
