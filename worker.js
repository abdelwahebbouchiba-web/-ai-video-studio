const PAGE = String.raw`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI VIDEO STUDIO</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#0b1020;color:#fff;font-family:Arial,sans-serif}
header{padding:22px 16px;background:#111a30;border-bottom:1px solid #263452;text-align:center}
header h1{margin:0;color:#8db5ff;font-size:26px}
header p{color:#aab7d0;margin:9px 0 0}
main{max-width:850px;margin:22px auto;padding:0 14px}
.panel{background:#131e35;border:1px solid #293957;border-radius:16px;padding:18px;margin-bottom:17px}
h2{font-size:19px;margin:0 0 15px;color:#a9c8ff}
input,select,textarea{width:100%;padding:13px;margin:7px 0 12px;border:1px solid #344766;border-radius:10px;background:#0b1428;color:#fff;font-size:15px}
textarea{min-height:105px;resize:vertical}
button{border:0;border-radius:10px;padding:13px 18px;background:#3978ed;color:#fff;font-size:15px;font-weight:bold;cursor:pointer}
button:disabled{opacity:.5;cursor:not-allowed}
.secondary{background:#263957}
.danger{background:#8b3544}
.actions{display:flex;gap:9px;flex-wrap:wrap}
.actions button{flex:1}
.hidden{display:none!important}
.muted{color:#a9b7d0;font-size:13px;line-height:1.7}
.status{padding:12px;border-radius:10px;background:#0b1428;margin-top:12px;white-space:pre-wrap;line-height:1.7}
.project{background:#0b1428;border:1px solid #293957;border-radius:12px;padding:13px;margin-top:11px;overflow-wrap:anywhere}
.project strong{color:#a9c8ff}
.project a{color:#8db5ff;word-break:break-all}
.project video,.project img{width:100%;max-height:360px;object-fit:contain;border-radius:10px;margin-top:10px;background:#000}
footer{text-align:center;color:#8392ad;padding:25px 10px;font-size:13px}
label{font-size:14px;color:#d4def0}
</style>
</head>
<body>
<header>
<h1>AI VIDEO STUDIO</h1>
<p>منصتك لإنشاء الصور والفيديو بالذكاء الاصطناعي</p>
</header>
<main>
<section class="panel" id="authPanel">
<h2>الحساب</h2>
<div id="authForms">
<label>البريد الإلكتروني</label>
<input id="email" type="email" placeholder="example@email.com" autocomplete="email">
<label>كلمة السر</label>
<input id="password" type="password" placeholder="كلمة السر" autocomplete="current-password">
<div class="actions">
<button id="loginBtn">دخول</button>
<button id="registerBtn" class="secondary">إنشاء حساب</button>
</div>
</div>
<div id="userBox" class="hidden">
<p id="welcome"></p>
<button id="logoutBtn" class="danger">تسجيل الخروج</button>
</div>
<div id="authMessage" class="status hidden"></div>
</section>

<section class="panel hidden" id="studio">
<h2>استوديو الإنشاء</h2>
<label>نوع الإنشاء</label>
<select id="type">
<option value="image">إنشاء صورة</option>
<option value="video">إنشاء فيديو</option>
</select>
<label>وصف الصورة أو الفيديو</label>
<textarea id="prompt" placeholder="اكتب وصفاً دقيقاً لما تريد إنشاءه..."></textarea>
<label>نسبة العرض</label>
<select id="ratio">
<option value="16:9">16:9 - أفقي</option>
<option value="9:16">9:16 - عمودي</option>
<option value="1:1">1:1 - مربع</option>
</select>
<button id="generateBtn">إنشاء الآن</button>
<div id="generationMessage" class="status hidden"></div>
</section>

<section class="panel hidden" id="projectsPanel">
<div class="actions">
<h2 style="flex:1">مشاريعي</h2>
<button id="refreshBtn" class="secondary">تحديث</button>
</div>
<div id="projectsList" class="muted">لا توجد مشاريع بعد.</div>
</section>
</main>
<footer>AI VIDEO STUDIO<br>Developed by Abdo dab</footer>

<script>
const $=id=>document.getElementById(id);
let currentTask=null;
let pollTimer=null;

async function api(url,options={}){
  const response=await fetch(url,{
    credentials:"same-origin",
    headers:{"Content-Type":"application/json",...(options.headers||{})},
    ...options
  });
  let data={};
  try{data=await response.json()}catch(e){}
  if(!response.ok)throw new Error(data.error||"حدث خطأ في الاتصال");
  return data;
}

function message(id,text){
  $(id).textContent=text;
  $(id).classList.remove("hidden");
}

function clearMessage(id){
  $(id).textContent="";
  $(id).classList.add("hidden");
}

async function checkUser(){
  try{
    const data=await api("/api/me");
    if(data.user){
      $("authForms").classList.add("hidden");
      $("userBox").classList.remove("hidden");
      $("welcome").textContent="مرحبا بك، "+data.user.username;
      $("studio").classList.remove("hidden");
      $("projectsPanel").classList.remove("hidden");
      $("authPanel").classList.remove("hidden");
      await loadProjects();
    }else{
      $("authForms").classList.remove("hidden");
      $("userBox").classList.add("hidden");
      $("studio").classList.add("hidden");
      $("projectsPanel").classList.add("hidden");
    }
  }catch(e){
    message("authMessage",e.message);
  }
}

$("registerBtn").onclick=async()=>{
  clearMessage("authMessage");
  try{
    const data=await api("/api/register",{method:"POST",body:JSON.stringify({
      email:$("email").value.trim(),
      password:$("password").value
    })});
    message("authMessage",data.message||"تم إنشاء الحساب");
    await checkUser();
  }catch(e){message("authMessage",e.message)}
};

$("loginBtn").onclick=async()=>{
  clearMessage("authMessage");
  try{
    const data=await api("/api/login",{method:"POST",body:JSON.stringify({
      email:$("email").value.trim(),
      password:$("password").value
    })});
    message("authMessage",data.message||"تم تسجيل الدخول");
    await checkUser();
  }catch(e){message("authMessage",e.message)}
};

$("logoutBtn").onclick=async()=>{
  try{
    await api("/api/logout",{method:"POST",body:"{}"});
    if(pollTimer)clearTimeout(pollTimer);
    await checkUser();
    message("authMessage","تم تسجيل الخروج");
  }catch(e){message("authMessage",e.message)}
};

$("generateBtn").onclick=async()=>{
  clearMessage("generationMessage");
  const prompt=$("prompt").value.trim();
  if(prompt.length<3){
    message("generationMessage","اكتب وصفاً أطول قبل الإنشاء.");
    return;
  }
  $("generateBtn").disabled=true;
  message("generationMessage","جاري إرسال طلب الإنشاء...");
  try{
    const data=await api("/api/generate",{method:"POST",body:JSON.stringify({
      type:$("type").value,
      prompt,
      ratio:$("ratio").value
    })});
    currentTask=data.task_id;
    message("generationMessage","تم إرسال الطلب بنجاح. جاري الإنشاء، قد يستغرق بعض الوقت...");
    pollTask();
    await loadProjects();
  }catch(e){
    message("generationMessage",e.message);
    $("generateBtn").disabled=false;
  }
};

async function pollTask(){
  if(!currentTask)return;
  try{
    const data=await api("/api/tasks/"+encodeURIComponent(currentTask));
    if(data.status==="COMPLETED"){
      message("generationMessage","اكتمل الإنشاء بنجاح!\n"+(data.media_url||""));
      currentTask=null;
      $("generateBtn").disabled=false;
      await loadProjects();
      return;
    }
    if(data.status==="FAILED"){
      message("generationMessage","فشل الإنشاء: "+(data.error||"حاول مرة أخرى."));
      currentTask=null;
      $("generateBtn").disabled=false;
      await loadProjects();
      return;
    }
    message("generationMessage","مازال الإنشاء جاري...\nالحالة: "+data.status);
    pollTimer=setTimeout(pollTask,5000);
  }catch(e){
    message("generationMessage","تعذر التحقق من حالة الطلب: "+e.message);
    $("generateBtn").disabled=false;
    currentTask=null;
  }
}

async function loadProjects(){
  try{
    const data=await api("/api/projects");
    const list=$("projectsList");
    list.innerHTML="";
    if(!data.projects||!data.projects.length){
      list.textContent="لا توجد مشاريع بعد.";
      return;
    }
    data.projects.forEach(p=>{
      const item=document.createElement("div");
      item.className="project";
      const title=document.createElement("strong");
      title.textContent=p.title||"مشروع";
      const info=document.createElement("p");
      info.className="muted";
      info.textContent="الحالة: "+(p.status||"غير معروفة")+" | "+(p.created_at||"");
      const prompt=document.createElement("p");
      prompt.textContent=p.prompt||"";
      item.append(title,info,prompt);
      if(p.video_url){
        const link=document.createElement("a");
        link.href=p.video_url;
        link.target="_blank";
        link.rel="noopener";
        link.textContent="فتح الملف الناتج";
        item.appendChild(link);
        if(/\.(mp4|webm)(\?|$)/i.test(p.video_url)){
          const video=document.createElement("video");
          video.src=p.video_url;
          video.controls=true;
          video.playsInline=true;
          item.appendChild(video);
        }else if(/\.(png|jpg|jpeg|webp)(\?|$)/i.test(p.video_url)){
          const img=document.createElement("img");
          img.src=p.video_url;
          img.alt="الصورة الناتجة";
          item.appendChild(img);
        }
      }
      list.appendChild(item);
    });
  }catch(e){
    $("projectsList").textContent=e.message;
  }
}
$("refreshBtn").onclick=loadProjects;
checkUser();
</script>
</body>
</html>`;

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });

const encoder = new TextEncoder();

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: encoder.encode(salt),
    iterations: 150000,
    hash: "SHA-256"
  }, key, 256);
  return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
}

function cookieValue(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

function sessionCookie(token, maxAge = 60 * 60 * 24 * 30) {
  return "avstudio_session=" + encodeURIComponent(token) +
    "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + maxAge;
}

async function currentUser(request, env) {
  const token = cookieValue(request, "avstudio_session");
  if (!token) return null;

  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(`
    SELECT users.id, users.username, users.email
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
      AND sessions.expires_at > ?
    LIMIT 1
  `).bind(tokenHash, new Date().toISOString()).first();

  return row || null;
}

async function createSession(userId, env) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  await env.DB.prepare(`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (?, ?, ?)
  `).bind(userId, tokenHash, expires).run();

  return token;
}

function safeQueueUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "queue.fal.run") return null;
    return url.toString();
  } catch {
    return null;
  }
}

async function falRequest(url, options, env) {
  if (!env.FAL_KEY) throw new Error("مفتاح FAL_KEY غير موجود في إعدادات Worker.");
  const response = await fetch(url, {
    ...options,
    headers: {
      "Authorization": "Key " + env.FAL_KEY,
      "Content-Type": "application/json",
      ...(options && options.headers ? options.headers : {})
    }
  });

  const text = await response.text();
  let data;
  try { data = JSON.parse(text); }
  catch { data = { detail: text }; }

  if (!response.ok) {
    const detail = typeof data.detail === "string"
      ? data.detail
      : JSON.stringify(data.detail || data);
    throw new Error("fal.ai: " + detail.slice(0, 700));
  }
  return data;
}

function getMediaUrl(data, type) {
  if (type === "video") {
    return data && data.video && data.video.url
      ? data.video.url
      : data && data.output && data.output.video && data.output.video.url
        ? data.output.video.url
        : null;
  }

  if (data && Array.isArray(data.images) && data.images[0] && data.images[0].url) {
    return data.images[0].url;
  }
  if (data && data.image && data.image.url) return data.image.url;
  return null;
}

async function handle(request, env) {
  if (!env.DB) return json({ error: "قاعدة البيانات DB غير مربوطة." }, 500);

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (method === "GET" && path === "/") {
    return new Response(PAGE, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  }

  if (method === "POST" && path === "/api/register") {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "البريد الإلكتروني غير صحيح." }, 400);
    }
    if (password.length < 8) {
      return json({ error: "كلمة السر لازم تكون 8 أحرف على الأقل." }, 400);
    }

    const existing = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ? LIMIT 1"
    ).bind(email).first();

    if (existing) return json({ error: "البريد الإلكتروني مستعمل من قبل." }, 409);

    const username = email.split("@")[0].slice(0, 40) || "user";
    const salt = randomToken().slice(0, 32);
    const hash = await passwordHash(password, salt);
    const storedHash = salt + ":" + hash;

    const result = await env.DB.prepare(`
      INSERT INTO users (username, email, password_hash)
      VALUES (?, ?, ?)
    `).bind(username, email, storedHash).run();

    const token = await createSession(result.meta.last_row_id, env);
    return json(
      { success: true, message: "تم إنشاء الحساب بنجاح." },
      200,
      { "Set-Cookie": sessionCookie(token) }
    );
  }

  if (method === "POST" && path === "/api/login") {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    const user = await env.DB.prepare(
      "SELECT id, password_hash FROM users WHERE email = ? LIMIT 1"
    ).bind(email).first();

    if (!user || !user.password_hash || !user.password_hash.includes(":")) {
      return json({ error: "البريد الإلكتروني أو كلمة السر غير صحيحة." }, 401);
    }

    const parts = user.password_hash.split(":");
    const calculated = await passwordHash(password, parts[0]);

    if (calculated !== parts[1]) {
      return json({ error: "البريد الإلكتروني أو كلمة السر غير صحيحة." }, 401);
    }

    const token = await createSession(user.id, env);
    return json(
      { success: true, message: "تم تسجيل الدخول." },
      200,
      { "Set-Cookie": sessionCookie(token) }
    );
  }

  if (method === "POST" && path === "/api/logout") {
    const token = cookieValue(request, "avstudio_session");
    if (token) {
      await env.DB.prepare(
        "DELETE FROM sessions WHERE token_hash = ?"
      ).bind(await sha256(token)).run();
    }
    return json(
      { success: true, message: "تم تسجيل الخروج." },
      200,
      { "Set-Cookie": sessionCookie("", 0) }
    );
  }

  if (method === "GET" && path === "/api/me") {
    const user = await currentUser(request, env);
    return json({ user: user ? {
      id: user.id,
      username: user.username,
      email: user.email
    } : null });
  }

  const user = await currentUser(request, env);

  if (method === "GET" && path === "/api/projects") {
    if (!user) return json({ error: "يلزمك تسجيل الدخول." }, 401);

    const result = await env.DB.prepare(`
      SELECT id, title, prompt, video_url, status, created_at
      FROM projects
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 50
    `).bind(user.id).all();

    return json({ projects: result.results || [] });
  }

  if (method === "POST" && path === "/api/generate") {
    if (!user) return json({ error: "يلزمك تسجيل الدخول." }, 401);
    if (!env.FAL_KEY) return json({ error: "FAL_KEY غير موجود في إعدادات Worker." }, 500);

    const body = await request.json().catch(() => ({}));
    const type = body.type === "video" ? "video" : "image";
    const prompt = String(body.prompt || "").trim();
    const ratio = ["16:9", "9:16", "1:1"].includes(body.ratio) ? body.ratio : "16:9";

    if (prompt.length < 3 || prompt.length > 2000) {
      return json({ error: "الوصف لازم يكون بين 3 و2000 حرف." }, 400);
    }

    const model = type === "video"
      ? "fal-ai/wan/v2.7/text-to-video"
      : "fal-ai/flux/schnell";

    const input = type === "video"
      ? {
          prompt,
          aspect_ratio: ratio,
          resolution: "720p",
          duration: "5"
        }
      : {
          prompt,
          image_size: ratio === "9:16" ? "portrait_4_3" :
                      ratio === "1:1" ? "square" : "landscape_16_9",
          num_images: 1
        };

    let projectId = null;

    try {
      const project = await env.DB.prepare(`
        INSERT INTO projects (user_id, title, prompt, status)
        VALUES (?, ?, ?, 'processing')
      `).bind(user.id, prompt.slice(0, 80), prompt).run();

      projectId = project.meta.last_row_id;

      const queued = await falRequest(
        "https://queue.fal.run/" + model,
        { method: "POST", body: JSON.stringify(input) },
        env
      );

      const statusUrl = safeQueueUrl(queued.status_url);
      const responseUrl = safeQueueUrl(queued.response_url);

      if (!queued.request_id || !statusUrl || !responseUrl) {
        throw new Error("استجابة fal.ai غير مكتملة أو غير صالحة.");
      }

      const task = await env.DB.prepare(`
        INSERT INTO generation_tasks
        (user_id, project_id, request_id, status_url, response_url, model, task_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).bind(
        user.id,
        projectId,
        queued.request_id,
        statusUrl,
        responseUrl,
        model,
        type
      ).run();

      return json({
        success: true,
        task_id: task.meta.last_row_id,
        request_id: queued.request_id,
        message: "تم إرسال طلب الإنشاء."
      });

    } catch (error) {
      if (projectId !== null) {
        await env.DB.prepare(
          "UPDATE projects SET status = 'failed' WHERE id = ? AND user_id = ?"
        ).bind(projectId, user.id).run();
      }
      return json({ error: error.message || "تعذر إرسال طلب الإنشاء." }, 500);
    }
  }

  const taskMatch = path.match(/^\/api\/tasks\/(\d+)$/);
  if (method === "GET" && taskMatch) {
    if (!user) return json({ error: "يلزمك تسجيل الدخول." }, 401);

    const taskId = Number(taskMatch[1]);
    const task = await env.DB.prepare(`
      SELECT * FROM generation_tasks
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `).bind(taskId, user.id).first();

    if (!task) return json({ error: "المهمة غير موجودة." }, 404);

    try {
      const statusData = await falRequest(
        task.status_url,
        { method: "GET" },
        env
      );

      const status = String(statusData.status || "IN_QUEUE").toUpperCase();

      if (status === "FAILED") {
        await env.DB.prepare(
          "UPDATE projects SET status = 'failed' WHERE id = ? AND user_id = ?"
        ).bind(task.project_id, user.id).run();

        await env.DB.prepare(
          "DELETE FROM generation_tasks WHERE id = ?"
        ).bind(task.id).run();

        return json({
          status: "FAILED",
          error: statusData.error || statusData.detail || "فشل إنشاء الملف."
        });
      }

      if (status !== "COMPLETED") {
        return json({ status });
      }

      const resultData = await falRequest(
        task.response_url,
        { method: "GET" },
        env
      );

      const mediaUrl = getMediaUrl(resultData, task.task_type);

      if (!mediaUrl || !/^https:\/\//i.test(mediaUrl)) {
        throw new Error("اكتمل الطلب لكن لم يتم العثور على رابط الملف الناتج.");
      }

      await env.DB.prepare(`
        UPDATE projects
        SET video_url = ?, status = 'completed'
        WHERE id = ? AND user_id = ?
      `).bind(mediaUrl, task.project_id, user.id).run();

      await env.DB.prepare(
        "DELETE FROM generation_tasks WHERE id = ?"
      ).bind(task.id).run();

      return json({
        status: "COMPLETED",
        media_url: mediaUrl
      });

    } catch (error) {
      return json({
        status: "PROCESSING",
        error: error.message || "تعذر التحقق من المهمة."
      }, 502);
    }
  }

  return json({ success: false, error: "Route not found", path }, 404);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      return json({
        success: false,
        error: error.message || "حدث خطأ داخلي."
      }, 500);
    }
  }
};
