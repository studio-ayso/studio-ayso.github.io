// Studio Ayso upload page + API.
// Served on upload.victoriacross.ir behind Cloudflare Access (Ayso's email only).
// Media goes to the R2 bucket bound as MEDIA; publishing commits a markdown
// file to the GitHub repo, which rebuilds the portfolio site.

const VIDEO_TYPES = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};
const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_VIDEO = 80 * 1024 * 1024;
const MAX_IMAGE = 10 * 1024 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function authorized(request, env) {
  const email = request.headers.get("cf-access-authenticated-user-email");
  if (!email) return false;
  const allowed = (env.ALLOWED_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

function cleanSlug(raw) {
  const slug = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug;
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ""));
}

async function handleUpload(request, env, url) {
  const kind = url.searchParams.get("kind") || "image";
  const slug = cleanSlug(url.searchParams.get("slug"));
  if (!slug) return json({ error: "slug نامعتبر است" }, 400);

  const contentType = (request.headers.get("content-type") || "").split(";")[0].trim();
  const isVideo = kind === "video";
  const ext = isVideo ? VIDEO_TYPES[contentType] : IMAGE_TYPES[contentType];
  if (!ext) return json({ error: `نوع فایل پشتیبانی نمی‌شود: ${contentType}` }, 400);

  const size = Number(request.headers.get("content-length") || 0);
  const limit = isVideo ? MAX_VIDEO : MAX_IMAGE;
  if (size > limit) {
    return json({ error: `حجم فایل از سقف ${Math.round(limit / 1024 / 1024)} مگابایت بیشتر است` }, 413);
  }
  if (!request.body) return json({ error: "فایلی ارسال نشده" }, 400);

  const rand = Math.random().toString(36).slice(2, 8);
  const key = `projects/${slug}/${kind}-${rand}.${ext}`;
  await env.MEDIA.put(key, request.body, {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  return json({ key, url: `${env.MEDIA_BASE}/${key}` });
}

async function handlePublish(request, env) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ error: "داده نامعتبر است" }, 400);
  }
  const slug = cleanSlug(data.slug);
  const title = String(data.title || "").trim();
  if (!slug || !title) return json({ error: "عنوان و نامک لازم است" }, 400);

  const images = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  const frontmatter = [
    "---",
    `title: ${yamlString(title)}`,
    `client: ${yamlString(data.client || "")}`,
    `category: ${yamlString(data.category || "")}`,
    `date: ${yamlString(data.date || new Date().toISOString().slice(0, 10))}`,
    `description: ${yamlString(data.description || "")}`,
    `cover: ${yamlString(data.cover || data.poster || images[0] || "")}`,
    `video: ${yamlString(data.video || "")}`,
    `poster: ${yamlString(data.poster || "")}`,
    "images:",
    ...images.map((u) => `  - ${yamlString(u)}`),
    ...(data.unlisted
      ? [
          "unlisted: true",
          "head:",
          "  - - meta",
          "    - name: robots",
          "      content: noindex, nofollow",
        ]
      : []),
    "---",
    "",
  ].join("\n");
  const markdown = frontmatter + String(data.body || data.description || "").trim() + "\n";

  // Keep a copy of the project record next to its media.
  await env.MEDIA.put(
    `projects/${slug}/project.json`,
    JSON.stringify({ ...data, slug, markdown }, null, 2),
    { httpMetadata: { contentType: "application/json; charset=utf-8" } },
  );

  const projectUrl = `${env.SITE_BASE}/projects/${slug}`;
  if (!env.GITHUB_TOKEN) {
    return json(
      {
        error: "توکن گیت‌هاب هنوز روی Worker تنظیم نشده؛ مدیا آپلود شد ولی صفحه ساخته نشد",
        markdown,
        projectUrl,
      },
      501,
    );
  }

  const path = `docs/projects/${slug}.md`;
  const api = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${path}`;
  const headers = {
    authorization: `Bearer ${env.GITHUB_TOKEN}`,
    accept: "application/vnd.github+json",
    "user-agent": "studio-ayso-upload",
    "content-type": "application/json",
  };
  // If the file exists, we need its sha to update it.
  let sha;
  const existing = await fetch(api, { headers });
  if (existing.ok) sha = (await existing.json()).sha;

  const res = await fetch(api, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: `Add project: ${title}`,
      content: btoa(String.fromCharCode(...new TextEncoder().encode(markdown))),
      branch: "main",
      ...(sha ? { sha } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    return json({ error: `گیت‌هاب قبول نکرد (${res.status})`, detail, markdown }, 502);
  }
  return json({ ok: true, projectUrl });
}

const PAGE = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>آپلود نمونه‌کار — آی‌سو</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: Vazirmatn, Tahoma, system-ui, sans-serif; background:#101014; color:#f2f0ea; }
  main { max-width:640px; margin:0 auto; padding:32px 20px 64px; }
  h1 { font-size:26px; margin:0 0 6px; }
  p.sub { color:#a7a49b; margin:0 0 28px; line-height:1.9; }
  label { display:block; margin:18px 0 6px; font-size:14px; color:#cfccc2; }
  input, select, textarea { width:100%; padding:12px 14px; border-radius:10px; border:1px solid #2c2c33; background:#17171d; color:inherit; font:inherit; }
  textarea { min-height:110px; resize:vertical; }
  .hint { font-size:12px; color:#8a877d; margin-top:5px; line-height:1.8; }
  button { margin-top:28px; width:100%; padding:15px; border:0; border-radius:12px; background:#c39026; color:#171106; font:inherit; font-weight:700; font-size:16px; cursor:pointer; }
  button:disabled { opacity:.5; cursor:wait; }
  #bar { height:8px; background:#232329; border-radius:99px; margin-top:20px; overflow:hidden; display:none; }
  #fill { height:100%; width:0; background:#c39026; transition:width .2s; }
  #msg { margin-top:18px; line-height:2; white-space:pre-wrap; word-break:break-word; }
  #msg a { color:#e5b84d; }
</style>
</head>
<body>
<main>
  <h1>نمونه‌کار تازه</h1>
  <p class="sub">فایل‌ها رو انتخاب کن و دکمه رو بزن؛ صفحه‌ی پروژه خودش ساخته می‌شه و لینکش رو همین‌جا می‌گیری.</p>
  <label>عنوان پروژه *</label>
  <input id="title" placeholder="مثلاً تیزر محصول …">
  <label>نامک (انگلیسی، برای آدرس صفحه)</label>
  <input id="slug" dir="ltr" placeholder="product-teaser">
  <div class="hint">اگه خالی بذاری، خودکار ساخته می‌شه.</div>
  <label>مشتری / برند</label>
  <input id="client">
  <label>دسته‌بندی</label>
  <select id="category">
    <option>ویدیو تبلیغاتی</option>
    <option>عکاسی محصول</option>
    <option>ریل و شبکه اجتماعی</option>
    <option>تدوین</option>
    <option>سایر</option>
  </select>
  <label style="display:flex;align-items:center;gap:10px;cursor:pointer">
    <input id="unlisted" type="checkbox" style="width:auto">
    فقط با لینک — در گالری سایت نمایش داده نشود
  </label>
  <div class="hint">برای وقتی که می‌خوای این نمونه‌کار رو فقط به یه نفر نشون بدی؛ لینکش رو بعد از آپلود می‌گیری و فقط همون شخص می‌بینتش.</div>
  <label>تاریخ</label>
  <input id="date" type="date">
  <label>توضیح کوتاه</label>
  <textarea id="description" placeholder="درباره‌ی این پروژه…"></textarea>
  <label>ویدیو (mp4 / mov / webm، حداکثر ۸۰ مگابایت)</label>
  <input id="video" type="file" accept="video/mp4,video/quicktime,video/webm">
  <label>عکس کاور (اختیاری؛ اگه نذاری از خود ویدیو گرفته می‌شه)</label>
  <input id="cover" type="file" accept="image/jpeg,image/png,image/webp">
  <label>عکس‌های گالری (چندتا می‌تونی انتخاب کنی)</label>
  <input id="images" type="file" accept="image/jpeg,image/png,image/webp" multiple>
  <button id="go">آپلود و ساخت صفحه</button>
  <div id="bar"><div id="fill"></div></div>
  <div id="msg"></div>
</main>
<script>
const $ = (id) => document.getElementById(id);
$("date").value = new Date().toISOString().slice(0, 10);
let totalBytes = 0, sentBytes = 0;
function progress() {
  $("bar").style.display = "block";
  $("fill").style.width = totalBytes ? Math.round(sentBytes / totalBytes * 100) + "%" : "0";
}
function upload(file, kind, slug) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload?kind=" + kind + "&slug=" + encodeURIComponent(slug));
    xhr.setRequestHeader("content-type", file.type);
    let last = 0;
    xhr.upload.onprogress = (e) => { sentBytes += e.loaded - last; last = e.loaded; progress(); };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || ("خطا " + xhr.status)));
      } catch { reject(new Error("پاسخ نامعتبر از سرور")); }
    };
    xhr.onerror = () => reject(new Error("ارتباط قطع شد؛ دوباره تلاش کن"));
    xhr.send(file);
  });
}
function posterFromVideo(file) {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.preload = "metadata";
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = () => { video.currentTime = Math.min(1, video.duration / 2 || 0); };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        canvas.toBlob((blob) => resolve(blob ? new File([blob], "poster.jpg", { type: "image/jpeg" }) : null), "image/jpeg", 0.85);
      } catch { resolve(null); }
    };
    video.onerror = () => resolve(null);
    setTimeout(() => resolve(null), 8000);
  });
}
$("go").onclick = async () => {
  const msg = $("msg"); msg.textContent = "";
  const title = $("title").value.trim();
  if (!title) { msg.textContent = "عنوان رو بنویس."; return; }
  let slug = $("slug").value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!slug) slug = "project-" + new Date().toISOString().slice(0, 10) + "-" + Math.random().toString(36).slice(2, 6);
  if ($("unlisted").checked) slug += "-" + Math.random().toString(36).slice(2, 8);
  const videoFile = $("video").files[0] || null;
  const coverFile = $("cover").files[0] || null;
  const imageFiles = [...$("images").files];
  if (!videoFile && !coverFile && !imageFiles.length) { msg.textContent = "دست‌کم یه ویدیو یا عکس انتخاب کن."; return; }
  $("go").disabled = true;
  try {
    const posterFile = !coverFile && videoFile ? await posterFromVideo(videoFile) : null;
    const jobs = [];
    if (videoFile) jobs.push(["video", videoFile]);
    if (coverFile) jobs.push(["cover", coverFile]);
    if (posterFile) jobs.push(["poster", posterFile]);
    imageFiles.forEach((f) => jobs.push(["image", f]));
    totalBytes = jobs.reduce((s, [, f]) => s + f.size, 0); sentBytes = 0; progress();
    const urls = { images: [] };
    for (const [kind, file] of jobs) {
      const r = await upload(file, kind, slug);
      if (kind === "image") urls.images.push(r.url); else urls[kind] = r.url;
    }
    msg.textContent = "آپلود تموم شد؛ دارم صفحه رو می‌سازم…";
    const res = await fetch("/api/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        slug, title,
        client: $("client").value.trim(),
        category: $("category").value,
        unlisted: $("unlisted").checked,
        date: $("date").value,
        description: $("description").value.trim(),
        video: urls.video || "",
        cover: urls.cover || urls.poster || urls.images[0] || "",
        poster: urls.poster || urls.cover || "",
        images: urls.images,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "ساخت صفحه ناموفق بود");
    msg.innerHTML = "تمام شد ✅ صفحه‌ی پروژه‌ت اینه (ساخته شدنش یکی دو دقیقه طول می‌کشه):\\n" +
      '<a href="' + data.projectUrl + '" target="_blank" dir="ltr">' + data.projectUrl + "</a>";
  } catch (e) {
    msg.textContent = "نشد: " + e.message;
  } finally {
    $("go").disabled = false;
  }
};
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!authorized(request, env)) {
      return new Response("دسترسی نداری", { status: 403 });
    }
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(PAGE, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (request.method === "POST" && url.pathname === "/api/upload") {
      return handleUpload(request, env, url);
    }
    if (request.method === "POST" && url.pathname === "/api/publish") {
      return handlePublish(request, env);
    }
    return new Response("پیدا نشد", { status: 404 });
  },
};
