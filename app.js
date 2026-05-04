/* ============================================
   Weekly Tech Check-In - Main App Logic
   ============================================ */

// ---------- State ----------
let entries = [];
let firebaseDb = null;
let firebaseReady = false;
let techRowCounter = 0;

// ---------- Storage Adapter ----------
// Talks to Firebase if configured, otherwise localStorage.
// Same interface either way so the rest of the app doesn't care.
const Storage = {
    async init() {
        if (window.FIREBASE_ENABLED) {
            try {
                // Dynamically import Firebase v10 modular SDK
                const [{ initializeApp }, { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, query, orderBy, onSnapshot }] = await Promise.all([
                    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
                    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
                ]);
                const app = initializeApp(window.FIREBASE_CONFIG);
                firebaseDb = getFirestore(app);
                this._fs = { collection, getDocs, addDoc, deleteDoc, doc, query, orderBy, onSnapshot };
                firebaseReady = true;
                setStatus("connected", "Firebase Connected");
                return "firebase";
            } catch (err) {
                console.warn("Firebase init failed, falling back to localStorage:", err);
                setStatus("local", "Local Mode (Firebase failed)");
                return "local";
            }
        } else {
            setStatus("local", "Local Mode");
            return "local";
        }
    },

    async getAll() {
        if (firebaseReady) {
            const { collection, getDocs, query, orderBy } = this._fs;
            const q = query(collection(firebaseDb, "checkins"), orderBy("submittedAt", "desc"));
            const snap = await getDocs(q);
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } else {
            const raw = localStorage.getItem("checkins") || "[]";
            try { return JSON.parse(raw); } catch { return []; }
        }
    },

    async add(entry) {
        if (firebaseReady) {
            const { collection, addDoc } = this._fs;
            const ref = await addDoc(collection(firebaseDb, "checkins"), entry);
            return { id: ref.id, ...entry };
        } else {
            const all = await this.getAll();
            const newEntry = { id: "local_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8), ...entry };
            all.unshift(newEntry);
            localStorage.setItem("checkins", JSON.stringify(all));
            return newEntry;
        }
    },

    async remove(id) {
        if (firebaseReady) {
            const { doc, deleteDoc } = this._fs;
            await deleteDoc(doc(firebaseDb, "checkins", id));
        } else {
            const all = await this.getAll();
            const filtered = all.filter(e => e.id !== id);
            localStorage.setItem("checkins", JSON.stringify(filtered));
        }
    },

    // Live updates if Firebase, polling-free no-op for local
    onChange(cb) {
        if (firebaseReady) {
            const { collection, query, orderBy, onSnapshot } = this._fs;
            const q = query(collection(firebaseDb, "checkins"), orderBy("submittedAt", "desc"));
            return onSnapshot(q, (snap) => {
                entries = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                renderEntries();
                renderStats();
            });
        }
        return () => {};
    }
};

// ---------- Status indicator ----------
function setStatus(mode, text) {
    const dot = document.getElementById("status-dot");
    const lbl = document.getElementById("status-text");
    if (!dot || !lbl) return;
    lbl.textContent = text;
    dot.className = "w-2 h-2 rounded-full " + (
        mode === "connected" ? "bg-emerald-500" :
        mode === "local" ? "bg-amber-400 animate-pulse" :
        "bg-slate-400"
    );
}

// ---------- Tabs ----------
function showTab(tab) {
    document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
    document.getElementById("view-" + tab).classList.remove("hidden");
    document.querySelectorAll(".tab-btn").forEach(b => {
        b.classList.remove("active", "border-indigo-600", "text-indigo-600");
        b.classList.add("border-transparent", "text-slate-500");
    });
    const activeBtn = document.getElementById("tab-" + tab);
    activeBtn.classList.add("active", "border-indigo-600", "text-indigo-600");
    activeBtn.classList.remove("border-transparent", "text-slate-500");

    if (tab === "dashboard") {
        renderEntries();
        renderStats();
    }
}

// ---------- Tech rows in form ----------
function addTechRow(prefill) {
    const list = document.getElementById("tech-list");
    document.getElementById("tech-empty").classList.add("hidden");
    const idx = techRowCounter++;
    const row = document.createElement("div");
    row.className = "tech-row animate-slideUp";
    row.dataset.idx = idx;
    row.innerHTML = `
        <div class="flex items-start justify-between mb-3">
            <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tool / Tech</span>
            <button type="button" onclick="removeTechRow(${idx})" class="text-slate-400 hover:text-red-500 transition-colors" title="Remove">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
                <label class="block text-xs font-medium text-slate-600 mb-1">Name <span class="text-red-500">*</span></label>
                <input type="text" class="form-input tech-name" required placeholder="e.g., Claude Sonnet 4.7" value="${esc(prefill?.name || '')}">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-600 mb-1">Link (optional)</label>
                <input type="url" class="form-input tech-link" placeholder="https://..." value="${esc(prefill?.link || '')}">
            </div>
            <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-slate-600 mb-1">Short Description</label>
                <textarea class="form-input tech-desc" rows="2" placeholder="What is it and how did you evaluate it?">${esc(prefill?.description || '')}</textarea>
            </div>
            <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-slate-600 mb-1">Your Rating</label>
                <div class="star-rating" data-rating="0">
                    ${[1,2,3,4,5].map(n => `
                        <button type="button" class="star-btn" data-value="${n}" onclick="setStars(this)" aria-label="${n} stars">
                            <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                        </button>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    list.appendChild(row);
    if (prefill?.rating) {
        const btn = row.querySelector(`.star-btn[data-value="${prefill.rating}"]`);
        if (btn) setStars(btn);
    }
}

function removeTechRow(idx) {
    const row = document.querySelector(`.tech-row[data-idx="${idx}"]`);
    if (row) row.remove();
    if (document.querySelectorAll(".tech-row").length === 0) {
        document.getElementById("tech-empty").classList.remove("hidden");
    }
}

function setStars(btn) {
    const rating = parseInt(btn.dataset.value);
    const container = btn.parentElement;
    container.dataset.rating = rating;
    container.querySelectorAll(".star-btn").forEach((b, i) => {
        b.classList.toggle("active", i < rating);
    });
}

// ---------- Form submit ----------
function collectTechFromForm() {
    return Array.from(document.querySelectorAll(".tech-row")).map(row => {
        const name = row.querySelector(".tech-name").value.trim();
        if (!name) return null;
        return {
            name,
            description: row.querySelector(".tech-desc").value.trim(),
            link: row.querySelector(".tech-link").value.trim(),
            rating: parseInt(row.querySelector(".star-rating").dataset.rating) || 0
        };
    }).filter(Boolean);
}

async function handleSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById("submit-btn");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Saving...';

    const entry = {
        name: document.getElementById("name").value.trim(),
        team: document.getElementById("team").value.trim(),
        weekOf: document.getElementById("weekOf").value,
        accomplishments: document.getElementById("accomplishments").value.trim(),
        goals: document.getElementById("goals").value.trim(),
        challenges: document.getElementById("challenges").value.trim(),
        technologies: collectTechFromForm(),
        submittedAt: new Date().toISOString()
    };

    try {
        await Storage.add(entry);
        toast("Check-in submitted!", "success");
        resetForm();
        // Refresh entries (Firebase live listener handles it; local mode needs manual refresh)
        if (!firebaseReady) {
            entries = await Storage.getAll();
            renderStats();
        }
        // Bounce to dashboard after a beat
        setTimeout(() => showTab("dashboard"), 500);
    } catch (err) {
        console.error(err);
        toast("Error saving: " + err.message, "error");
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Submit Check-In`;
    }
}

function resetForm() {
    document.getElementById("checkin-form").reset();
    document.getElementById("tech-list").innerHTML = "";
    document.getElementById("tech-empty").classList.remove("hidden");
    setDefaultDate();
}

function setDefaultDate() {
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    document.getElementById("weekOf").value = monday.toISOString().slice(0, 10);
}

// ---------- Dashboard rendering ----------
function renderStats() {
    document.getElementById("entry-count").textContent = entries.length;
    document.getElementById("stat-total").textContent = entries.length;

    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const thisWeek = entries.filter(e => new Date(e.submittedAt).getTime() >= oneWeekAgo).length;
    document.getElementById("stat-week").textContent = thisWeek;

    const allTools = entries.flatMap(e => e.technologies || []);
    document.getElementById("stat-tools").textContent = allTools.length;

    const ratings = allTools.map(t => t.rating).filter(r => r > 0);
    const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length) : 0;
    document.getElementById("stat-rating").textContent = avg ? avg.toFixed(1) : "—";

    // Update team filter dropdown
    const teams = [...new Set(entries.map(e => e.team).filter(Boolean))].sort();
    const select = document.getElementById("filter-team");
    const current = select.value;
    select.innerHTML = '<option value="">All Teams</option>' +
        teams.map(t => `<option value="${esc(t)}" ${t === current ? 'selected' : ''}>${esc(t)}</option>`).join('');
}

function renderEntries() {
    const search = document.getElementById("search").value.toLowerCase().trim();
    const teamFilter = document.getElementById("filter-team").value;
    const sortBy = document.getElementById("sort-by").value;
    const container = document.getElementById("entries-container");
    const empty = document.getElementById("entries-empty");

    let filtered = entries.filter(e => {
        if (teamFilter && e.team !== teamFilter) return false;
        if (!search) return true;
        const haystack = [
            e.name, e.team, e.accomplishments, e.goals, e.challenges,
            ...(e.technologies || []).flatMap(t => [t.name, t.description])
        ].join(" ").toLowerCase();
        return haystack.includes(search);
    });

    if (sortBy === "oldest") {
        filtered.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
    } else if (sortBy === "name") {
        filtered.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else {
        filtered.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    }

    if (filtered.length === 0) {
        container.innerHTML = "";
        empty.classList.remove("hidden");
        if (entries.length > 0) {
            empty.querySelector("h3").textContent = "No matching submissions";
            empty.querySelector("p").textContent = "Try adjusting your search or filters.";
        }
        return;
    }
    empty.classList.add("hidden");

    container.innerHTML = filtered.map(e => renderEntryCard(e)).join("");
}

function renderEntryCard(e) {
    const date = new Date(e.submittedAt);
    const weekDate = e.weekOf ? new Date(e.weekOf + "T00:00:00") : null;
    const weekLabel = weekDate ? weekDate.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—";
    const techCount = (e.technologies || []).length;

    const techHTML = (e.technologies || []).map(t => `
        <div class="bg-slate-50 rounded-lg p-3 border border-slate-200">
            <div class="flex items-start justify-between gap-2 mb-1">
                <div class="font-semibold text-slate-900 text-sm">
                    ${esc(t.name)}
                    ${t.link ? `<a href="${esc(t.link)}" target="_blank" rel="noopener" class="ml-1 text-indigo-600 hover:text-indigo-700"><svg xmlns="http://www.w3.org/2000/svg" class="inline w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a>` : ''}
                </div>
                ${renderStarsDisplay(t.rating)}
            </div>
            ${t.description ? `<p class="text-xs text-slate-600 leading-relaxed">${esc(t.description)}</p>` : ''}
        </div>
    `).join("");

    return `
        <article class="entry-card bg-white rounded-2xl border border-slate-200 shadow-sm mb-3 overflow-hidden">
            <div class="p-5">
                <div class="flex items-start justify-between gap-3 mb-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                            ${initials(e.name)}
                        </div>
                        <div class="min-w-0">
                            <p class="font-semibold text-slate-900 truncate">${esc(e.name)}</p>
                            <div class="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                                <span class="px-2 py-0.5 bg-slate-100 rounded-full font-medium">${esc(e.team)}</span>
                                <span>·</span>
                                <span>Week of ${weekLabel}</span>
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center gap-1 flex-shrink-0">
                        <button onclick="toggleEntry('${e.id}')" class="expand-btn p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors" title="Expand" id="expand-${e.id}">
                            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        </button>
                        <button onclick="deleteEntry('${e.id}')" class="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </div>

                <!-- Summary line -->
                <p class="text-sm text-slate-600 line-clamp-2">${esc(e.accomplishments)}</p>

                ${techCount > 0 ? `
                    <div class="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                        ${techCount} tool${techCount === 1 ? '' : 's'} evaluated
                    </div>
                ` : ''}
            </div>

            <!-- Expanded details -->
            <div id="details-${e.id}" class="hidden border-t border-slate-100 bg-slate-50/50 p-5 space-y-4">
                <div>
                    <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Accomplishments</h4>
                    <p class="text-sm text-slate-700 whitespace-pre-wrap">${esc(e.accomplishments)}</p>
                </div>
                <div>
                    <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Goals for Next Week</h4>
                    <p class="text-sm text-slate-700 whitespace-pre-wrap">${esc(e.goals)}</p>
                </div>
                ${e.challenges ? `
                    <div>
                        <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Challenges / Blockers</h4>
                        <p class="text-sm text-slate-700 whitespace-pre-wrap">${esc(e.challenges)}</p>
                    </div>
                ` : ''}
                ${techHTML ? `
                    <div>
                        <h4 class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tech Evaluated</h4>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${techHTML}</div>
                    </div>
                ` : ''}
                <div class="text-xs text-slate-400 pt-2 border-t border-slate-200">
                    Submitted ${date.toLocaleString()}
                </div>
            </div>
        </article>
    `;
}

function renderStarsDisplay(rating) {
    if (!rating) return '<span class="text-xs text-slate-400">No rating</span>';
    return `<span class="star-display" title="${rating} of 5">
        ${[1,2,3,4,5].map(n => `<svg viewBox="0 0 24 24" class="${n > rating ? 'empty' : ''}"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`).join('')}
    </span>`;
}

function toggleEntry(id) {
    const details = document.getElementById("details-" + id);
    const btn = document.getElementById("expand-" + id);
    if (!details) return;
    details.classList.toggle("hidden");
    btn.classList.toggle("open");
}

async function deleteEntry(id) {
    if (!confirm("Delete this submission? This cannot be undone.")) return;
    try {
        await Storage.remove(id);
        if (!firebaseReady) {
            entries = await Storage.getAll();
            renderEntries();
            renderStats();
        }
        toast("Entry deleted", "success");
    } catch (err) {
        toast("Error deleting: " + err.message, "error");
    }
}

// ---------- Export ----------
function exportData(format) {
    if (entries.length === 0) {
        toast("No data to export", "error");
        return;
    }

    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
        const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
        download(blob, `weekly-checkins-${stamp}.json`);
        toast("Exported as JSON", "success");
        return;
    }

    if (format === "csv") {
        const headers = ["submittedAt", "name", "team", "weekOf", "accomplishments", "goals", "challenges", "tech_name", "tech_description", "tech_link", "tech_rating"];
        const rows = [headers];

        entries.forEach(e => {
            const techs = e.technologies && e.technologies.length ? e.technologies : [{}];
            techs.forEach(t => {
                rows.push([
                    e.submittedAt || "",
                    e.name || "",
                    e.team || "",
                    e.weekOf || "",
                    e.accomplishments || "",
                    e.goals || "",
                    e.challenges || "",
                    t.name || "",
                    t.description || "",
                    t.link || "",
                    t.rating || ""
                ]);
            });
        });

        const csv = rows.map(r => r.map(csvEscape).join(",")).join("\n");
        const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }); // BOM for Excel
        download(blob, `weekly-checkins-${stamp}.csv`);
        toast("Exported as CSV", "success");
    }
}

function csvEscape(v) {
    if (v == null) return "";
    const s = String(v);
    if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
        return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
}

function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ---------- Toast ----------
function toast(msg, type = "info") {
    const container = document.getElementById("toast-container");
    const t = document.createElement("div");
    t.className = "toast " + type;
    const icon = type === "success"
        ? '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
        : type === "error"
        ? '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
        : "";
    t.innerHTML = icon + "<span>" + esc(msg) + "</span>";
    container.appendChild(t);
    setTimeout(() => {
        t.style.opacity = "0";
        t.style.transition = "opacity 0.3s";
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

// ---------- Helpers ----------
function esc(s) {
    if (s == null) return "";
    return String(s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function initials(name) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || name[0].toUpperCase();
}

// ---------- Bootstrap ----------
async function init() {
    setDefaultDate();
    document.getElementById("checkin-form").addEventListener("submit", handleSubmit);
    addTechRow(); // Start with one tech row to make UX obvious

    await Storage.init();
    entries = await Storage.getAll();
    renderEntries();
    renderStats();

    // Subscribe to live updates if Firebase
    Storage.onChange();
}

// Make functions globally available for inline onclick handlers
window.showTab = showTab;
window.addTechRow = addTechRow;
window.removeTechRow = removeTechRow;
window.setStars = setStars;
window.resetForm = resetForm;
window.renderEntries = renderEntries;
window.toggleEntry = toggleEntry;
window.deleteEntry = deleteEntry;
window.exportData = exportData;

document.addEventListener("DOMContentLoaded", init);
