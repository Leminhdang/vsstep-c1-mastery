/**
 * VSTEP C1 MASTERY (OU/ELO) — ỨNG DỤNG WEB HỌC TẬP & THI THỬ MÔ PHỎNG
 * =========================================================================
 * - Tải dữ liệu động từ 3 file JSON tách riêng:
 *   1. data/books.json       (Cấu trúc 3 quyển sách & bài học)
 *   2. data/questions.json   (Ngân hàng câu hỏi & đề thi thử Mock Test)
 *   3. data/audio_links.json (Link MP3/WAV & Transcript)
 * - Thi thử theo định dạng VSTEP.3-5 (4 kỹ năng hoặc từng kỹ năng), có đếm
 *   ngược, tự lưu bài, xem lại đáp án. Mốc Bậc 5 (C1) là từ 8.5/10.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "vstep_c1_ou_elo_v2";
  const LOCAL_DICT = window.LOCAL_DICTIONARY || {};

  let BOOKS = [];
  let QUESTIONS_MAP = {};
  let AUDIO_MAP = {};
  let ALL_LESSONS = [];
  let TARGET_SCORE = 8.5;

  // =========================================================================
  // 1. QUẢN LÝ TRẠNG THÁI (STATE & LOCALSTORAGE)
  // =========================================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          theme: parsed.theme || "light",
          currentLessonId: parsed.currentLessonId || null,
          answers: parsed.answers || {},
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          mock: parsed.mock || null,
          delta: parsed.delta || {},
          mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
          tourDone: parsed.tourDone === true,
          sidebarCollapsed: parsed.sidebarCollapsed === true,
          collapsedBooks: Array.isArray(parsed.collapsedBooks) ? parsed.collapsedBooks : []
        };
      }
    } catch (err) {
      console.warn("Không thể đọc localStorage:", err);
    }
    return {
      theme: "light",
      currentLessonId: null,
      answers: {},
      bookmarks: [],
      mock: null,
      delta: {},
      mockHistory: [],
      tourDone: false,
      sidebarCollapsed: false,
      collapsedBooks: []
    };
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("Không thể lưu localStorage:", err);
    }
  }

  // =========================================================================
  // 2. DOM ELEMENTS
  // =========================================================================
  const sidebarEl = document.getElementById("sidebar");
  const sidebarOverlayEl = document.getElementById("sidebarOverlay");
  const openSidebarBtn = document.getElementById("openSidebarBtn");
  const closeSidebarBtn = document.getElementById("closeSidebarBtn");
  const booksNavEl = document.getElementById("booksNav");
  const lessonContainerEl = document.getElementById("lessonContainer");
  const breadcrumbEl = document.getElementById("breadcrumb");
  const overallProgressTextEl = document.getElementById("overallProgressText");
  const overallProgressBarEl = document.getElementById("overallProgressBar");
  const averageScoreTextEl = document.getElementById("averageScoreText");
  const bookmarkCountEl = document.getElementById("bookmarkCount");
  const resetProgressBtn = document.getElementById("resetProgressBtn");
  const openMockTestBtn = document.getElementById("openMockTestBtn");
  const openDeltaBtn = document.getElementById("openDeltaBtn");

  // Theme
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeIconEl = document.getElementById("themeIcon");
  const themeLabelEl = document.getElementById("themeLabel");

  // Dictionary Popup
  const dictPopupEl = document.getElementById("dictPopup");
  const dictWordEl = document.getElementById("dictWord");
  const dictPhoneticEl = document.getElementById("dictPhonetic");
  const dictBodyEl = document.getElementById("dictBody");
  const dictSpeakBtn = document.getElementById("dictSpeakBtn");
  const dictSaveBtn = document.getElementById("dictSaveBtn");
  const dictCloseBtn = document.getElementById("dictCloseBtn");

  // Bookmarks Modal
  const openBookmarksBtn = document.getElementById("openBookmarksBtn");
  const bookmarksModalEl = document.getElementById("bookmarksModal");
  const closeBookmarksModalBtn = document.getElementById("closeBookmarksModalBtn");
  const bookmarksListEl = document.getElementById("bookmarksList");

  // Guide Modal
  const openGuideBtn = document.getElementById("openGuideBtn");
  const guideModalEl = document.getElementById("guideModal");
  const closeGuideModalBtn = document.getElementById("closeGuideModalBtn");

  let activeAudios = []; // Các audio đang có trên trang: { audio, url }
  let currentDictEntry = null;
  let mockTimerInterval = null;
  let isMockMode = false;
  let isDeltaMode = false;

  // =========================================================================
  // 3. TẢI DỮ LIỆU TỪ 3 FILE JSON
  // =========================================================================
  async function loadJsonData() {
    try {
      const [booksRes, questionsRes, audioRes, deltaRes] = await Promise.all([
        fetch("data/books.json", { cache: "no-cache" }),
        fetch("data/questions.json", { cache: "no-cache" }),
        fetch("data/audio_links.json", { cache: "no-cache" }),
        fetch("data/delta.json", { cache: "no-cache" }).catch(() => null)
      ]);

      if (!booksRes.ok || !questionsRes.ok || !audioRes.ok) {
        throw new Error("Không thể tải một hoặc nhiều file JSON trong thư mục data/");
      }

      const booksJson = await booksRes.json();
      QUESTIONS_MAP = await questionsRes.json();
      AUDIO_MAP = await audioRes.json();

      BOOKS = booksJson.books || [];
      // Thiếu phần Delta thì các quyển còn lại vẫn học bình thường
      if (deltaRes && deltaRes.ok) {
        const deltaJson = await deltaRes.json();
        Object.assign(QUESTIONS_MAP, deltaJson.questions);
        BOOKS.push(deltaJson.book);
      }
      TARGET_SCORE = (booksJson.appInfo && booksJson.appInfo.targetScore) || 8.5;

      ALL_LESSONS = BOOKS.flatMap((book) =>
        book.lessons.map((lesson) => ({
          ...lesson,
          bookId: book.id,
          bookTitle: `${book.shortTitle}: ${book.title}`,
          questions: QUESTIONS_MAP[lesson.id] || [],
          audio: lesson.audioId ? AUDIO_MAP[lesson.audioId] || null : null
        }))
      );

      if (!state.currentLessonId && ALL_LESSONS.length > 0) {
        state.currentLessonId = ALL_LESSONS[0].id;
      }

      await loadDelta();
      renderSidebar();
      renderLesson();
      if (!state.tourDone) startTour();
    } catch (err) {
      console.error(err);
      lessonContainerEl.innerHTML = `
        <div class="card">
          <p class="section-label">Lưu ý kỹ thuật khi mở file trực tiếp</p>
          <h2 style="margin:0 0 10px;">Không thể đọc file JSON qua giao thức file://</h2>
          <p style="color:var(--text-secondary);">
            Trình duyệt chặn lệnh <code>fetch()</code> đối với file JSON nội bộ khi mở trực tiếp bằng đường dẫn <code>file://</code>.
            Để nạp dữ liệu từ <code>data/books.json</code>, <code>data/questions.json</code> và <code>data/audio_links.json</code>:
          </p>
          <ul style="color:var(--text-secondary);">
            <li><strong>Cách 1 (Nhanh nhất trên Mac):</strong> Nhấp đúp vào file <code>start.command</code> trong thư mục dự án.</li>
            <li><strong>Cách 2 (Terminal):</strong> Chạy lệnh <code>python3 -m http.server 8080</code> tại thư mục dự án rồi mở <code>http://localhost:8080</code>.</li>
          </ul>
        </div>
      `;
    }
  }

  // =========================================================================
  // 4. DARK MODE / LIGHT MODE
  // =========================================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      themeIconEl.textContent = "☀️";
      themeLabelEl.textContent = "Light Mode";
    } else {
      themeIconEl.textContent = "🌙";
      themeLabelEl.textContent = "Dark Mode";
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme(state.theme);
    saveState();
  });

  // =========================================================================
  // 5. SIDEBAR & MOBILE DRAWER
  // =========================================================================
  // Màn hình nhỏ: menu là ngăn kéo tạm thời. Màn hình lớn: thu gọn và được ghi nhớ.
  const mobileQuery = window.matchMedia("(max-width: 900px)");

  function setSidebarCollapsed(collapsed) {
    state.sidebarCollapsed = collapsed;
    document.body.classList.toggle("sidebar-collapsed", collapsed);
    saveState();
  }

  function openSidebar() {
    sidebarEl.classList.add("open");
    sidebarOverlayEl.classList.add("active");
  }

  function closeSidebar() {
    sidebarEl.classList.remove("open");
    sidebarOverlayEl.classList.remove("active");
  }

  openSidebarBtn.addEventListener("click", () => {
    if (mobileQuery.matches) openSidebar();
    else setSidebarCollapsed(false);
    closeSidebarBtn.focus();
  });
  closeSidebarBtn.addEventListener("click", () => {
    if (mobileQuery.matches) closeSidebar();
    else setSidebarCollapsed(true);
    openSidebarBtn.focus();
  });
  sidebarOverlayEl.addEventListener("click", closeSidebar);

  function getLessonStats(lesson) {
    const lessonAnswers = state.answers[lesson.id] || {};
    const questions = lesson.questions || [];
    const total = questions.length;
    let answered = 0;
    let correct = 0;
    questions.forEach((q) => {
      if (lessonAnswers[q.id]) {
        answered += 1;
        if (lessonAnswers[q.id].isCorrect) correct += 1;
      }
    });
    return { total, answered, correct, isCompleted: total > 0 && answered === total };
  }

  function renderSidebar() {
    let completedLessons = 0;
    let totalScoreRatio = 0;

    booksNavEl.innerHTML = "";
    openMockTestBtn.classList.toggle("active", isMockMode && !isDeltaMode);
    openDeltaBtn.classList.toggle("active", isDeltaMode);

    BOOKS.forEach((book) => {
      const group = document.createElement("div");
      group.className = "book-group";

      const isCollapsed = state.collapsedBooks.includes(book.id);
      const header = document.createElement("button");
      header.type = "button";
      header.className = "book-group-header";
      header.setAttribute("aria-expanded", String(!isCollapsed));
      header.setAttribute("aria-controls", `lessons-${book.id}`);
      header.innerHTML = `
        <span>
          <span class="book-kicker">${book.shortTitle}</span>
          <span class="book-name">${book.title}</span>
        </span>
        <span class="book-chevron" aria-hidden="true">▾</span>
      `;
      group.appendChild(header);

      const ul = document.createElement("ul");
      ul.id = `lessons-${book.id}`;
      ul.className = "lesson-list";
      ul.classList.toggle("hidden", isCollapsed);

      header.addEventListener("click", () => {
        const collapsed = ul.classList.toggle("hidden");
        header.setAttribute("aria-expanded", String(!collapsed));
        state.collapsedBooks = state.collapsedBooks.filter((id) => id !== book.id);
        if (collapsed) state.collapsedBooks.push(book.id);
        saveState();
      });

      book.lessons.forEach((rawLesson) => {
        const lesson = ALL_LESSONS.find((l) => l.id === rawLesson.id) || rawLesson;
        const stats = getLessonStats(lesson);
        if (stats.isCompleted) {
          completedLessons += 1;
          totalScoreRatio += stats.correct / stats.total;
        }

        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `lesson-item-btn ${!isMockMode && lesson.id === state.currentLessonId ? "active" : ""}`;
        btn.innerHTML = `
          <span>${lesson.title}</span>
          ${
            stats.isCompleted
              ? `<span class="lesson-status done">✓ ${stats.correct}/${stats.total}</span>`
              : stats.answered > 0
              ? `<span class="lesson-status">${stats.answered}/${stats.total}</span>`
              : ""
          }
        `;
        btn.addEventListener("click", () => {
          selectLesson(lesson.id);
          closeSidebar();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });

      group.appendChild(ul);
      booksNavEl.appendChild(group);
    });

    const totalLessons = ALL_LESSONS.length;
    const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    overallProgressTextEl.textContent = `${completedLessons}/${totalLessons} bài`;
    overallProgressBarEl.style.width = `${pct}%`;

    if (completedLessons > 0) {
      const avgPct = Math.round((totalScoreRatio / completedLessons) * 100);
      averageScoreTextEl.textContent = `${avgPct}%`;
    } else {
      averageScoreTextEl.textContent = "--";
    }

    bookmarkCountEl.textContent = state.bookmarks.length;
  }

  // =========================================================================
  // 6. RENDER BÀI HỌC THƯỜNG
  // =========================================================================
  function cleanupMediaAndTimers() {
    activeAudios.forEach(({ audio, url }) => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (url) URL.revokeObjectURL(url);
    });
    activeAudios = [];
    lessonContainerEl.classList.remove("delta-wide");
    stopRecording();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (mockTimerInterval) {
      clearInterval(mockTimerInterval);
      mockTimerInterval = null;
    }
  }

  function selectLesson(lessonId) {
    cleanupMediaAndTimers();
    isMockMode = false;
    isDeltaMode = false;
    state.currentLessonId = lessonId;
    // Mở quyển chứa bài vừa chọn để luôn thấy bài đang học trong menu
    const selected = ALL_LESSONS.find((l) => l.id === lessonId);
    if (selected) state.collapsedBooks = state.collapsedBooks.filter((id) => id !== selected.bookId);
    saveState();
    renderSidebar();
    renderLesson();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderLesson() {
    if (ALL_LESSONS.length === 0) return;
    const lessonIndex = ALL_LESSONS.findIndex((l) => l.id === state.currentLessonId);
    const lesson = ALL_LESSONS[lessonIndex >= 0 ? lessonIndex : 0];

    breadcrumbEl.textContent = `${lesson.bookTitle}  ›  ${lesson.tag}`;
    const stats = getLessonStats(lesson);

    lessonContainerEl.innerHTML = "";

    const hero = document.createElement("section");
    hero.className = "lesson-hero";
    hero.innerHTML = `
      <div class="lesson-badges">
        <span class="badge badge-accent">${lesson.tag}</span>
        <span class="badge badge-neutral">⏱ ${lesson.duration}</span>
        ${stats.isCompleted ? `<span class="badge badge-success">✓ Hoàn thành (${stats.correct}/${stats.total})</span>` : ""}
      </div>
      <h2 class="lesson-title">${lesson.title}</h2>
    `;
    lessonContainerEl.appendChild(hero);

    if (lesson.theory) {
      const theoryCard = document.createElement("section");
      theoryCard.className = "card theory-content";
      theoryCard.innerHTML = `<p class="section-label">Kiến thức trọng tâm (OU/ELO - Bậc 5)</p>${lesson.theory}`;
      lessonContainerEl.appendChild(theoryCard);
    }

    if (lesson.passage) {
      const passageCard = document.createElement("section");
      passageCard.className = "card";
      passageCard.innerHTML = `<p class="section-label">Bài đọc học thuật (Bôi đen / click đúp từ để tra từ điển)</p>${lesson.passage}`;
      lessonContainerEl.appendChild(passageCard);
    }

    if (lesson.audio) {
      lessonContainerEl.appendChild(buildAudioPlayer(lesson.audio, true));
    }

    if (lesson.sampleBox) {
      const sampleCard = document.createElement("section");
      sampleCard.className = "card";
      sampleCard.innerHTML = `
        <p class="section-label">Tài liệu tham khảo nâng Band C1</p>
        <button type="button" class="sample-toggle-btn" id="sampleToggleBtn">📄 ${lesson.sampleBox.title}</button>
        <div class="sample-content hidden" id="sampleContent">${lesson.sampleBox.content}</div>
      `;
      sampleCard.querySelector("#sampleToggleBtn").addEventListener("click", () => {
        sampleCard.querySelector("#sampleContent").classList.toggle("hidden");
      });
      lessonContainerEl.appendChild(sampleCard);
    }

    lessonContainerEl.appendChild(buildQuizSection(lesson, stats));

    const footerNav = document.createElement("div");
    footerNav.className = "lesson-footer-nav";
    const prevLesson = lessonIndex > 0 ? ALL_LESSONS[lessonIndex - 1] : null;
    const nextLesson = lessonIndex < ALL_LESSONS.length - 1 ? ALL_LESSONS[lessonIndex + 1] : null;

    footerNav.innerHTML = `
      <button type="button" class="btn-secondary" id="prevLessonBtn" ${!prevLesson ? "disabled" : ""}>← Bài trước</button>
      <button type="button" class="btn-secondary" id="retryLessonBtn">↻ Làm lại bài này</button>
      <button type="button" class="btn-primary" id="nextLessonBtn" ${!nextLesson ? "disabled" : ""}>Bài tiếp theo →</button>
    `;

    if (prevLesson) footerNav.querySelector("#prevLessonBtn").addEventListener("click", () => selectLesson(prevLesson.id));
    if (nextLesson) footerNav.querySelector("#nextLessonBtn").addEventListener("click", () => selectLesson(nextLesson.id));
    footerNav.querySelector("#retryLessonBtn").addEventListener("click", () => {
      delete state.answers[lesson.id];
      saveState();
      renderSidebar();
      renderLesson();
    });

    lessonContainerEl.appendChild(footerNav);
  }

  // =========================================================================
  // 7. TRÌNH PHÁT AUDIO LISTENING
  // =========================================================================
  function buildAudioPlayer(audioData, allowTranscript) {
    const card = document.createElement("section");
    card.className = "card audio-player-card";
    card.innerHTML = `
      <p class="section-label">Audio Listening Player</p>
      <div class="audio-header">
        <h3 class="audio-title">🎧 ${audioData.title}</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            allowTranscript
              ? `<button type="button" class="audio-btn" id="ttsListenBtn" title="Đọc bài nghe bằng giọng tiếng Anh trình duyệt">🗣️ Giọng đọc AI</button>`
              : ""
          }
          ${
            allowTranscript
              ? `<button type="button" class="audio-btn" id="toggleTranscriptBtn">📝 Hiện Transcript</button>`
              : ""
          }
        </div>
      </div>
      <div class="audio-controls">
        <button type="button" class="audio-play-btn" id="audioPlayBtn">▶ Phát</button>
        <button type="button" class="audio-btn" id="seekBackBtn">↺ -5s</button>
        <button type="button" class="audio-btn" id="seekFwdBtn">+5s ↻</button>
        <div class="speed-group" role="group" aria-label="Tốc độ phát">
          <button type="button" class="speed-btn" data-speed="0.75">0.75x</button>
          <button type="button" class="speed-btn active" data-speed="1">1x</button>
          <button type="button" class="speed-btn" data-speed="1.25">1.25x</button>
        </div>
      </div>
      <div class="audio-scrubber">
        <input type="range" class="audio-range" id="audioRange" min="0" max="100" value="0" step="0.1" aria-label="Thanh tua audio" />
        <span class="audio-time" id="audioTime">00:00 / 00:00</span>
      </div>
      ${
        allowTranscript
          ? `<div class="transcript-box hidden" id="transcriptBox"><strong>Transcript:</strong><br />${audioData.transcript}</div>`
          : ""
      }
    `;

    const audio = new Audio();
    const entry = { audio, url: null };
    activeAudios.push(entry);
    // Tải trọn file về trước: python http.server không hỗ trợ Range nên không tua trực tiếp được
    const ready = fetch(audioData.src)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!activeAudios.includes(entry)) return;
        entry.url = URL.createObjectURL(blob);
        audio.src = entry.url;
      })
      .catch(() => {
        audio.src = audioData.src;
      });

    entry.ready = ready;

    const playBtn = card.querySelector("#audioPlayBtn");
    const seekBackBtn = card.querySelector("#seekBackBtn");
    const seekFwdBtn = card.querySelector("#seekFwdBtn");
    const speedBtns = card.querySelectorAll(".speed-btn");
    const rangeEl = card.querySelector("#audioRange");
    const timeEl = card.querySelector("#audioTime");
    const toggleTranscriptBtn = card.querySelector("#toggleTranscriptBtn");
    const transcriptBox = card.querySelector("#transcriptBox");
    const ttsListenBtn = card.querySelector("#ttsListenBtn");

    let currentRate = 1;
    let isTtsSpeaking = false;

    if (ttsListenBtn) {
      ttsListenBtn.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) return;
        if (isTtsSpeaking) {
          window.speechSynthesis.cancel();
          isTtsSpeaking = false;
          ttsListenBtn.textContent = "🗣️ Giọng đọc AI";
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          new DOMParser().parseFromString(audioData.transcript, "text/html").body.textContent
        );
        utter.lang = "en-US";
        utter.rate = currentRate;
        utter.onend = () => {
          isTtsSpeaking = false;
          ttsListenBtn.textContent = "🗣️ Giọng đọc AI";
        };
        isTtsSpeaking = true;
        ttsListenBtn.textContent = "⏹ Dừng giọng AI";
        window.speechSynthesis.speak(utter);
      });
    }

    function updateTimeDisplay() {
      const cur = audio.currentTime || 0;
      const dur = audio.duration || 0;
      timeEl.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
      if (dur > 0) rangeEl.value = (cur / dur) * 100;
    }

    audio.addEventListener("loadedmetadata", updateTimeDisplay);
    audio.addEventListener("timeupdate", updateTimeDisplay);
    audio.addEventListener("play", () => {
      activeAudios.forEach((a) => a.audio !== audio && a.audio.pause());
      audio.playbackRate = currentRate;
      playBtn.textContent = "⏸ Tạm dừng";
    });
    audio.addEventListener("pause", () => {
      playBtn.textContent = audio.ended ? "▶ Phát lại" : "▶ Tiếp tục";
    });
    audio.addEventListener("error", () => {
      timeEl.textContent = "Không tải được file nghe";
    });

    playBtn.addEventListener("click", async () => {
      await ready;
      if (audio.paused) audio.play().catch((err) => console.warn("Audio play blocked:", err));
      else audio.pause();
    });

    seekBackBtn.addEventListener("click", () => {
      audio.currentTime = Math.max(0, audio.currentTime - 5);
    });

    seekFwdBtn.addEventListener("click", () => {
      const maxTime = Number.isFinite(audio.duration) ? audio.duration : audio.currentTime + 5;
      audio.currentTime = Math.min(maxTime, audio.currentTime + 5);
    });

    speedBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        speedBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentRate = parseFloat(btn.dataset.speed);
        audio.playbackRate = currentRate;
      });
    });

    rangeEl.addEventListener("input", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (parseFloat(rangeEl.value) / 100) * audio.duration;
      }
    });

    if (toggleTranscriptBtn && transcriptBox) {
      toggleTranscriptBtn.addEventListener("click", () => {
        const isHidden = transcriptBox.classList.toggle("hidden");
        toggleTranscriptBtn.textContent = isHidden ? "📝 Hiện Transcript" : "🙈 Ẩn Transcript";
      });
    }

    return card;
  }

  // =========================================================================
  // 8. BÀI TẬP TƯƠNG TÁC & GIẢI THÍCH CHI TIẾT
  // =========================================================================
  function buildQuizSection(lesson, initialStats) {
    const section = document.createElement("section");
    section.className = "card";

    const header = document.createElement("div");
    header.className = "quiz-header";
    header.innerHTML = `
      <div>
        <p class="section-label">Bài tập thực hành tương tác</p>
        <h3 style="margin:0;font-size:1.1rem;">Kiểm tra mức độ nắm bài (${lesson.questions.length} câu)</h3>
      </div>
      <div class="quiz-score-pill" id="quizScorePill">Điểm: ${initialStats.correct}/${initialStats.total}</div>
    `;
    section.appendChild(header);

    const lessonAnswers = state.answers[lesson.id] || {};

    lesson.questions.forEach((q, idx) => {
      const qCard = document.createElement("div");
      qCard.className = "question-card";
      const saved = lessonAnswers[q.id];

      const promptEl = document.createElement("p");
      promptEl.className = "question-prompt";
      promptEl.textContent = `Câu ${idx + 1}: ${q.prompt}`;
      qCard.appendChild(promptEl);

      const feedbackEl = document.createElement("div");
      feedbackEl.className = "question-feedback";

      if (q.type === "mcq") {
        const optsDiv = document.createElement("div");
        optsDiv.className = "options-list";

        q.options.forEach((optText, optIdx) => {
          const optBtn = document.createElement("button");
          optBtn.type = "button";
          optBtn.className = "option-btn";
          optBtn.textContent = optText;

          if (saved) {
            optBtn.disabled = true;
            if (optIdx === q.answer) optBtn.classList.add("correct");
            else if (optIdx === saved.userAnswer && !saved.isCorrect) optBtn.classList.add("wrong");
          }

          optBtn.addEventListener("click", () => {
            const isCorrect = optIdx === q.answer;
            saveQuestionAnswer(lesson.id, q.id, optIdx, isCorrect);

            const allBtns = optsDiv.querySelectorAll(".option-btn");
            allBtns.forEach((b, bIdx) => {
              b.disabled = true;
              if (bIdx === q.answer) b.classList.add("correct");
              else if (bIdx === optIdx && !isCorrect) b.classList.add("wrong");
            });

            feedbackEl.textContent = isCorrect
              ? "✓ Chính xác! Tuyệt vời."
              : `✗ Chưa đúng. Đáp án đúng là ${q.options[q.answer].split(".")[0]}.`;
            feedbackEl.className = `question-feedback ${isCorrect ? "correct" : "wrong"}`;
            updateScoreUI(lesson, section);
          });

          optsDiv.appendChild(optBtn);
        });
        qCard.appendChild(optsDiv);
      } else if (q.type === "fill") {
        const fillRow = document.createElement("div");
        fillRow.className = "fill-row";

        const input = document.createElement("input");
        input.type = "text";
        input.className = "fill-input";
        input.placeholder = "Nhập từ tiếng Anh...";
        input.autocomplete = "off";

        const checkBtn = document.createElement("button");
        checkBtn.type = "button";
        checkBtn.className = "btn-primary";
        checkBtn.textContent = "Kiểm tra";

        if (saved) {
          input.value = saved.userAnswer;
          input.disabled = true;
          checkBtn.disabled = true;
          input.classList.add(saved.isCorrect ? "correct" : "wrong");
        }

        function handleFillSubmit() {
          const val = input.value.trim();
          if (!val) return;
          const isCorrect = q.acceptedAnswers.some((ans) => ans.toLowerCase() === val.toLowerCase());
          saveQuestionAnswer(lesson.id, q.id, val, isCorrect);
          input.disabled = true;
          checkBtn.disabled = true;
          input.classList.add(isCorrect ? "correct" : "wrong");

          feedbackEl.textContent = isCorrect
            ? "✓ Chính xác!"
            : `✗ Chưa đúng. Đáp án đúng: "${q.acceptedAnswers[0]}".`;
          feedbackEl.className = `question-feedback ${isCorrect ? "correct" : "wrong"}`;
          updateScoreUI(lesson, section);
        }

        checkBtn.addEventListener("click", handleFillSubmit);
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") handleFillSubmit();
        });

        fillRow.appendChild(input);
        fillRow.appendChild(checkBtn);
        qCard.appendChild(fillRow);

        if (q.hint) {
          const hintEl = document.createElement("p");
          hintEl.className = "fill-hint";
          hintEl.textContent = `Gợi ý: ${q.hint}`;
          qCard.appendChild(hintEl);
        }
      }

      if (saved) {
        feedbackEl.textContent = saved.isCorrect
          ? "✓ Chính xác!"
          : q.type === "mcq"
          ? `✗ Chưa đúng. Đáp án đúng là ${q.options[q.answer].split(".")[0]}.`
          : `✗ Chưa đúng. Đáp án đúng: "${q.acceptedAnswers[0]}".`;
        feedbackEl.className = `question-feedback ${saved.isCorrect ? "correct" : "wrong"}`;
      }
      qCard.appendChild(feedbackEl);

      const explainBtn = document.createElement("button");
      explainBtn.type = "button";
      explainBtn.className = "explain-toggle-btn";
      explainBtn.textContent = "💡 Xem đáp án & Giải thích";

      const explainBox = document.createElement("div");
      explainBox.className = "explanation-box hidden";
      const answerLabel = q.type === "mcq" ? q.options[q.answer] : q.acceptedAnswers.join(" / ");
      explainBox.innerHTML = `
        <p><strong>Đáp án đúng:</strong> ${answerLabel}</p>
        ${q.translation ? `<p><strong>Dịch nghĩa:</strong> ${q.translation}</p>` : ""}
        <p><strong>Giải thích:</strong> ${q.explanation}</p>
      `;

      explainBtn.addEventListener("click", () => {
        const isHidden = explainBox.classList.toggle("hidden");
        explainBtn.textContent = isHidden ? "💡 Xem đáp án & Giải thích" : "Ẩn giải thích";
      });

      qCard.appendChild(explainBtn);
      qCard.appendChild(explainBox);
      section.appendChild(qCard);
    });

    return section;
  }

  function saveQuestionAnswer(lessonId, questionId, userAnswer, isCorrect) {
    if (!state.answers[lessonId]) state.answers[lessonId] = {};
    state.answers[lessonId][questionId] = { userAnswer, isCorrect };
    saveState();
  }

  function updateScoreUI(lesson, sectionEl) {
    const stats = getLessonStats(lesson);
    const pill = sectionEl.querySelector("#quizScorePill");
    if (pill) pill.textContent = `Điểm: ${stats.correct}/${stats.total}`;
    renderSidebar();
  }

  // =========================================================================
  // 9. THI THỬ THEO ĐỊNH DẠNG VSTEP.3-5
  // =========================================================================
  const SKILLS = ["listening", "reading", "writing", "speaking"];
  const SKILL_NAMES = { listening: "Nghe", reading: "Đọc", writing: "Viết", speaking: "Nói" };
  const recordings = {}; // Bản ghi âm phần Nói, chỉ giữ trong phiên đang mở
  let activeRecorder = null;

  const RUBRICS = {
    writing: [
      "Hoàn thành yêu cầu: đủ mọi ý của đề, đủ số từ, lập trường rõ",
      "Tổ chức bài: chia đoạn hợp lý, liên kết tự nhiên",
      "Từ vựng: đa dạng, đúng collocation, ít lặp",
      "Ngữ pháp: cấu trúc đa dạng, lỗi hiếm và không gây hiểu nhầm"
    ],
    speaking: [
      "Trả lời đúng và phát triển ý, có lý do và ví dụ",
      "Trôi chảy, ít ngập ngừng, có từ nối",
      "Từ vựng và ngữ pháp linh hoạt, chính xác",
      "Phát âm rõ, trọng âm và ngữ điệu tự nhiên"
    ]
  };

  function getTests() {
    return QUESTIONS_MAP.mockTests || [];
  }

  function getTest(id) {
    return getTests().find((t) => t.id === id);
  }

  function roundVstepScore(raw) {
    return Math.round(raw * 2) / 2;
  }

  function sectionQuestions(section) {
    return section.parts.flatMap((p) => p.questions);
  }

  function isAnswerCorrect(q, ans) {
    if (q.type === "mcq") return ans === q.answer;
    return (
      typeof ans === "string" &&
      q.acceptedAnswers.some((a) => a.toLowerCase() === ans.trim().toLowerCase())
    );
  }

  function hasAnswer(ans) {
    return ans !== undefined && ans !== "";
  }

  function enterMockView(crumb, delta = false) {
    cleanupMediaAndTimers();
    isMockMode = true;
    isDeltaMode = delta;
    renderSidebar();
    closeSidebar();
    breadcrumbEl.textContent = crumb;
    lessonContainerEl.innerHTML = "";
    window.scrollTo({ top: 0 });
  }

  function addCard(html) {
    const card = document.createElement("section");
    card.className = "card";
    card.innerHTML = html;
    lessonContainerEl.appendChild(card);
    return card;
  }

  // ----- Trang chọn đề -----
  function openMockMenu() {
    enterMockView("Thi thử VSTEP.3-5  ›  Chọn đề");

    const session = state.mock;
    const sessionTest = session && getTest(session.testId);
    if (sessionTest) {
      const stage = session.stages[session.idx];
      const card = addCard(`
        <p class="section-label">Bài thi đang làm dở</p>
        <h3 class="mock-card-title">${sessionTest.title}</h3>
        <p class="mock-note">${stage ? `Đang ở phần ${SKILL_NAMES[stage]}, còn ${formatTime(session.remaining)}. Đồng hồ dừng khi bạn rời bài.` : "Đã nộp, đang chờ xem kết quả."}</p>
        <button type="button" class="btn-primary" id="resumeMockBtn">Làm tiếp</button>
      `);
      card.querySelector("#resumeMockBtn").addEventListener("click", renderMockStage);
    }

    getTests().forEach((test) => {
      const card = addCard(`
        <p class="section-label">Đề thi thử</p>
        <h3 class="mock-card-title">${test.title}</h3>
        <p class="mock-note">${test.subtitle}</p>
        <div class="mock-actions">
          <button type="button" class="btn-primary" data-stages="all">Thi cả 4 kỹ năng</button>
          ${SKILLS.map((s) => `<button type="button" class="btn-secondary" data-stages="${s}">Chỉ ${SKILL_NAMES[s]}</button>`).join("")}
        </div>
      `);
      card.querySelectorAll("[data-stages]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.mock && !confirm("Bắt đầu bài mới sẽ xóa bài thi đang làm dở. Tiếp tục?")) return;
          startMockTest(test.id, btn.dataset.stages === "all" ? SKILLS : [btn.dataset.stages]);
        });
      });
    });

    if (state.mockHistory.length > 0) {
      const fmt = (v) => (typeof v === "number" ? v.toFixed(1) : "–");
      addCard(`
        <p class="section-label">Lịch sử thi thử</p>
        <div class="table-scroll"><table class="info-table">
          <thead><tr><th>Ngày</th><th>Đề</th>${SKILLS.map((s) => `<th>${SKILL_NAMES[s]}</th>`).join("")}<th>TB</th></tr></thead>
          <tbody>${state.mockHistory
            .map((h) => `<tr><td>${h.date}</td><td>${h.title}</td>${SKILLS.map((s) => `<td>${fmt(h.scores[s])}</td>`).join("")}<td><strong>${fmt(h.average)}</strong></td></tr>`)
            .join("")}</tbody>
        </table></div>
      `);
    }

    addCard(`
      <p class="section-label">Định dạng đề & mốc điểm</p>
      <div class="table-scroll"><table class="info-table">
        <thead><tr><th>Kỹ năng</th><th>Thời gian</th><th>Nội dung</th></tr></thead>
        <tbody>
          <tr><td>Nghe</td><td>khoảng 40 phút</td><td>3 phần, 35 câu trắc nghiệm</td></tr>
          <tr><td>Đọc</td><td>60 phút</td><td>4 bài đọc, 40 câu trắc nghiệm</td></tr>
          <tr><td>Viết</td><td>60 phút</td><td>Thư từ 120 từ (1/3 điểm) và bài luận từ 250 từ (2/3 điểm)</td></tr>
          <tr><td>Nói</td><td>12 phút</td><td>Tương tác xã hội, Thảo luận giải pháp, Phát triển chủ đề</td></tr>
        </tbody>
      </table></div>
      <p class="mock-note">Điểm trung bình 4 kỹ năng: 4,0–5,5 là Bậc 3 (B1), 6,0–8,0 là Bậc 4 (B2), <strong>8,5–10 là Bậc 5 (C1)</strong>.
        Nguồn: <a href="https://vstep.vnu.edu.vn/files/uploads/2020/12/Dinh-dang-VSTEP.3-5.pdf" target="_blank" rel="noopener">Định dạng đề thi VSTEP.3-5, ĐH Ngoại ngữ – ĐHQGHN</a>.</p>
      <p class="mock-note"><strong>Kiểm tra với trường:</strong> <a href="https://tuyensinh.elo.edu.vn/index.php/nganh-ngon-ngu-anh/" target="_blank" rel="noopener">trang tuyển sinh ngành Ngôn ngữ Anh</a> không ghi điều kiện C1 hay loại chứng chỉ được nhận. Hãy hỏi trường về quy định áp dụng cho khóa của bạn (1800 6119).</p>
      <p class="mock-note">Các đề ở đây do trang tự biên soạn để luyện tập, không phải đề thi thật.</p>
    `);
  }

  openMockTestBtn.addEventListener("click", openMockMenu);

  function startMockTest(testId, stages) {
    Object.keys(recordings).forEach((k) => {
      URL.revokeObjectURL(recordings[k]);
      delete recordings[k];
    });
    state.mock = {
      testId,
      stages: [...stages],
      idx: 0,
      remaining: getTest(testId)[stages[0]].durationSeconds,
      answers: {},
      texts: {},
      self: {},
      startedAt: Date.now()
    };
    saveState();
    renderMockStage();
  }

  function startCountdown(session, timerEl, onExpire) {
    const show = () => {
      timerEl.textContent = formatTime(session.remaining);
      timerEl.classList.toggle("warning", session.remaining <= 300);
    };
    show();
    const deadline = Date.now() + session.remaining * 1000;
    mockTimerInterval = setInterval(() => {
      session.remaining = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      show();
      if (session.remaining === 0) {
        clearInterval(mockTimerInterval);
        mockTimerInterval = null;
        onExpire();
      } else if (session.remaining % 5 === 0) {
        saveState();
      }
    }, 1000);
  }

  // ----- Màn hình làm bài -----
  function renderMockStage() {
    const session = state.mock;
    const test = getTest(session.testId);
    enterMockView(`Thi thử  ›  ${test.title}`);

    const stepper = document.createElement("div");
    stepper.className = "mock-stepper";
    session.stages.forEach((s, i) => {
      const pill = document.createElement("div");
      pill.className = `mock-step-pill ${i < session.idx ? "done" : i === session.idx ? "active" : ""}`;
      pill.textContent = `${i + 1}. ${SKILL_NAMES[s]}`;
      stepper.appendChild(pill);
    });
    lessonContainerEl.appendChild(stepper);

    const stage = session.stages[session.idx];
    if (!stage) {
      renderMockSummary(session, test);
      return;
    }

    const section = test[stage];
    const isObjective = stage === "listening" || stage === "reading";
    const questions = isObjective ? sectionQuestions(section) : [];

    const bar = document.createElement("div");
    bar.className = "mock-header-bar mock-header-sticky";
    bar.innerHTML = `
      <div>
        <h2 class="mock-card-title">${SKILL_NAMES[stage]}</h2>
        <span class="mock-note" id="mockCount"></span>
      </div>
      <div class="mock-actions">
        <div class="mock-timer" id="mockTimer"></div>
        <button type="button" class="btn-primary" id="submitStageBtn">${session.idx === session.stages.length - 1 ? "Nộp bài" : "Nộp & sang phần sau"}</button>
      </div>
    `;
    lessonContainerEl.appendChild(bar);

    const countAnswered = () => questions.filter((q) => hasAnswer(session.answers[q.id])).length;
    const updateCount = () => {
      if (isObjective) bar.querySelector("#mockCount").textContent = `Đã trả lời ${countAnswered()}/${questions.length} câu`;
    };
    updateCount();

    function advanceStage() {
      session.idx += 1;
      const next = session.stages[session.idx];
      session.remaining = next ? test[next].durationSeconds : 0;
      saveState();
      renderMockStage();
    }

    bar.querySelector("#submitStageBtn").addEventListener("click", () => {
      const missing = questions.length - countAnswered();
      const warning = missing > 0 ? `Bạn còn ${missing} câu chưa trả lời. ` : "";
      if (confirm(`${warning}Nộp phần ${SKILL_NAMES[stage]}? Bạn sẽ không quay lại sửa được.`)) advanceStage();
    });

    if (isObjective) {
      let number = 1;
      section.parts.forEach((part) => {
        const partCard = addCard(`<p class="section-label">${part.title}</p>${part.passage || ""}`);
        if (part.audioId && AUDIO_MAP[part.audioId]) {
          partCard.after(buildAudioPlayer(AUDIO_MAP[part.audioId], false));
        }
        lessonContainerEl.appendChild(buildMockQuestions(part, number, session, updateCount));
        number += part.questions.length;
      });
    } else if (stage === "writing") {
      section.tasks.forEach((task) => lessonContainerEl.appendChild(buildWritingTask(task, session)));
    } else {
      section.parts.forEach((part) => {
        const card = addCard(`<p class="section-label">${part.title}</p>${part.html}`);
        card.appendChild(buildRecorder(part.id));
      });
    }

    startCountdown(session, bar.querySelector("#mockTimer"), advanceStage);
  }

  function buildMockQuestions(part, firstNumber, session, onChange) {
    const card = document.createElement("section");
    card.className = "card";

    part.questions.forEach((q, idx) => {
      const group = (part.groups || []).find(([start]) => start === idx);
      if (group) {
        const heading = document.createElement("h4");
        heading.className = "mock-group-title";
        heading.textContent = group[1];
        card.appendChild(heading);
      }

      const qBox = document.createElement("div");
      qBox.className = "question-card";
      const prompt = document.createElement("p");
      prompt.className = "question-prompt";
      prompt.textContent = `Câu ${firstNumber + idx}: ${q.prompt}`;
      qBox.appendChild(prompt);

      if (q.type === "mcq") {
        const opts = document.createElement("div");
        opts.className = "options-list";
        q.options.forEach((text, optIdx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "option-btn";
          btn.textContent = text;
          const mark = (on) => {
            btn.classList.toggle("selected", on);
            btn.setAttribute("aria-pressed", String(on));
          };
          mark(session.answers[q.id] === optIdx);
          btn.addEventListener("click", () => {
            session.answers[q.id] = optIdx;
            saveState();
            opts.querySelectorAll(".option-btn").forEach((b) => {
              b.classList.remove("selected");
              b.setAttribute("aria-pressed", "false");
            });
            mark(true);
            onChange();
          });
          opts.appendChild(btn);
        });
        qBox.appendChild(opts);
      } else {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "fill-input";
        input.placeholder = "Nhập đáp án...";
        input.value = session.answers[q.id] || "";
        input.addEventListener("input", () => {
          session.answers[q.id] = input.value.trim();
          saveState();
          onChange();
        });
        qBox.appendChild(input);
      }
      card.appendChild(qBox);
    });
    return card;
  }

  function countWords(text) {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  function buildWritingTask(task, session) {
    const card = document.createElement("section");
    card.className = "card";
    card.innerHTML = `
      <p class="section-label">${task.title}</p>
      <p class="mock-prompt">${task.prompt}</p>
      <textarea class="essay-textarea" spellcheck="false" aria-label="${task.title}" placeholder="Viết bài tại đây..."></textarea>
      <div class="word-counter-bar"><span class="word-count"></span></div>
    `;
    const textarea = card.querySelector("textarea");
    const counter = card.querySelector(".word-count");
    const update = () => {
      const words = countWords(textarea.value);
      counter.textContent = `${words}/${task.minWords} từ${words >= task.minWords ? " ✓" : ""}`;
    };
    textarea.value = session.texts[task.id] || "";
    update();
    textarea.addEventListener("input", () => {
      session.texts[task.id] = textarea.value;
      saveState();
      update();
    });
    return card;
  }

  function stopRecording() {
    if (activeRecorder && activeRecorder.state !== "inactive") activeRecorder.stop();
    activeRecorder = null;
  }

  function buildRecorder(partId) {
    const wrap = document.createElement("div");
    wrap.className = "recorder";
    wrap.innerHTML = `
      <button type="button" class="btn-secondary">● Ghi âm</button>
      <span class="mock-note" role="status"></span>
      <audio controls class="hidden"></audio>
    `;
    const btn = wrap.querySelector("button");
    const status = wrap.querySelector("span");
    const player = wrap.querySelector("audio");
    const showClip = () => {
      if (!recordings[partId]) return;
      player.src = recordings[partId];
      player.classList.remove("hidden");
    };
    showClip();

    let recorder = null;
    btn.addEventListener("click", async () => {
      if (recorder && recorder.state === "recording") {
        recorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        status.textContent = "Trình duyệt này không hỗ trợ ghi âm. Bạn có thể ghi bằng điện thoại.";
        return;
      }
      stopRecording();
      btn.disabled = true;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!wrap.isConnected) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const chunks = [];
        recorder = new MediaRecorder(stream);
        activeRecorder = recorder;
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (recordings[partId]) URL.revokeObjectURL(recordings[partId]);
          recordings[partId] = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          btn.textContent = "● Ghi lại";
          status.textContent = "Đã lưu tạm trong trang này, sẽ mất khi tải lại trang.";
          showClip();
          // Phần Nói vừa nộp: hiện bản ghi trên trang kết quả
          const slot = document.getElementById(`recording-${partId}`);
          if (slot) {
            slot.src = recordings[partId];
            slot.classList.remove("hidden");
          }
        };
        recorder.start();
        btn.textContent = "■ Dừng ghi";
        status.textContent = "Đang ghi âm...";
      } catch (err) {
        status.textContent = "Không mở được micro. Hãy cấp quyền micro cho trang rồi thử lại.";
      } finally {
        btn.disabled = false;
      }
    });
    return wrap;
  }

  // ----- Kết quả -----
  function computeScores(session, test) {
    const scores = {};
    session.stages.forEach((s) => {
      if (s === "listening" || s === "reading") {
        const qs = sectionQuestions(test[s]);
        const correct = qs.filter((q) => isAnswerCorrect(q, session.answers[q.id])).length;
        scores[s] = roundVstepScore((correct / qs.length) * 10);
      } else if (s === "writing") {
        const tasks = test.writing.tasks;
        if (tasks.every((t) => typeof session.self[t.id] === "number")) {
          // Bài luận (t2) có trọng số gấp đôi bài thư (t1)
          const weight = (t) => (t.id === "t2" ? 2 : 1);
          const total = tasks.reduce((sum, t) => sum + weight(t), 0);
          scores.writing = roundVstepScore(tasks.reduce((sum, t) => sum + session.self[t.id] * weight(t), 0) / total);
        } else scores.writing = null;
      } else {
        scores.speaking = typeof session.self.speaking === "number" ? session.self.speaking : null;
      }
    });
    const complete = SKILLS.every((s) => typeof scores[s] === "number");
    const average = complete ? roundVstepScore(SKILLS.reduce((sum, s) => sum + scores[s], 0) / 4) : null;
    return { scores, average };
  }

  function renderMockSummary(session, test) {
    const resultCard = addCard("");

    function updateResult() {
      const { scores, average } = computeScores(session, test);
      const pending = session.stages.filter((s) => scores[s] === null).map((s) => SKILL_NAMES[s]);
      let banner;
      if (average !== null) {
        const passed = average >= TARGET_SCORE;
        banner = `<div class="result-banner ${passed ? "pass" : "fail"}"><h2 class="mock-card-title">${passed ? "Đạt mốc Bậc 5 (C1)" : "Chưa đạt mốc Bậc 5 (C1)"}</h2>
          <p>Điểm trung bình ước tính: <strong>${average.toFixed(1)}/10</strong>, mốc C1 là ${TARGET_SCORE}</p></div>`;
      } else {
        banner = `<div class="result-banner"><h2 class="mock-card-title">Kết quả ${session.stages.length === 4 ? "tạm thời" : "luyện từng kỹ năng"}</h2>
          <p>${pending.length ? `Hãy tự chấm phần ${pending.join(" và ")} ở bên dưới để có đủ điểm.` : "Thi đủ 4 kỹ năng để có điểm trung bình."}</p></div>`;
      }
      resultCard.innerHTML = `${banner}
        <div class="result-grid">${session.stages
          .map((s) => `<div class="result-skill-card"><div>${SKILL_NAMES[s]}</div><div class="result-skill-score">${scores[s] === null ? "–" : scores[s].toFixed(1)}</div></div>`)
          .join("")}</div>
        <p class="mock-note">Nghe và Đọc quy đổi theo tỉ lệ câu đúng; Viết và Nói do bạn tự chấm. Đây chỉ là ước tính, không phải điểm VSTEP chính thức.</p>
        <button type="button" class="btn-secondary" id="backToMenuBtn">Về trang chọn đề</button>`;
      resultCard.querySelector("#backToMenuBtn").addEventListener("click", openMockMenu);

      const entry = { id: session.startedAt, date: new Date(session.startedAt).toLocaleDateString("vi-VN"), title: test.title, scores, average };
      const at = state.mockHistory.findIndex((h) => h.id === entry.id);
      if (at >= 0) state.mockHistory[at] = entry;
      else state.mockHistory.unshift(entry);
      state.mockHistory = state.mockHistory.slice(0, 20);
      saveState();
    }

    function addSelfScore(card, key, rubric) {
      const box = document.createElement("div");
      box.className = "rubric-box";
      box.innerHTML = `
        <strong>Tự chấm (0–10)</strong>
        <ul>${rubric.map((r) => `<li>${r}</li>`).join("")}</ul>
        <label>Điểm của bạn:
          <select class="fill-input self-score">
            <option value="">Chưa chấm</option>
            ${Array.from({ length: 21 }, (_, i) => `<option value="${i / 2}">${(i / 2).toFixed(1)}</option>`).join("")}
          </select>
        </label>
        <p class="mock-note">Nên nhờ giảng viên hoặc bạn học chấm giúp để bớt chủ quan.</p>
      `;
      const select = box.querySelector("select");
      if (typeof session.self[key] === "number") select.value = String(session.self[key]);
      select.addEventListener("change", () => {
        if (select.value === "") delete session.self[key];
        else session.self[key] = parseFloat(select.value);
        updateResult();
      });
      card.appendChild(box);
    }

    const sampleHtml = (sample) =>
      sample ? `<details class="mock-details"><summary>Xem bài mẫu tham khảo</summary><div class="sample-content">${sample}</div></details>` : "";

    session.stages.forEach((s) => {
      if (s === "listening" || s === "reading") {
        lessonContainerEl.appendChild(buildReview(s, test[s], session));
      } else if (s === "writing") {
        test.writing.tasks.forEach((task) => {
          const text = session.texts[task.id] || "";
          const card = addCard(`
            <p class="section-label">Viết – ${task.title}</p>
            <p class="mock-prompt">${task.prompt}</p>
            <p><strong>Bài của bạn (${countWords(text)} từ)</strong></p>
            <div class="user-essay"></div>
            ${sampleHtml(task.sample)}
          `);
          card.querySelector(".user-essay").textContent = text || "Bạn chưa viết bài này.";
          addSelfScore(card, task.id, RUBRICS.writing);
        });
      } else {
        const card = addCard(`<p class="section-label">Nói</p>`);
        test.speaking.parts.forEach((part) => {
          const div = document.createElement("div");
          div.innerHTML = `
            <h4 class="mock-group-title">${part.title}</h4>
            ${part.html}
            <audio controls class="hidden" id="recording-${part.id}"></audio>
            ${sampleHtml(part.sample)}
          `;
          if (recordings[part.id]) {
            const clip = div.querySelector("audio");
            clip.src = recordings[part.id];
            clip.classList.remove("hidden");
          }
          card.appendChild(div);
        });
        addSelfScore(card, "speaking", RUBRICS.speaking);
      }
    });

    updateResult();
  }

  function buildReview(stage, section, session) {
    const qs = sectionQuestions(section);
    const correct = qs.filter((q) => isAnswerCorrect(q, session.answers[q.id])).length;
    const card = document.createElement("section");
    card.className = "card";
    card.innerHTML = `
      <p class="section-label">Xem lại đáp án – ${SKILL_NAMES[stage]}</p>
      <h3 class="mock-card-title">Đúng ${correct}/${qs.length} câu</h3>
      <label class="mock-note"><input type="checkbox" id="onlyWrong-${stage}" /> Chỉ hiện câu sai</label>
    `;

    let number = 1;
    section.parts.forEach((part) => {
      const details = document.createElement("details");
      details.className = "mock-details";
      details.innerHTML = `<summary>${part.title}</summary>`;
      const audio = part.audioId && AUDIO_MAP[part.audioId];
      if (audio) details.appendChild(buildAudioPlayer(audio, true));
      if (part.passage) details.insertAdjacentHTML("beforeend", part.passage);

      part.questions.forEach((q) => {
        const ans = session.answers[q.id];
        const ok = isAnswerCorrect(q, ans);
        const box = document.createElement("div");
        box.className = `question-card review-item ${ok ? "is-correct" : "is-wrong"}`;
        const line = (label, value, cls) => {
          const p = document.createElement("p");
          p.className = cls;
          p.textContent = label + value;
          box.appendChild(p);
        };
        line(`Câu ${number}: `, q.prompt, "question-prompt");
        const mine = !hasAnswer(ans) ? "(bỏ trống)" : q.type === "mcq" ? q.options[ans] : ans;
        line(ok ? "✓ Bạn chọn: " : "✗ Bạn chọn: ", mine, `question-feedback ${ok ? "correct" : "wrong"}`);
        if (!ok) line("Đáp án: ", q.type === "mcq" ? q.options[q.answer] : q.acceptedAnswers[0], "question-feedback correct");
        if (q.explanation) box.insertAdjacentHTML("beforeend", `<div class="explanation-box"><p>${q.explanation}</p></div>`);
        details.appendChild(box);
        number += 1;
      });
      card.appendChild(details);
    });

    card.querySelector("input").addEventListener("change", (e) => {
      card.classList.toggle("only-wrong", e.target.checked);
      if (e.target.checked) card.querySelectorAll("details").forEach((d) => (d.open = true));
    });
    return card;
  }

  // =========================================================================
  // 9B. SÁCH DELTA'S KEY TO THE TOEFL TEST
  // Trang sách, đáp án và file nghe nằm trong local/delta/ (không đưa lên git)
  // =========================================================================
  const DELTA_DIR = "local/delta/";
  const SECTION_ICONS = { listening: "🎧", structure: "🧩", reading: "📖", writing: "✍️" };
  const SECTION_NAMES = { listening: "Nghe", structure: "Ngữ pháp", reading: "Đọc", writing: "Viết" };
  let DELTA = null;
  let deltaSets = []; // Mọi bộ câu hỏi, xếp từ dễ đến khó

  async function loadDelta() {
    try {
      const res = await fetch(`${DELTA_DIR}book.json`, { cache: "no-cache" });
      if (!res.ok) return;
      DELTA = await res.json();
      const viRes = await fetch(`${DELTA_DIR}vi.json`, { cache: "no-cache" });
      const vi = viRes.ok ? await viRes.json() : {};
      [DELTA.units, DELTA.tests].flat().flatMap((g) => g.sets).concat(DELTA.quizzes, DELTA.reviews).forEach((s) =>
        s.questions.forEach((q, i) => (q.vi = (vi[s.id] || {})[i + 1]))
      );
      deltaSets = [
        ...DELTA.tests.slice(0, 1).flatMap((t) => t.sets.map((s) => ({ ...s, title: `${t.title} – ${s.title}` }))),
        ...DELTA.units.flatMap((u) => u.sets.map((s) => ({ ...s, sub: `${u.code} ${u.title}` }))),
        ...DELTA.quizzes,
        ...DELTA.reviews,
        ...DELTA.tests.slice(1).flatMap((t) => t.sets.map((s) => ({ ...s, title: `${t.title} – ${s.title}` }))),
        DELTA.writing
      ];
    } catch (err) {
      console.warn("Không có dữ liệu sách Delta:", err);
    }
  }

  function deltaRecord(id) {
    if (!state.delta[id]) state.delta[id] = { answers: {}, done: false };
    return state.delta[id];
  }

  // So đáp án không phụ thuộc dấu phân cách; câu chọn nhiều đáp án không cần đúng thứ tự
  function isDeltaCorrect(q, ans) {
    const letters = (v) => String(v || "").toUpperCase().replace(/[^A-F]/g, "");
    const normal = (v) => (q.a.includes(",") ? [...letters(v)].sort().join("") : letters(v));
    return normal(ans) === normal(q.a);
  }

  // Câu chọn nhiều hoặc xếp thứ tự chỉ tính là đã làm khi đủ số chữ cái
  function isDeltaAnswered(q, ans) {
    const count = (v) => String(v || "").toUpperCase().replace(/[^A-F]/g, "").length;
    return count(ans) >= count(q.a);
  }

  function deltaScore(set) {
    const rec = state.delta[set.id];
    const qs = set.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => !q.missing);
    return {
      total: qs.length,
      answered: rec ? qs.filter(({ q, n }) => isDeltaAnswered(q, rec.answers[n])).length : 0,
      correct: rec ? qs.filter(({ q, n }) => isDeltaCorrect(q, rec.answers[n])).length : 0,
      done: Boolean(rec && rec.done)
    };
  }

  function deltaSetButton(set, label) {
    const s = deltaScore(set);
    const status = s.done ? (s.total ? ` ✓ ${s.correct}/${s.total}` : " ✓") : s.answered ? ` ${s.answered}/${s.total}…` : "";
    return `<button type="button" class="btn-secondary delta-set-btn ${s.done ? "done" : ""}" data-set="${set.id}">${label || set.title}<small>${status}</small></button>`;
  }

  function enterDeltaView(crumb, wide) {
    enterMockView(crumb, true);
    lessonContainerEl.classList.toggle("delta-wide", wide);
  }

  function bindDeltaLinks(root) {
    root.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => openDeltaSet(b.dataset.set)));
    root.querySelectorAll("[data-unit]").forEach((b) => b.addEventListener("click", () => openDeltaTheory(b.dataset.unit)));
  }

  function openDeltaMenu() {
    enterDeltaView("Sách Delta's TOEFL  ›  Từ dễ đến nâng cao", false);
    if (!DELTA) {
      addCard(`
        <p class="section-label">Chưa có dữ liệu sách</p>
        <h3 class="mock-card-title">Không tìm thấy thư mục local/delta</h3>
        <p class="mock-note">Trang sách, đáp án và file nghe chỉ nằm trên máy đã tạo chúng. Nếu bạn vừa chuyển sang máy khác, hãy chép thư mục <code>local</code> sang. Mười bài tóm tắt của quyển Delta trong menu vẫn học được bình thường.</p>
      `);
      return;
    }

    const done = deltaSets.filter((s) => deltaScore(s).done).length;
    const next = deltaSets.find((s) => !deltaScore(s).done);
    addCard(`
      <p class="section-label">Delta's Key to the TOEFL Test – Nancy Gallagher</p>
      <h3 class="mock-card-title">Học theo sách, từ dễ đến nâng cao</h3>
      <p class="mock-note">Đề và bài tập là nguyên trang sách. Chọn đáp án trên phiếu bên cạnh là biết ngay đúng sai, kèm giải thích tiếng Việt. Đã xong <strong>${done}/${deltaSets.length}</strong> bộ.</p>
      ${next ? `<div class="mock-actions">${`<button type="button" class="btn-primary" data-set="${next.id}">${done ? "Học tiếp" : "Bắt đầu"}: ${next.title}</button>`}</div>` : ""}
    `);

    addCard(`
      <p class="section-label">Bước 0 · Kiểm tra đầu vào</p>
      <h3 class="mock-card-title">Quick Diagnostic Test</h3>
      <p class="mock-note">50 câu, khoảng 50 phút. Làm trước để biết nên ôn kỹ phần nào.</p>
      <div class="mock-actions">${DELTA.tests[0].sets.map((s) => deltaSetButton(s)).join("")}</div>
    `);

    addCard(`
      <p class="section-label">Mức 1 · Cơ bản</p>
      <h3 class="mock-card-title">Lý thuyết và bài tập từng kỹ năng</h3>
      ${Object.keys(SECTION_NAMES)
        .map((sec) => {
          const units = DELTA.units.filter((u) => u.section === sec);
          const sets = units.flatMap((u) => u.sets);
          const count = sets.length ? ` · ${sets.filter((s) => deltaScore(s).done).length}/${sets.length} bài tập` : "";
          return `<details class="mock-details"><summary>${SECTION_ICONS[sec]} ${SECTION_NAMES[sec]} (${units.length} mục${count})</summary>
            ${units
              .map(
                (u) => `<div class="delta-unit"><div><strong>${u.code}</strong> ${u.title}</div>
                  <div class="mock-actions"><button type="button" class="btn-secondary delta-set-btn" data-unit="${u.code}">Lý thuyết</button>${u.sets
                    .map((s) => deltaSetButton(s, `Bài ${s.title.split(".").pop()}`))
                    .join("")}</div></div>`
              )
              .join("")}
          </details>`;
        })
        .join("")}
    `);

    addCard(`
      <p class="section-label">Mức 2 · Trung bình</p>
      <h3 class="mock-card-title">Quiz từng nhóm kỹ năng</h3>
      ${["listening", "structure", "reading"]
        .map(
          (sec) => `<h4 class="mock-group-title">${SECTION_ICONS[sec]} ${SECTION_NAMES[sec]}</h4>
          <div class="mock-actions">${DELTA.quizzes.filter((q) => q.section === sec).map((q) => deltaSetButton(q, `${q.title} <span class="delta-dim">${q.sub.replace("Kỹ năng ", "")}</span>`)).join("")}</div>`
        )
        .join("")}
      <p class="mock-note">Không có Quiz 1 phần Đọc vì bản scan thiếu trang 353–362.</p>
    `);

    addCard(`
      <p class="section-label">Mức 3 · Khá</p>
      <h3 class="mock-card-title">Review Test tổng ôn từng phần</h3>
      <div class="mock-actions">${DELTA.reviews.map((s) => deltaSetButton(s, `${SECTION_ICONS[s.section]} ${SECTION_NAMES[s.section]}`)).join("")}</div>
    `);

    addCard(`
      <p class="section-label">Mức 4 · Nâng cao</p>
      <h3 class="mock-card-title">4 đề thi đầy đủ</h3>
      ${DELTA.tests.slice(1).map((t) => `<h4 class="mock-group-title">${t.title}</h4><div class="mock-actions">${t.sets.map((s) => deltaSetButton(s, `${SECTION_ICONS[s.section]} ${SECTION_NAMES[s.section]}`)).join("")}</div>`).join("")}
      <h4 class="mock-group-title">Luyện viết thêm</h4>
      <div class="mock-actions">${deltaSetButton(DELTA.writing)}</div>
      <p class="mock-note">Đây là đề TOEFL bản cũ (giấy và máy tính), không phải đề VSTEP. Muốn thi đúng định dạng C1, hãy dùng mục <strong>Thi thử VSTEP.3-5</strong>.</p>
    `);
    bindDeltaLinks(lessonContainerEl);
  }

  // ----- Trang sách: ảnh kèm lớp chữ trong suốt để tra từ -----
  function buildBookPages(range) {
    const wrap = document.createElement("div");
    wrap.className = "delta-pages";
    const more = (label, step) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-secondary delta-more";
      btn.textContent = label;
      let page = step < 0 ? range[0] : range[1];
      btn.addEventListener("click", () => {
        page += step;
        if (step < 0) btn.after(makePage(page));
        else btn.before(makePage(page));
        btn.hidden = page + step < 9 || page + step > 631;
      });
      return btn;
    };

    const observer = new IntersectionObserver(
      (entries) =>
        entries.filter((e) => e.isIntersecting).forEach(async ({ target }) => {
          observer.unobserve(target);
          try {
            const { w, r } = await (await fetch(`${DELTA_DIR}pages/${target.dataset.page}.json`)).json();
            const layer = document.createElement("div");
            layer.className = "delta-words";
            layer.setAttribute("aria-hidden", "true");
            w.forEach(([x, y, width, height, text]) => {
              const span = document.createElement("span");
              span.textContent = text;
              span.style.cssText = `left:${x}%;top:${y}%;width:${width}%;height:${height}%;font-size:${(height * r * 0.8).toFixed(2)}cqw`;
              layer.appendChild(span);
            });
            target.appendChild(layer);
          } catch (err) {
            console.warn("Không tải được lớp chữ của trang sách:", err);
          }
        }),
      { rootMargin: "400px" }
    );

    function makePage(n) {
      const page = document.createElement("figure");
      page.className = "delta-page";
      page.dataset.page = n;
      const img = document.createElement("img");
      img.loading = "lazy";
      img.width = 1500;
      img.height = 1933;
      img.alt = "Trang sách Delta's Key to the TOEFL Test";
      img.src = `${DELTA_DIR}pages/${n}.webp`;
      page.appendChild(img);
      observer.observe(page);
      return page;
    }

    wrap.appendChild(more("↑ Xem trang trước", -1));
    for (let n = range[0]; n <= range[1]; n += 1) wrap.appendChild(makePage(n));
    wrap.appendChild(more("↓ Xem trang sau", 1));
    return wrap;
  }

  function deltaHeader(title, sub) {
    const bar = document.createElement("div");
    bar.className = "mock-header-bar mock-header-sticky delta-header";
    bar.innerHTML = `
      <div><h2 class="mock-card-title">${title}</h2><span class="mock-note">${sub}</span></div>
      <div class="mock-actions"><button type="button" class="btn-secondary" id="deltaBackBtn">← Danh sách</button></div>
    `;
    bar.querySelector("#deltaBackBtn").addEventListener("click", openDeltaMenu);
    lessonContainerEl.appendChild(bar);
    return bar.querySelector(".mock-actions");
  }

  function openDeltaTheory(code) {
    const unit = DELTA && DELTA.units.find((u) => u.code === code);
    if (!unit) {
      openDeltaMenu();
      return;
    }
    enterDeltaView(`Sách Delta's TOEFL  ›  ${SECTION_NAMES[unit.section]}  ›  ${unit.code}`, true);
    const actions = deltaHeader(`${unit.code} ${unit.title}`, "Lý thuyết trong sách. Click đúp vào từ để tra nghĩa.");
    actions.insertAdjacentHTML("beforeend", unit.sets.map((s) => deltaSetButton(s, `Bài ${s.title.split(".").pop()}`)).join(""));
    bindDeltaLinks(actions);
    lessonContainerEl.appendChild(buildBookPages(unit.theory));
  }

  function openDeltaSet(id, exam = false) {
    const set = deltaSets.find((s) => s.id === id);
    if (!set) return;
    const rec = deltaRecord(id);
    enterDeltaView(`Sách Delta's TOEFL  ›  ${SECTION_NAMES[set.section]}  ›  ${set.title}`, true);
    const info = [set.sub, set.page && `trang ${set.page}`, set.questions.length && `${deltaScore(set).total} câu`].filter(Boolean).join(" · ");
    const actions = deltaHeader(set.title, info);

    const layout = document.createElement("div");
    layout.className = "delta-layout";
    const main = document.createElement("div");
    const sheet = document.createElement("aside");
    sheet.className = "card delta-sheet";
    sheet.setAttribute("aria-label", "Phiếu trả lời");
    layout.append(main, sheet);
    lessonContainerEl.appendChild(layout);

    let player = null;
    if (set.audio) {
      main.appendChild(
        buildAudioPlayer({ title: set.title, src: DELTA_DIR + set.audio, transcript: set.transcript }, !exam)
      );
      player = activeAudios[activeAudios.length - 1];
    }
    if (set.note) main.insertAdjacentHTML("beforeend", `<p class="card mock-note">${set.note}</p>`);
    main.appendChild(buildBookPages(set.pages));

    const finish = () => {
      rec.done = true;
      saveState();
      openDeltaSet(id);
    };

    if (exam) {
      const timer = document.createElement("div");
      timer.className = "mock-timer";
      actions.appendChild(timer);
      startCountdown({ remaining: set.minutes * 60 }, timer, finish);
    } else if (set.minutes && !rec.done) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-secondary";
      btn.textContent = `⏱ Thi tính giờ ${set.minutes} phút`;
      btn.addEventListener("click", () => {
        if (!set.essay) {
          if (deltaScore(set).answered && !confirm("Bắt đầu thi sẽ xóa các câu đã làm của bộ này. Tiếp tục?")) return;
          delete state.delta[id];
          saveState();
        }
        openDeltaSet(id, true);
      });
      actions.appendChild(btn);
    }

    if (set.essay) buildEssaySheet(set, rec, sheet, finish);
    else if (set.self) buildSelfSheet(set, rec, sheet, finish);
    else buildAnswerSheet(set, rec, sheet, player, exam, finish);

    const index = deltaSets.indexOf(set);
    const next = deltaSets[index + 1];
    if (rec.done || (!exam && !set.essay && !set.self)) {
      const foot = document.createElement("div");
      foot.className = "mock-actions";
      foot.innerHTML = `<button type="button" class="btn-secondary">↻ Làm lại</button>${next ? `<button type="button" class="btn-primary" data-set="${next.id}">Tiếp: ${next.title} →</button>` : ""}`;
      foot.firstElementChild.addEventListener("click", () => {
        if (!rec.done && Object.keys(rec.answers).length && !confirm("Xóa các câu đã làm của bộ này?")) return;
        if (set.essay) rec.done = false;
        else delete state.delta[id];
        saveState();
        openDeltaSet(id);
      });
      bindDeltaLinks(foot);
      sheet.appendChild(foot);
    }
  }

  // Luyện tập: chấm và giải thích ngay từng câu. Thi (exam): chỉ chấm khi nộp bài hoặc hết giờ.
  function buildAnswerSheet(set, rec, sheet, player, exam, finish) {
    sheet.innerHTML = `
      <p class="section-label">Phiếu trả lời</p>
      <div class="delta-sheet-head"><strong id="deltaCount"></strong><label class="mock-note" id="deltaWrongFilter" hidden><input type="checkbox" /> Chỉ câu sai</label></div>
      <p class="mock-note" id="deltaHinted"></p>
      <div class="delta-rows"></div>
    `;
    const rows = sheet.querySelector(".delta-rows");
    const filter = sheet.querySelector("#deltaWrongFilter");
    filter.addEventListener("change", (e) => rows.classList.toggle("only-wrong", e.target.checked));

    const refresh = () => {
      const s = deltaScore(set);
      const hinted = Object.keys(rec.hints || {}).length;
      const count = sheet.querySelector("#deltaCount");
      if (exam) count.textContent = `Đã trả lời ${s.answered}/${s.total}`;
      else if (rec.done) count.textContent = `Đúng ${s.correct}/${s.total} (${Math.round((s.correct / s.total) * 100)}%)`;
      else count.textContent = `Đúng ${s.correct} · Đã làm ${s.answered}/${s.total}`;
      sheet.querySelector("#deltaHinted").textContent = exam
        ? "Đang tính giờ: kết quả hiện sau khi nộp bài."
        : hinted
        ? `💡 Đã xem gợi ý ${hinted} câu`
        : rec.done
        ? ""
        : "Chọn đáp án để xem kết quả và giải thích ngay.";
      filter.hidden = !rec.done;
    };

    const save = (n, value) => {
      rec.answers[n] = value;
      const s = deltaScore(set);
      if (!exam && s.answered === s.total) rec.done = true;
      saveState();
      refresh();
    };

    set.questions.forEach((q, i) => {
      if (q.missing) return;
      const row = document.createElement("div");
      rows.appendChild(row);
      drawRow(row, q, i + 1, false);
    });

    function drawRow(row, q, n, showKey) {
      const multi = q.a.includes(",");
      const answer = rec.answers[n] || "";
      const answered = isDeltaAnswered(q, answer);
      const locked = rec.done || (!exam && answered);
      const ok = isDeltaCorrect(q, answer);
      row.className = `delta-row ${locked ? (ok ? "is-correct" : "is-wrong") : ""}`;
      row.innerHTML = "";
      const line = document.createElement("div");
      line.className = "delta-row-line";
      line.innerHTML = `<span class="delta-num">${n}</span>`;
      row.appendChild(line);

      // Chấm xong thì vẽ lại câu này: khóa lựa chọn, tô màu và mở giải thích
      const grade = (value) => {
        save(n, value);
        drawRow(row, q, n, true);
        const hint = row.querySelector(".delta-hint");
        if (hint) hint.focus({ preventScroll: true });
      };

      if (q.a.includes("-")) {
        const input = document.createElement("input");
        input.type = "text";
        input.className = "fill-input";
        input.placeholder = `Thứ tự, ví dụ ${[..."ABCDEF"].slice(0, q.a.split("-").length).join("-")}`;
        input.setAttribute("aria-label", `Câu ${n}: nhập thứ tự`);
        input.value = answer;
        input.disabled = locked;
        line.appendChild(input);
        if (exam) input.addEventListener("input", () => save(n, input.value.trim()));
        else if (!locked) {
          const check = document.createElement("button");
          check.type = "button";
          check.className = "btn-secondary delta-set-btn";
          check.textContent = "Kiểm tra";
          const submit = () => isDeltaAnswered(q, input.value) && grade(input.value.trim());
          check.addEventListener("click", submit);
          input.addEventListener("keydown", (e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // tránh Enter bấm luôn vào nút 💡 vừa được focus
            submit();
          });
          line.appendChild(check);
        }
      } else {
        const letters = document.createElement("div");
        letters.className = "delta-letters";
        letters.setAttribute("role", "group");
        letters.setAttribute("aria-label", `Câu ${n}${multi ? ", chọn 2 đáp án" : ""}`);
        const paint = () =>
          [...letters.children].forEach((btn) => {
            const on = (rec.answers[n] || "").includes(btn.textContent);
            btn.classList.toggle("selected", on);
            btn.setAttribute("aria-pressed", String(on));
          });
        [..."ABCD"].forEach((letter) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = letter;
          btn.disabled = locked;
          if (locked && q.a.includes(letter)) btn.classList.add("correct");
          else if (locked && answer.includes(letter)) btn.classList.add("wrong");
          btn.addEventListener("click", () => {
            const cur = rec.answers[n] || "";
            let value = letter;
            if (multi) {
              if (cur.includes(letter)) value = cur.replace(letter, "");
              else if (cur.length < q.a.split(",").length) value = cur + letter;
              else return;
            }
            if (!exam && isDeltaAnswered(q, value)) {
              grade(value);
              return;
            }
            save(n, value);
            paint();
          });
          letters.appendChild(btn);
        });
        paint();
        line.appendChild(letters);
        if (multi) line.insertAdjacentHTML("beforeend", `<small class="delta-dim">chọn 2</small>`);
      }

      if (player && set.marks && set.marks[n] !== undefined) {
        const listen = document.createElement("button");
        listen.type = "button";
        listen.className = "icon-btn-sm";
        listen.textContent = "🔊";
        listen.title = `Nghe từ câu ${n}`;
        listen.setAttribute("aria-label", listen.title);
        listen.addEventListener("click", async () => {
          await player.ready;
          player.audio.currentTime = set.marks[n];
          player.audio.play().catch((err) => console.warn("Audio play blocked:", err));
        });
        line.appendChild(listen);
      }
      if (exam) return;

      if (locked) {
        const feedback = document.createElement("p");
        feedback.className = `question-feedback ${ok ? "correct" : "wrong"}`;
        feedback.textContent = ok ? "✓ Chính xác!" : `✗ ${answered ? "Chưa đúng" : "Bỏ trống"}. Đáp án đúng là ${q.a}.`;
        if (rec.hints && rec.hints[n]) feedback.insertAdjacentHTML("beforeend", ` <span class="delta-dim">(đã xem gợi ý)</span>`);
        row.appendChild(feedback);
      }

      const key = document.createElement("div");
      key.className = "delta-key";
      key.hidden = !(showKey || rec.done);
      if (!locked) key.insertAdjacentHTML("beforeend", `<p><strong>Đáp án đúng:</strong> ${q.a}</p>`);
      const explain = document.createElement("p");
      if (q.vi) explain.innerHTML = `<strong>Giải thích:</strong> ${q.vi}`;
      else if (q.e) explain.append(`Giải thích của sách: ${q.e}`);
      key.appendChild(explain);
      if (q.vi && q.e.length > 8) {
        const original = document.createElement("details");
        original.innerHTML = "<summary>Nguyên văn trong sách</summary>";
        original.append(q.e);
        key.appendChild(original);
      }
      row.appendChild(key);

      const hint = document.createElement("button");
      hint.type = "button";
      hint.className = "icon-btn-sm delta-hint";
      hint.textContent = "💡";
      hint.title = locked ? `Ẩn hoặc hiện giải thích câu ${n}` : `Xem đáp án và giải thích câu ${n}`;
      hint.setAttribute("aria-label", hint.title);
      hint.setAttribute("aria-expanded", String(!key.hidden));
      hint.addEventListener("click", () => {
        key.hidden = !key.hidden;
        hint.setAttribute("aria-expanded", String(!key.hidden));
        if (locked) return;
        rec.hints = { ...rec.hints, [n]: true };
        saveState();
        refresh();
      });
      line.appendChild(hint);
    }

    refresh();
    if (!exam) return;
    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "btn-primary delta-submit";
    submit.textContent = "Nộp bài";
    submit.addEventListener("click", () => {
      const s = deltaScore(set);
      const left = s.total - s.answered;
      if (left > 0 && !confirm(`Bạn còn ${left} câu chưa trả lời. Vẫn nộp bài?`)) return;
      finish();
    });
    sheet.appendChild(submit);
  }

  // Bài trả lời tự do: tự so với đáp án của sách
  function buildSelfSheet(set, rec, sheet, finish) {
    sheet.innerHTML = `<p class="section-label">Tự trả lời rồi đối chiếu</p>`;
    if (rec.done) {
      const ol = document.createElement("ol");
      ol.className = "delta-self";
      set.self.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        ol.appendChild(li);
      });
      sheet.appendChild(ol);
      return;
    }
    sheet.insertAdjacentHTML("beforeend", `<p class="mock-note">Bài này không có lựa chọn A–D. Hãy tự trả lời ${set.self.length} câu ra giấy trước.</p><button type="button" class="btn-primary delta-submit">Xem đáp án</button>`);
    sheet.querySelector("button").addEventListener("click", finish);
  }

  function buildEssaySheet(set, rec, sheet, finish) {
    sheet.innerHTML = `
      <p class="section-label">Bài viết của bạn</p>
      <textarea class="essay-textarea" spellcheck="false" aria-label="Bài viết" placeholder="Viết bài tại đây..."></textarea>
      <p class="mock-note" id="deltaWords"></p>
      ${rec.done ? `<div class="rubric-box"><strong>Tự chấm theo thang 1–6 của sách (trang 509)</strong><ul><li>Trả lời đúng và đủ yêu cầu đề</li><li>Tổ chức rõ, ý được phát triển</li><li>Chi tiết cụ thể, phục vụ luận điểm</li><li>Câu đa dạng, dùng từ chính xác</li></ul></div>` : `<button type="button" class="btn-primary delta-submit">Viết xong</button>`}
    `;
    const area = sheet.querySelector("textarea");
    const words = () => (sheet.querySelector("#deltaWords").textContent = `${countWords(area.value)} từ`);
    area.value = rec.text || "";
    words();
    area.addEventListener("input", () => {
      rec.text = area.value;
      saveState();
      words();
    });
    const btn = sheet.querySelector(".delta-submit");
    if (btn) btn.addEventListener("click", finish);
  }

  openDeltaBtn.addEventListener("click", openDeltaMenu);
  // Nút "Mở trong sách" ở các bài tóm tắt
  lessonContainerEl.addEventListener("click", (e) => {
    const link = e.target.closest("[data-delta-open]");
    if (link) openDeltaTheory(link.dataset.deltaOpen);
  });

  // =========================================================================
  // 10. POPUP DICTIONARY (TRA TỪ ĐIỂN TRỰC TIẾP)
  // =========================================================================
  function cleanWord(raw) {
    return raw.trim().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, "");
  }

  function isBookmarked(word) {
    return state.bookmarks.some((b) => b.word.toLowerCase() === word.toLowerCase());
  }

  function updateBookmarkBtnUI(word) {
    const saved = isBookmarked(word);
    dictSaveBtn.textContent = saved ? "★" : "☆";
    dictSaveBtn.title = saved ? "Bỏ lưu từ này" : "Lưu vào Flashcards";
  }

  function positionPopup(rect) {
    dictPopupEl.classList.remove("hidden");
    const popupRect = dictPopupEl.getBoundingClientRect();
    const margin = 12;

    let top = rect.bottom + 8;
    if (top + popupRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - popupRect.height - 8);
    }

    let left = rect.left;
    if (left + popupRect.width > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popupRect.width - margin);
    }
    left = Math.max(margin, left);

    dictPopupEl.style.top = `${top}px`;
    dictPopupEl.style.left = `${left}px`;
  }

  async function lookupWord(rawWord, rect) {
    const word = cleanWord(rawWord);
    if (!word || word.length < 2 || !/^[a-zA-Z-]+$/.test(word)) return;

    const lower = word.toLowerCase();
    dictWordEl.textContent = lower;
    dictPhoneticEl.textContent = "Đang tra cứu...";
    dictBodyEl.innerHTML = `<p style="margin:0;color:var(--text-muted);">Đang tải dữ liệu từ điển...</p>`;
    updateBookmarkBtnUI(lower);
    positionPopup(rect);

    const localHit = LOCAL_DICT[lower];
    if (localHit) {
      currentDictEntry = {
        word: lower,
        phonetic: localHit.phonetic,
        pos: localHit.pos,
        vi: localHit.vi,
        example: localHit.example,
        audioUrl: null
      };
      renderDictEntry(currentDictEntry);
      return;
    }

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`);
      if (!res.ok) throw new Error("Not found");
      const data = await res.json();
      const entry = data[0];
      const meaning = entry.meanings && entry.meanings[0];
      const def = meaning && meaning.definitions && meaning.definitions[0];
      const phoneticObj = (entry.phonetics || []).find((p) => p.text) || {};
      const audioObj = (entry.phonetics || []).find((p) => p.audio) || {};

      currentDictEntry = {
        word: lower,
        phonetic: entry.phonetic || phoneticObj.text || "",
        pos: meaning ? meaning.partOfSpeech : "word",
        vi: def ? def.definition : "Không có định nghĩa chi tiết.",
        example: def && def.example ? def.example : "",
        audioUrl: audioObj.audio || null
      };
      renderDictEntry(currentDictEntry);
    } catch (err) {
      currentDictEntry = {
        word: lower,
        phonetic: "",
        pos: "unknown",
        vi: "Chưa tìm thấy từ này trong từ điển offline/API. Bạn vẫn có thể lưu để ôn tập sau.",
        example: "",
        audioUrl: null
      };
      renderDictEntry(currentDictEntry);
    }
  }

  function renderDictEntry(entry) {
    dictWordEl.textContent = entry.word;
    dictPhoneticEl.textContent = entry.phonetic || "";
    dictBodyEl.innerHTML = `
      <span class="dict-pos">${entry.pos}</span>
      <p class="dict-vi">${entry.vi}</p>
      ${entry.example ? `<p class="dict-example">"${entry.example}"</p>` : ""}
    `;
  }

  lessonContainerEl.addEventListener("mouseup", (e) => {
    if (e.target.closest("button, input, textarea")) return;
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : "";
    if (text && text.split(/\s+/).length === 1 && sel.rangeCount > 0) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect.width > 0) lookupWord(text, rect);
    }
  });

  lessonContainerEl.addEventListener("dblclick", (e) => {
    if (e.target.closest("button, input, textarea")) return;
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : "";
    if (text && sel.rangeCount > 0) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (rect.width > 0) lookupWord(text, rect);
    }
  });

  dictCloseBtn.addEventListener("click", () => {
    dictPopupEl.classList.add("hidden");
  });

  document.addEventListener("mousedown", (e) => {
    if (!dictPopupEl.classList.contains("hidden") && !dictPopupEl.contains(e.target)) {
      dictPopupEl.classList.add("hidden");
    }
  });

  function speakWord(word, audioUrl) {
    if (audioUrl) {
      const a = new Audio(audioUrl);
      a.play().catch(() => speakWithSynthesis(word));
    } else {
      speakWithSynthesis(word);
    }
  }

  function speakWithSynthesis(word) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = "en-US";
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    }
  }

  dictSpeakBtn.addEventListener("click", () => {
    if (currentDictEntry) speakWord(currentDictEntry.word, currentDictEntry.audioUrl);
  });

  dictSaveBtn.addEventListener("click", () => {
    if (!currentDictEntry) return;
    const idx = state.bookmarks.findIndex(
      (b) => b.word.toLowerCase() === currentDictEntry.word.toLowerCase()
    );
    if (idx >= 0) {
      state.bookmarks.splice(idx, 1);
    } else {
      state.bookmarks.unshift({
        word: currentDictEntry.word,
        phonetic: currentDictEntry.phonetic,
        pos: currentDictEntry.pos,
        vi: currentDictEntry.vi,
        example: currentDictEntry.example
      });
    }
    saveState();
    updateBookmarkBtnUI(currentDictEntry.word);
    renderSidebar();
  });

  // =========================================================================
  // 11. MODAL FLASHCARDS / TỪ ĐÃ LƯU
  // =========================================================================
  function renderBookmarksModal() {
    if (state.bookmarks.length === 0) {
      bookmarksListEl.innerHTML = `
        <p style="grid-column:1/-1;color:var(--text-muted);text-align:center;padding:24px 0;">
          Chưa có từ vựng nào được lưu. Hãy bôi đen hoặc click đúp vào từ tiếng Anh trong bài học và nhấn ☆ để lưu!
        </p>
      `;
      return;
    }

    bookmarksListEl.innerHTML = "";
    state.bookmarks.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "flashcard";
      card.innerHTML = `
        <div class="flashcard-top">
          <span class="flashcard-word">${item.word}</span>
          <div>
            <button type="button" class="icon-btn-sm speak-card-btn" title="Phát âm">🔊</button>
            <button type="button" class="icon-btn-sm remove-card-btn" title="Xóa">✕</button>
          </div>
        </div>
        <div style="font-size:0.78rem;color:var(--text-muted);">${item.phonetic || ""} • ${item.pos || ""}</div>
        <div class="flashcard-meaning hidden">
          <div><strong>Nghĩa:</strong> ${item.vi}</div>
          ${item.example ? `<div style="margin-top:4px;font-style:italic;color:var(--text-muted);">"${item.example}"</div>` : ""}
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        card.querySelector(".flashcard-meaning").classList.toggle("hidden");
      });

      card.querySelector(".speak-card-btn").addEventListener("click", () => {
        speakWithSynthesis(item.word);
      });

      card.querySelector(".remove-card-btn").addEventListener("click", () => {
        state.bookmarks.splice(index, 1);
        saveState();
        renderSidebar();
        renderBookmarksModal();
      });

      bookmarksListEl.appendChild(card);
    });
  }

  openBookmarksBtn.addEventListener("click", () => {
    renderBookmarksModal();
    bookmarksModalEl.classList.remove("hidden");
  });

  closeBookmarksModalBtn.addEventListener("click", () => {
    bookmarksModalEl.classList.add("hidden");
  });

  bookmarksModalEl.addEventListener("click", (e) => {
    if (e.target === bookmarksModalEl) bookmarksModalEl.classList.add("hidden");
  });

  resetProgressBtn.addEventListener("click", () => {
    if (confirm("Bạn có chắc chắn muốn xóa toàn bộ điểm số, bài thi thử và từ vựng đã lưu không?")) {
      state.answers = {};
      state.bookmarks = [];
      state.mock = null;
      state.mockHistory = [];
      state.delta = {};
      saveState();
      renderSidebar();
      if (isDeltaMode) openDeltaMenu();
      else if (isMockMode) openMockMenu();
      else renderLesson();
    }
  });

  // =========================================================================
  // 12. MODAL HƯỚNG DẪN SỬ DỤNG
  // =========================================================================
  function closeGuide() {
    guideModalEl.classList.add("hidden");
    openGuideBtn.focus();
  }

  openGuideBtn.addEventListener("click", () => {
    guideModalEl.classList.remove("hidden");
    closeGuideModalBtn.focus();
  });
  closeGuideModalBtn.addEventListener("click", closeGuide);
  guideModalEl.addEventListener("click", (e) => {
    if (e.target === guideModalEl) closeGuide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !guideModalEl.classList.contains("hidden")) closeGuide();
  });

  // =========================================================================
  // 13. TOUR GIỚI THIỆU TỪNG MỤC
  // =========================================================================
  const appShellEl = document.querySelector(".app-shell");
  const tourEl = document.getElementById("tour");
  const tourSpotlightEl = document.getElementById("tourSpotlight");
  const tourCardEl = document.getElementById("tourCard");
  const tourCountEl = document.getElementById("tourCount");
  const tourTitleEl = document.getElementById("tourTitle");
  const tourTextEl = document.getElementById("tourText");
  const tourPrevBtn = document.getElementById("tourPrevBtn");
  const tourNextBtn = document.getElementById("tourNextBtn");

  // sidebar: mục nằm trong menu; lesson: chỉ có khi đang mở bài học
  const TOUR_STEPS = [
    { title: "Chào mừng bạn đến với VSTEP C1 Mastery", text: "Cùng xem nhanh các phần chính của trang. Bạn có thể bỏ qua bất cứ lúc nào." },
    { target: "#booksNav", sidebar: true, title: "Danh sách bài học", text: "Bấm vào một bài để học. Bấm vào tên quyển để ẩn hoặc hiện các bài của quyển đó." },
    { target: "#closeSidebarBtn", sidebar: true, title: "Thu gọn menu", text: "Bấm « để ẩn menu cho rộng chỗ học. Bấm ☰ ở góc trên bên trái để mở lại." },
    { target: ".progress-summary", sidebar: true, title: "Tiến độ và từ đã lưu", text: "Xem số bài đã hoàn thành, điểm trung bình và ôn lại các từ bạn đã lưu." },
    { target: "#openMockTestBtn", sidebar: true, title: "Thi thử VSTEP.3-5", text: "Làm đề có tính giờ, thi cả 4 kỹ năng hoặc chọn riêng một kỹ năng." },
    { target: "#openDeltaBtn", sidebar: true, title: "Sách Delta's TOEFL", text: "Học lý thuyết, làm bài tập và đề trong sách theo thứ tự từ dễ đến nâng cao, có chấm điểm và lời giải." },
    { target: "#lessonContainer .card", lesson: true, title: "Nội dung bài và tra từ", text: "Đọc nội dung bài ở đây. Click đúp vào một từ tiếng Anh để xem nghĩa, nghe phát âm và lưu từ." },
    { target: "#lessonContainer .question-card", lesson: true, title: "Bài tập", text: "Trả lời để được chấm ngay, rồi bấm “Xem đáp án & Giải thích” để hiểu lý do." },
    { target: "#themeToggleBtn", title: "Giao diện sáng hoặc tối", text: "Đổi sang nền tối nếu bạn học buổi tối cho đỡ chói mắt." },
    { target: "#openGuideBtn", title: "Hướng dẫn", text: "Khi cần xem lại cách dùng hoặc chạy lại tour này, hãy bấm vào đây." }
  ];

  let tourSteps = [];
  let tourIndex = 0;
  let tourScrollY = 0;

  function isTourOpen() {
    return !tourEl.classList.contains("hidden");
  }

  function startTour() {
    tourSteps = TOUR_STEPS.filter(
      (s) => !(s.lesson && isMockMode) && (!s.target || document.querySelector(s.target))
    );
    tourScrollY = window.scrollY;
    appShellEl.inert = true;
    // Mở menu tạm thời, không đổi lựa chọn thu gọn đã lưu
    document.body.classList.add("tour-active");
    document.body.classList.remove("sidebar-collapsed");
    tourEl.classList.remove("hidden");
    showTourStep(0);
  }

  function endTour() {
    tourEl.classList.add("hidden");
    closeSidebar();
    document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
    document.body.classList.remove("tour-active");
    appShellEl.inert = false;
    state.tourDone = true;
    saveState();
    window.scrollTo({ top: tourScrollY });
    openGuideBtn.focus({ preventScroll: true });
  }

  function showTourStep(index) {
    tourIndex = index;
    const step = tourSteps[index];
    const isLast = index === tourSteps.length - 1;
    tourCountEl.textContent = `Bước ${index + 1}/${tourSteps.length}`;
    tourTitleEl.textContent = step.title;
    tourTextEl.textContent = step.text;
    tourPrevBtn.classList.toggle("hidden", index === 0);
    tourNextBtn.textContent = isLast ? "Bắt đầu học" : "Tiếp";
    focusTourTarget();
    tourNextBtn.focus({ preventScroll: true });
  }

  function focusTourTarget() {
    const step = tourSteps[tourIndex];
    if (step.sidebar && mobileQuery.matches) openSidebar();
    else closeSidebar();
    if (step.lesson) {
      // Chừa chỗ cho thanh trên cùng
      const top = document.querySelector(step.target).getBoundingClientRect().top;
      window.scrollTo({ top: window.scrollY + top - 90 });
    }
    positionTour();
  }

  function positionTour() {
    const step = tourSteps[tourIndex];
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const cardW = tourCardEl.offsetWidth;
    const cardH = tourCardEl.offsetHeight;
    const clamp = (v, max) => Math.max(margin, Math.min(v, max - margin));

    let box = { left: vw / 2, top: vh / 2, right: vw / 2, bottom: vh / 2 };
    let left = (vw - cardW) / 2;
    let top = (vh - cardH) / 2;

    if (step.target) {
      const r = document.querySelector(step.target).getBoundingClientRect();
      box = {
        left: Math.max(4, r.left - 6),
        top: Math.max(4, r.top - 6),
        right: Math.min(vw - 4, r.right + 6),
        bottom: Math.min(vh - 4, r.bottom + 6)
      };
      if (box.bottom + margin + cardH + margin <= vh) {
        left = box.left;
        top = box.bottom + margin;
      } else if (box.right + margin + cardW + margin <= vw) {
        left = box.right + margin;
        top = box.top;
      } else if (box.top - margin - cardH >= margin) {
        left = box.left;
        top = box.top - margin - cardH;
      } else {
        // Mục quá lớn: đặt thẻ ở cuối màn hình
        top = vh;
      }
    }

    tourSpotlightEl.style.left = `${box.left}px`;
    tourSpotlightEl.style.top = `${box.top}px`;
    tourSpotlightEl.style.width = `${Math.max(0, box.right - box.left)}px`;
    tourSpotlightEl.style.height = `${Math.max(0, box.bottom - box.top)}px`;
    tourCardEl.style.left = `${clamp(left, vw - cardW)}px`;
    tourCardEl.style.top = `${clamp(top, vh - cardH)}px`;
  }

  function nextTourStep() {
    if (tourIndex === tourSteps.length - 1) endTour();
    else showTourStep(tourIndex + 1);
  }

  function prevTourStep() {
    if (tourIndex > 0) showTourStep(tourIndex - 1);
  }

  tourNextBtn.addEventListener("click", nextTourStep);
  tourPrevBtn.addEventListener("click", prevTourStep);
  document.getElementById("tourSkipBtn").addEventListener("click", endTour);
  document.getElementById("startTourBtn").addEventListener("click", () => {
    closeGuide();
    startTour();
  });
  document.addEventListener("keydown", (e) => {
    if (!isTourOpen()) return;
    if (e.key === "Escape") endTour();
    else if (e.key === "ArrowRight") nextTourStep();
    else if (e.key === "ArrowLeft") prevTourStep();
  });
  window.addEventListener("resize", () => isTourOpen() && focusTourTarget());
  window.addEventListener("scroll", () => isTourOpen() && positionTour(), { passive: true });

  // =========================================================================
  // 14. KHỞI TẠO ỨNG DỤNG
  // =========================================================================
  window.addEventListener("pagehide", saveState);
  applyTheme(state.theme);
  document.body.classList.toggle("sidebar-collapsed", state.sidebarCollapsed);
  loadJsonData();
})();
