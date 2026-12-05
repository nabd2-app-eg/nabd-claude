/* نبض v1.1.0 — مصحف المدينة، التلاوة، التسميع، الأرشيف. حقوق الملكية الفكرية: م / عبدالرحمن قطب الدبيس */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var C = Object.assign({}, window.NABD_CONFIG || {});
  try { var o = JSON.parse(localStorage.getItem("nabd_src") || "{}"); if (o.PAGE_URL) C.PAGE_URL = o.PAGE_URL; if (o.AUDIO_URL) C.AUDIO_URL = o.AUDIO_URL; } catch (e) {}
  var MY = ["mushaf", "audio", "tasmee", "archive"];
  var page = 1, db = null;

  function el(t, txt, cls, f) { var e = document.createElement(t); if (txt) e.textContent = txt; if (cls) e.className = cls; if (f) f(e); return e; }
  function btn(txt, cls, fn) { var b = el("button", txt, "btn " + cls); b.type = "button"; b.onclick = fn; return b; }
  function pad(n, l) { return String(n).padStart(l, "0"); }
  function url(t, n, l) { return t ? t.replace(/\{[ps]\}/g, pad(n, l)) : ""; }
  function clamp(n) { return Math.min(604, Math.max(1, n | 0)); }
  function srcBox(box, key, ph) {
    var d = el("div", "", "nabd-row"), i = el("input", "", "search-input", function (x) { x.value = C[key] || ""; x.dir = "ltr"; x.placeholder = ph; });
    var msg = el("span", "", "");
    d.appendChild(i);
    d.appendChild(btn("حفظ المصدر", "btn-outline", function () {
      var v = i.value.trim(); if (v.indexOf("https://") !== 0 || v.indexOf(key === "PAGE_URL" ? "{p}" : "{s}") === -1) return alert("الرابط يجب أن يبدأ بـ https:// ويحتوي " + (key === "PAGE_URL" ? "{p}" : "{s}"));
      var o = {}; try { o = JSON.parse(localStorage.getItem("nabd_src") || "{}"); } catch (e) {} o[key] = v; localStorage.setItem("nabd_src", JSON.stringify(o)); C[key] = v; alert("تم الحفظ"); (key === "PAGE_URL" ? renderMushaf : renderAudio)();
    }));
    d.appendChild(btn("اختبار", "btn-gold", function () {
      var v = i.value.trim(), done = false; msg.textContent = "جارٍ الاختبار...";
      function fin(t) { if (!done) { done = true; msg.textContent = t; } }
      if (key === "PAGE_URL") { var im = new Image(); im.onload = function () { fin("✅ يعمل"); }; im.onerror = function () { fin("❌ لا يعمل"); }; im.src = url(v, 1, 3); }
      else { var a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = function () { fin("✅ يعمل"); }; a.onerror = function () { fin("❌ لا يعمل"); }; a.src = url(v, 1, 3); }
      setTimeout(function () { fin("⏱ لا استجابة — تحقق من الرابط/الاتصال"); }, 10000);
    }));
    d.appendChild(msg); box.appendChild(d);
  }
  function needCfg(box, what) { box.appendChild(el("div", "المصدر غير مضبوط بعد: الصق رابط " + what + " في الخانة ثم «حفظ».", "note")); }

  /* ---------- IndexedDB ---------- */
  function openDB() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open("nabd", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("audio"); r.result.createObjectStore("rec", { keyPath: "id" }); };
      r.onsuccess = function () { db = r.result; ok(); }; r.onerror = function () { no(r.error); };
    });
  }
  function tx(store, mode, fn) {
    return new Promise(function (ok, no) {
      var t = db.transaction(store, mode), s = t.objectStore(store), q = fn(s);
      t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { no(t.error); };
    });
  }

  /* ---------- Tabs ---------- */
  function show(name) {
    ["surahs", "juz", "sajdah"].concat(MY).forEach(function (n) { var s = $("section-" + n); if (s) s.classList.toggle("hidden", n !== name); var b = $("tab-" + n); if (b) b.classList.toggle("active", n === name); });
    if (name === "mushaf") renderMushaf(); if (name === "audio") renderAudio(); if (name === "tasmee") renderTasmee(); if (name === "archive") renderArchive();
  }
  MY.forEach(function (n) { $("tab-" + n).addEventListener("click", function () { show(n); }); });
  ["surahs", "juz", "sajdah"].forEach(function (n) { $("tab-" + n).addEventListener("click", function () { MY.forEach(function (m) { $("section-" + m).classList.add("hidden"); }); }); });

  /* ---------- Mushaf ---------- */
  function pageNav(box, onChange) {
    var inp = el("input", "", "search-input", function (i) { i.type = "number"; i.min = 1; i.max = 604; i.value = page; i.style.minWidth = "90px"; i.style.flex = "0 0 100px"; });
    var sel = el("select", "", "filter-select");
    QURAN_SURAHS.forEach(function (s) { var o = el("option", s.id + ". " + s.name); o.value = s.page; sel.appendChild(o); });
    function go(n) { page = clamp(n); inp.value = page; onChange(); }
    inp.onchange = function () { go(inp.value); }; sel.onchange = function () { go(sel.value); };
    var row = el("div", "", "nabd-row");
    [btn("◀ التالية", "btn-primary", function () { go(page + 1); }), inp, btn("السابقة ▶", "btn-primary", function () { go(page - 1); }), sel].forEach(function (x) { row.appendChild(x); });
    box.appendChild(row);
  }
  function pageImg(box) {
    var u = url(C.PAGE_URL, page, 3);
    if (!u) return needCfg(box, "صور صفحات مصحف المدينة");
    var im = el("img", "", "page-img"); im.alt = "صفحة " + page; im.src = u;
    im.onerror = function () { box.appendChild(el("div", "تعذر تحميل الصفحة. تأكد من الاتصال أو من صحة الرابط.", "note")); };
    box.appendChild(im);
  }
  function renderMushaf() {
    var b = $("section-mushaf"); b.innerHTML = ""; b.appendChild(el("h2", "📜 مصحف المدينة المنورة (604 صفحة)"));
    pageNav(b, renderMushaf);
    srcBox(b, "PAGE_URL", "https://.../{p}.png  — {p} = رقم الصفحة 001..604");
    var row = el("div", "", "nabd-row"), pr = el("div", "", "prog"); pr.appendChild(el("i"));
    row.appendChild(btn("⬇ تحميل كل الصفحات للقراءة دون نت", "btn-gold", function () { dlPages(pr, this); }));
    row.appendChild(btn("حفظ علامة هنا", "btn-outline", function () { var s = QURAN_SURAHS.filter(function (x) { return x.page <= page; }).pop(); try { localStorage.setItem("quran_index_bookmark_v1", JSON.stringify({ surahId: s.id, note: "صفحة " + page })); alert("تم الحفظ — ستظهر العلامة عند إعادة فتح التطبيق"); } catch (e) {} }));
    b.appendChild(row); b.appendChild(pr); pageImg(b);
  }
  function dlPages(pr, button) {
    if (!C.PAGE_URL) return alert("اضبط مصدر الصفحات أولاً");
    button.disabled = true;
    caches.open("nabd-pages").then(function (c) {
      var i = 1;
      (function next() {
        if (i > 604) { button.disabled = false; return alert("تم تحميل الصفحات"); }
        var u = url(C.PAGE_URL, i, 3);
        c.match(u).then(function (m) { return m || fetch(u, { mode: "no-cors" }).then(function (r) { return c.put(u, r); }); })
          .catch(function () {}).then(function () { pr.firstChild.style.width = (i / 6.04) + "%"; i++; next(); });
      })();
    });
  }

  /* ---------- Audio ---------- */
  var player = null;
  function renderAudio() {
    var b = $("section-audio"); b.innerHTML = ""; b.appendChild(el("h2", "🎧 القرآن كاملاً بصوت الشيخ خالد الجليل"));
    if (!C.AUDIO_URL) needCfg(b, "ملفات التلاوة (ملف لكل سورة)");
    srcBox(b, "AUDIO_URL", "https://.../{s}.mp3  — {s} = رقم السورة 001..114");
    var pr = el("div", "", "prog"); pr.appendChild(el("i"));
    b.appendChild(btn("⬇ تحميل المصحف المرتل كاملاً (114 سورة)", "btn-gold", function () { dlAll(pr, this, b); }));
    b.appendChild(pr);
    player = el("audio"); player.controls = true; player.style.cssText = "width:100%;margin:12px 0"; b.appendChild(player);
    var list = el("div"); b.appendChild(list);
    tx("audio", "readonly", function (s) { return s.getAllKeys(); }).then(function (keys) {
      QURAN_SURAHS.forEach(function (s) {
        var have = keys.indexOf(s.id) !== -1, r = el("div", "", "nabd-row");
        r.appendChild(el("strong", s.id + ". " + s.name + (have ? " ✅" : "")));
        r.appendChild(btn("▶ تشغيل", "btn-primary", function () { play(s.id); }));
        if (!have) r.appendChild(btn("⬇ تحميل", "btn-outline", function () { getAudio(s.id).then(renderAudio).catch(function () { alert("تعذر التحميل"); }); }));
        list.appendChild(r);
      });
    });
  }
  function getAudio(id) {
    return tx("audio", "readonly", function (s) { return s.get(id); }).then(function (blob) {
      if (blob) return blob;
      var u = url(C.AUDIO_URL, id, 3); if (!u) throw new Error("no url");
      return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (bl) { return tx("audio", "readwrite", function (s) { s.put(bl, id); }).then(function () { return bl; }); });
    });
  }
  function play(id) { getAudio(id).then(function (bl) { player.src = URL.createObjectURL(bl); player.play(); }).catch(function () { var u = url(C.AUDIO_URL, id, 3); if (!u) return alert("اضبط مصدر التلاوة أولاً"); player.src = u; player.play().catch(function () { alert("تعذر التشغيل — تحقق من الاتصال"); }); }); }
  function dlAll(pr, button, box) {
    if (!C.AUDIO_URL) return alert("اضبط مصدر التلاوة أولاً");
    button.disabled = true; var i = 1;
    (function next() {
      if (i > 114) { button.disabled = false; return renderAudio(); }
      getAudio(i).catch(function () {}).then(function () { pr.firstChild.style.width = (i / 1.14) + "%"; i++; next(); });
    })();
  }

  /* ---------- Tasmee (recording + marking mistakes) ---------- */
  var mr = null, chunks = [], marks = [], t0 = 0, stream = null, timer = null;
  function renderTasmee() {
    var b = $("section-tasmee"); b.innerHTML = ""; b.appendChild(el("h2", "🎙️ التسميع وتصحيح الخطأ"));
    b.appendChild(el("div", "سجّل تسميعك للصفحة، وأثناء التسجيل اضغط «علّم خطأ» عند كل خطأ. بعد الإيقاف راجع الصفحة وصحّح كل خطأ بكتابة ملاحظة، ثم احفظه في الأرشيف.", "note"));
    pageNav(b, renderTasmee);
    var st = el("div", "", "nabd-row"), row = el("div", "", "nabd-row");
    var rec = btn("⏺ ابدأ التسجيل", "btn-primary", start), stop = btn("⏹ إيقاف", "btn-danger", stopRec), mk = btn("⚠ علّم خطأ", "btn-gold", mark);
    stop.disabled = mk.disabled = true; [rec, stop, mk].forEach(function (x) { row.appendChild(x); });
    b.appendChild(row); b.appendChild(st);
    var out = el("div"); b.appendChild(out); pageImg(b); autoCheck(b);
    function start() {
      if (!navigator.mediaDevices || !window.MediaRecorder) return alert("المتصفح لا يدعم التسجيل");
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s; chunks = []; marks = []; mr = new MediaRecorder(s);
        mr.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        mr.onstop = review; mr.start(); t0 = Date.now();
        rec.disabled = true; stop.disabled = mk.disabled = false; out.innerHTML = "";
        st.innerHTML = ""; st.appendChild(el("span", "", "rec-dot")); var tt = el("span", " 00:00"); st.appendChild(tt);
        timer = setInterval(function () { var s2 = Math.floor((Date.now() - t0) / 1000); tt.textContent = " " + pad(Math.floor(s2 / 60), 2) + ":" + pad(s2 % 60, 2) + " — أخطاء: " + marks.length; }, 500);
      }).catch(function () { alert("لم يتم السماح بالميكروفون. (يلزم تشغيل التطبيق عبر https أو بعد تثبيته)"); });
    }
    function mark() { marks.push({ t: (Date.now() - t0) / 1000, note: "" }); if (navigator.vibrate) navigator.vibrate(60); }
    function stopRec() { clearInterval(timer); mr.stop(); stream.getTracks().forEach(function (t) { t.stop(); }); rec.disabled = false; stop.disabled = mk.disabled = true; st.innerHTML = ""; }
    function review() {
      var blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
      out.innerHTML = ""; out.appendChild(el("h3", "مراجعة التسجيل (" + marks.length + " علامة خطأ)"));
      var a = el("audio"); a.controls = true; a.src = URL.createObjectURL(blob); a.style.width = "100%"; out.appendChild(a);
      marks.forEach(function (m, i) {
        var r = el("div", "", "nabd-row");
        r.appendChild(btn("▶ " + m.t.toFixed(1) + "ث", "btn-outline", function () { a.currentTime = Math.max(0, m.t - 1); a.play(); }));
        var inp = el("input", "", "search-input", function (x) { x.placeholder = "الصواب / الكلمة التي أخطأت فيها"; x.maxLength = 200; x.style.minWidth = "160px"; }); inp.oninput = function () { m.note = inp.value; };
        r.appendChild(inp); r.appendChild(btn("حذف", "btn-danger", function () { marks.splice(marks.indexOf(m), 1); r.remove(); })); out.appendChild(r);
      });
      out.appendChild(btn("💾 حفظ في الأرشيف", "btn-primary", function () {
        var s = QURAN_SURAHS.filter(function (x) { return x.page <= page; }).pop();
        tx("rec", "readwrite", function (o) { o.put({ id: Date.now(), page: page, surah: s.name, blob: blob, marks: marks, type: blob.type }); }).then(function () { alert("تم الحفظ في الأرشيف"); show("archive"); });
      }));
    }
  }


  /* ---------- Auto check (speech recognition vs Quran text) ---------- */
  function norm(t) { return String(t).replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\u0621-\u064A\s]/g, " ").replace(/\s+/g, " ").trim(); }
  function lev(a, b) { var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; } for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function cost(e, r) { if (e === r) return 0; return (e.length >= 4 && lev(e, r) <= 1) ? 0.4 : 1.5; }
  function align(E, R) { /* returns status per expected word */
    var n = E.length, m = R.length, d = [], i, j;
    for (i = 0; i <= n; i++) { d[i] = []; for (j = 0; j <= m; j++) d[i][j] = i === 0 ? 0 : (j === 0 ? i : 0); }
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j - 1] + cost(E[i - 1], R[j - 1]), d[i - 1][j] + 1, d[i][j - 1] + 0.7);
    var best = 0, bj = m; for (j = 0; j <= m; j++) if (d[n][j] < d[n][bj]) bj = j; /* free tail */
    var st = [], w = []; i = n; j = bj;
    while (i > 0) { if (j > 0 && d[i][j] === d[i - 1][j - 1] + cost(E[i - 1], R[j - 1])) { var c = cost(E[i - 1], R[j - 1]); st[i - 1] = c === 0 ? "ok" : (c < 1 ? "near" : "err"); w[i - 1] = R[j - 1]; i--; j--; }
      else if (d[i][j] === d[i - 1][j] + 1) { st[i - 1] = "miss"; i--; } else if (j > 0) j--; else { st[i - 1] = "miss"; i--; } }
    return { st: st, w: w }; }
  function getSurahText(n) {
    var k = "nabd_txt_" + n; try { var c = localStorage.getItem(k); if (c) return Promise.resolve(JSON.parse(c)); } catch (e) {}
    return fetch("https://api.alquran.cloud/v1/surah/" + n + "/quran-simple").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var a = j.data.ayahs.map(function (x) { var t = x.text; if (n !== 1 && n !== 9 && x.numberInSurah === 1) t = t.split(" ").slice(4).join(" "); return { n: x.numberInSurah, t: t }; });
      try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) {} return a; });
  }
  function autoCheck(b) {
    var box = el("div", "", "rec-item"); box.appendChild(el("h3", "🤖 التصحيح التلقائي (تجريبي)"));
    box.appendChild(el("div", "اختر السورة والآيات، ثم اقرأ من الحفظ؛ يقارن التطبيق نطقك بنص المصحف ويلوّن الأخطاء. يحتاج إنترنت لمحرك التعرف الصوتي ولتحميل النص أول مرة (يُحفظ بعدها). النتيجة إرشادية وليست حكماً تجويدياً.", "note"));
    var row = el("div", "", "nabd-row"), sel = el("select", "", "filter-select");
    QURAN_SURAHS.forEach(function (s) { var o = el("option", s.id + ". " + s.name); o.value = s.id; sel.appendChild(o); });
    function num(v) { return el("input", "", "search-input", function (i) { i.type = "number"; i.min = 1; i.value = v; i.style.flex = "0 0 90px"; i.style.minWidth = "80px"; }); }
    var f = num(1), t = num(7); row.appendChild(sel); row.appendChild(el("span", "من آية")); row.appendChild(f); row.appendChild(el("span", "إلى")); row.appendChild(t); box.appendChild(row);
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, out = el("div"), run = false, rec = null, said = "";
    var go = btn("▶ ابدأ القراءة", "btn-primary", function () {
      if (!SR) return alert("متصفحك لا يدعم التعرف على الصوت. استخدم Chrome على أندرويد.");
      getSurahText(+sel.value).then(function (ay) {
        var a = Math.max(1, +f.value), z = Math.min(ay.length, +t.value || ay.length); if (a > z) return alert("نطاق الآيات غير صحيح");
        var words = []; ay.forEach(function (x) { if (x.n >= a && x.n <= z) x.t.split(" ").forEach(function (w) { if (norm(w)) words.push({ raw: w, n: norm(w), ay: x.n }); }); });
        said = ""; run = true; go.disabled = true; stop.disabled = false; out.innerHTML = ""; out.appendChild(el("div", "🎤 اقرأ الآن... ثم اضغط «إيقاف وتصحيح»", "note"));
        function begin() { rec = new SR(); rec.lang = "ar-SA"; rec.continuous = true; rec.interimResults = false;
          rec.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said += " " + e.results[i][0].transcript; };
          rec.onerror = function (e) { if (e.error === "not-allowed") { run = false; alert("لم يُسمح بالميكروفون"); } };
          rec.onend = function () { if (run) { try { rec.start(); } catch (x) {} } else finish(); }; rec.start(); }
        function finish() { go.disabled = false; stop.disabled = true;
          var R = norm(said).split(" ").filter(Boolean), res = align(words.map(function (w) { return w.n; }), R), ok = 0, bad = 0;
          out.innerHTML = ""; var p = el("div", "", "note"); p.style.fontSize = "1.3rem"; p.style.lineHeight = "2.4";
          words.forEach(function (w, i) { var c = res.st[i] || "miss"; if (c === "ok") ok++; else if (c !== "near") bad++;
            var sp = el("span", w.raw + " ", "w-" + c); if (c === "err" && res.w[i]) sp.title = "نُطق: " + res.w[i]; p.appendChild(sp); });
          out.appendChild(el("strong", "الدقة التقريبية: " + Math.round(100 * ok / Math.max(1, words.length)) + "% — كلمات تحتاج مراجعة: " + bad));
          out.appendChild(p); out.appendChild(el("div", "🟩 صحيح  🟨 قريب (قد يكون من المحرك)  🟥 خطأ/ناقص (مرّر/المس الكلمة لترى ما نُطق)", "note")); }
        autoCheck.finish = finish; begin();
      }).catch(function () { alert("تعذر تحميل نص السورة. تحقق من الاتصال (أول مرة فقط)."); });
    });
    var stop = btn("⏹ إيقاف وتصحيح", "btn-danger", function () { run = false; try { rec.stop(); } catch (e) { autoCheck.finish(); } }); stop.disabled = true;
    var r2 = el("div", "", "nabd-row"); r2.appendChild(go); r2.appendChild(stop); box.appendChild(r2); box.appendChild(out); b.appendChild(box);
  }

  /* ---------- Archive ---------- */
  function renderArchive() {
    var b = $("section-archive"); b.innerHTML = ""; b.appendChild(el("h2", "🗂️ أرشيف التسجيلات (محفوظ على جهازك)"));
    tx("rec", "readonly", function (s) { return s.getAll(); }).then(function (all) {
      if (!all.length) b.appendChild(el("div", "لا توجد تسجيلات بعد.", "note"));
      all.sort(function (x, y) { return y.id - x.id; }).forEach(function (r) {
        var d = el("div", "", "rec-item"), ext = (r.type || "").indexOf("mp4") > -1 ? "m4a" : "webm";
        d.appendChild(el("strong", "سورة " + r.surah + " — صفحة " + r.page + " — " + new Date(r.id).toLocaleString("ar-EG") + " — أخطاء: " + r.marks.length));
        var a = el("audio"); a.controls = true; a.src = URL.createObjectURL(r.blob); d.appendChild(a);
        r.marks.forEach(function (m) { var row = el("div", "", "nabd-row"); row.appendChild(btn("▶ " + m.t.toFixed(1) + "ث", "btn-outline", function () { a.currentTime = Math.max(0, m.t - 1); a.play(); })); row.appendChild(el("span", m.note || "(بدون ملاحظة)")); d.appendChild(row); });
        var row2 = el("div", "", "nabd-row");
        row2.appendChild(btn("📤 إرسال واتساب", "btn-primary", function () {
          var txt = "تسميع سورة " + r.surah + " صفحة " + r.page + " — تطبيق نبض (م / عبدالرحمن قطب الدبيس)\nالأخطاء: " + (r.marks.map(function (m) { return m.note; }).filter(Boolean).join("، ") || r.marks.length);
          var f = new File([r.blob], "nabd-" + r.id + "." + ext, { type: r.type });
          if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: txt }).catch(function () {});
          else window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
        }));
        row2.appendChild(btn("حذف", "btn-danger", function () { if (confirm("حذف التسجيل؟")) tx("rec", "readwrite", function (o) { o.delete(r.id); }).then(renderArchive); }));
        d.appendChild(row2); b.appendChild(d);
      });
    });
  }

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  openDB().catch(function () { alert("التخزين المحلي غير متاح؛ لن تُحفظ التسجيلات"); });
})();
