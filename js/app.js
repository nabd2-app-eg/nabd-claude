/* ==========================================================================
   تطبيق فهرس نبض للقرآن الكريم - المنطق البرمجي والإدارة (v1.1.0)
   جميع الحقوق الفكرية محفوظة لـ: م / عبدالرحمن قطب الدبيس (eng.abdelrahman aldebias)
   ========================================================================== */

(function () {
    "use strict";

    var STORAGE_KEYS = {
        BOOKMARK: "quran_index_bookmark_v1",
        FAVORITES: "quran_index_favorites_v1"
    };

    var state = {
        activeTab: "surahs",
        searchQuery: "",
        typeFilter: "all",
        juzFilter: "all",
        onlyFavorites: false,
        bookmark: null,
        favorites: []
    };

    function normalizeArabic(text) {
        if (!text) return "";
        return String(text)
            .replace(/[ً-ٰٟ]/g, "")
            .replace(/[أإآٱ]/g, "ا")
            .replace(/ة/g, "ه")
            .replace(/ى/g, "ي")
            .trim()
            .toLowerCase();
    }

    function loadUserData() {
        try {
            var savedBookmark = localStorage.getItem(STORAGE_KEYS.BOOKMARK);
            if (savedBookmark) {
                state.bookmark = JSON.parse(savedBookmark);
            }
            var savedFavs = localStorage.getItem(STORAGE_KEYS.FAVORITES);
            if (savedFavs) {
                var parsed = JSON.parse(savedFavs);
                if (Array.isArray(parsed)) {
                    state.favorites = parsed;
                }
            }
        } catch (e) {
            console.warn("تعذر قراءة التخزين المحلي:", e);
        }
    }

    function saveUserData() {
        try {
            if (state.bookmark) {
                localStorage.setItem(STORAGE_KEYS.BOOKMARK, JSON.stringify(state.bookmark));
            } else {
                localStorage.removeItem(STORAGE_KEYS.BOOKMARK);
            }
            localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
        } catch (e) {
            console.warn("تعذر حفظ البيانات محلياً:", e);
        }
    }

    function initJuzDropdown() {
        var select = document.getElementById("juzFilter");
        if (!select) return;
        for (var i = 1; i <= 30; i++) {
            var opt = document.createElement("option");
            opt.value = String(i);
            opt.textContent = "الجزء " + i;
            select.appendChild(opt);
        }
    }

    function renderBookmarkBar() {
        var textEl = document.getElementById("bookmarkText");
        var clearBtn = document.getElementById("clearBookmarkBtn");
        if (!textEl) return;

        if (state.bookmark && state.bookmark.surahId) {
            var surah = QURAN_SURAHS.filter(function (s) { return s.id === state.bookmark.surahId; })[0];
            if (surah) {
                textEl.textContent = "علامة القراءة المحفوظة: سورة " + surah.name +
                    " (رقم " + surah.id + " - الجزء " + surah.juz + " - صفحة " + surah.page + ")" +
                    (state.bookmark.note ? " | ملاحظة: " + state.bookmark.note : "");
                if (clearBtn) clearBtn.classList.remove("hidden");
                return;
            }
        }
        textEl.textContent = "لم يتم تحديد علامة قراءة بعد — اضغط على (حفظ كعلامة) في أي سورة لحفظ موضعك.";
        if (clearBtn) clearBtn.classList.add("hidden");
    }

    function renderSurahs() {
        var container = document.getElementById("surahsGrid");
        var countLabel = document.getElementById("resultsCount");
        if (!container) return;

        var normQuery = normalizeArabic(state.searchQuery);

        var filtered = QURAN_SURAHS.filter(function (s) {
            if (state.typeFilter !== "all" && s.type !== state.typeFilter) return false;
            if (state.juzFilter !== "all" && String(s.juz) !== state.juzFilter) return false;
            if (state.onlyFavorites && state.favorites.indexOf(s.id) === -1) return false;

            if (normQuery) {
                var nameMatch = normalizeArabic(s.name).indexOf(normQuery) !== -1;
                var idMatch = String(s.id) === normQuery;
                var pageMatch = String(s.page) === normQuery;
                return nameMatch || idMatch || pageMatch;
            }
            return true;
        });

        if (countLabel) {
            countLabel.textContent = "عدد السور المعروضة: " + filtered.length + " من 114 سورة";
        }

        container.innerHTML = "";

        if (filtered.length === 0) {
            var emptyDiv = document.createElement("div");
            emptyDiv.style.gridColumn = "1 / -1";
            emptyDiv.style.textAlign = "center";
            emptyDiv.style.padding = "30px";
            emptyDiv.style.background = "#ffffff";
            emptyDiv.style.borderRadius = "12px";
            emptyDiv.textContent = "لا توجد نتائج مطابقة لبحثك. جرب كتابة اسم السورة أو رقمها بشكل آخر.";
            container.appendChild(emptyDiv);
            return;
        }

        filtered.forEach(function (s) {
            var isBookmarked = state.bookmark && state.bookmark.surahId === s.id;
            var isFav = state.favorites.indexOf(s.id) !== -1;

            var card = document.createElement("div");
            card.className = "surah-card " + (s.type === "مكية" ? "makki-card" : "") + (isBookmarked ? " bookmarked-card" : "");

            var top = document.createElement("div");
            top.className = "card-top";

            var badge = document.createElement("div");
            badge.className = "surah-num-badge";
            badge.textContent = String(s.id);

            var title = document.createElement("div");
            title.className = "surah-name";
            title.textContent = "سورة " + s.name;

            var typeSpan = document.createElement("span");
            typeSpan.className = "type-badge " + (s.type === "مكية" ? "type-makki" : "type-madani");
            typeSpan.textContent = s.type;

            top.appendChild(badge);
            top.appendChild(title);
            top.appendChild(typeSpan);

            var details = document.createElement("div");
            details.className = "card-details";

            var d1 = document.createElement("div");
            d1.className = "detail-item";
            d1.innerHTML = "الآيات<span>" + s.verses + "</span>";

            var d2 = document.createElement("div");
            d2.className = "detail-item";
            d2.innerHTML = "الجزء<span>" + s.juz + "</span>";

            var d3 = document.createElement("div");
            d3.className = "detail-item";
            d3.innerHTML = "الصفحة<span>" + s.page + "</span>";

            details.appendChild(d1);
            details.appendChild(d2);
            details.appendChild(d3);

            var actions = document.createElement("div");
            actions.className = "card-actions";

            var bmBtn = document.createElement("button");
            bmBtn.className = "btn " + (isBookmarked ? "btn-gold" : "btn-primary");
            bmBtn.textContent = isBookmarked ? "✓ موضعك الحالي" : "حفظ كعلامة";
            bmBtn.onclick = function () {
                setBookmark(s.id);
            };

            var favBtn = document.createElement("button");
            favBtn.className = "btn btn-outline";
            favBtn.textContent = isFav ? "★ مفضلة" : "☆ تفضيل";
            favBtn.onclick = function () {
                toggleFavorite(s.id);
            };

            actions.appendChild(bmBtn);
            actions.appendChild(favBtn);

            card.appendChild(top);
            card.appendChild(details);
            card.appendChild(actions);

            container.appendChild(card);
        });
    }

    function renderJuzTable() {
        var tbody = document.getElementById("juzTableBody");
        if (!tbody) return;
        tbody.innerHTML = "";

        QURAN_JUZ.forEach(function (j) {
            var tr = document.createElement("tr");

            var td1 = document.createElement("td");
            td1.style.fontWeight = "bold";
            td1.textContent = String(j.id);

            var td2 = document.createElement("td");
            td2.style.fontWeight = "bold";
            td2.style.color = "#064e3b";
            td2.textContent = j.name;

            var td3 = document.createElement("td");
            td3.textContent = j.start;

            var td4 = document.createElement("td");
            td4.textContent = "صفحة " + j.page;

            var td5 = document.createElement("td");
            var btn = document.createElement("button");
            btn.className = "btn btn-primary";
            btn.style.padding = "5px 10px";
            btn.style.fontSize = "0.85rem";
            btn.textContent = "عرض سور الجزء";
            btn.onclick = function () {
                state.juzFilter = String(j.id);
                document.getElementById("juzFilter").value = String(j.id);
                switchTab("surahs");
            };
            td5.appendChild(btn);

            tr.appendChild(td1);
            tr.appendChild(td2);
            tr.appendChild(td3);
            tr.appendChild(td4);
            tr.appendChild(td5);
            tbody.appendChild(tr);
        });
    }

    function renderSajdahTable() {
        var tbody = document.getElementById("sajdahTableBody");
        if (!tbody) return;
        tbody.innerHTML = "";

        QURAN_SAJDAH.forEach(function (sg) {
            var tr = document.createElement("tr");

            var td1 = document.createElement("td");
            td1.style.fontWeight = "bold";
            td1.textContent = String(sg.id);

            var td2 = document.createElement("td");
            td2.style.fontWeight = "bold";
            td2.style.color = "#064e3b";
            td2.textContent = "سورة " + sg.surah;

            var td3 = document.createElement("td");
            td3.textContent = "آية " + sg.verse;

            var td4 = document.createElement("td");
            td4.textContent = "الجزء " + sg.juz + " (صفحة " + sg.page + ")";

            var td5 = document.createElement("td");
            td5.textContent = sg.note;

            tr.appendChild(td1);
            tr.appendChild(td2);
            tr.appendChild(td3);
            tr.appendChild(td4);
            tr.appendChild(td5);
            tbody.appendChild(tr);
        });
    }

    function setBookmark(surahId) {
        var note = prompt("أضف ملاحظة اختيارية لموضع القراءة (مثال: وصلت إلى آية 50):", "");
        if (note === null) return;
        state.bookmark = {
            surahId: surahId,
            note: note.trim(),
            updatedAt: new Date().toLocaleDateString("ar-EG")
        };
        saveUserData();
        renderBookmarkBar();
        renderSurahs();
    }

    function toggleFavorite(surahId) {
        var idx = state.favorites.indexOf(surahId);
        if (idx === -1) {
            state.favorites.push(surahId);
        } else {
            state.favorites.splice(idx, 1);
        }
        saveUserData();
        renderSurahs();
    }

    function switchTab(tabName) {
        state.activeTab = tabName;
        var tabs = ["surahs", "juz", "sajdah"];
        tabs.forEach(function (t) {
            var btn = document.getElementById("tab-" + t);
            var sec = document.getElementById("section-" + t);
            if (btn) btn.classList.toggle("active", t === tabName);
            if (sec) sec.classList.toggle("hidden", t !== tabName);
        });
        if (tabName === "surahs") renderSurahs();
    }

    function exportBackup() {
        var backupObj = {
            app: APP_METADATA.title,
            version: APP_METADATA.version,
            author: APP_METADATA.authorAr,
            exportedAt: new Date().toISOString(),
            bookmark: state.bookmark,
            favorites: state.favorites
        };
        var blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: "application/json;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "quran_index_backup.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function importBackup(file) {
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (e) {
            try {
                var data = JSON.parse(e.target.result);
                if (data.bookmark && typeof data.bookmark.surahId === "number") {
                    state.bookmark = data.bookmark;
                }
                if (Array.isArray(data.favorites)) {
                    state.favorites = data.favorites.filter(function (id) {
                        return typeof id === "number" && id >= 1 && id <= 114;
                    });
                }
                saveUserData();
                renderBookmarkBar();
                renderSurahs();
                alert("تم استعادة النسخة الاحتياطية بنجاح!");
            } catch (err) {
                alert("خطأ: الملف المختار غير صالح كنسخة احتياطية.");
            }
        };
        reader.readAsText(file, "UTF-8");
    }

    function bindEvents() {
        document.getElementById("tab-surahs").onclick = function () { switchTab("surahs"); };
        document.getElementById("tab-juz").onclick = function () { switchTab("juz"); };
        document.getElementById("tab-sajdah").onclick = function () { switchTab("sajdah"); };

        document.getElementById("searchInput").oninput = function (e) {
            state.searchQuery = e.target.value;
            renderSurahs();
        };

        document.getElementById("typeFilter").onchange = function (e) {
            state.typeFilter = e.target.value;
            renderSurahs();
        };

        document.getElementById("juzFilter").onchange = function (e) {
            state.juzFilter = e.target.value;
            renderSurahs();
        };

        document.getElementById("favFilterBtn").onclick = function () {
            state.onlyFavorites = !state.onlyFavorites;
            this.classList.toggle("btn-gold", state.onlyFavorites);
            this.classList.toggle("btn-outline", !state.onlyFavorites);
            this.textContent = state.onlyFavorites ? "★ عرض الكل" : "☆ المفضلة فقط";
            renderSurahs();
        };

        document.getElementById("resetFiltersBtn").onclick = function () {
            state.searchQuery = "";
            state.typeFilter = "all";
            state.juzFilter = "all";
            state.onlyFavorites = false;
            document.getElementById("searchInput").value = "";
            document.getElementById("typeFilter").value = "all";
            document.getElementById("juzFilter").value = "all";
            var favBtn = document.getElementById("favFilterBtn");
            favBtn.classList.remove("btn-gold");
            favBtn.classList.add("btn-outline");
            favBtn.textContent = "☆ المفضلة فقط";
            renderSurahs();
        };

        document.getElementById("clearBookmarkBtn").onclick = function () {
            if (confirm("هل تريد مسح علامة القراءة المحفوظة؟")) {
                state.bookmark = null;
                saveUserData();
                renderBookmarkBar();
                renderSurahs();
            }
        };

        document.getElementById("exportBtn").onclick = exportBackup;
        document.getElementById("importBtn").onclick = function () {
            document.getElementById("importFile").click();
        };
        document.getElementById("importFile").onchange = function (e) {
            importBackup(e.target.files[0]);
            e.target.value = "";
        };

        var modal = document.getElementById("aboutModal");
        document.getElementById("aboutBtn").onclick = function () {
            modal.style.display = "flex";
        };
        document.getElementById("closeModalBtn").onclick = function () {
            modal.style.display = "none";
        };
        modal.onclick = function (e) {
            if (e.target === modal) modal.style.display = "none";
        };
    }

    document.addEventListener("DOMContentLoaded", function () {
        loadUserData();
        initJuzDropdown();
        renderBookmarkBar();
        renderSurahs();
        renderJuzTable();
        renderSajdahTable();
        bindEvents();
    });
})();
