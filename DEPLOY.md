# راهنمای انتشار روی ساب‌دامین `kiaacademy.ir` (مثلاً `wheel.kiaacademy.ir`)
**Deployment Guide for Developer / AI Assistant**

این پروژه یک وب‌اپلیکیشن کاملاً استاتیک (**Static React + Vite + PWA**) است.
- **نیازی به Node.js روی سرور تولید (Production) نیست** (فقط هنگام Build برای تولید پوشهٔ `dist/` لازم است).
- **نیازی به دیتابیس، بک‌اند یا `GEMINI_API_KEY` نیست.**
- تمام تنظیمات سرور (`public/.htaccess` برای Apache/LiteSpeed و `public/_headers` + `public/_redirects` برای Cloudflare Pages / Netlify) به‌طور خودکار داخل پوشهٔ `dist/` کپی می‌شوند.
- **نکتهٔ مهم PWA:** پروژه برای اجرا در ریشهٔ یک ساب‌دامین اختصاصی (مثل `https://wheel.kiaacademy.ir/`) پیکربندی شده است (`start_url: '/'`, `scope: '/'`). **فعال بودن HTTPS (گواهی SSL)** برای کارکرد Service Worker و قابلیت نصب روی موبایل **الزامی** است.

---

## مرحلهٔ ۱: ساخت خروجی نهایی (`dist/`)

روی سیستم توسعه‌دهنده (یا در CI/CD):

```bash
npm install
npm test
npm run lint
npm run build
```

پس از اجرای `npm run build`، پوشهٔ `dist/` شامل کل سایت و فایل‌های PWA زیر خواهد بود:
- `index.html`
- `manifest.webmanifest`
- `sw.js` و `registerSW.js`
- `.htaccess`، `_headers`، `_redirects`
- `pwa-192x192.png`، `pwa-512x512.png`، `pwa-maskable-512x512.png`، `apple-touch-icon.png`، `icon.svg`
- `assets/` (باندل‌های JS/CSS، فایل‌های برداری چرخه `flavor-wheel-fa.svg` و `flavor-wheel-en.svg` و PDFهای رسمی در `assets/aistudio/`)
- `fonts/` (فونت محلی `estedad-*.woff2`)

---

## مرحلهٔ ۲: انتخاب یکی از روش‌های انتشار روی ساب‌دامین

### روش A — هاست اشتراکی ایران (cPanel / DirectAdmin با Apache یا LiteSpeed)

1. در کنترل‌پنل هاست `kiaacademy.ir` یک **Subdomain** جدید بسازید؛ مثلاً:
   - Subdomain: `wheel.kiaacademy.ir`
   - Document Root: مثلاً `public_html/wheel` (یا مسیر پیش‌فرض ساب‌دامین).
2. در بخش **SSL/TLS Status** یا **Let's Encrypt**، گواهی **SSL (HTTPS)** را برای `wheel.kiaacademy.ir` فعال کنید.
3. تمام محتویات **داخل** پوشهٔ `dist/` (نه خود پوشهٔ `dist`، بلکه فایل‌ها و پوشه‌های داخل آن **از جمله فایل مخفی `.htaccess`**) را در Document Root ساب‌دامین آپلود کنید.
   > **نکته:** هنگام زیپ کردن پوشهٔ `dist/` در سیستم خود، مطمئن شوید فایل مخفی `.htaccess` هم داخل فایل زیپ قرار گرفته باشد (در فایل‌منیجر cPanel گزینهٔ *Show Hidden Files* را فعال کنید).
4. فایل `.htaccess` به‌صورت خودکار موارد زیر را مدیریت می‌کند:
   - هدایت اجباری `http://` به `https://`
   - ثبت MIME Type صحیح برای `manifest.webmanifest` و `.woff2`
   - جلوگیری از کش شدن `sw.js`، `manifest.webmanifest` و `index.html` (تا آپدیت‌های بعدی بلافاصله به هنرجویان برسد)
   - کش طولانی‌مدت برای فونت‌ها و فایل‌های استاتیک

---

### روش B — سرور اختصاصی / مجازی با Nginx

1. محتویات پوشهٔ `dist/` را روی سرور (مثلاً در `/var/www/wheel.kiaacademy.ir`) قرار دهید.
2. رکورد DNS نوع `A` برای `wheel.kiaacademy.ir` را به IP سرور متصل کنید و با `certbot` گواهی SSL بگیرید.
3. کانفیگ زیر را در Nginx قرار دهید:

```nginx
server {
    listen 80;
    server_name wheel.kiaacademy.ir;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name wheel.kiaacademy.ir;

    # مسیر گواهی SSL (Certbot)
    ssl_certificate     /etc/letsencrypt/live/wheel.kiaacademy.ir/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/wheel.kiaacademy.ir/privkey.pem;

    root /var/www/wheel.kiaacademy.ir;
    index index.html;

    types {
        application/manifest+json webmanifest;
        font/woff2 woff2;
        image/svg+xml svg;
    }

    # عدم کش شدن سرویس‌ورکر و مانیفست برای آپدیت فوری PWA
    location ~* ^/(index\.html|sw\.js|registerSW\.js|manifest\.webmanifest)$ {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        try_files $uri =404;
    }

    # کش طولانی‌مدت فایل‌های استاتیک و فونت‌ها
    location ~* ^/(assets|fonts)/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    # مسیر پیش‌فرض SPA
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

### روش C — انتشار خودکار روی Cloudflare Pages یا لیارا (Static Hosting)

1. کد پروژه را در یک مخزن GitHub (خصوصی یا عمومی) قرار دهید.
2. در **Cloudflare Pages** (یا سرویس Static **لیارا**):
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Node version:** `20` (یا جدیدتر)
3. در بخش **Custom Domains**، آدرس `wheel.kiaacademy.ir` را اضافه کنید و رکورد `CNAME` اعلام‌شده را در پنل DNS دامنهٔ `kiaacademy.ir` ثبت کنید.
4. فایل‌های `dist/_headers` و `dist/_redirects` به‌صورت خودکار تنظیمات کش PWA و مسیریابی را اعمال می‌کنند.

---

## مرحلهٔ ۳: چک‌لیست تست پس از انتشار

پس از بالا آمدن `https://wheel.kiaacademy.ir` موارد زیر را بررسی کنید:

1. **قفل HTTPS فعال باشد** و با باز کردن `http://wheel.kiaacademy.ir` خودکار به `https://` هدایت شود.
2. آدرس `https://wheel.kiaacademy.ir/manifest.webmanifest` با کد `200` و نوع `application/manifest+json` باز شود.
3. در DevTools مرورگر (`Application -> Service Workers`) سرویس‌ورکر در وضعیت `activated and is running` باشد.
4. روی **اندروید (Chrome)**: دکمهٔ سبز **«نصب برنامه»** در هدر ظاهر شود و پس از نصب، اپ با آیکون اختصاصی چرخه و بدون نوار آدرس باز شود.
5. روی **آیفون (Safari)**: دکمهٔ **«نصب برنامه»** راهنمای `Share -> Add to Home Screen` را نمایش دهد و پس از افزودن، آیکون اختصاصی نمایش داده شود.
6. **تست آفلاین**: پس از یک بار باز کردن صفحه، اینترنت گوشی را قطع کنید (Airplane Mode) و اپ را دوباره باز کنید؛ چرخهٔ طعمی، فونت «استعداد» و تمام کارت‌های توضیحات باید بدون اینترنت کار کنند.
