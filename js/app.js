(function (global) {
  "use strict";

  var state = {
    questions: [],
    warnings: [],
    target: {
      folderId: "",
      folderName: "",
      mode: "new",
      title: "",
      examId: ""
    },
    savedSuccessfully: false,
    activeExam: null,
    quizAnswers: {},
    lastResult: null,
    resultFilter: "all",
    editingExamId: null
  };

  var els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function initElements() {
    els.homeScreen = byId("home-screen");
    els.goImportBtn = byId("go-import-btn");
    els.homeFoldersList = byId("home-folders-list");

    els.inputScreen = byId("input-screen");
    els.importHomeBtn = byId("import-home-btn");
    els.previewScreen = byId("preview-screen");
    els.previewHomeBtn = byId("preview-home-btn");

    els.quizScreen = byId("quiz-screen");
    els.quizHomeBtn = byId("quiz-home-btn");
    els.quizTitle = byId("quiz-title");
    els.quizCounter = byId("quiz-counter");
    els.submitQuizBtn = byId("submit-quiz-btn");
    els.quizQuestionsList = byId("quiz-questions-list");

    els.resultScreen = byId("result-screen");
    els.resultTitle = byId("result-title");
    els.resultScore = byId("result-score");
    els.resultStats = byId("result-stats");
    els.retryQuizBtn = byId("retry-quiz-btn");
    els.resultHomeBtn = byId("result-home-btn");
    els.resultFilters = byId("result-filters");
    els.resultQuestionsList = byId("result-questions-list");

    els.manageScreen = byId("manage-screen");
    els.newFolderName = byId("new-folder-name");
    els.createFolderBtn = byId("create-folder-btn");
    els.manageFeedback = byId("manage-feedback");
    els.manageFoldersList = byId("manage-folders-list");

    els.editExamScreen = byId("edit-exam-screen");
    els.editBackManageBtn = byId("edit-back-manage-btn");
    els.editCheckJunkBtn = byId("edit-check-junk-btn");
    els.addNewQuestionBtn = byId("add-new-question-btn");
    els.editSaveAllBtn = byId("edit-save-all-btn");
    els.editExamTitle = byId("edit-exam-title");
    els.editExamFeedback = byId("edit-exam-feedback");
    els.editNewQuestionBox = byId("edit-new-question-box");
    els.editQuestionsList = byId("edit-questions-list");

    els.backupScreen = byId("backup-screen");
    els.backupIncompleteWarning = byId("backup-incomplete-warning");
    els.exportBackupBtn = byId("export-backup-btn");
    els.importBackupFile = byId("import-backup-file");
    els.importModeMerge = byId("import-mode-merge");
    els.importModeOverwrite = byId("import-mode-overwrite");
    els.importBackupBtn = byId("import-backup-btn");
    els.backupFeedback = byId("backup-feedback");

    els.rawInput = byId("raw-input");
    els.folderSelect = byId("folder-select");
    els.modeNew = byId("mode-new");
    els.modeExisting = byId("mode-existing");
    els.newExamGroup = byId("new-exam-group");
    els.newExamTitle = byId("new-exam-title");
    els.existingExamGroup = byId("existing-exam-group");
    els.existingExamSelect = byId("existing-exam-select");
    els.inputError = byId("input-error");
    els.parseBtn = byId("parse-btn");

    els.backBtn = byId("back-btn");
    els.previewMeta = byId("preview-meta");
    els.answeredCounter = byId("answered-counter");
    els.openAnswersBtn = byId("open-answers-btn");
    els.saveBtn = byId("save-btn");
    els.saveBanner = byId("save-banner");
    els.warningsBox = byId("warnings-box");
    els.questionsList = byId("questions-list");

    els.answersModal = byId("answers-modal");
    els.closeAnswersX = byId("close-answers-x");
    els.closeAnswersBtn = byId("close-answers-btn");
    els.solveAiBtn = byId("solve-ai-btn");
    els.aiProgress = byId("ai-progress");
    els.aiResult = byId("ai-result");
    els.toggleManualBtn = byId("toggle-manual-btn");
    els.manualPanel = byId("manual-panel");
    els.copyQuestionsBtn = byId("copy-questions-btn");
    els.copyStatus = byId("copy-status");
    els.manualAnswersInput = byId("manual-answers-input");
    els.applyManualBtn = byId("apply-manual-btn");
    els.manualFeedback = byId("manual-feedback");

    els.openSettingsBtn = byId("open-settings-btn");
    els.quotaWidget = byId("quota-widget");
    els.quotaText = byId("quota-text");
    els.quotaBarTrack = byId("quota-bar-track");
    els.quotaBarFill = byId("quota-bar-fill");
    els.resetQuotaBtn = byId("reset-quota-btn");

    els.settingsModal = byId("settings-modal");
    els.closeSettingsX = byId("close-settings-x");
    els.cancelSettingsBtn = byId("cancel-settings-btn");
    els.saveSettingsBtn = byId("save-settings-btn");
    els.settingsHint = byId("settings-hint");
    els.settingsSavedKeyDisplay = byId("settings-saved-key-display");
    els.settingsApiKey = byId("settings-api-key");
    els.toggleKeyBtn = byId("toggle-key-btn");
    els.clearKeyBtn = byId("clear-key-btn");
    els.settingsModel = byId("settings-model");
    els.settingsDailyLimit = byId("settings-daily-limit");
    els.settingsResetTz = byId("settings-reset-tz");
    els.testKeyBtn = byId("test-key-btn");
    els.testKeyResult = byId("test-key-result");
  }

  function populateFolders() {
    var folders = global.QuizStorage.getFolders();
    els.folderSelect.innerHTML = "";
    for (var i = 0; i < folders.length; i++) {
      var opt = document.createElement("option");
      opt.value = folders[i].id;
      opt.textContent = folders[i].name;
      els.folderSelect.appendChild(opt);
    }
    populateExistingExams();
  }

  function populateExistingExams() {
    var folderId = els.folderSelect.value;
    var exams = global.QuizStorage.getExams(folderId);
    els.existingExamSelect.innerHTML = "";

    if (exams.length === 0) {
      var emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.textContent = "Chưa có bài nào trong thư mục này";
      els.existingExamSelect.appendChild(emptyOpt);
      return;
    }

    for (var i = 0; i < exams.length; i++) {
      var opt = document.createElement("option");
      opt.value = exams[i].id;
      opt.textContent = exams[i].title + " (" + exams[i].questions.length + " câu)";
      els.existingExamSelect.appendChild(opt);
    }
  }

  function syncModeVisibility() {
    var isNew = els.modeNew.checked;
    if (isNew) {
      els.newExamGroup.classList.remove("hidden");
      els.existingExamGroup.classList.add("hidden");
    } else {
      els.newExamGroup.classList.add("hidden");
      els.existingExamGroup.classList.remove("hidden");
      populateExistingExams();
    }
  }

  function showInputError(msg) {
    if (!msg) {
      els.inputError.classList.add("hidden");
      els.inputError.textContent = "";
      return;
    }
    els.inputError.textContent = msg;
    els.inputError.classList.remove("hidden");
  }

  function handleParse() {
    showInputError("");

    var rawText = els.rawInput.value;
    if (!rawText || !rawText.trim()) {
      showInputError("Vui lòng dán nội dung câu hỏi trước khi phân tích.");
      return;
    }

    var folderId = els.folderSelect.value;
    var folderName =
      els.folderSelect.selectedIndex >= 0
        ? els.folderSelect.options[els.folderSelect.selectedIndex].textContent
        : "Mặc định";

    var mode = els.modeNew.checked ? "new" : "existing";
    var title = "";
    var examId = "";

    if (mode === "new") {
      title = els.newExamTitle.value.trim();
      if (!title) {
        showInputError("Vui lòng nhập tên bài mới.");
        els.newExamTitle.focus();
        return;
      }
    } else {
      examId = els.existingExamSelect.value;
      if (!examId) {
        showInputError("Vui lòng chọn một bài đã có trong thư mục.");
        return;
      }
      var existing = global.QuizStorage.getExamById(examId);
      title = existing ? existing.title : "";
    }

    var parsed = global.QuizParser.parseQuestions(rawText);
    if (parsed.questions.length === 0) {
      var errMsg = "Không tách được câu hỏi hợp lệ nào (mỗi câu cần ít nhất 2 đáp án).";
      if (parsed.warnings.length > 0) {
        errMsg += " " + parsed.warnings[0];
      }
      showInputError(errMsg);
      return;
    }

    state.questions = parsed.questions.map(function (q) {
      return {
        id: q.id,
        text: q.text,
        options: q.options,
        correctKey: q.correctKey,
        aiSuggested: false
      };
    });
    state.warnings = parsed.warnings;
    state.target = {
      folderId: folderId,
      folderName: folderName,
      mode: mode,
      title: title,
      examId: examId
    };
    state.savedSuccessfully = false;

    els.saveBanner.classList.add("hidden");
    els.saveBanner.textContent = "";

    els.inputScreen.classList.add("hidden");
    els.previewScreen.classList.remove("hidden");

    renderPreview();
    resetAnswersModal();

    var allAlreadySolved = state.questions.every(function (q) {
      return Boolean(q.correctKey);
    });
    if (allAlreadySolved) {
      els.saveBanner.textContent =
        "Đã tự động nhận diện đáp án cho toàn bộ " +
        state.questions.length +
        " câu hỏi. Hãy kiểm tra và bấm Lưu.";
      els.saveBanner.classList.remove("hidden");
    } else {
      openModal(els.answersModal);
    }
  }

  function renderWarnings() {
    els.warningsBox.innerHTML = "";
    if (!state.warnings || state.warnings.length === 0) {
      els.warningsBox.classList.add("hidden");
      return;
    }

    var title = document.createElement("strong");
    title.textContent = "Cảnh báo khi phân tích (" + state.warnings.length + "):";
    els.warningsBox.appendChild(title);

    var ul = document.createElement("ul");
    for (var i = 0; i < state.warnings.length; i++) {
      var li = document.createElement("li");
      li.textContent = state.warnings[i];
      ul.appendChild(li);
    }
    els.warningsBox.appendChild(ul);
    els.warningsBox.classList.remove("hidden");
  }

  function countMissingAnswers(exam) {
    var qs = exam && Array.isArray(exam.questions) ? exam.questions : [];
    var missing = 0;
    for (var i = 0; i < qs.length; i++) {
      if (!qs[i].correctKey) missing++;
    }
    return missing;
  }

  function updateAnswerSummaryControls() {
    var total = state.questions.length;
    var answered = 0;
    for (var i = 0; i < total; i++) {
      if (state.questions[i].correctKey) answered++;
    }
    var missing = total - answered;
    els.answeredCounter.textContent =
      "Đã chọn: " + answered + "/" + total + (missing > 0 ? " (thiếu " + missing + ")" : "");
    els.saveBtn.disabled = total === 0 || state.savedSuccessfully;
    els.saveBtn.textContent = state.savedSuccessfully ? "Đã lưu" : "Lưu";
  }

  function renderPreview() {
    var modeLabel = state.target.mode === "new" ? "Tạo bài mới" : "Thêm vào bài";
    els.previewMeta.textContent =
      "Thư mục: " + state.target.folderName + " · " + modeLabel + ": " + state.target.title;

    renderWarnings();
    renderQuestionsList();
    updateAnswerSummaryControls();
  }

  function renderQuestionsList() {
    els.questionsList.innerHTML = "";

    for (var i = 0; i < state.questions.length; i++) {
      (function (index) {
        var q = state.questions[index];
        var card = document.createElement("article");
        card.className = "question-card" + (q.correctKey ? "" : " unanswered");

        var header = document.createElement("div");
        header.className = "question-header";

        var numSpan = document.createElement("span");
        numSpan.className = "question-number";
        numSpan.textContent = "Câu " + (index + 1);
        header.appendChild(numSpan);

        var aiBadge = document.createElement("span");
        aiBadge.className = "badge-ai" + (q.aiSuggested && q.correctKey ? "" : " hidden");
        aiBadge.textContent = "AI";
        header.appendChild(aiBadge);

        var missingBadge = document.createElement("span");
        missingBadge.className = "badge-unanswered" + (q.correctKey ? " hidden" : "");
        missingBadge.textContent = "Chưa có đáp án";
        header.appendChild(missingBadge);

        card.appendChild(header);

        var textP = document.createElement("p");
        textP.className = "question-text";
        textP.textContent = q.text;
        card.appendChild(textP);

        var optionsDiv = document.createElement("div");
        optionsDiv.className = "options-list";

        for (var j = 0; j < q.options.length; j++) {
          (function (opt) {
            var label = document.createElement("label");
            label.className = "option-item" + (q.correctKey === opt.key ? " selected" : "");

            var radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "question_" + index;
            radio.value = opt.key;
            radio.checked = q.correctKey === opt.key;

            radio.addEventListener("change", function () {
              q.correctKey = opt.key;
              q.aiSuggested = false;
              state.savedSuccessfully = false;

              card.classList.remove("unanswered");
              aiBadge.classList.add("hidden");
              missingBadge.classList.add("hidden");

              var siblingLabels = optionsDiv.querySelectorAll(".option-item");
              for (var s = 0; s < siblingLabels.length; s++) {
                siblingLabels[s].classList.remove("selected");
              }
              label.classList.add("selected");

              updateAnswerSummaryControls();
            });

            var keySpan = document.createElement("span");
            keySpan.className = "option-key";
            keySpan.textContent = opt.key + ".";

            var optTextSpan = document.createElement("span");
            optTextSpan.className = "option-text";
            optTextSpan.textContent = opt.text;

            label.appendChild(radio);
            label.appendChild(keySpan);
            label.appendChild(optTextSpan);
            optionsDiv.appendChild(label);
          })(q.options[j]);
        }

        card.appendChild(optionsDiv);
        els.questionsList.appendChild(card);
      })(i);
    }
  }

  function handleSaveExam() {
    if (state.questions.length === 0) return;

    var missingInBatch = 0;
    for (var i = 0; i < state.questions.length; i++) {
      if (!state.questions[i].correctKey) missingInBatch++;
    }

    try {
      var result;
      var msg = "";
      if (state.target.mode === "new") {
        result = global.QuizStorage.saveNewExam(
          state.target.folderId,
          state.target.title,
          state.questions
        );
        msg =
          'Đã lưu bài "' +
          result.exam.title +
          '" thành công (' +
          result.exam.questions.length +
          " câu).";
      } else {
        result = global.QuizStorage.addQuestionsToExam(state.target.examId, state.questions);
        msg =
          'Đã lưu vào bài "' +
          result.exam.title +
          '" (tổng ' +
          result.exam.questions.length +
          " câu, thêm mới " +
          result.addedCount +
          " câu";
        if (result.skippedCount > 0) {
          msg += ", đã bỏ qua " + result.skippedCount + " câu trùng";
        }
        msg += ").";
      }

      var totalMissingInExam = countMissingAnswers(result.exam);
      if (totalMissingInExam > 0) {
        msg +=
          " Lưu ý: còn " +
          totalMissingInExam +
          " câu thiếu đáp án — đã lưu vào thư mục nhưng chưa thể tiến hành thi.";
      } else if (missingInBatch > 0) {
        msg += " (Đợt này có " + missingInBatch + " câu chưa có đáp án).";
      }

      els.saveBanner.textContent = msg;
      state.savedSuccessfully = true;
      els.saveBanner.classList.remove("hidden");
      populateExistingExams();
      updateAnswerSummaryControls();
    } catch (err) {
      els.saveBanner.textContent = err && err.message ? err.message : "Không thể lưu bài.";
      els.saveBanner.classList.remove("hidden");
    }
  }

  function resetAnswersModal() {
    els.aiProgress.classList.add("hidden");
    els.aiProgress.textContent = "";
    els.aiResult.classList.add("hidden");
    els.aiResult.innerHTML = "";
    els.solveAiBtn.disabled = false;

    els.manualPanel.classList.add("hidden");
    els.toggleManualBtn.setAttribute("aria-expanded", "false");
    els.toggleManualBtn.textContent = "Nhập đáp án thủ công ▾";
    els.copyStatus.textContent = "";
    els.manualAnswersInput.value = "";
    els.manualFeedback.classList.add("hidden");
    els.manualFeedback.innerHTML = "";
  }

  function renderQuotaBar() {
    var settings = global.QuizStorage.getSettings();
    var quota = global.QuizStorage.getQuota(settings.resetTimezone);

    els.quotaWidget.title =
      "Tổng token ước tính hôm nay: " +
      quota.tokens.toLocaleString("vi-VN") +
      " (Ngày " +
      quota.date +
      " theo múi giờ " +
      settings.resetTimezone +
      ")";

    if (quota.exhausted) {
      els.quotaText.textContent =
        "AI hôm nay: có thể đã hết quota (HTTP 429) · đã dùng " + quota.used + " lượt";
      els.quotaText.classList.add("quota-exhausted");
      els.quotaBarTrack.classList.remove("hidden");
      els.quotaBarFill.style.width = "100%";
      els.quotaBarFill.className = "quota-bar-fill quota-red";
      return;
    }

    els.quotaText.classList.remove("quota-exhausted");

    if (settings.dailyLimit && settings.dailyLimit > 0) {
      var pct = Math.min(100, Math.round((quota.used / settings.dailyLimit) * 100));
      var colorClass = "quota-green";
      if (pct > 85) {
        colorClass = "quota-red";
      } else if (pct >= 60) {
        colorClass = "quota-yellow";
      }

      els.quotaText.textContent =
        "AI hôm nay: đã dùng " + quota.used + " / giới hạn " + settings.dailyLimit;
      els.quotaBarTrack.classList.remove("hidden");
      els.quotaBarFill.style.width = pct + "%";
      els.quotaBarFill.className = "quota-bar-fill " + colorClass;
    } else {
      els.quotaText.textContent = "AI hôm nay: đã dùng " + quota.used + " lượt";
      els.quotaBarTrack.classList.add("hidden");
    }
  }

  async function handleSolveWithAI() {
    var unsolvedCount = 0;
    for (var u = 0; u < state.questions.length; u++) {
      if (!state.questions[u].correctKey) unsolvedCount++;
    }
    if (unsolvedCount === 0) {
      els.aiResult.innerHTML = "";
      var doneMsg = document.createElement("div");
      doneMsg.className = "ai-result-summary";
      doneMsg.textContent = "Tất cả câu hỏi đã có đáp án, không cần gọi AI.";
      els.aiResult.appendChild(doneMsg);
      els.aiResult.classList.remove("hidden");
      return;
    }

    var settings = global.QuizStorage.getSettings();
    if (!settings.apiKey || !settings.apiKey.trim()) {
      openSettingsModal("Vui lòng nhập Gemini API key trước khi dùng AI.");
      return;
    }

    var batchesNeeded = Math.ceil(unsolvedCount / global.QuizAI.BATCH_SIZE);
    var quota = global.QuizStorage.getQuota(settings.resetTimezone);

    if (quota.exhausted) {
      var confirmExhausted = global.confirm(
        "Thanh quota đang ở trạng thái có thể đã hết quota (HTTP 429). Đây chỉ là ước tính của app. Bạn vẫn muốn tiếp tục gọi AI?"
      );
      if (!confirmExhausted) return;
    } else if (settings.dailyLimit && quota.used + batchesNeeded > settings.dailyLimit) {
      var remaining = Math.max(0, settings.dailyLimit - quota.used);
      var confirmOver = global.confirm(
        "Số nhóm cần gọi (" +
          batchesNeeded +
          ") vượt quá phần còn lại ước tính hôm nay (" +
          remaining +
          "/" +
          settings.dailyLimit +
          "). Đây chỉ là ước tính của app. Bạn vẫn muốn tiếp tục?"
      );
      if (!confirmOver) return;
    }

    els.solveAiBtn.disabled = true;
    els.aiProgress.textContent = "Đang chuẩn bị gửi " + unsolvedCount + " câu chưa có đáp án...";
    els.aiProgress.classList.remove("hidden");
    els.aiResult.classList.add("hidden");
    els.aiResult.innerHTML = "";

    try {
      var res = await global.QuizAI.solveQuestions(
        state.questions,
        settings,
        function (info) {
          els.aiProgress.textContent = info.message;
        },
        function (callInfo) {
          global.QuizStorage.recordApiCall(callInfo, settings.resetTimezone);
          renderQuotaBar();
        }
      );

      var receivedCount = 0;
      for (var i = 0; i < state.questions.length; i++) {
        var qNum = i + 1;
        if (Object.prototype.hasOwnProperty.call(res.map, qNum)) {
          state.questions[i].correctKey = res.map[qNum];
          state.questions[i].aiSuggested = true;
          receivedCount++;
        }
      }

      state.savedSuccessfully = false;
      renderQuestionsList();
      updateAnswerSummaryControls();

      els.aiProgress.classList.add("hidden");
      renderAiResult(receivedCount, res.solvedTargetCount, state.questions.length, res.failed);
    } finally {
      els.solveAiBtn.disabled = false;
    }
  }

  function renderAiResult(receivedCount, targetCount, totalCount, failedList) {
    els.aiResult.innerHTML = "";

    var totalAnswered = 0;
    for (var i = 0; i < state.questions.length; i++) {
      if (state.questions[i].correctKey) totalAnswered++;
    }

    var summary = document.createElement("div");
    summary.className = "ai-result-summary";
    if (targetCount < totalCount) {
      summary.textContent =
        "Đã nhận mới " +
        receivedCount +
        "/" +
        targetCount +
        " đáp án (Tổng đã có: " +
        totalAnswered +
        "/" +
        totalCount +
        ")";
    } else {
      summary.textContent = "Đã nhận " + receivedCount + "/" + totalCount + " đáp án";
    }
    els.aiResult.appendChild(summary);

    if (failedList && failedList.length > 0) {
      var ul = document.createElement("ul");
      ul.className = "ai-failed-list";
      for (var i = 0; i < failedList.length; i++) {
        var li = document.createElement("li");
        li.textContent = "Câu " + failedList[i].n + ": " + failedList[i].reason;
        ul.appendChild(li);
      }
      els.aiResult.appendChild(ul);
    }

    var warn = document.createElement("div");
    warn.className = "ai-result-warning";
    warn.textContent = "Đáp án do AI đề xuất, có thể sai. Hãy kiểm tra trước khi lưu.";
    els.aiResult.appendChild(warn);

    els.aiResult.classList.remove("hidden");
  }

  function buildCopyQuestionsText() {
    var lines = ["Chỉ trả lời đúng một dòng dạng: 1-a, 2-c, ...", ""];
    for (var i = 0; i < state.questions.length; i++) {
      var q = state.questions[i];
      lines.push("Câu " + (i + 1) + ": " + q.text);
      for (var j = 0; j < q.options.length; j++) {
        lines.push(q.options[j].key + ". " + q.options[j].text);
      }
      lines.push("");
    }
    return lines.join("\n");
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function fallbackCopyText(text) {
    var temp = document.createElement("textarea");
    temp.value = text;
    temp.style.position = "fixed";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand("copy");
    } finally {
      document.body.removeChild(temp);
    }
  }

  function handleCopyQuestions() {
    var text = buildCopyQuestionsText();
    copyTextToClipboard(text).then(function () {
      els.copyStatus.textContent = "Đã sao chép!";
    });
  }

  function handleApplyManualAnswers() {
    var raw = els.manualAnswersInput.value;
    var parsed = global.QuizAnswers.parseAnswerKey(raw, state.questions.length);

    var appliedCount = 0;
    var extraWarnings = parsed.invalid.slice();

    for (var numStr in parsed.map) {
      if (!Object.prototype.hasOwnProperty.call(parsed.map, numStr)) continue;
      var num = parseInt(numStr, 10);
      var q = state.questions[num - 1];
      var chosenKey = parsed.map[numStr];

      var hasOption = q.options.some(function (opt) {
        return opt.key === chosenKey;
      });
      if (!hasOption) {
        extraWarnings.push("Câu " + num + " không có đáp án '" + chosenKey + "'.");
        continue;
      }

      q.correctKey = chosenKey;
      q.aiSuggested = false;
      appliedCount++;
    }

    state.savedSuccessfully = false;
    renderQuestionsList();
    updateAnswerSummaryControls();

    els.manualFeedback.innerHTML = "";
    var p = document.createElement("div");
    p.textContent = "Đã áp dụng " + appliedCount + "/" + state.questions.length + " đáp án.";
    els.manualFeedback.appendChild(p);

    if (extraWarnings.length > 0) {
      var warnDiv = document.createElement("div");
      warnDiv.style.color = "var(--warning)";
      warnDiv.style.marginTop = "4px";
      warnDiv.textContent = extraWarnings.join(" ");
      els.manualFeedback.appendChild(warnDiv);
    }

    if (parsed.missing.length > 0) {
      var missDiv = document.createElement("div");
      missDiv.style.color = "var(--muted)";
      missDiv.style.marginTop = "4px";
      missDiv.textContent = "Còn thiếu câu: " + parsed.missing.join(", ");
      els.manualFeedback.appendChild(missDiv);
    }

    els.manualFeedback.classList.remove("hidden");
  }

  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function updateSavedKeyDisplay(apiKey) {
    if (apiKey) {
      els.settingsSavedKeyDisplay.textContent =
        "Key đang lưu: " + global.QuizStorage.maskApiKey(apiKey);
    } else {
      els.settingsSavedKeyDisplay.textContent = "Chưa có key nào được lưu.";
    }
  }

  function openSettingsModal(hintMessage) {
    var settings = global.QuizStorage.getSettings();
    var readError = global.QuizStorage.hadSettingsReadError();

    els.settingsApiKey.value = "";
    els.settingsApiKey.type = "password";
    els.toggleKeyBtn.textContent = "Hiện";
    updateSavedKeyDisplay(settings.apiKey);

    els.settingsModel.value = settings.model || global.QuizAI.DEFAULT_GEMINI_MODEL;
    els.settingsDailyLimit.value = settings.dailyLimit ? String(settings.dailyLimit) : "";
    els.settingsResetTz.value = settings.resetTimezone || global.QuizStorage.DEFAULT_TIMEZONE;

    els.testKeyResult.classList.add("hidden");
    els.testKeyResult.textContent = "";
    els.testKeyResult.className = "test-key-result hidden";

    var finalHint =
      hintMessage ||
      (readError ? "Không đọc được cài đặt đã lưu, đang dùng giá trị mặc định." : "");
    if (finalHint) {
      els.settingsHint.textContent = finalHint;
      els.settingsHint.classList.remove("hidden");
    } else {
      els.settingsHint.classList.add("hidden");
      els.settingsHint.textContent = "";
    }

    openModal(els.settingsModal);
  }

  function handleClearKey() {
    global.QuizStorage.clearApiKey();
    els.settingsApiKey.value = "";
    els.settingsApiKey.type = "password";
    els.toggleKeyBtn.textContent = "Hiện";
    updateSavedKeyDisplay("");
    els.testKeyResult.textContent = "Đã xoá API key.";
    els.testKeyResult.className = "test-key-result ok";
  }

  async function handleTestKey() {
    var typedKey = els.settingsApiKey.value.trim();
    if (typedKey && global.QuizStorage.hasMaskedChars(typedKey)) {
      els.testKeyResult.textContent = "Key không hợp lệ";
      els.testKeyResult.className = "test-key-result err";
      return;
    }

    var keyToTest = typedKey || global.QuizStorage.getSettings().apiKey || "";
    var modelToTest = els.settingsModel.value.trim() || global.QuizAI.DEFAULT_GEMINI_MODEL;
    var tz = els.settingsResetTz.value || global.QuizStorage.DEFAULT_TIMEZONE;

    els.testKeyBtn.disabled = true;
    els.testKeyResult.textContent = "Đang kiểm tra...";
    els.testKeyResult.className = "test-key-result";

    try {
      var res = await global.QuizAI.testApiKey(keyToTest, modelToTest, function (callInfo) {
        global.QuizStorage.recordApiCall(callInfo, tz);
        renderQuotaBar();
      });
      els.testKeyResult.textContent = res.message;
      els.testKeyResult.className = "test-key-result " + (res.ok ? "ok" : "err");
    } finally {
      els.testKeyBtn.disabled = false;
    }
  }

  function handleSaveSettings() {
    var typedKey = els.settingsApiKey.value.trim();
    if (typedKey && global.QuizStorage.hasMaskedChars(typedKey)) {
      els.testKeyResult.textContent = "Key không hợp lệ";
      els.testKeyResult.className = "test-key-result err";
      return;
    }

    var existingSettings = global.QuizStorage.getSettings();
    var apiKey = typedKey ? typedKey : existingSettings.apiKey;
    var model = els.settingsModel.value.trim() || global.QuizAI.DEFAULT_GEMINI_MODEL;
    var dailyLimitRaw = els.settingsDailyLimit.value.trim();
    var dailyLimit = dailyLimitRaw ? parseInt(dailyLimitRaw, 10) : null;
    var resetTimezone = els.settingsResetTz.value || global.QuizStorage.DEFAULT_TIMEZONE;

    global.QuizStorage.saveSettings({
      apiKey: apiKey,
      model: model,
      dailyLimit: dailyLimit,
      resetTimezone: resetTimezone
    });
    els.settingsApiKey.value = "";
    renderQuotaBar();
    closeModal(els.settingsModal);
  }

  function bindEvents() {
    els.folderSelect.addEventListener("change", populateExistingExams);
    els.modeNew.addEventListener("change", syncModeVisibility);
    els.modeExisting.addEventListener("change", syncModeVisibility);

    els.parseBtn.addEventListener("click", handleParse);

    els.backBtn.addEventListener("click", function () {
      showScreen(els.inputScreen);
    });

    els.goImportBtn.addEventListener("click", function () {
      populateFolders();
      syncModeVisibility();
      showScreen(els.inputScreen, "import");
    });

    var navBtns = document.querySelectorAll(".nav-btn[data-nav]");
    for (var nb = 0; nb < navBtns.length; nb++) {
      navBtns[nb].addEventListener("click", function () {
        var targetNav = this.getAttribute("data-nav");
        if (targetNav === "home") {
          goHome();
        } else if (targetNav === "import") {
          populateFolders();
          syncModeVisibility();
          showScreen(els.inputScreen, "import");
        } else if (targetNav === "manage") {
          renderManageScreen();
          showScreen(els.manageScreen, "manage");
        } else if (targetNav === "backup") {
          els.backupFeedback.classList.add("hidden");
          renderBackupWarnings();
          showScreen(els.backupScreen, "backup");
        }
      });
    }

    els.createFolderBtn.addEventListener("click", handleCreateFolder);
    els.editBackManageBtn.addEventListener("click", function () {
      renderManageScreen();
      showScreen(els.manageScreen, "manage");
    });
    els.editCheckJunkBtn.addEventListener("click", function () {
      if (!state.editingExamId) return;
      handleQuickCleanExamJunk(state.editingExamId, els.editExamFeedback, function () {
        renderEditExamQuestions();
      });
    });
    els.addNewQuestionBtn.addEventListener("click", openNewQuestionDraft);
    els.editSaveAllBtn.addEventListener("click", handleSaveAllEditedQuestions);
    els.exportBackupBtn.addEventListener("click", handleExportBackup);
    els.importBackupBtn.addEventListener("click", handleImportBackup);

    els.importHomeBtn.addEventListener("click", goHome);
    els.previewHomeBtn.addEventListener("click", goHome);
    els.quizHomeBtn.addEventListener("click", goHome);
    els.resultHomeBtn.addEventListener("click", goHome);

    els.submitQuizBtn.addEventListener("click", handleSubmitQuiz);
    els.retryQuizBtn.addEventListener("click", function () {
      if (state.activeExam) {
        startQuiz(state.activeExam.id);
      }
    });

    els.resultFilters.addEventListener("click", function (e) {
      var btn = e.target.closest(".filter-btn");
      if (!btn) return;
      var filter = btn.getAttribute("data-filter");
      if (!filter) return;
      state.resultFilter = filter;
      renderResultQuestions();
    });

    els.openAnswersBtn.addEventListener("click", function () {
      openModal(els.answersModal);
    });

    els.saveBtn.addEventListener("click", handleSaveExam);

    els.closeAnswersX.addEventListener("click", function () {
      closeModal(els.answersModal);
    });
    els.closeAnswersBtn.addEventListener("click", function () {
      closeModal(els.answersModal);
    });
    els.answersModal.addEventListener("click", function (e) {
      if (e.target === els.answersModal) closeModal(els.answersModal);
    });

    els.solveAiBtn.addEventListener("click", handleSolveWithAI);

    els.toggleManualBtn.addEventListener("click", function () {
      var isHidden = els.manualPanel.classList.contains("hidden");
      if (isHidden) {
        els.manualPanel.classList.remove("hidden");
        els.toggleManualBtn.setAttribute("aria-expanded", "true");
        els.toggleManualBtn.textContent = "Nhập đáp án thủ công ▴";
      } else {
        els.manualPanel.classList.add("hidden");
        els.toggleManualBtn.setAttribute("aria-expanded", "false");
        els.toggleManualBtn.textContent = "Nhập đáp án thủ công ▾";
      }
    });

    els.copyQuestionsBtn.addEventListener("click", handleCopyQuestions);
    els.applyManualBtn.addEventListener("click", handleApplyManualAnswers);

    els.resetQuotaBtn.addEventListener("click", function () {
      var settings = global.QuizStorage.getSettings();
      global.QuizStorage.resetQuota(settings.resetTimezone);
      renderQuotaBar();
    });

    els.openSettingsBtn.addEventListener("click", function () {
      openSettingsModal("");
    });
    els.closeSettingsX.addEventListener("click", function () {
      closeModal(els.settingsModal);
    });
    els.cancelSettingsBtn.addEventListener("click", function () {
      closeModal(els.settingsModal);
    });
    els.settingsModal.addEventListener("click", function (e) {
      if (e.target === els.settingsModal) closeModal(els.settingsModal);
    });

    els.toggleKeyBtn.addEventListener("click", function () {
      if (els.settingsApiKey.type === "password") {
        els.settingsApiKey.type = "text";
        els.toggleKeyBtn.textContent = "Ẩn";
      } else {
        els.settingsApiKey.type = "password";
        els.toggleKeyBtn.textContent = "Hiện";
      }
    });

    els.clearKeyBtn.addEventListener("click", handleClearKey);
    els.testKeyBtn.addEventListener("click", handleTestKey);
    els.saveSettingsBtn.addEventListener("click", handleSaveSettings);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!els.settingsModal.classList.contains("hidden")) {
          closeModal(els.settingsModal);
        } else if (!els.answersModal.classList.contains("hidden")) {
          closeModal(els.answersModal);
        }
      }
    });
  }

  function showScreen(screenEl, navKey) {
    var screens = [
      els.homeScreen,
      els.inputScreen,
      els.previewScreen,
      els.quizScreen,
      els.resultScreen,
      els.manageScreen,
      els.editExamScreen,
      els.backupScreen
    ];
    for (var i = 0; i < screens.length; i++) {
      screens[i].classList.add("hidden");
    }
    screenEl.classList.remove("hidden");

    if (navKey) {
      var navBtns = document.querySelectorAll(".nav-btn[data-nav]");
      for (var b = 0; b < navBtns.length; b++) {
        if (navBtns[b].getAttribute("data-nav") === navKey) {
          navBtns[b].classList.add("active");
        } else {
          navBtns[b].classList.remove("active");
        }
      }
    }
    global.scrollTo(0, 0);
  }

  function goHome() {
    renderHomeScreen();
    showScreen(els.homeScreen, "home");
  }

  function renderHomeScreen() {
    var folders = global.QuizStorage.getFolders();
    els.homeFoldersList.innerHTML = "";

    for (var i = 0; i < folders.length; i++) {
      var folder = folders[i];
      var section = document.createElement("section");
      section.className = "folder-section";

      var heading = document.createElement("h3");
      heading.className = "folder-name";
      heading.textContent = "Thư mục: " + folder.name;
      section.appendChild(heading);

      var exams = global.QuizStorage.getExams(folder.id);
      if (exams.length === 0) {
        var emptyP = document.createElement("p");
        emptyP.className = "empty-folder-msg";
        emptyP.textContent = "Chưa có bài nào. Bấm \"+ Nhập bài mới\" để thêm câu hỏi.";
        section.appendChild(emptyP);
      } else {
        var listDiv = document.createElement("div");
        listDiv.className = "exam-list";

        for (var j = 0; j < exams.length; j++) {
          (function (exam) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "exam-item";

            var titleSpan = document.createElement("span");
            titleSpan.className = "exam-item-title";
            titleSpan.textContent = exam.title;

            var metaDiv = document.createElement("div");
            metaDiv.className = "exam-item-meta";

            var countSpan = document.createElement("span");
            countSpan.textContent = exam.questions.length + " câu";
            metaDiv.appendChild(countSpan);

            var missingCount = countMissingAnswers(exam);
            if (missingCount > 0) {
              var missPill = document.createElement("span");
              missPill.className = "badge-unanswered";
              missPill.textContent = "Thiếu " + missingCount + " đáp án · Chưa thể thi";
              metaDiv.appendChild(missPill);
            } else {
              var latest = global.QuizStorage.getLatestResult(exam.id);
              if (latest) {
                var scorePill = document.createElement("span");
                scorePill.className = "exam-score-pill";
                scorePill.textContent = "Điểm gần nhất: " + latest.score.toFixed(2) + "/10";
                metaDiv.appendChild(scorePill);
              } else {
                var newSpan = document.createElement("span");
                newSpan.textContent = "Chưa làm";
                metaDiv.appendChild(newSpan);
              }
            }

            btn.appendChild(titleSpan);
            btn.appendChild(metaDiv);
            btn.addEventListener("click", function () {
              if (missingCount > 0) {
                var openEdit = global.confirm(
                  'Bài "' +
                    exam.title +
                    '" còn ' +
                    missingCount +
                    ' câu chưa có đáp án nên chưa thể tiến hành thi.\n\nBạn có muốn mở "Sửa câu hỏi" để bổ sung đáp án ngay không?'
                );
                if (openEdit) {
                  openEditExamScreen(exam.id);
                }
                return;
              }
              startQuiz(exam.id);
            });
            listDiv.appendChild(btn);
          })(exams[j]);
        }
        section.appendChild(listDiv);
      }

      els.homeFoldersList.appendChild(section);
    }
  }

  function updateQuizCounter() {
    if (!state.activeExam) return;
    var total = state.activeExam.questions.length;
    var answered = 0;
    for (var i = 0; i < total; i++) {
      var q = state.activeExam.questions[i];
      if (state.quizAnswers[q.id]) answered++;
    }
    els.quizCounter.textContent = "Đã trả lời: " + answered + "/" + total;
  }

  function startQuiz(examId) {
    var exam = global.QuizStorage.getExamById(examId);
    if (!exam) return;

    var missingCount = countMissingAnswers(exam);
    if (missingCount > 0) {
      global.alert(
        'Bài "' +
          exam.title +
          '" còn ' +
          missingCount +
          " câu chưa có đáp án nên chưa thể tiến hành thi."
      );
      return;
    }

    state.activeExam = exam;
    state.quizAnswers = {};
    els.quizTitle.textContent = exam.title;
    els.quizQuestionsList.innerHTML = "";

    for (var i = 0; i < exam.questions.length; i++) {
      (function (index, q) {
        var card = document.createElement("article");
        card.className = "question-card";

        var header = document.createElement("div");
        header.className = "question-header";

        var numSpan = document.createElement("span");
        numSpan.className = "question-number";
        numSpan.textContent = "Câu " + (index + 1);
        header.appendChild(numSpan);

        card.appendChild(header);

        var textP = document.createElement("p");
        textP.className = "question-text";
        textP.textContent = q.text;
        card.appendChild(textP);

        var optionsDiv = document.createElement("div");
        optionsDiv.className = "options-list";

        for (var j = 0; j < q.options.length; j++) {
          (function (opt) {
            var label = document.createElement("label");
            label.className = "option-item";

            var radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "quiz_q_" + index;
            radio.value = opt.key;

            radio.addEventListener("change", function () {
              state.quizAnswers[q.id] = opt.key;
              var siblingLabels = optionsDiv.querySelectorAll(".option-item");
              for (var s = 0; s < siblingLabels.length; s++) {
                siblingLabels[s].classList.remove("selected");
              }
              label.classList.add("selected");
              updateQuizCounter();
            });

            var keySpan = document.createElement("span");
            keySpan.className = "option-key";
            keySpan.textContent = opt.key + ".";

            var optTextSpan = document.createElement("span");
            optTextSpan.className = "option-text";
            optTextSpan.textContent = opt.text;

            label.appendChild(radio);
            label.appendChild(keySpan);
            label.appendChild(optTextSpan);
            optionsDiv.appendChild(label);
          })(q.options[j]);
        }

        card.appendChild(optionsDiv);
        els.quizQuestionsList.appendChild(card);
      })(i, exam.questions[i]);
    }

    updateQuizCounter();
    showScreen(els.quizScreen);
  }

  function gradeExam(exam, userAnswers) {
    var questions = exam.questions || [];
    var correctCount = 0;
    var wrongCount = 0;
    var unansweredCount = 0;
    var ungradedCount = 0;

    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var chosen = userAnswers[q.id] || null;
      if (!chosen) {
        unansweredCount++;
      }
      if (!q.correctKey) {
        ungradedCount++;
        continue;
      }
      if (chosen) {
        if (chosen === q.correctKey) {
          correctCount++;
        } else {
          wrongCount++;
        }
      }
    }

    var gradableCount = questions.length - ungradedCount;
    var score = gradableCount > 0 ? Math.round((correctCount / gradableCount) * 10 * 100) / 100 : 0;

    return {
      score: score,
      correctCount: correctCount,
      wrongCount: wrongCount,
      unansweredCount: unansweredCount,
      ungradedCount: ungradedCount,
      totalCount: questions.length,
      gradableCount: gradableCount,
      submittedAt: new Date().toISOString(),
      answers: Object.assign({}, userAnswers)
    };
  }

  function handleSubmitQuiz() {
    if (!state.activeExam) return;
    var questions = state.activeExam.questions || [];
    var unanswered = 0;
    for (var i = 0; i < questions.length; i++) {
      if (!state.quizAnswers[questions[i].id]) unanswered++;
    }

    if (unanswered > 0) {
      var ok = global.confirm("Còn " + unanswered + " câu chưa làm, vẫn nộp?");
      if (!ok) return;
    }

    var result = gradeExam(state.activeExam, state.quizAnswers);
    global.QuizStorage.saveLatestResult(state.activeExam.id, result);

    state.lastResult = result;
    state.resultFilter = "all";
    renderResultScreen();
    showScreen(els.resultScreen);
  }

  function renderResultScreen() {
    if (!state.activeExam || !state.lastResult) return;
    var res = state.lastResult;

    els.resultTitle.textContent = "Kết quả: " + state.activeExam.title;
    els.resultScore.textContent = res.score.toFixed(2) + " / 10";

    var statsText =
      "Đúng: " +
      res.correctCount +
      "/" +
      res.gradableCount +
      " · Sai: " +
      res.wrongCount +
      " · Bỏ trống: " +
      res.unansweredCount;
    if (res.ungradedCount > 0) {
      statsText += " (" + res.ungradedCount + " câu chưa có đáp án không tính điểm)";
    }
    els.resultStats.textContent = statsText;

    renderResultQuestions();
  }

  function renderResultQuestions() {
    if (!state.activeExam || !state.lastResult) return;

    var filterBtns = els.resultFilters.querySelectorAll(".filter-btn");
    for (var b = 0; b < filterBtns.length; b++) {
      var f = filterBtns[b].getAttribute("data-filter");
      if (f === state.resultFilter) {
        filterBtns[b].classList.add("active");
      } else {
        filterBtns[b].classList.remove("active");
      }
    }

    els.resultQuestionsList.innerHTML = "";
    var questions = state.activeExam.questions || [];
    var answers = state.lastResult.answers || {};
    var renderedCount = 0;

    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var chosen = answers[q.id] || null;
      var isWrong = Boolean(q.correctKey && chosen && chosen !== q.correctKey);
      var isUnanswered = !chosen;

      if (state.resultFilter === "wrong" && !isWrong) continue;
      if (state.resultFilter === "unanswered" && !isUnanswered) continue;

      renderedCount++;

      var card = document.createElement("article");
      card.className = "question-card" + (isUnanswered ? " unanswered" : "");

      var header = document.createElement("div");
      header.className = "question-header";

      var numSpan = document.createElement("span");
      numSpan.className = "question-number";
      numSpan.textContent = "Câu " + (i + 1);
      header.appendChild(numSpan);

      if (isUnanswered) {
        var unansBadge = document.createElement("span");
        unansBadge.className = "badge-unanswered";
        unansBadge.textContent = "Chưa trả lời";
        header.appendChild(unansBadge);
      }

      if (!q.correctKey) {
        var noKeyBadge = document.createElement("span");
        noKeyBadge.className = "badge-note";
        noKeyBadge.textContent = "chưa có đáp án";
        header.appendChild(noKeyBadge);
      }

      card.appendChild(header);

      var textP = document.createElement("p");
      textP.className = "question-text";
      textP.textContent = q.text;
      card.appendChild(textP);

      var optionsDiv = document.createElement("div");
      optionsDiv.className = "options-list";

      for (var j = 0; j < q.options.length; j++) {
        var opt = q.options[j];
        var label = document.createElement("label");
        label.className = "option-item locked";

        if (q.correctKey && opt.key === q.correctKey) {
          label.classList.add("option-correct");
        } else if (chosen && opt.key === chosen && q.correctKey && chosen !== q.correctKey) {
          label.classList.add("option-wrong");
        }

        var radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "res_q_" + i;
        radio.value = opt.key;
        radio.disabled = true;
        radio.checked = chosen === opt.key;

        var keySpan = document.createElement("span");
        keySpan.className = "option-key";
        keySpan.textContent = opt.key + ".";

        var optTextSpan = document.createElement("span");
        optTextSpan.className = "option-text";
        optTextSpan.textContent = opt.text;

        label.appendChild(radio);
        label.appendChild(keySpan);
        label.appendChild(optTextSpan);
        optionsDiv.appendChild(label);
      }

      card.appendChild(optionsDiv);
      els.resultQuestionsList.appendChild(card);
    }

    if (renderedCount === 0) {
      var emptyCard = document.createElement("div");
      emptyCard.className = "card";
      emptyCard.textContent = "Không có câu hỏi nào khớp với bộ lọc này.";
      els.resultQuestionsList.appendChild(emptyCard);
    }
  }

  function showBanner(el, msg, typeClass) {
    if (!msg) {
      el.classList.add("hidden");
      el.textContent = "";
      return;
    }
    el.textContent = msg;
    el.className = "alert " + (typeClass || "alert-success");
  }

  function handleCreateFolder() {
    var name = els.newFolderName.value.trim();
    if (!name) {
      showBanner(els.manageFeedback, "Vui lòng nhập tên thư mục.", "alert-error");
      return;
    }
    try {
      var folder = global.QuizStorage.createFolder(name);
      els.newFolderName.value = "";
      populateFolders();
      renderManageScreen();
      showBanner(els.manageFeedback, 'Đã tạo thư mục "' + folder.name + '".', "alert-success");
    } catch (e) {
      showBanner(els.manageFeedback, e.message, "alert-error");
    }
  }

  function renderManageScreen() {
    var folders = global.QuizStorage.getFolders();
    els.manageFoldersList.innerHTML = "";

    for (var i = 0; i < folders.length; i++) {
      (function (folder) {
        var exams = global.QuizStorage.getExams(folder.id);
        var section = document.createElement("section");
        section.className = "folder-section";

        var header = document.createElement("div");
        header.className = "manage-folder-header";

        var title = document.createElement("h3");
        title.className = "folder-name";
        title.style.margin = "0";
        title.textContent = folder.name + " (" + exams.length + " bài)";

        var folderActions = document.createElement("div");
        folderActions.className = "manage-folder-actions";

        var renameBtn = document.createElement("button");
        renameBtn.type = "button";
        renameBtn.className = "btn btn-secondary btn-sm";
        renameBtn.textContent = "Đổi tên";
        renameBtn.addEventListener("click", function () {
          var nextName = global.prompt("Nhập tên mới cho thư mục:", folder.name);
          if (nextName === null) return;
          try {
            global.QuizStorage.renameFolder(folder.id, nextName);
            populateFolders();
            renderManageScreen();
            showBanner(els.manageFeedback, "Đã đổi tên thư mục.", "alert-success");
          } catch (err) {
            showBanner(els.manageFeedback, err.message, "alert-error");
          }
        });
        folderActions.appendChild(renameBtn);

        if (folder.name !== global.QuizStorage.DEFAULT_FOLDER_NAME) {
          var delFolderBtn = document.createElement("button");
          delFolderBtn.type = "button";
          delFolderBtn.className = "btn btn-danger btn-sm";
          delFolderBtn.textContent = "Xoá thư mục";
          delFolderBtn.addEventListener("click", function () {
            var confirmMsg =
              exams.length > 0
                ? 'Thư mục "' +
                  folder.name +
                  '" có ' +
                  exams.length +
                  " bài. Xoá thư mục sẽ xoá toàn bộ " +
                  exams.length +
                  " bài này. Bạn có chắc muốn xoá?"
                : 'Xoá thư mục "' + folder.name + '"?';
            if (!global.confirm(confirmMsg)) return;
            try {
              global.QuizStorage.deleteFolder(folder.id);
              populateFolders();
              renderManageScreen();
              showBanner(els.manageFeedback, 'Đã xoá thư mục "' + folder.name + '".', "alert-success");
            } catch (err) {
              showBanner(els.manageFeedback, err.message, "alert-error");
            }
          });
          folderActions.appendChild(delFolderBtn);
        }

        header.appendChild(title);
        header.appendChild(folderActions);
        section.appendChild(header);

        if (exams.length === 0) {
          var emptyP = document.createElement("p");
          emptyP.className = "empty-folder-msg";
          emptyP.textContent = "Thư mục trống.";
          section.appendChild(emptyP);
        } else {
          var examList = document.createElement("div");
          examList.className = "exam-list";
          var mergeCheckboxes = [];

          for (var j = 0; j < exams.length; j++) {
            (function (exam) {
              var row = document.createElement("div");
              row.className = "manage-exam-row";

              var left = document.createElement("div");
              left.className = "manage-exam-left";

              if (exams.length >= 2) {
                var cb = document.createElement("input");
                cb.type = "checkbox";
                cb.value = exam.id;
                cb.title = "Chọn để gộp";
                mergeCheckboxes.push(cb);
                left.appendChild(cb);
              }

              var info = document.createElement("div");
              info.className = "manage-exam-info";

              var nameSpan = document.createElement("strong");
              nameSpan.textContent = exam.title;
              info.appendChild(nameSpan);

              var subSpan = document.createElement("span");
              subSpan.className = "manage-exam-sub";
              subSpan.textContent = exam.questions.length + " câu";
              info.appendChild(subSpan);

              left.appendChild(info);
              row.appendChild(left);

              var actions = document.createElement("div");
              actions.className = "manage-exam-actions";

              var editQBtn = document.createElement("button");
              editQBtn.type = "button";
              editQBtn.className = "btn btn-secondary btn-sm";
              editQBtn.textContent = "Sửa câu hỏi";
              editQBtn.addEventListener("click", function () {
                openEditExamScreen(exam.id);
              });
              actions.appendChild(editQBtn);

              var checkJunkBtn = document.createElement("button");
              checkJunkBtn.type = "button";
              checkJunkBtn.className = "btn btn-secondary btn-sm";
              checkJunkBtn.textContent = "Check chữ thừa";
              checkJunkBtn.addEventListener("click", function () {
                handleQuickCleanExamJunk(exam.id, els.manageFeedback, function () {
                  renderManageScreen();
                });
              });
              actions.appendChild(checkJunkBtn);

              var renameExBtn = document.createElement("button");
              renameExBtn.type = "button";
              renameExBtn.className = "btn btn-secondary btn-sm";
              renameExBtn.textContent = "Đổi tên";
              renameExBtn.addEventListener("click", function () {
                var nextTitle = global.prompt("Nhập tên mới cho bài:", exam.title);
                if (nextTitle === null) return;
                try {
                  global.QuizStorage.renameExam(exam.id, nextTitle);
                  populateFolders();
                  renderManageScreen();
                  showBanner(els.manageFeedback, "Đã đổi tên bài.", "alert-success");
                } catch (err) {
                  showBanner(els.manageFeedback, err.message, "alert-error");
                }
              });
              actions.appendChild(renameExBtn);

              if (folders.length > 1) {
                var moveSelect = document.createElement("select");
                moveSelect.className = "form-control";
                moveSelect.style.width = "auto";
                moveSelect.style.padding = "5px 8px";
                moveSelect.style.fontSize = "13px";
                var placeholderOpt = document.createElement("option");
                placeholderOpt.value = "";
                placeholderOpt.textContent = "Chuyển tới...";
                moveSelect.appendChild(placeholderOpt);

                for (var fIdx = 0; fIdx < folders.length; fIdx++) {
                  if (folders[fIdx].id === folder.id) continue;
                  var fOpt = document.createElement("option");
                  fOpt.value = folders[fIdx].id;
                  fOpt.textContent = folders[fIdx].name;
                  moveSelect.appendChild(fOpt);
                }

                moveSelect.addEventListener("change", function () {
                  if (!moveSelect.value) return;
                  try {
                    global.QuizStorage.moveExam(exam.id, moveSelect.value);
                    populateFolders();
                    renderManageScreen();
                    showBanner(els.manageFeedback, 'Đã chuyển bài "' + exam.title + '".', "alert-success");
                  } catch (err) {
                    showBanner(els.manageFeedback, err.message, "alert-error");
                  }
                });
                actions.appendChild(moveSelect);
              }

              var delExBtn = document.createElement("button");
              delExBtn.type = "button";
              delExBtn.className = "btn btn-danger btn-sm";
              delExBtn.textContent = "Xoá";
              delExBtn.addEventListener("click", function () {
                if (!global.confirm('Bạn có chắc muốn xoá bài "' + exam.title + '"?')) return;
                try {
                  global.QuizStorage.deleteExam(exam.id);
                  populateFolders();
                  renderManageScreen();
                  showBanner(els.manageFeedback, 'Đã xoá bài "' + exam.title + '".', "alert-success");
                } catch (err) {
                  showBanner(els.manageFeedback, err.message, "alert-error");
                }
              });
              actions.appendChild(delExBtn);

              row.appendChild(actions);
              examList.appendChild(row);
            })(exams[j]);
          }

          section.appendChild(examList);

          if (exams.length >= 2) {
            var mergeBar = document.createElement("div");
            mergeBar.className = "merge-bar";

            var mergeTitleInput = document.createElement("input");
            mergeTitleInput.type = "text";
            mergeTitleInput.className = "form-control";
            mergeTitleInput.placeholder = "Tên bài mới sau khi gộp...";

            var mergeBtn = document.createElement("button");
            mergeBtn.type = "button";
            mergeBtn.className = "btn btn-primary btn-sm";
            mergeBtn.textContent = "Gộp bài đã chọn";

            mergeBtn.addEventListener("click", function () {
              var selectedIds = [];
              for (var c = 0; c < mergeCheckboxes.length; c++) {
                if (mergeCheckboxes[c].checked) {
                  selectedIds.push(mergeCheckboxes[c].value);
                }
              }
              try {
                var merged = global.QuizStorage.mergeExams(
                  folder.id,
                  selectedIds,
                  mergeTitleInput.value
                );
                populateFolders();
                renderManageScreen();
                var msg =
                  'Đã gộp thành bài "' +
                  merged.exam.title +
                  '" (' +
                  merged.mergedCount +
                  " câu";
                if (merged.skippedCount > 0) {
                  msg += ", bỏ qua " + merged.skippedCount + " câu trùng";
                }
                msg += ").";
                showBanner(els.manageFeedback, msg, "alert-success");
              } catch (err) {
                showBanner(els.manageFeedback, err.message, "alert-error");
              }
            });

            mergeBar.appendChild(mergeTitleInput);
            mergeBar.appendChild(mergeBtn);
            section.appendChild(mergeBar);
          }
        }

        els.manageFoldersList.appendChild(section);
      })(folders[i]);
    }
  }

  function handleQuickCleanExamJunk(examId, feedbackEl, onCleaned) {
    var exam = global.QuizStorage.getExamById(examId);
    if (!exam) return;

    var scan = global.QuizParser.findLmsJunkInExam(exam);
    if (scan.findings.length === 0) {
      showBanner(
        feedbackEl,
        'Bài "' + exam.title + '" sạch, không phát hiện chữ thừa LMS.',
        "alert-success"
      );
      return;
    }

    var previewLines = [];
    var limit = Math.min(5, scan.findings.length);
    for (var i = 0; i < limit; i++) {
      var f = scan.findings[i];
      previewLines.push(
        "- Câu " + f.questionNumber + " (" + f.fieldLabel + "): " + f.removedParts.join(" | ")
      );
    }
    if (scan.findings.length > limit) {
      previewLines.push("... và " + (scan.findings.length - limit) + " vị trí khác.");
    }

    var ok = global.confirm(
      'Phát hiện chữ thừa LMS ở ' +
        scan.findings.length +
        ' vị trí trong bài "' +
        exam.title +
        '":\n\n' +
        previewLines.join("\n") +
        "\n\nBạn có muốn xoá nhanh toàn bộ chữ thừa này không?"
    );
    if (!ok) return;

    try {
      global.QuizStorage.replaceExamQuestionsText(exam.id, scan.cleanedQuestions);
      if (typeof onCleaned === "function") onCleaned();
      showBanner(
        feedbackEl,
        'Đã xoá nhanh chữ thừa LMS ở ' + scan.findings.length + ' vị trí trong bài "' + exam.title + '".',
        "alert-success"
      );
    } catch (err) {
      showBanner(feedbackEl, err.message, "alert-error");
    }
  }

  function openEditExamScreen(examId) {
    state.editingExamId = examId;
    els.editExamFeedback.classList.add("hidden");
    els.editNewQuestionBox.classList.add("hidden");
    els.editNewQuestionBox.innerHTML = "";
    renderEditExamQuestions();
    showScreen(els.editExamScreen, "manage");
  }

  function createEditableOptionsEditor(optionsContainer, radioGroupName, initialOptions, initialCorrectKey) {
    var workingOptions = (initialOptions || []).map(function (opt) {
      return { key: opt.key, text: opt.text || "" };
    });
    if (workingOptions.length === 0) {
      workingOptions = [
        { key: "a", text: "" },
        { key: "b", text: "" },
        { key: "c", text: "" },
        { key: "d", text: "" }
      ];
    }

    var selectedOptionObj = null;
    for (var i = 0; i < workingOptions.length; i++) {
      if (workingOptions[i].key === initialCorrectKey) {
        selectedOptionObj = workingOptions[i];
        break;
      }
    }

    function renderRows() {
      optionsContainer.innerHTML = "";
      for (var idx = 0; idx < workingOptions.length; idx++) {
        workingOptions[idx].key = String.fromCharCode(97 + idx);
        (function (optIdx, optObj) {
          var optRow = document.createElement("div");
          optRow.className = "edit-option-row";

          var radio = document.createElement("input");
          radio.type = "radio";
          radio.name = radioGroupName;
          radio.value = optObj.key;
          radio.checked = selectedOptionObj === optObj;
          radio.title = "Chọn làm đáp án đúng";
          radio.addEventListener("change", function () {
            selectedOptionObj = optObj;
          });

          var keySpan = document.createElement("span");
          keySpan.className = "option-key";
          keySpan.textContent = optObj.key + ".";

          var input = document.createElement("input");
          input.type = "text";
          input.className = "form-control";
          input.value = optObj.text;
          input.placeholder = "Nội dung đáp án " + optObj.key + "...";
          input.addEventListener("input", function () {
            optObj.text = input.value;
          });

          var delOptBtn = document.createElement("button");
          delOptBtn.type = "button";
          delOptBtn.className = "btn btn-danger btn-xs";
          delOptBtn.textContent = "Xoá";
          delOptBtn.title = "Xoá lựa chọn này";
          delOptBtn.addEventListener("click", function () {
            if (workingOptions.length <= 2) {
              showBanner(
                els.editExamFeedback,
                "Mỗi câu hỏi cần ít nhất 2 lựa chọn đáp án.",
                "alert-error"
              );
              return;
            }
            if (selectedOptionObj === optObj) {
              selectedOptionObj = null;
            }
            workingOptions.splice(optIdx, 1);
            renderRows();
          });

          optRow.appendChild(radio);
          optRow.appendChild(keySpan);
          optRow.appendChild(input);
          optRow.appendChild(delOptBtn);
          optionsContainer.appendChild(optRow);
        })(idx, workingOptions[idx]);
      }
    }

    renderRows();

    return {
      addOption: function () {
        if (workingOptions.length >= 10) {
          showBanner(els.editExamFeedback, "Tối đa 10 lựa chọn cho mỗi câu.", "alert-error");
          return;
        }
        workingOptions.push({
          key: String.fromCharCode(97 + workingOptions.length),
          text: ""
        });
        renderRows();
      },
      getData: function () {
        return {
          options: workingOptions.map(function (o, i) {
            return { key: String.fromCharCode(97 + i), text: o.text };
          }),
          correctKey: selectedOptionObj ? selectedOptionObj.key : null
        };
      }
    };
  }

  function openNewQuestionDraft() {
    els.editNewQuestionBox.innerHTML = "";
    els.editNewQuestionBox.classList.remove("hidden");

    var card = document.createElement("article");
    card.className = "question-card";
    card.style.borderColor = "var(--primary)";

    var header = document.createElement("div");
    header.className = "question-header";
    var numSpan = document.createElement("span");
    numSpan.className = "question-number";
    numSpan.textContent = "Thêm câu hỏi mới";
    header.appendChild(numSpan);
    card.appendChild(header);

    var textInput = document.createElement("textarea");
    textInput.className = "textarea-small";
    textInput.rows = 2;
    textInput.placeholder = "Nhập nội dung câu hỏi mới...";
    textInput.style.marginBottom = "10px";
    card.appendChild(textInput);

    var optionsContainer = document.createElement("div");
    card.appendChild(optionsContainer);

    var editor = createEditableOptionsEditor(
      optionsContainer,
      "edit_correct_new",
      [
        { key: "a", text: "" },
        { key: "b", text: "" },
        { key: "c", text: "" },
        { key: "d", text: "" }
      ],
      null
    );

    var actions = document.createElement("div");
    actions.className = "edit-question-actions";

    var addOptBtn = document.createElement("button");
    addOptBtn.type = "button";
    addOptBtn.className = "btn btn-secondary btn-sm";
    addOptBtn.textContent = "+ Thêm đáp án";
    addOptBtn.addEventListener("click", function () {
      editor.addOption();
    });

    var cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-secondary btn-sm";
    cancelBtn.textContent = "Huỷ";
    cancelBtn.addEventListener("click", function () {
      els.editNewQuestionBox.classList.add("hidden");
      els.editNewQuestionBox.innerHTML = "";
    });

    var saveNewBtn = document.createElement("button");
    saveNewBtn.type = "button";
    saveNewBtn.className = "btn btn-primary btn-sm";
    saveNewBtn.textContent = "Lưu câu mới";
    saveNewBtn.addEventListener("click", function () {
      var data = editor.getData();
      try {
        global.QuizStorage.addQuestionToExam(state.editingExamId, {
          text: textInput.value,
          options: data.options,
          correctKey: data.correctKey
        });
        els.editNewQuestionBox.classList.add("hidden");
        els.editNewQuestionBox.innerHTML = "";
        populateFolders();
        renderEditExamQuestions();
        showBanner(
          els.editExamFeedback,
          "Đã thêm câu hỏi mới vào bài (đã xoá điểm lần làm gần nhất).",
          "alert-success"
        );
      } catch (err) {
        showBanner(els.editExamFeedback, err.message, "alert-error");
      }
    });

    actions.appendChild(addOptBtn);
    actions.appendChild(cancelBtn);
    actions.appendChild(saveNewBtn);
    card.appendChild(actions);

    els.editNewQuestionBox.appendChild(card);
    textInput.focus();
  }

  function handleSaveAllEditedQuestions() {
    if (!state.editingExamId || !Array.isArray(state.editQuestionCollectors)) return;
    if (state.editQuestionCollectors.length === 0) return;

    var updatedList = [];
    for (var i = 0; i < state.editQuestionCollectors.length; i++) {
      updatedList.push(state.editQuestionCollectors[i]());
    }

    try {
      global.QuizStorage.updateAllExamQuestions(state.editingExamId, updatedList);
      populateFolders();
      showBanner(
        els.editExamFeedback,
        "Đã lưu toàn bộ " + updatedList.length + " câu hỏi (đã xoá điểm lần làm gần nhất).",
        "alert-success"
      );
      global.scrollTo(0, 0);
    } catch (err) {
      showBanner(els.editExamFeedback, err.message, "alert-error");
    }
  }

  function renderEditExamQuestions() {
    var exam = global.QuizStorage.getExamById(state.editingExamId);
    if (!exam) {
      renderManageScreen();
      showScreen(els.manageScreen, "manage");
      return;
    }

    state.editQuestionCollectors = [];
    els.editExamTitle.textContent = "Sửa bài: " + exam.title + " (" + exam.questions.length + " câu)";
    els.editQuestionsList.innerHTML = "";

    if (exam.questions.length === 0) {
      var emptyCard = document.createElement("div");
      emptyCard.className = "card";
      emptyCard.textContent = 'Bài này chưa có câu hỏi nào. Bấm "+ Thêm câu hỏi mới" ở trên để thêm.';
      els.editQuestionsList.appendChild(emptyCard);
      return;
    }

    for (var i = 0; i < exam.questions.length; i++) {
      (function (idx, q) {
        var card = document.createElement("article");
        card.className = "question-card";

        var header = document.createElement("div");
        header.className = "question-header";
        var numSpan = document.createElement("span");
        numSpan.className = "question-number";
        numSpan.textContent = "Câu " + (idx + 1);
        header.appendChild(numSpan);
        card.appendChild(header);

        var textInput = document.createElement("textarea");
        textInput.className = "textarea-small";
        textInput.rows = 2;
        textInput.value = q.text;
        textInput.style.marginBottom = "10px";
        card.appendChild(textInput);

        var optionsContainer = document.createElement("div");
        card.appendChild(optionsContainer);

        var editor = createEditableOptionsEditor(
          optionsContainer,
          "edit_correct_" + idx,
          q.options,
          q.correctKey
        );

        state.editQuestionCollectors.push(function () {
          var data = editor.getData();
          return {
            id: q.id,
            text: textInput.value,
            options: data.options,
            correctKey: data.correctKey
          };
        });

        var actions = document.createElement("div");
        actions.className = "edit-question-actions";

        var addOptBtn = document.createElement("button");
        addOptBtn.type = "button";
        addOptBtn.className = "btn btn-secondary btn-sm";
        addOptBtn.textContent = "+ Thêm đáp án";
        addOptBtn.addEventListener("click", function () {
          editor.addOption();
        });

        var saveQBtn = document.createElement("button");
        saveQBtn.type = "button";
        saveQBtn.className = "btn btn-primary btn-sm";
        saveQBtn.textContent = "Lưu câu này";
        saveQBtn.addEventListener("click", function () {
          var data = editor.getData();
          try {
            global.QuizStorage.updateExamQuestion(exam.id, idx, {
              id: q.id,
              text: textInput.value,
              options: data.options,
              correctKey: data.correctKey
            });
            showBanner(
              els.editExamFeedback,
              "Đã lưu thay đổi cho Câu " + (idx + 1) + " (đã xoá điểm lần làm gần nhất).",
              "alert-success"
            );
          } catch (err) {
            showBanner(els.editExamFeedback, err.message, "alert-error");
          }
        });

        var delQBtn = document.createElement("button");
        delQBtn.type = "button";
        delQBtn.className = "btn btn-danger btn-sm";
        delQBtn.textContent = "Xoá câu này";
        delQBtn.addEventListener("click", function () {
          if (!global.confirm("Xoá Câu " + (idx + 1) + " khỏi bài?")) return;
          try {
            global.QuizStorage.deleteExamQuestion(exam.id, idx);
            populateFolders();
            renderEditExamQuestions();
            showBanner(
              els.editExamFeedback,
              "Đã xoá Câu " + (idx + 1) + " (đã xoá điểm lần làm gần nhất).",
              "alert-success"
            );
          } catch (err) {
            showBanner(els.editExamFeedback, err.message, "alert-error");
          }
        });

        actions.appendChild(addOptBtn);
        actions.appendChild(delQBtn);
        actions.appendChild(saveQBtn);
        card.appendChild(actions);
        els.editQuestionsList.appendChild(card);
      })(i, exam.questions[i]);
    }
  }

  function renderBackupWarnings() {
    var exams = global.QuizStorage.getExams();
    var incomplete = [];
    for (var i = 0; i < exams.length; i++) {
      var missing = countMissingAnswers(exams[i]);
      if (missing > 0) {
        incomplete.push({
          title: exams[i].title,
          missing: missing,
          total: exams[i].questions.length
        });
      }
    }

    els.backupIncompleteWarning.innerHTML = "";
    if (incomplete.length === 0) {
      els.backupIncompleteWarning.classList.add("hidden");
      return;
    }

    var heading = document.createElement("strong");
    heading.textContent =
      "Cảnh báo: Có " +
      incomplete.length +
      " bài đang thiếu đáp án và chưa thể tiến hành thi:";
    els.backupIncompleteWarning.appendChild(heading);

    var ul = document.createElement("ul");
    for (var j = 0; j < incomplete.length; j++) {
      var li = document.createElement("li");
      li.textContent =
        incomplete[j].title +
        " (thiếu " +
        incomplete[j].missing +
        "/" +
        incomplete[j].total +
        " đáp án)";
      ul.appendChild(li);
    }
    els.backupIncompleteWarning.appendChild(ul);
    els.backupIncompleteWarning.classList.remove("hidden");
  }

  function handleExportBackup() {
    var data = global.QuizStorage.exportBackupData();
    var jsonStr = JSON.stringify(data, null, 2);
    var blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var datePart = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = "backup-quiz-" + datePart + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showBanner(
      els.backupFeedback,
      "Đã xuất file backup (" + data.folders.length + " thư mục, " + data.exams.length + " bài).",
      "alert-success"
    );
  }

  function handleImportBackup() {
    var file = els.importBackupFile.files && els.importBackupFile.files[0];
    if (!file) {
      showBanner(els.backupFeedback, "Vui lòng chọn một file JSON trước khi nhập.", "alert-error");
      return;
    }

    var mode = els.importModeOverwrite.checked ? "overwrite" : "merge";
    if (mode === "overwrite") {
      var confirmed = global.confirm(
        "Ghi đè toàn bộ thư mục, bài thi và kết quả hiện có? (API key và cài đặt hiện tại vẫn được giữ nguyên)"
      );
      if (!confirmed) return;
    }

    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try {
        parsed = JSON.parse(reader.result);
      } catch (e) {
        showBanner(els.backupFeedback, "File không đúng định dạng JSON.", "alert-error");
        return;
      }

      try {
        var res = global.QuizStorage.importBackupData(parsed, mode);
        populateFolders();
        renderHomeScreen();
        renderBackupWarnings();
        els.importBackupFile.value = "";
        var msg =
          mode === "overwrite"
            ? "Đã ghi đè dữ liệu: " + res.addedFolders + " thư mục, " + res.addedExams + " bài."
            : "Đã gộp dữ liệu: thêm " +
              res.addedFolders +
              " thư mục, " +
              res.addedExams +
              " bài" +
              (res.skippedExams > 0 ? " (bỏ qua " + res.skippedExams + " bài trùng ID)" : "") +
              ".";
        showBanner(els.backupFeedback, msg, "alert-success");
      } catch (err) {
        showBanner(els.backupFeedback, "Lỗi nhập dữ liệu: " + err.message, "alert-error");
      }
    };
    reader.onerror = function () {
      showBanner(els.backupFeedback, "Không thể đọc file đã chọn.", "alert-error");
    };
    reader.readAsText(file, "UTF-8");
  }

  function init() {
    initElements();
    populateFolders();
    syncModeVisibility();
    renderQuotaBar();
    renderHomeScreen();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
