(function () {
            'use strict';

            const STORAGE_EVENTS_KEY = 'rsvp_multi_events_v4';
            const STORAGE_ACTIVE_ID_KEY = 'rsvp_active_event_id_v4';
            const QUICK_AGES = [1, 12, 13, 18, 20, 30, 40, 50, 60, 70, 80];

            // 12 ערכות עיצוב ורקעים מלאים לכל המסך מסביב להזמנה
            const THEMES = {
                gold_black: {
                    name: 'זהב ושחור חגיגי',
                    pageBgClass: 'page-bg-gold',
                    previewBg: 'bg-gradient-to-br from-slate-950 via-neutral-900 to-amber-950',
                    previewDot: 'bg-amber-400',
                    cardClass: 'bg-neutral-950/95 backdrop-blur-md text-white border-amber-500/50 shadow-2xl shadow-amber-950/50',
                    headerClass: 'bg-gradient-to-b from-amber-950/70 via-neutral-950 to-neutral-950 pattern-gold',
                    badgeClass: 'bg-amber-400/20 text-amber-300 border border-amber-400/40',
                    ageCircleClass: 'bg-gradient-to-br from-amber-300 to-amber-600 text-neutral-950 border-amber-200',
                    titleClass: 'text-amber-300',
                    descClass: 'text-neutral-300',
                    detailsBoxClass: 'bg-neutral-900/90 border-amber-500/30 text-neutral-100',
                    iconBoxClass: 'bg-amber-400/20 text-amber-300'
                },
                balloons_party: {
                    name: 'בלונים ומסיבה',
                    pageBgClass: 'page-bg-balloons',
                    previewBg: 'bg-gradient-to-br from-sky-200 via-amber-50 to-rose-100',
                    previewDot: 'bg-sky-500',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-sky-200 shadow-2xl shadow-sky-900/15',
                    headerClass: 'bg-gradient-to-b from-sky-100/85 via-amber-50/55 to-white pattern-balloons',
                    badgeClass: 'bg-amber-400/25 text-amber-900 border border-amber-400/50',
                    ageCircleClass: 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white border-amber-300',
                    titleClass: 'text-indigo-950',
                    descClass: 'text-slate-600',
                    detailsBoxClass: 'bg-sky-50/75 border-sky-200 text-slate-800',
                    iconBoxClass: 'bg-sky-100 text-sky-600'
                },
                pastel_floral: {
                    name: 'פרחוני פסטל',
                    pageBgClass: 'page-bg-floral',
                    previewBg: 'bg-gradient-to-br from-rose-200 via-pink-50 to-amber-50',
                    previewDot: 'bg-rose-400',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-rose-200 shadow-2xl shadow-rose-900/15',
                    headerClass: 'bg-gradient-to-b from-rose-100/90 via-pink-50/70 to-white pattern-floral',
                    badgeClass: 'bg-rose-500/15 text-rose-700 border border-rose-300/60',
                    ageCircleClass: 'bg-gradient-to-br from-rose-400 to-pink-500 text-white border-rose-200',
                    titleClass: 'text-rose-900',
                    descClass: 'text-slate-600',
                    detailsBoxClass: 'bg-rose-50/65 border-rose-200/80 text-slate-800',
                    iconBoxClass: 'bg-rose-100 text-rose-600'
                },
                sea_sunset: {
                    name: 'ים ושקיעה',
                    pageBgClass: 'page-bg-sunset',
                    previewBg: 'bg-gradient-to-br from-orange-400 via-rose-500 to-indigo-600',
                    previewDot: 'bg-orange-200',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-white/60 shadow-2xl shadow-rose-950/30',
                    headerClass: 'bg-gradient-to-br from-amber-500 via-rose-500 to-purple-700 text-white pattern-sunset',
                    badgeClass: 'bg-white/20 text-white border border-white/40',
                    ageCircleClass: 'bg-white text-rose-600 border-amber-200',
                    titleClass: 'text-white',
                    descClass: 'text-orange-50',
                    detailsBoxClass: 'bg-orange-50/70 border-orange-200 text-slate-800',
                    iconBoxClass: 'bg-orange-100 text-orange-600'
                },
                starry_night: {
                    name: 'לילה נוצץ כוכבים',
                    pageBgClass: 'page-bg-stars',
                    previewBg: 'bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-900',
                    previewDot: 'bg-sky-300',
                    cardClass: 'bg-slate-950/95 backdrop-blur-md text-white border-indigo-400/40 shadow-2xl shadow-indigo-950/70',
                    headerClass: 'bg-gradient-to-b from-indigo-950 via-blue-950/90 to-slate-950 pattern-stars',
                    badgeClass: 'bg-sky-400/20 text-sky-200 border border-sky-400/40',
                    ageCircleClass: 'bg-gradient-to-br from-sky-400 to-indigo-500 text-white border-sky-200',
                    titleClass: 'text-sky-200',
                    descClass: 'text-slate-300',
                    detailsBoxClass: 'bg-slate-900/90 border-indigo-500/30 text-slate-100',
                    iconBoxClass: 'bg-indigo-500/25 text-sky-300'
                },
                clean_minimal: {
                    name: 'מינימליסטי נקי',
                    pageBgClass: 'page-bg-minimal',
                    previewBg: 'bg-gradient-to-br from-slate-200 via-white to-slate-300',
                    previewDot: 'bg-slate-800',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-900 border-slate-200 shadow-2xl shadow-slate-900/15',
                    headerClass: 'bg-gradient-to-b from-slate-100 to-white pattern-minimal',
                    badgeClass: 'bg-slate-900 text-white',
                    ageCircleClass: 'bg-slate-900 text-white border-slate-300',
                    titleClass: 'text-slate-900',
                    descClass: 'text-slate-600',
                    detailsBoxClass: 'bg-slate-50 border-slate-200 text-slate-800',
                    iconBoxClass: 'bg-slate-200/80 text-slate-800'
                },
                warm_rustic: {
                    name: 'כפרי חם',
                    pageBgClass: 'page-bg-rustic',
                    previewBg: 'bg-gradient-to-br from-amber-200 via-stone-100 to-orange-100',
                    previewDot: 'bg-amber-800',
                    cardClass: 'bg-stone-50/95 backdrop-blur-md text-stone-900 border-amber-300/70 shadow-2xl shadow-amber-950/15',
                    headerClass: 'bg-gradient-to-b from-amber-100/80 via-stone-100 to-stone-50 pattern-rustic',
                    badgeClass: 'bg-amber-800/15 text-amber-900 border border-amber-700/30',
                    ageCircleClass: 'bg-amber-800 text-amber-50 border-amber-300',
                    titleClass: 'text-amber-950',
                    descClass: 'text-stone-700',
                    detailsBoxClass: 'bg-white border-amber-200/80 text-stone-800',
                    iconBoxClass: 'bg-amber-100 text-amber-800'
                },
                modern_neon: {
                    name: 'ניאון מודרני',
                    pageBgClass: 'page-bg-neon',
                    previewBg: 'bg-gradient-to-br from-zinc-950 via-fuchsia-950 to-cyan-950',
                    previewDot: 'bg-fuchsia-400',
                    cardClass: 'bg-zinc-950/95 backdrop-blur-md text-white border-fuchsia-500/50 shadow-2xl shadow-fuchsia-950/60',
                    headerClass: 'bg-gradient-to-b from-fuchsia-950/60 via-zinc-950 to-zinc-950 pattern-neon',
                    badgeClass: 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/50',
                    ageCircleClass: 'bg-gradient-to-br from-fuchsia-500 to-cyan-500 text-white border-cyan-200',
                    titleClass: 'text-fuchsia-300',
                    descClass: 'text-zinc-300',
                    detailsBoxClass: 'bg-zinc-900 border-fuchsia-500/30 text-zinc-100',
                    iconBoxClass: 'bg-fuchsia-500/20 text-fuchsia-300'
                },
                royal_purple: {
                    name: 'מלכותי סגול',
                    pageBgClass: 'page-bg-royal',
                    previewBg: 'bg-gradient-to-br from-purple-900 via-violet-900 to-indigo-950',
                    previewDot: 'bg-amber-300',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-purple-300/60 shadow-2xl shadow-purple-950/50',
                    headerClass: 'bg-gradient-to-br from-purple-900 via-violet-800 to-indigo-900 text-white pattern-royal',
                    badgeClass: 'bg-amber-300/20 text-amber-200 border border-amber-300/40',
                    ageCircleClass: 'bg-gradient-to-br from-amber-300 to-amber-500 text-purple-950 border-amber-100',
                    titleClass: 'text-white',
                    descClass: 'text-purple-100',
                    detailsBoxClass: 'bg-purple-50/70 border-purple-200 text-slate-800',
                    iconBoxClass: 'bg-purple-100 text-purple-700'
                },
                fresh_tropical: {
                    name: 'טרופי רענן',
                    pageBgClass: 'page-bg-tropical',
                    previewBg: 'bg-gradient-to-br from-emerald-200 via-teal-50 to-lime-100',
                    previewDot: 'bg-emerald-600',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-emerald-200 shadow-2xl shadow-emerald-950/15',
                    headerClass: 'bg-gradient-to-b from-emerald-100/90 via-teal-50/70 to-white pattern-tropical',
                    badgeClass: 'bg-emerald-600/15 text-emerald-800 border border-emerald-400/40',
                    ageCircleClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-emerald-200',
                    titleClass: 'text-emerald-950',
                    descClass: 'text-slate-600',
                    detailsBoxClass: 'bg-emerald-50/60 border-emerald-200 text-slate-800',
                    iconBoxClass: 'bg-emerald-100 text-emerald-700'
                },
                classic_champagne: {
                    name: 'קלאסי שמפניה',
                    pageBgClass: 'page-bg-champagne',
                    previewBg: 'bg-gradient-to-br from-amber-200 via-orange-50 to-stone-100',
                    previewDot: 'bg-amber-600',
                    cardClass: 'bg-amber-50/95 backdrop-blur-md text-stone-800 border-amber-300/70 shadow-2xl shadow-amber-950/15',
                    headerClass: 'bg-gradient-to-b from-amber-100/70 via-amber-50/60 to-white pattern-champagne',
                    badgeClass: 'bg-amber-600/15 text-amber-900 border border-amber-400/40',
                    ageCircleClass: 'bg-gradient-to-br from-amber-500 to-yellow-600 text-white border-amber-200',
                    titleClass: 'text-stone-900',
                    descClass: 'text-stone-600',
                    detailsBoxClass: 'bg-white border-amber-200/80 text-stone-800',
                    iconBoxClass: 'bg-amber-100 text-amber-700'
                },
                colorful_geometric: {
                    name: 'גיאומטרי צבעוני',
                    pageBgClass: 'page-bg-geometric',
                    previewBg: 'bg-gradient-to-br from-pink-200 via-indigo-100 to-amber-100',
                    previewDot: 'bg-indigo-600',
                    cardClass: 'bg-white/95 backdrop-blur-md text-slate-800 border-indigo-200 shadow-2xl shadow-indigo-950/15',
                    headerClass: 'bg-gradient-to-b from-indigo-100/80 via-pink-50/60 to-white pattern-geometric',
                    badgeClass: 'bg-indigo-600/15 text-indigo-800 border border-indigo-300',
                    ageCircleClass: 'bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-600 text-white border-amber-200',
                    titleClass: 'text-indigo-950',
                    descClass: 'text-slate-600',
                    detailsBoxClass: 'bg-indigo-50/60 border-indigo-200 text-slate-800',
                    iconBoxClass: 'bg-indigo-100 text-indigo-700'
                }
            };

            let eventsList = [];
            let activeEventId = '';
            let eventData = null;
            let isGuestLockedMode = false;
            let toastTimer = null;

            function getDefaultFutureDate() {
                const d = new Date();
                d.setMonth(d.getMonth() + 1);
                return d.toISOString().split('T')[0];
            }

            function createEventModel(overrides) {
                return Object.assign({
                    id: 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
                    title: 'חוגגים יום הולדת!',
                    description: 'נשמח מאוד לראותכם משתתפים בשמחתנו וחוגגים איתנו בערב בלתי נשכח.',
                    date: getDefaultFutureDate(),
                    time: '20:00',
                    location: 'אולמי הדר, תל אביב',
                    mapLink: '',
                    age: '',
                    theme: 'gold_black',
                    guests: []
                }, overrides || {});
            }

            function showToast(msg) {
                const box = document.getElementById('toast-box');
                const msgEl = document.getElementById('toast-message');
                msgEl.textContent = msg;
                box.classList.remove('hidden');
                clearTimeout(toastTimer);
                toastTimer = setTimeout(function () {
                    box.classList.add('hidden');
                }, 2800);
            }

            // ==================== אתחול מספרים 1-99 דרך DOM ====================
            function initAgeControls() {
                const ageSelect = document.getElementById('input-age');
                ageSelect.textContent = '';

                const emptyOpt = document.createElement('option');
                emptyOpt.value = '';
                emptyOpt.textContent = 'ללא מספר';
                ageSelect.appendChild(emptyOpt);

                for (let i = 1; i <= 99; i++) {
                    const opt = document.createElement('option');
                    opt.value = String(i);
                    opt.textContent = String(i);
                    ageSelect.appendChild(opt);
                }

                const pillsContainer = document.getElementById('quick-age-pills');
                pillsContainer.textContent = '';

                QUICK_AGES.forEach(function (ageNum) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.setAttribute('data-quick-age', String(ageNum));
                    btn.className = 'quick-age-btn px-2.5 py-1 rounded-xl text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 transition cursor-pointer';
                    btn.textContent = String(ageNum);
                    btn.addEventListener('click', function () {
                        ageSelect.value = String(ageNum);
                        handleFormChange();
                    });
                    pillsContainer.appendChild(btn);
                });

                document.getElementById('btn-age-minus').addEventListener('click', function () {
                    const current = parseInt(ageSelect.value, 10);
                    if (isNaN(current)) {
                        ageSelect.value = '1';
                    } else if (current > 1) {
                        ageSelect.value = String(current - 1);
                    } else {
                        ageSelect.value = '';
                    }
                    handleFormChange();
                });

                document.getElementById('btn-age-plus').addEventListener('click', function () {
                    const current = parseInt(ageSelect.value, 10);
                    if (isNaN(current)) {
                        ageSelect.value = '1';
                    } else if (current < 99) {
                        ageSelect.value = String(current + 1);
                    }
                    handleFormChange();
                });
            }

            function updateQuickAgePillsUI() {
                const currentAge = String(eventData.age || '');
                document.querySelectorAll('.quick-age-btn').forEach(function (btn) {
                    if (btn.getAttribute('data-quick-age') === currentAge) {
                        btn.className = 'quick-age-btn px-2.5 py-1 rounded-xl text-xs font-bold border border-indigo-600 bg-indigo-600 text-white shadow-sm transition cursor-pointer';
                    } else {
                        btn.className = 'quick-age-btn px-2.5 py-1 rounded-xl text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 transition cursor-pointer';
                    }
                });
            }

            // ==================== אתחול 12 רקעים דרך DOM ====================
            function initThemeSelector() {
                const container = document.getElementById('theme-selector');
                container.textContent = '';

                Object.keys(THEMES).forEach(function (key) {
                    const t = THEMES[key];

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.setAttribute('data-theme-key', key);
                    btn.className = 'theme-card-btn group relative flex items-center gap-2.5 p-2.5 rounded-2xl border-2 border-slate-200 bg-white hover:border-indigo-400 text-right transition cursor-pointer';

                    const previewBox = document.createElement('span');
                    previewBox.className = 'w-9 h-9 rounded-xl shrink-0 border border-black/15 flex items-center justify-center ' + t.previewBg;

                    const dot = document.createElement('span');
                    dot.className = 'w-2.5 h-2.5 rounded-full ' + t.previewDot;
                    previewBox.appendChild(dot);

                    const label = document.createElement('span');
                    label.className = 'text-xs font-bold text-slate-800 leading-tight';
                    label.textContent = t.name;

                    btn.appendChild(previewBox);
                    btn.appendChild(label);

                    btn.addEventListener('click', function () {
                        eventData.theme = key;
                        updateThemeCardsUI();
                        syncAndSaveEvents();
                        renderInvitationView();
                    });

                    container.appendChild(btn);
                });
            }

            function updateThemeCardsUI() {
                const activeKey = eventData.theme || 'gold_black';
                const labelEl = document.getElementById('selected-theme-label');
                if (labelEl && THEMES[activeKey]) {
                    labelEl.textContent = THEMES[activeKey].name;
                }

                document.querySelectorAll('.theme-card-btn').forEach(function (btn) {
                    const key = btn.getAttribute('data-theme-key');
                    if (key === activeKey) {
                        btn.classList.remove('border-slate-200', 'bg-white');
                        btn.classList.add('border-indigo-600', 'bg-indigo-50/80', 'ring-2', 'ring-indigo-500/20');
                    } else {
                        btn.classList.remove('border-indigo-600', 'bg-indigo-50/80', 'ring-2', 'ring-indigo-500/20');
                        btn.classList.add('border-slate-200', 'bg-white');
                    }
                });
            }

            // ==================== סנכרון טופס ואחסון ====================
            function populateEditFields() {
                document.getElementById('input-title').value = eventData.title || '';
                document.getElementById('input-description').value = eventData.description || '';
                document.getElementById('input-date').value = eventData.date || '';
                document.getElementById('input-time').value = eventData.time || '';
                document.getElementById('input-location').value = eventData.location || '';
                document.getElementById('input-map-link').value = eventData.mapLink || '';
                document.getElementById('input-age').value = eventData.age || '';
                updateQuickAgePillsUI();
                updateThemeCardsUI();
            }

            function handleFormChange() {
                eventData.title = document.getElementById('input-title').value;
                eventData.description = document.getElementById('input-description').value;
                eventData.date = document.getElementById('input-date').value;
                eventData.time = document.getElementById('input-time').value;
                eventData.location = document.getElementById('input-location').value;
                eventData.mapLink = document.getElementById('input-map-link').value;
                eventData.age = document.getElementById('input-age').value;

                updateQuickAgePillsUI();
                syncAndSaveEvents();
                renderEventSelector();
                renderInvitationView();
            }

            function syncAndSaveEvents() {
                if (isGuestLockedMode) return;
                const idx = eventsList.findIndex(function (ev) { return ev.id === eventData.id; });
                if (idx !== -1) {
                    eventsList[idx] = eventData;
                } else {
                    eventsList.unshift(eventData);
                }
                try {
                    localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(eventsList));
                    localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeEventId);
                } catch (e) {}
            }

            // ==================== ניהול ריבוי אירועים ====================
            function renderEventSelector() {
                const selector = document.getElementById('event-selector');
                selector.textContent = '';

                eventsList.forEach(function (ev, idx) {
                    const opt = document.createElement('option');
                    const title = (ev.title || '').trim() || ('אירוע #' + (idx + 1));
                    const yesCount = (ev.guests || []).filter(function (g) { return g.status === 'מגיע/ה'; }).length;
                    opt.value = ev.id;
                    opt.textContent = title + ' (' + yesCount + ' מגיעים)';
                    if (ev.id === eventData.id) {
                        opt.selected = true;
                    }
                    selector.appendChild(opt);
                });
            }

            function switchActiveEvent(id) {
                const found = eventsList.find(function (ev) { return ev.id === id; });
                if (!found) return;
                activeEventId = found.id;
                eventData = found;
                if (!Array.isArray(eventData.guests)) eventData.guests = [];
                syncAndSaveEvents();
                document.getElementById('delete-event-confirm-box').classList.add('hidden');
                document.getElementById('clear-confirm-box').classList.add('hidden');
                resetRsvpForms();
                populateEditFields();
                renderGuestsTable();
                renderInvitationView();
                renderEventSelector();
            }

            function createNewEvent() {
                const nextNum = eventsList.length + 1;
                const newEvt = createEventModel({ title: 'אירוע חדש #' + nextNum });
                eventsList.unshift(newEvt);
                activeEventId = newEvt.id;
                eventData = newEvt;
                syncAndSaveEvents();
                resetRsvpForms();
                populateEditFields();
                renderGuestsTable();
                renderInvitationView();
                renderEventSelector();
                showToast('נוצר אירוע חדש!');
            }

            function duplicateCurrentEvent() {
                const copyEvt = createEventModel({
                    title: ((eventData.title || 'אירוע').trim()) + ' (עותק)',
                    description: eventData.description,
                    date: eventData.date,
                    time: eventData.time,
                    location: eventData.location,
                    mapLink: eventData.mapLink,
                    age: eventData.age,
                    theme: eventData.theme,
                    guests: []
                });
                eventsList.unshift(copyEvt);
                activeEventId = copyEvt.id;
                eventData = copyEvt;
                syncAndSaveEvents();
                resetRsvpForms();
                populateEditFields();
                renderGuestsTable();
                renderInvitationView();
                renderEventSelector();
                showToast('האירוע שוכפל בהצלחה');
            }

            // ==================== מעבר בין מצב עריכה למצב צפייה ====================
            function switchMode(mode) {
                if (isGuestLockedMode && mode === 'edit') return;

                const editSection = document.getElementById('section-edit');
                const viewSection = document.getElementById('section-view');
                const mainTopBar = document.getElementById('main-top-bar');
                const floatingViewBar = document.getElementById('floating-view-bar');

                if (mode === 'view') {
                    renderInvitationView();
                    editSection.classList.add('hidden');
                    viewSection.classList.remove('hidden');
                    mainTopBar.classList.add('hidden');

                    if (isGuestLockedMode) {
                        floatingViewBar.classList.add('hidden');
                    } else {
                        floatingViewBar.classList.remove('hidden');
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    viewSection.classList.add('hidden');
                    editSection.classList.remove('hidden');
                    floatingViewBar.classList.add('hidden');
                    mainTopBar.classList.remove('hidden');
                    renderEventSelector();
                    renderGuestsTable();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            }

            // ==================== רינדור כרטיס ההזמנה והרקע מסביב ====================
            function formatHebrewDate(dateStr) {
                if (!dateStr) return 'תאריך ייקבע בקרוב';
                const parts = dateStr.split('-').map(Number);
                if (parts.length !== 3) return dateStr;
                const d = new Date(parts[0], parts[1] - 1, parts[2]);
                const days = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
                const dd = String(parts[2]).padStart(2, '0');
                const mm = String(parts[1]).padStart(2, '0');
                return days[d.getDay()] + ', ' + dd + '.' + mm + '.' + parts[0];
            }

            function renderInvitationView() {
                const t = THEMES[eventData.theme] || THEMES.gold_black;

                // רקע מלא לכל המסך מסביב להזמנה
                document.body.className = 'min-h-screen flex flex-col justify-between ' + t.pageBgClass;

                document.getElementById('invitation-card').className = 'rounded-3xl shadow-2xl border overflow-hidden transition-all duration-300 ' + t.cardClass;
                document.getElementById('invitation-header-banner').className = 'relative px-6 sm:px-10 pt-10 pb-9 text-center space-y-4 ' + t.headerClass;
                document.getElementById('invitation-top-badge').className = 'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold shadow-sm ' + t.badgeClass;

                const titleEl = document.getElementById('view-title');
                const descEl = document.getElementById('view-description');
                titleEl.className = 'text-2xl sm:text-4xl font-black tracking-tight leading-snug ' + t.titleClass;
                descEl.className = 'text-sm sm:text-base leading-relaxed max-w-md mx-auto whitespace-pre-line ' + t.descClass;

                document.getElementById('invitation-details-box').className = 'rounded-2xl border p-4 sm:p-5 space-y-4 ' + t.detailsBoxClass;
                document.getElementById('icon-box-date').className = 'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-lg ' + t.iconBoxClass;
                document.getElementById('icon-box-location').className = 'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-lg ' + t.iconBoxClass;

                // מדליון מספר עגול (מספר בלבד 1–99 ללא המילה "גיל")
                const ageWrapper = document.getElementById('invitation-age-wrapper');
                const ageCircle = document.getElementById('invitation-age-circle');
                const ageNumber = document.getElementById('invitation-age-number');
                const parsedAge = parseInt(eventData.age, 10);

                if (!isNaN(parsedAge) && parsedAge >= 1 && parsedAge <= 99) {
                    ageWrapper.classList.remove('hidden');
                    ageWrapper.classList.add('flex');
                    ageCircle.className = 'w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 flex items-center justify-center shadow-xl ' + t.ageCircleClass;
                    ageNumber.textContent = String(parsedAge);
                } else {
                    ageWrapper.classList.add('hidden');
                    ageWrapper.classList.remove('flex');
                }

                titleEl.textContent = (eventData.title || '').trim() || 'הזמנה לאירוע';
                const descText = (eventData.description || '').trim();
                if (descText) {
                    descEl.textContent = descText;
                    descEl.classList.remove('hidden');
                } else {
                    descEl.classList.add('hidden');
                }

                const formattedDate = formatHebrewDate(eventData.date);
                const timeText = (eventData.time || '').trim();
                document.getElementById('view-datetime').textContent = timeText
                    ? (formattedDate + ' • בשעה ' + timeText)
                    : formattedDate;

                document.getElementById('view-location').textContent = (eventData.location || '').trim() || 'המיקום יימסר בהמשך';

                // כפתור ניווט לשם (מוסתר כשאין קישור, מוצג ככפתור מעוצב כשיש קישור)
                const wazeBtn = document.getElementById('btn-navigate-waze');
                const rawLink = (eventData.mapLink || '').trim();
                if (rawLink) {
                    const safeHref = /^https?:\/\//i.test(rawLink) ? rawLink : ('https://' + rawLink);
                    wazeBtn.href = safeHref;
                    wazeBtn.classList.remove('hidden');
                    wazeBtn.classList.add('inline-flex');
                } else {
                    wazeBtn.href = '#';
                    wazeBtn.classList.add('hidden');
                    wazeBtn.classList.remove('inline-flex');
                }
            }

            // ==================== אישורי הגעה (RSVP) ====================
            function persistGuestLocally(entry) {
                if (!Array.isArray(eventData.guests)) eventData.guests = [];
                eventData.guests.unshift(entry);

                if (isGuestLockedMode) {
                    try {
                        const raw = localStorage.getItem(STORAGE_EVENTS_KEY);
                        if (raw) {
                            const list = JSON.parse(raw);
                            const idx = list.findIndex(function (ev) { return ev.id === eventData.id; });
                            if (idx !== -1) {
                                if (!Array.isArray(list[idx].guests)) list[idx].guests = [];
                                list[idx].guests.unshift(entry);
                                localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(list));
                            }
                        }
                    } catch (e) {}
                } else {
                    syncAndSaveEvents();
                    renderGuestsTable();
                    renderEventSelector();
                }
            }

            function fetchRsvpToken() {
                return fetch("/api/rsvp/token", { method: "GET", credentials: "same-origin" })
                    .then(function (res) {
                        return res.json().then(function (data) {
                            if (!res.ok || !data || !data.token) throw new Error("token");
                            return data.token;
                        });
                    });
            }

            function submitRsvpToServer(entry) {
                return fetchRsvpToken().then(function (token) {
                    return fetch("/api/rsvp", {
                        method: "POST",
                        credentials: "same-origin",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            token: token,
                            eventId: eventData.id || "",
                            eventTitle: eventData.title || "",
                            firstName: entry.firstName || "",
                            lastName: entry.lastName || "",
                            phone: entry.phone || "-",
                            status: entry.status || "",
                            website: (document.getElementById("guest-website") || {}).value || "",
                            company: (document.getElementById("no-company") || {}).value || ""
                        })
                    });
                }).then(function (res) {
                    return res.json().then(function (data) {
                        return { ok: res.ok && data && data.ok, data: data, status: res.status };
                    }).catch(function () {
                        return { ok: false, data: null, status: res.status };
                    });
                });
            }

            function recordGuest(entry) {
                persistGuestLocally(entry);
                return submitRsvpToServer(entry).then(function (result) {
                    if (!result.ok) {
                        if (result.status === 429) {
                            showToast("יותר מדי ניסיונות — נסו שוב בעוד כמה דקות");
                        } else {
                            showToast("האישור נשמר מקומית, אך השמירה לשרת נכשלה");
                        }
                        return result;
                    }
                    return result;
                }).catch(function () {
                    showToast("האישור נשמר מקומית, אך אין חיבור לשרת");
                    return { ok: false };
                });
            }

            function resetRsvpForms() {
                document.getElementById('rsvp-yes-form').classList.add('hidden');
                document.getElementById('rsvp-no-form').classList.add('hidden');
                document.getElementById('rsvp-confirmation-card').classList.add('hidden');
                document.getElementById('btn-rsvp-yes').classList.remove('ring-4', 'ring-emerald-500/30');
                document.getElementById('btn-rsvp-no').classList.remove('ring-4', 'ring-slate-400/30');
            }

            function showConfirmationBox(isYes, title, subtitle) {
                const card = document.getElementById('rsvp-confirmation-card');
                const icon = document.getElementById('rsvp-conf-icon');
                document.getElementById('rsvp-conf-title').textContent = title;
                document.getElementById('rsvp-conf-subtitle').textContent = subtitle;

                if (isYes) {
                    card.className = 'rounded-2xl p-5 text-center space-y-2 border bg-emerald-50 border-emerald-200 text-emerald-950 fade-in';
                    icon.className = 'w-12 h-12 rounded-full mx-auto flex items-center justify-center text-xl font-black bg-emerald-600 text-white';
                    icon.textContent = '✓';
                } else {
                    card.className = 'rounded-2xl p-5 text-center space-y-2 border bg-slate-100 border-slate-300 text-slate-800 fade-in';
                    icon.className = 'w-12 h-12 rounded-full mx-auto flex items-center justify-center text-xl font-black bg-slate-600 text-white';
                    icon.textContent = '✕';
                }
                card.classList.remove('hidden');
            }

            function renderGuestsTable() {
                const tbody = document.getElementById('guests-table-body');
                const summaryEl = document.getElementById('rsvp-summary-text');
                const list = Array.isArray(eventData.guests) ? eventData.guests : [];

                const yesCount = list.filter(function (g) { return g.status === 'מגיע/ה'; }).length;
                const noCount = list.filter(function (g) { return g.status === 'לא מגיע/ה'; }).length;
                summaryEl.textContent = yesCount + ' מגיעים • ' + noCount + ' לא מגיעים';

                tbody.textContent = '';

                if (list.length === 0) {
                    const emptyRow = document.createElement('tr');
                    const emptyCell = document.createElement('td');
                    emptyCell.colSpan = 5;
                    emptyCell.className = 'py-8 px-4 text-center text-slate-400 text-sm';
                    emptyCell.textContent = 'עדיין אין אישורי הגעה לאירוע זה.';
                    emptyRow.appendChild(emptyCell);
                    tbody.appendChild(emptyRow);
                    return;
                }

                list.forEach(function (g) {
                    const isYes = g.status === 'מגיע/ה';
                    const tr = document.createElement('tr');
                    tr.className = 'hover:bg-slate-50 transition';

                    const tdFirst = document.createElement('td');
                    tdFirst.className = 'py-3 px-4 font-bold text-slate-900';
                    tdFirst.textContent = g.firstName || '';

                    const tdLast = document.createElement('td');
                    tdLast.className = 'py-3 px-4 font-medium text-slate-700';
                    tdLast.textContent = g.lastName || '';

                    const tdPhone = document.createElement('td');
                    tdPhone.className = 'py-3 px-4 text-slate-600 font-mono text-xs';
                    tdPhone.dir = 'ltr';
                    tdPhone.textContent = g.phone || '-';

                    const tdStatus = document.createElement('td');
                    tdStatus.className = 'py-3 px-4';
                    const badge = document.createElement('span');
                    badge.className = 'inline-block px-2.5 py-1 rounded-full text-xs font-bold ' + (isYes
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200');
                    badge.textContent = g.status || '';
                    tdStatus.appendChild(badge);

                    const tdDel = document.createElement('td');
                    tdDel.className = 'py-3 px-4 text-center';
                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer';
                    delBtn.textContent = 'הסר';
                    delBtn.addEventListener('click', function () {
                        eventData.guests = (eventData.guests || []).filter(function (item) { return item.id !== g.id; });
                        syncAndSaveEvents();
                        renderGuestsTable();
                        renderEventSelector();
                        showToast('הרשומה הוסרה');
                    });
                    tdDel.appendChild(delBtn);

                    tr.appendChild(tdFirst);
                    tr.appendChild(tdLast);
                    tr.appendChild(tdPhone);
                    tr.appendChild(tdStatus);
                    tr.appendChild(tdDel);
                    tbody.appendChild(tr);
                });
            }

            // ==================== שיתוף קישור וייצוא ====================
            function encodeUtf8Base64(str) {
                const bytes = new TextEncoder().encode(str);
                let bin = '';
                for (let i = 0; i < bytes.length; i++) {
                    bin += String.fromCharCode(bytes[i]);
                }
                return btoa(bin);
            }

            function decodeUtf8Base64(base64) {
                const bin = atob(base64);
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) {
                    bytes[i] = bin.charCodeAt(i);
                }
                return new TextDecoder().decode(bytes);
            }

            function copyShareLink() {
                const payload = {
                    id: eventData.id,
                    t: eventData.title,
                    d: eventData.description,
                    dt: eventData.date,
                    tm: eventData.time,
                    l: eventData.location,
                    w: eventData.mapLink,
                    a: eventData.age,
                    th: eventData.theme
                };
                const encoded = encodeURIComponent(encodeUtf8Base64(JSON.stringify(payload)));
                const baseUrl = window.location.href.split('#')[0].split('?')[0];
                const shareUrl = baseUrl + '?guest=1#invite=' + encoded;

                const temp = document.createElement('textarea');
                temp.value = shareUrl;
                temp.style.position = 'fixed';
                temp.style.opacity = '0';
                document.body.appendChild(temp);
                temp.select();
                try {
                    document.execCommand('copy');
                    showToast('קישור ההזמנה הועתק! מוכן לשליחה לאורחים');
                } catch (e) {
                    showToast('לא ניתן להעתיק אוטומטית');
                }
                document.body.removeChild(temp);
            }

            function csvSafeCell(value) {
                var v = String(value == null ? '' : value)
                    .replace(/[\u0000-\u001F\u007F]/g, ' ')
                    .trim();
                while (/^[=+\-@\t\r]/.test(v)) {
                    v = v.slice(1).trim();
                }
                if (/^[=+\-@]/.test(v)) {
                    v = "'" + v;
                }
                return '"' + v.replace(/"/g, '""') + '"';
            }

            function exportCsv() {
                const list = Array.isArray(eventData.guests) ? eventData.guests : [];
                if (list.length === 0) {
                    showToast('אין נתונים לייצוא');
                    return;
                }
                const headers = ['שם פרטי', 'שם משפחה', 'טלפון', 'סטטוס'];
                const rows = list.map(function (g) {
                    return [g.firstName, g.lastName, g.phone, g.status];
                });
                const csv = '\uFEFF' + [headers].concat(rows).map(function (r) {
                    return r.map(csvSafeCell).join(',');
                }).join('\n');

                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'rsvp_list.csv';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                showToast('קובץ האקסל הורד בהצלחה');
            }

            // ==================== חיבור מאזיני האירועים ====================
            function bindAllEvents() {
                document.getElementById('btn-mode-edit').addEventListener('click', function () { switchMode('edit'); });
                document.getElementById('btn-mode-view').addEventListener('click', function () { switchMode('view'); });
                document.getElementById('btn-bottom-view').addEventListener('click', function () { switchMode('view'); });
                document.getElementById('btn-back-to-edit').addEventListener('click', function () { switchMode('edit'); });

                document.getElementById('btn-copy-link-top').addEventListener('click', copyShareLink);
                const logoutBtn = document.getElementById('btn-logout');
                if (logoutBtn) {
                    logoutBtn.addEventListener('click', function () {
                        fetch('/api/logout', { method: 'POST', credentials: 'same-origin' })
                            .finally(function () {
                                window.location.href = '/login.html';
                            });
                    });
                }
                document.getElementById('btn-copy-link-view').addEventListener('click', copyShareLink);

                document.getElementById('event-selector').addEventListener('change', function (e) {
                    switchActiveEvent(e.target.value);
                });
                document.getElementById('btn-new-event').addEventListener('click', createNewEvent);
                document.getElementById('btn-duplicate-event').addEventListener('click', duplicateCurrentEvent);

                document.getElementById('btn-delete-event').addEventListener('click', function () {
                    if (eventsList.length <= 1) {
                        showToast('חייב להישאר לפחות אירוע אחד פעיל');
                        return;
                    }
                    document.getElementById('delete-event-confirm-box').classList.remove('hidden');
                });
                document.getElementById('btn-cancel-delete-event').addEventListener('click', function () {
                    document.getElementById('delete-event-confirm-box').classList.add('hidden');
                });
                document.getElementById('btn-confirm-delete-event').addEventListener('click', function () {
                    document.getElementById('delete-event-confirm-box').classList.add('hidden');
                    if (eventsList.length <= 1) return;
                    eventsList = eventsList.filter(function (ev) { return ev.id !== eventData.id; });
                    eventData = eventsList[0];
                    activeEventId = eventData.id;
                    syncAndSaveEvents();
                    populateEditFields();
                    renderGuestsTable();
                    renderInvitationView();
                    renderEventSelector();
                    showToast('האירוע נמחק');
                });

                ['input-title', 'input-description', 'input-date', 'input-time', 'input-location', 'input-map-link', 'input-age'].forEach(function (id) {
                    const el = document.getElementById(id);
                    el.addEventListener('input', handleFormChange);
                    el.addEventListener('change', handleFormChange);
                });

                document.getElementById('btn-export-csv').addEventListener('click', exportCsv);
                document.getElementById('btn-clear-guests').addEventListener('click', function () {
                    if (!eventData.guests || eventData.guests.length === 0) {
                        showToast('הרשימה כבר ריקה');
                        return;
                    }
                    document.getElementById('clear-confirm-box').classList.remove('hidden');
                });
                document.getElementById('btn-cancel-clear-guests').addEventListener('click', function () {
                    document.getElementById('clear-confirm-box').classList.add('hidden');
                });
                document.getElementById('btn-confirm-clear-guests').addEventListener('click', function () {
                    eventData.guests = [];
                    syncAndSaveEvents();
                    renderGuestsTable();
                    renderEventSelector();
                    document.getElementById('clear-confirm-box').classList.add('hidden');
                    showToast('רשימת מאשרי ההגעה נוקתה');
                });

                document.getElementById('btn-rsvp-yes').addEventListener('click', function () {
                    document.getElementById('rsvp-confirmation-card').classList.add('hidden');
                    document.getElementById('rsvp-no-form').classList.add('hidden');
                    document.getElementById('rsvp-yes-form').classList.remove('hidden');
                    document.getElementById('btn-rsvp-yes').classList.add('ring-4', 'ring-emerald-500/30');
                    document.getElementById('btn-rsvp-no').classList.remove('ring-4', 'ring-slate-400/30');
                    document.getElementById('guest-first-name').focus();
                });

                document.getElementById('btn-rsvp-no').addEventListener('click', function () {
                    document.getElementById('rsvp-confirmation-card').classList.add('hidden');
                    document.getElementById('rsvp-yes-form').classList.add('hidden');
                    document.getElementById('rsvp-no-form').classList.remove('hidden');
                    document.getElementById('btn-rsvp-no').classList.add('ring-4', 'ring-slate-400/30');
                    document.getElementById('btn-rsvp-yes').classList.remove('ring-4', 'ring-emerald-500/30');
                });

                document.getElementById('rsvp-yes-form').addEventListener('submit', function (e) {
                    e.preventDefault();
                    const firstName = document.getElementById('guest-first-name').value.trim();
                    const lastName = document.getElementById('guest-last-name').value.trim();
                    const phone = document.getElementById('guest-phone').value.trim();
                    if (!firstName || !lastName || !phone) return;

                    const submitBtn = e.target.querySelector('button[type="submit"]');
                    if (submitBtn) submitBtn.disabled = true;

                    recordGuest({
                        id: Date.now(),
                        firstName: firstName,
                        lastName: lastName,
                        phone: phone,
                        status: 'מגיע/ה'
                    }).finally(function () {
                        if (submitBtn) submitBtn.disabled = false;
                        e.target.reset();
                        e.target.classList.add('hidden');
                        showConfirmationBox(true, 'תודה ' + firstName + '! אישור ההגעה נקלט', 'מחכים לראותכם ולחגוג איתכם!');
                    });
                });

                document.getElementById('rsvp-no-form').addEventListener('submit', function (e) {
                    e.preventDefault();
                    const firstName = document.getElementById('no-first-name').value.trim() || 'אורח/ת';
                    const lastName = document.getElementById('no-last-name').value.trim() || '-';

                    const submitBtn = e.target.querySelector('button[type="submit"]');
                    if (submitBtn) submitBtn.disabled = true;

                    recordGuest({
                        id: Date.now(),
                        firstName: firstName,
                        lastName: lastName,
                        phone: '-',
                        status: 'לא מגיע/ה'
                    }).finally(function () {
                        if (submitBtn) submitBtn.disabled = false;
                        e.target.reset();
                        e.target.classList.add('hidden');
                        showConfirmationBox(false, 'תודה שעדכנת אותנו!', 'חבל שלא תוכלו להגיע, נתראה בשמחות הבאות.');
                    });
                });

                document.getElementById('btn-reset-rsvp').addEventListener('click', resetRsvpForms);
            }

            // ==================== הפעלה ראשונית ====================
            function initApp() {
                initAgeControls();
                initThemeSelector();
                bindAllEvents();

                const urlParams = new URLSearchParams(window.location.search);
                const hash = window.location.hash || '';
                const inviteMatch = hash.match(/invite=([^&]+)/);

                // Guest / published mode: ?guest=1 or #invite=... (shareable finished invite)
                const wantsGuest =
                    urlParams.get('guest') === '1' ||
                    urlParams.get('mode') === 'guest' ||
                    Boolean(inviteMatch && inviteMatch[1]);

                if (wantsGuest && inviteMatch && inviteMatch[1]) {
                    try {
                        const decoded = decodeUtf8Base64(decodeURIComponent(inviteMatch[1]));
                        const parsed = JSON.parse(decoded);
                        isGuestLockedMode = true;
                        document.title = ((parsed.t || 'הזמנה לאירוע').trim()) + ' | הזמנה';
                        eventData = createEventModel({
                            id: parsed.id || 'shared_evt',
                            title: parsed.t || 'הזמנה לאירוע',
                            description: parsed.d || '',
                            date: parsed.dt || '',
                            time: parsed.tm || '',
                            location: parsed.l || '',
                            mapLink: parsed.w || '',
                            age: parsed.a || '',
                            theme: THEMES[parsed.th] ? parsed.th : 'gold_black',
                            guests: []
                        });
                        switchMode('view');
                        return;
                    } catch (e) {
                        showToast('קישור ההזמנה פגום או לא תקין');
                    }
                } else if (wantsGuest) {
                    // guest flag without payload — still lock UI if host left a draft in localStorage
                    isGuestLockedMode = true;
                }

                try {
                    const savedRaw = localStorage.getItem(STORAGE_EVENTS_KEY);
                    const savedActive = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
                    if (savedRaw) {
                        const parsedList = JSON.parse(savedRaw);
                        if (Array.isArray(parsedList) && parsedList.length > 0) {
                            eventsList = parsedList.map(createEventModel);
                            const found = eventsList.find(function (ev) { return ev.id === savedActive; }) || eventsList[0];
                            eventData = found;
                            activeEventId = found.id;
                        }
                    }
                } catch (e) {}

                if (eventsList.length === 0) {
                    const first = createEventModel();
                    eventsList = [first];
                    eventData = first;
                    activeEventId = first.id;
                    syncAndSaveEvents();
                }

                renderEventSelector();
                populateEditFields();
                renderGuestsTable();
                renderInvitationView();
                switchMode(isGuestLockedMode ? 'view' : 'edit');
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initApp);
            } else {
                initApp();
            }
        })();
