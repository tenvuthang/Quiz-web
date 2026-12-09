(function (global) {
  "use strict";

  var KEYS = {
    FOLDERS: "quizapp.folders",
    EXAMS: "quizapp.exams",
    RESULTS: "quizapp.results",
    SETTINGS: "quizapp.settings",
    QUOTA: "quizapp.quota"
  };

  var DEFAULT_FOLDER_NAME = "Mặc định";
  var DEFAULT_TIMEZONE = "America/Los_Angeles";

  function generateId(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  var lastSettingsReadError = false;

  function readJson(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      if (key === KEYS.SETTINGS) {
        lastSettingsReadError = true;
      }
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function normalizeTextForDup(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function sanitizeQuestionForSave(q) {
    return {
      id: q.id || generateId("q"),
      text: String(q.text || "").trim(),
      options: Array.isArray(q.options)
        ? q.options.map(function (opt) {
            return {
              key: String(opt.key || "").toLowerCase(),
              text: String(opt.text || "").trim()
            };
          })
        : [],
      correctKey: q.correctKey ? String(q.correctKey).toLowerCase() : null
    };
  }

  function ensureDefaultFolder() {
    var folders = readJson(KEYS.FOLDERS, []);
    if (!Array.isArray(folders) || folders.length === 0) {
      folders = [{ id: generateId("folder"), name: DEFAULT_FOLDER_NAME }];
      writeJson(KEYS.FOLDERS, folders);
    }
    return folders;
  }

  function getFolders() {
    return ensureDefaultFolder();
  }

  function createFolder(name) {
    var trimmed = String(name || "").trim();
    if (!trimmed) {
      throw new Error("Tên thư mục không được để trống.");
    }
    var folders = getFolders();
    var folder = { id: generateId("folder"), name: trimmed };
    folders.push(folder);
    if (!writeJson(KEYS.FOLDERS, folders)) {
      throw new Error("Không thể lưu thư mục vào localStorage.");
    }
    return folder;
  }

  function renameFolder(folderId, newName) {
    var trimmed = String(newName || "").trim();
    if (!trimmed) {
      throw new Error("Tên thư mục không được để trống.");
    }
    var folders = getFolders();
    var found = null;
    for (var i = 0; i < folders.length; i++) {
      if (folders[i].id === folderId) {
        folders[i].name = trimmed;
        found = folders[i];
        break;
      }
    }
    if (!found) {
      throw new Error("Không tìm thấy thư mục.");
    }
    writeJson(KEYS.FOLDERS, folders);
    return found;
  }

  function deleteFolder(folderId) {
    var folders = getFolders();
    var target = null;
    var nextFolders = [];
    for (var i = 0; i < folders.length; i++) {
      if (folders[i].id === folderId) {
        target = folders[i];
      } else {
        nextFolders.push(folders[i]);
      }
    }
    if (!target) {
      throw new Error("Không tìm thấy thư mục.");
    }
    if (target.name === DEFAULT_FOLDER_NAME) {
      throw new Error('Không thể xoá thư mục "Mặc định".');
    }

    var exams = getExams();
    var removedExamIds = {};
    var nextExams = [];
    for (var j = 0; j < exams.length; j++) {
      if (exams[j].folderId === folderId) {
        removedExamIds[exams[j].id] = true;
      } else {
        nextExams.push(exams[j]);
      }
    }

    var resultsMap = readJson(KEYS.RESULTS, {});
    if (resultsMap && typeof resultsMap === "object") {
      for (var id in removedExamIds) {
        if (Object.prototype.hasOwnProperty.call(removedExamIds, id)) {
          delete resultsMap[id];
        }
      }
      writeJson(KEYS.RESULTS, resultsMap);
    }

    writeJson(KEYS.FOLDERS, nextFolders);
    writeJson(KEYS.EXAMS, nextExams);
    return { deletedExamsCount: Object.keys(removedExamIds).length };
  }

  function getExams(folderId) {
    var exams = readJson(KEYS.EXAMS, []);
    if (!Array.isArray(exams)) exams = [];
    if (folderId) {
      return exams.filter(function (ex) {
        return ex.folderId === folderId;
      });
    }
    return exams;
  }

  function getExamById(examId) {
    var exams = getExams();
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) return exams[i];
    }
    return null;
  }

  function saveNewExam(folderId, title, questions) {
    var exams = getExams();
    var cleanQuestions = (questions || []).map(sanitizeQuestionForSave);
    var exam = {
      id: generateId("exam"),
      folderId: folderId,
      title: String(title || "").trim() || "Bài trắc nghiệm mới",
      createdAt: new Date().toISOString(),
      questions: cleanQuestions
    };
    exams.push(exam);
    if (!writeJson(KEYS.EXAMS, exams)) {
      throw new Error("Không thể lưu dữ liệu vào localStorage.");
    }
    return {
      exam: exam,
      addedCount: cleanQuestions.length,
      skippedCount: 0
    };
  }

  function addQuestionsToExam(examId, newQuestions) {
    var exams = getExams();
    var targetIndex = -1;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        targetIndex = i;
        break;
      }
    }
    if (targetIndex === -1) {
      throw new Error("Không tìm thấy bài đã chọn.");
    }

    var exam = exams[targetIndex];
    if (!Array.isArray(exam.questions)) exam.questions = [];

    var existingSet = {};
    for (var j = 0; j < exam.questions.length; j++) {
      existingSet[normalizeTextForDup(exam.questions[j].text)] = true;
    }

    var addedCount = 0;
    var skippedCount = 0;
    var list = newQuestions || [];

    for (var k = 0; k < list.length; k++) {
      var cleanQ = sanitizeQuestionForSave(list[k]);
      var norm = normalizeTextForDup(cleanQ.text);
      if (norm && existingSet[norm]) {
        skippedCount++;
      } else {
        if (norm) existingSet[norm] = true;
        exam.questions.push(cleanQ);
        addedCount++;
      }
    }

    exams[targetIndex] = exam;
    if (!writeJson(KEYS.EXAMS, exams)) {
      throw new Error("Không thể lưu dữ liệu vào localStorage.");
    }

    return {
      exam: exam,
      addedCount: addedCount,
      skippedCount: skippedCount
    };
  }

  function getSettings() {
    lastSettingsReadError = false;
    var settings = readJson(KEYS.SETTINGS, null);
    if (!settings || typeof settings !== "object") {
      return {
        apiKey: "",
        model: "",
        dailyLimit: null,
        resetTimezone: DEFAULT_TIMEZONE
      };
    }
    var limitVal = parseInt(settings.dailyLimit, 10);
    return {
      apiKey: typeof settings.apiKey === "string" ? settings.apiKey : "",
      model: typeof settings.model === "string" ? settings.model : "",
      dailyLimit: !isNaN(limitVal) && limitVal > 0 ? limitVal : null,
      resetTimezone:
        typeof settings.resetTimezone === "string" && settings.resetTimezone.trim()
          ? settings.resetTimezone.trim()
          : DEFAULT_TIMEZONE
    };
  }

  function saveSettings(settings) {
    var limitVal = settings && settings.dailyLimit !== "" && settings.dailyLimit !== null && settings.dailyLimit !== undefined
      ? parseInt(settings.dailyLimit, 10)
      : NaN;
    var next = {
      apiKey: settings && typeof settings.apiKey === "string" ? settings.apiKey.trim() : "",
      model: settings && typeof settings.model === "string" ? settings.model.trim() : "",
      dailyLimit: !isNaN(limitVal) && limitVal > 0 ? limitVal : null,
      resetTimezone:
        settings && typeof settings.resetTimezone === "string" && settings.resetTimezone.trim()
          ? settings.resetTimezone.trim()
          : DEFAULT_TIMEZONE
    };
    if (!writeJson(KEYS.SETTINGS, next)) {
      throw new Error("Không thể lưu cài đặt vào localStorage.");
    }
    return next;
  }

  function clearApiKey() {
    var current = getSettings();
    current.apiKey = "";
    return saveSettings(current);
  }

  function hasMaskedChars(key) {
    return typeof key === "string" && /[•*]/.test(key);
  }

  function hadSettingsReadError() {
    return lastSettingsReadError;
  }

  function maskApiKey(key) {
    if (!key || typeof key !== "string") return "";
    var trimmed = key.trim();
    if (!trimmed) return "";
    if (trimmed.length <= 8) return "••••••••";
    return trimmed.slice(0, 4) + "••••••••" + trimmed.slice(-4);
  }

  function getDateKeyForTimezone(tz) {
    var timezone = tz || DEFAULT_TIMEZONE;
    try {
      var fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      });
      return fmt.format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function getQuota(tz) {
    var settingsTz = tz || getSettings().resetTimezone || DEFAULT_TIMEZONE;
    var today = getDateKeyForTimezone(settingsTz);
    var q = readJson(KEYS.QUOTA, null);
    if (!q || typeof q !== "object" || q.date !== today) {
      var fresh = {
        date: today,
        used: 0,
        tokens: 0,
        exhausted: false
      };
      writeJson(KEYS.QUOTA, fresh);
      return fresh;
    }
    return {
      date: q.date,
      used: typeof q.used === "number" && !isNaN(q.used) && q.used >= 0 ? q.used : 0,
      tokens: typeof q.tokens === "number" && !isNaN(q.tokens) && q.tokens >= 0 ? q.tokens : 0,
      exhausted: Boolean(q.exhausted)
    };
  }

  function recordApiCall(info, tz) {
    var current = getQuota(tz);
    current.used += 1;
    if (info && typeof info.tokens === "number" && info.tokens > 0) {
      current.tokens += info.tokens;
    }
    if (info && info.is429) {
      current.exhausted = true;
    }
    writeJson(KEYS.QUOTA, current);
    return current;
  }

  function resetQuota(tz) {
    var settingsTz = tz || getSettings().resetTimezone || DEFAULT_TIMEZONE;
    var fresh = {
      date: getDateKeyForTimezone(settingsTz),
      used: 0,
      tokens: 0,
      exhausted: false
    };
    writeJson(KEYS.QUOTA, fresh);
    return fresh;
  }

  function getLatestResult(examId) {
    if (!examId) return null;
    var map = readJson(KEYS.RESULTS, {});
    if (!map || typeof map !== "object") return null;
    return Object.prototype.hasOwnProperty.call(map, examId) ? map[examId] : null;
  }

  function saveLatestResult(examId, resultData) {
    if (!examId || !resultData) return null;
    var map = readJson(KEYS.RESULTS, {});
    if (!map || typeof map !== "object") map = {};
    var entry = {
      score: typeof resultData.score === "number" ? resultData.score : 0,
      correctCount: typeof resultData.correctCount === "number" ? resultData.correctCount : 0,
      wrongCount: typeof resultData.wrongCount === "number" ? resultData.wrongCount : 0,
      unansweredCount: typeof resultData.unansweredCount === "number" ? resultData.unansweredCount : 0,
      totalCount: typeof resultData.totalCount === "number" ? resultData.totalCount : 0,
      gradableCount: typeof resultData.gradableCount === "number" ? resultData.gradableCount : 0,
      submittedAt: resultData.submittedAt || new Date().toISOString(),
      answers: resultData.answers && typeof resultData.answers === "object" ? resultData.answers : {}
    };
    map[examId] = entry;
    writeJson(KEYS.RESULTS, map);
    return entry;
  }

  function clearLatestResult(examId) {
    if (!examId) return;
    var map = readJson(KEYS.RESULTS, {});
    if (map && typeof map === "object" && Object.prototype.hasOwnProperty.call(map, examId)) {
      delete map[examId];
      writeJson(KEYS.RESULTS, map);
    }
  }

  function renameExam(examId, newTitle) {
    var trimmed = String(newTitle || "").trim();
    if (!trimmed) {
      throw new Error("Tên bài không được để trống.");
    }
    var exams = getExams();
    var found = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exams[i].title = trimmed;
        found = exams[i];
        break;
      }
    }
    if (!found) throw new Error("Không tìm thấy bài.");
    writeJson(KEYS.EXAMS, exams);
    return found;
  }

  function moveExam(examId, targetFolderId) {
    var folders = getFolders();
    var folderExists = folders.some(function (f) {
      return f.id === targetFolderId;
    });
    if (!folderExists) {
      throw new Error("Thư mục đích không tồn tại.");
    }
    var exams = getExams();
    var found = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exams[i].folderId = targetFolderId;
        found = exams[i];
        break;
      }
    }
    if (!found) throw new Error("Không tìm thấy bài.");
    writeJson(KEYS.EXAMS, exams);
    return found;
  }

  function deleteExam(examId) {
    var exams = getExams();
    var nextExams = [];
    var removed = false;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        removed = true;
      } else {
        nextExams.push(exams[i]);
      }
    }
    if (!removed) throw new Error("Không tìm thấy bài.");
    writeJson(KEYS.EXAMS, nextExams);
    clearLatestResult(examId);
  }

  function mergeExams(folderId, examIds, newTitle) {
    var trimmedTitle = String(newTitle || "").trim();
    if (!trimmedTitle) {
      throw new Error("Vui lòng nhập tên cho bài sau khi gộp.");
    }
    if (!Array.isArray(examIds) || examIds.length < 2) {
      throw new Error("Vui lòng chọn ít nhất 2 bài trong cùng thư mục để gộp.");
    }

    var idSet = {};
    for (var i = 0; i < examIds.length; i++) {
      idSet[examIds[i]] = true;
    }

    var exams = getExams(folderId);
    var selected = exams.filter(function (ex) {
      return Boolean(idSet[ex.id]);
    });
    if (selected.length < 2) {
      throw new Error("Các bài được chọn phải nằm trong cùng một thư mục.");
    }

    var seenText = {};
    var mergedQuestions = [];
    var skippedCount = 0;

    for (var e = 0; e < selected.length; e++) {
      var qs = selected[e].questions || [];
      for (var qIdx = 0; qIdx < qs.length; qIdx++) {
        var clean = sanitizeQuestionForSave(qs[qIdx]);
        clean.id = generateId("q");
        var norm = normalizeTextForDup(clean.text);
        if (norm && seenText[norm]) {
          skippedCount++;
        } else {
          if (norm) seenText[norm] = true;
          mergedQuestions.push(clean);
        }
      }
    }

    var saved = saveNewExam(folderId, trimmedTitle, mergedQuestions);
    return {
      exam: saved.exam,
      mergedCount: mergedQuestions.length,
      skippedCount: skippedCount
    };
  }

  function updateExamQuestion(examId, questionIndex, updatedQuestion) {
    var exams = getExams();
    var exam = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exam = exams[i];
        break;
      }
    }
    if (!exam || !Array.isArray(exam.questions) || !exam.questions[questionIndex]) {
      throw new Error("Không tìm thấy câu hỏi cần sửa.");
    }
    var sanitized = sanitizeQuestionForSave(updatedQuestion);
    sanitized.id = exam.questions[questionIndex].id || sanitized.id;
    exam.questions[questionIndex] = sanitized;
    writeJson(KEYS.EXAMS, exams);
    clearLatestResult(examId);
    return exam;
  }

  function deleteExamQuestion(examId, questionIndex) {
    var exams = getExams();
    var exam = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exam = exams[i];
        break;
      }
    }
    if (!exam || !Array.isArray(exam.questions) || !exam.questions[questionIndex]) {
      throw new Error("Không tìm thấy câu hỏi cần xoá.");
    }
    exam.questions.splice(questionIndex, 1);
    writeJson(KEYS.EXAMS, exams);
    clearLatestResult(examId);
    return exam;
  }

  function addQuestionToExam(examId, newQuestion) {
    var exams = getExams();
    var exam = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exam = exams[i];
        break;
      }
    }
    if (!exam) {
      throw new Error("Không tìm thấy bài thi.");
    }
    if (!Array.isArray(exam.questions)) exam.questions = [];
    var sanitized = sanitizeQuestionForSave(newQuestion);
    if (!sanitized.text) {
      throw new Error("Nội dung câu hỏi không được để trống.");
    }
    if (!Array.isArray(sanitized.options) || sanitized.options.length < 2) {
      throw new Error("Câu hỏi cần ít nhất 2 lựa chọn đáp án.");
    }
    exam.questions.push(sanitized);
    writeJson(KEYS.EXAMS, exams);
    clearLatestResult(examId);
    return exam;
  }

  function replaceExamQuestionsText(examId, cleanedQuestions) {
    var exams = getExams();
    var exam = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exam = exams[i];
        break;
      }
    }
    if (!exam) {
      throw new Error("Không tìm thấy bài thi.");
    }
    exam.questions = (cleanedQuestions || []).map(sanitizeQuestionForSave);
    writeJson(KEYS.EXAMS, exams);
    return exam;
  }

  function updateAllExamQuestions(examId, updatedQuestions) {
    var exams = getExams();
    var exam = null;
    for (var i = 0; i < exams.length; i++) {
      if (exams[i].id === examId) {
        exam = exams[i];
        break;
      }
    }
    if (!exam) {
      throw new Error("Không tìm thấy bài thi.");
    }
    exam.questions = (updatedQuestions || []).map(sanitizeQuestionForSave);
    writeJson(KEYS.EXAMS, exams);
    clearLatestResult(examId);
    return exam;
  }

  function exportBackupData() {
    var rawResults = readJson(KEYS.RESULTS, {});
    var cleanResults = rawResults && typeof rawResults === "object" && !Array.isArray(rawResults) ? rawResults : {};
    return {
      app: "quiz-offline",
      version: 1,
      exportedAt: new Date().toISOString(),
      folders: getFolders(),
      exams: getExams(),
      results: cleanResults
    };
  }

  function validateBackupData(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "File không phải đối tượng JSON hợp lệ." };
    }
    if (!Array.isArray(raw.folders) || !Array.isArray(raw.exams)) {
      return { ok: false, error: "File thiếu danh sách thư mục (folders) hoặc bài thi (exams)." };
    }

    for (var i = 0; i < raw.folders.length; i++) {
      var f = raw.folders[i];
      if (!f || typeof f !== "object" || typeof f.id !== "string" || typeof f.name !== "string") {
        return { ok: false, error: "Dữ liệu thư mục ở vị trí " + (i + 1) + " không hợp lệ." };
      }
    }

    for (var j = 0; j < raw.exams.length; j++) {
      var ex = raw.exams[j];
      if (
        !ex ||
        typeof ex !== "object" ||
        typeof ex.id !== "string" ||
        typeof ex.folderId !== "string" ||
        typeof ex.title !== "string" ||
        !Array.isArray(ex.questions)
      ) {
        return { ok: false, error: "Dữ liệu bài thi ở vị trí " + (j + 1) + " không hợp lệ." };
      }
    }

    if (raw.results !== undefined && (typeof raw.results !== "object" || Array.isArray(raw.results) || raw.results === null)) {
      return { ok: false, error: "Dữ liệu kết quả (results) không hợp lệ." };
    }

    return { ok: true };
  }

  function importBackupData(raw, mode) {
    var check = validateBackupData(raw);
    if (!check.ok) {
      throw new Error(check.error);
    }

    var incomingFolders = raw.folders.map(function (f) {
      return { id: String(f.id), name: String(f.name).trim() || "Thư mục" };
    });
    var incomingExams = raw.exams.map(function (ex) {
      return {
        id: String(ex.id),
        folderId: String(ex.folderId),
        title: String(ex.title).trim() || "Bài trắc nghiệm",
        createdAt: typeof ex.createdAt === "string" ? ex.createdAt : new Date().toISOString(),
        questions: (ex.questions || []).map(sanitizeQuestionForSave)
      };
    });
    var incomingResults = raw.results && typeof raw.results === "object" ? raw.results : {};

    if (mode === "overwrite") {
      var finalFolders = incomingFolders.slice();
      var hasDefault = finalFolders.some(function (f) {
        return f.name === DEFAULT_FOLDER_NAME;
      });
      if (!hasDefault) {
        finalFolders.unshift({ id: generateId("folder"), name: DEFAULT_FOLDER_NAME });
      }

      var validFolderIds = {};
      for (var vf = 0; vf < finalFolders.length; vf++) {
        validFolderIds[finalFolders[vf].id] = true;
      }
      var defaultFolderId = finalFolders[0].id;
      for (var df = 0; df < finalFolders.length; df++) {
        if (finalFolders[df].name === DEFAULT_FOLDER_NAME) {
          defaultFolderId = finalFolders[df].id;
          break;
        }
      }

      var finalExams = incomingExams.map(function (ex) {
        if (!validFolderIds[ex.folderId]) ex.folderId = defaultFolderId;
        return ex;
      });

      var finalResults = {};
      for (var fe = 0; fe < finalExams.length; fe++) {
        var exId = finalExams[fe].id;
        if (Object.prototype.hasOwnProperty.call(incomingResults, exId)) {
          finalResults[exId] = incomingResults[exId];
        }
      }

      writeJson(KEYS.FOLDERS, finalFolders);
      writeJson(KEYS.EXAMS, finalExams);
      writeJson(KEYS.RESULTS, finalResults);
      return {
        addedFolders: finalFolders.length,
        addedExams: finalExams.length,
        skippedExams: 0
      };
    }

    // Merge mode
    var curFolders = getFolders();
    var folderIdSet = {};
    var fallbackFolderId = curFolders[0].id;
    for (var cf = 0; cf < curFolders.length; cf++) {
      folderIdSet[curFolders[cf].id] = true;
      if (curFolders[cf].name === DEFAULT_FOLDER_NAME) {
        fallbackFolderId = curFolders[cf].id;
      }
    }

    var addedFolders = 0;
    for (var inf = 0; inf < incomingFolders.length; inf++) {
      if (!folderIdSet[incomingFolders[inf].id]) {
        folderIdSet[incomingFolders[inf].id] = true;
        curFolders.push(incomingFolders[inf]);
        addedFolders++;
      }
    }

    var curExams = getExams();
    var examIdSet = {};
    for (var ce = 0; ce < curExams.length; ce++) {
      examIdSet[curExams[ce].id] = true;
    }

    var curResults = readJson(KEYS.RESULTS, {});
    if (!curResults || typeof curResults !== "object" || Array.isArray(curResults)) curResults = {};

    var addedExams = 0;
    var skippedExams = 0;
    for (var ine = 0; ine < incomingExams.length; ine++) {
      var cand = incomingExams[ine];
      if (examIdSet[cand.id]) {
        skippedExams++;
        continue;
      }
      if (!folderIdSet[cand.folderId]) {
        cand.folderId = fallbackFolderId;
      }
      examIdSet[cand.id] = true;
      curExams.push(cand);
      addedExams++;

      if (Object.prototype.hasOwnProperty.call(incomingResults, cand.id)) {
        curResults[cand.id] = incomingResults[cand.id];
      }
    }

    writeJson(KEYS.FOLDERS, curFolders);
    writeJson(KEYS.EXAMS, curExams);
    writeJson(KEYS.RESULTS, curResults);
    return {
      addedFolders: addedFolders,
      addedExams: addedExams,
      skippedExams: skippedExams
    };
  }

  global.QuizStorage = {
    DEFAULT_FOLDER_NAME: DEFAULT_FOLDER_NAME,
    DEFAULT_TIMEZONE: DEFAULT_TIMEZONE,
    generateId: generateId,
    getFolders: getFolders,
    createFolder: createFolder,
    renameFolder: renameFolder,
    deleteFolder: deleteFolder,
    getExams: getExams,
    getExamById: getExamById,
    saveNewExam: saveNewExam,
    addQuestionsToExam: addQuestionsToExam,
    renameExam: renameExam,
    moveExam: moveExam,
    deleteExam: deleteExam,
    mergeExams: mergeExams,
    updateExamQuestion: updateExamQuestion,
    deleteExamQuestion: deleteExamQuestion,
    addQuestionToExam: addQuestionToExam,
    replaceExamQuestionsText: replaceExamQuestionsText,
    updateAllExamQuestions: updateAllExamQuestions,
    getLatestResult: getLatestResult,
    saveLatestResult: saveLatestResult,
    clearLatestResult: clearLatestResult,
    exportBackupData: exportBackupData,
    validateBackupData: validateBackupData,
    importBackupData: importBackupData,
    getSettings: getSettings,
    hadSettingsReadError: hadSettingsReadError,
    saveSettings: saveSettings,
    clearApiKey: clearApiKey,
    hasMaskedChars: hasMaskedChars,
    maskApiKey: maskApiKey,
    getDateKeyForTimezone: getDateKeyForTimezone,
    getQuota: getQuota,
    recordApiCall: recordApiCall,
    resetQuota: resetQuota
  };
})(window);
