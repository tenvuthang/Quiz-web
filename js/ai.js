(function (global) {
  "use strict";

  var DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
  var BATCH_SIZE = 25;
  var RETRY_DELAY_MS = 3000;

  function delay(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function buildEndpointUrl(model) {
    return (
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent"
    );
  }

  function extractTokenCount(jsonBody) {
    if (!jsonBody || typeof jsonBody !== "object") return 0;
    var meta = jsonBody.usageMetadata;
    if (!meta || typeof meta !== "object") return 0;
    if (typeof meta.totalTokenCount === "number" && meta.totalTokenCount > 0) {
      return meta.totalTokenCount;
    }
    var promptT = typeof meta.promptTokenCount === "number" ? meta.promptTokenCount : 0;
    var candT = typeof meta.candidatesTokenCount === "number" ? meta.candidatesTokenCount : 0;
    return promptT + candT;
  }

  function notifyApiCall(onApiCall, info) {
    if (typeof onApiCall === "function") {
      try {
        onApiCall(info);
      } catch (e) {
        // Ignore callback errors
      }
    }
  }

  function buildPrompt(batchItems) {
    var lines = [
      "Bạn là trợ lý giải câu hỏi trắc nghiệm.",
      "Hãy chọn đúng MỘT đáp án đúng nhất cho mỗi câu hỏi dưới đây.",
      "Chỉ trả về kết quả dạng mảng JSON gồm các object {\"n\": số_câu, \"a\": \"chữ_cái_đáp_án\"}, KHÔNG giải thích thêm.",
      ""
    ];

    for (var i = 0; i < batchItems.length; i++) {
      var item = batchItems[i];
      var q = item.question;
      lines.push("Câu " + item.n + ": " + q.text);
      for (var j = 0; j < q.options.length; j++) {
        var opt = q.options[j];
        lines.push(opt.key + ". " + opt.text);
      }
      lines.push("");
    }

    return lines.join("\n");
  }

  function validateBatchOutput(rawTextOrParsed, batchItems) {
    var parsed = rawTextOrParsed;
    if (typeof rawTextOrParsed === "string") {
      try {
        parsed = JSON.parse(rawTextOrParsed);
      } catch (e) {
        return {
          ok: false,
          error: "Phản hồi từ AI không đúng định dạng JSON.",
          map: {},
          failed: batchItems.map(function (item) {
            return { n: item.n, reason: "Phản hồi từ AI không đúng định dạng JSON." };
          })
        };
      }
    }

    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        error: "Phản hồi từ AI không phải mảng JSON hợp lệ.",
        map: {},
        failed: batchItems.map(function (item) {
          return { n: item.n, reason: "Phản hồi từ AI không phải mảng JSON hợp lệ." };
        })
      };
    }

    var batchByNum = {};
    for (var i = 0; i < batchItems.length; i++) {
      batchByNum[batchItems[i].n] = batchItems[i].question;
    }

    var validMap = {};
    var invalidReasonByNum = {};

    for (var k = 0; k < parsed.length; k++) {
      var entry = parsed[k];
      if (!entry || typeof entry !== "object") continue;

      var n = entry.n;
      if (typeof n !== "number" || Math.floor(n) !== n) continue;
      var question = batchByNum[n];
      if (!question) continue;

      var ans = typeof entry.a === "string" ? entry.a.trim().toLowerCase() : "";
      var isValidKey = question.options.some(function (opt) {
        return opt.key === ans;
      });

      if (isValidKey) {
        validMap[n] = ans;
        delete invalidReasonByNum[n];
      } else if (!Object.prototype.hasOwnProperty.call(validMap, n)) {
        invalidReasonByNum[n] = "AI trả về đáp án không hợp lệ" + (ans ? " ('" + ans + "')" : "") + ".";
      }
    }

    var failed = [];
    for (var m = 0; m < batchItems.length; m++) {
      var num = batchItems[m].n;
      if (!Object.prototype.hasOwnProperty.call(validMap, num)) {
        failed.push({
          n: num,
          reason: invalidReasonByNum[num] || "AI không trả về đáp án cho câu này."
        });
      }
    }

    return {
      ok: true,
      error: null,
      map: validMap,
      failed: failed
    };
  }

  function extractResponseText(data) {
    if (
      !data ||
      !Array.isArray(data.candidates) ||
      data.candidates.length === 0 ||
      !data.candidates[0].content ||
      !Array.isArray(data.candidates[0].content.parts) ||
      data.candidates[0].content.parts.length === 0
    ) {
      return null;
    }
    var text = data.candidates[0].content.parts[0].text;
    return typeof text === "string" ? text : null;
  }

  async function callGeminiBatch(batchItems, apiKey, model, allowRetryTransient, onApiCall) {
    var url = buildEndpointUrl(model);

    var payload = {
      contents: [
        {
          role: "user",
          parts: [{ text: buildPrompt(batchItems) }]
        }
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              n: { type: "INTEGER" },
              a: { type: "STRING" }
            },
            required: ["n", "a"]
          }
        }
      }
    };

    var response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(payload)
      });
    } catch (networkErr) {
      return {
        ok: false,
        error: "Lỗi kết nối mạng. Vui lòng kiểm tra Internet và thử lại."
      };
    }

    if (response.status === 429) {
      notifyApiCall(onApiCall, { tokens: 0, is429: true });
      if (allowRetryTransient) {
        await delay(RETRY_DELAY_MS);
        return callGeminiBatch(batchItems, apiKey, model, false, onApiCall);
      }
      return {
        ok: false,
        error: "Hết hạn mức (quota) hoặc gửi quá nhiều yêu cầu (HTTP 429). Vui lòng thử lại sau."
      };
    }

    if (response.status === 503) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      if (allowRetryTransient) {
        await delay(RETRY_DELAY_MS);
        return callGeminiBatch(batchItems, apiKey, model, false, onApiCall);
      }
      return {
        ok: false,
        error: "Máy chủ Gemini đang quá tải (HTTP 503). Vui lòng thử lại sau ít phút."
      };
    }

    if (response.status === 400 || response.status === 403) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      return {
        ok: false,
        error:
          "API key không hợp lệ hoặc bị từ chối (HTTP " +
          response.status +
          "). Vui lòng kiểm tra lại key và tên model trong Cài đặt."
      };
    }

    if (!response.ok) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      return {
        ok: false,
        error: "Lỗi từ Gemini API (HTTP " + response.status + ")."
      };
    }

    var jsonBody;
    try {
      jsonBody = await response.json();
    } catch (e) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      return {
        ok: false,
        error: "Phản hồi từ AI không đúng định dạng JSON."
      };
    }

    var tokens = extractTokenCount(jsonBody);
    notifyApiCall(onApiCall, { tokens: tokens, is429: false });

    var text = extractResponseText(jsonBody);
    if (!text) {
      return {
        ok: false,
        error: "Phản hồi từ AI trống hoặc không đúng cấu trúc."
      };
    }

    return {
      ok: true,
      text: text
    };
  }

  async function solveQuestions(questions, settings, onProgress, onApiCall) {
    var list = Array.isArray(questions) ? questions : [];
    var allMap = {};
    var allFailed = [];

    var unsolvedItems = [];
    for (var idx = 0; idx < list.length; idx++) {
      if (!list[idx] || !list[idx].correctKey) {
        unsolvedItems.push({
          n: idx + 1,
          question: list[idx]
        });
      }
    }

    if (unsolvedItems.length === 0) {
      return { map: allMap, failed: allFailed, solvedTargetCount: 0 };
    }

    var apiKey = settings && typeof settings.apiKey === "string" ? settings.apiKey.trim() : "";
    var model =
      settings && typeof settings.model === "string" && settings.model.trim()
        ? settings.model.trim()
        : DEFAULT_GEMINI_MODEL;

    if (!apiKey) {
      for (var i = 0; i < unsolvedItems.length; i++) {
        allFailed.push({
          n: unsolvedItems[i].n,
          reason: "Thiếu API key. Vui lòng nhập API key trong Cài đặt."
        });
      }
      return { map: allMap, failed: allFailed, solvedTargetCount: unsolvedItems.length };
    }

    var batches = [];
    for (var start = 0; start < unsolvedItems.length; start += BATCH_SIZE) {
      batches.push(unsolvedItems.slice(start, start + BATCH_SIZE));
    }

    for (var b = 0; b < batches.length; b++) {
      var currentBatch = batches[b];
      if (typeof onProgress === "function") {
        onProgress({
          currentBatch: b + 1,
          totalBatches: batches.length,
          message: "Đang giải nhóm " + (b + 1) + "/" + batches.length + "..."
        });
      }

      var apiResult = await callGeminiBatch(currentBatch, apiKey, model, true, onApiCall);
      if (!apiResult.ok) {
        for (var f = 0; f < currentBatch.length; f++) {
          allFailed.push({
            n: currentBatch[f].n,
            reason: apiResult.error
          });
        }
        continue;
      }

      var validated = validateBatchOutput(apiResult.text, currentBatch);
      for (var key in validated.map) {
        if (Object.prototype.hasOwnProperty.call(validated.map, key)) {
          allMap[key] = validated.map[key];
        }
      }
      for (var v = 0; v < validated.failed.length; v++) {
        allFailed.push(validated.failed[v]);
      }
    }

    return {
      map: allMap,
      failed: allFailed,
      solvedTargetCount: unsolvedItems.length
    };
  }

  async function testApiKey(apiKey, modelName, onApiCall) {
    var cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
    if (!cleanKey) {
      return { ok: false, message: "Chưa có API key để kiểm tra." };
    }

    var model =
      typeof modelName === "string" && modelName.trim()
        ? modelName.trim()
        : DEFAULT_GEMINI_MODEL;

    var url = buildEndpointUrl(model);
    var payload = {
      contents: [
        {
          role: "user",
          parts: [{ text: "Chỉ trả lời: OK" }]
        }
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 5
      }
    };

    var response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": cleanKey
        },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      return {
        ok: false,
        message: "Lỗi kết nối mạng. Không thể kiểm tra key."
      };
    }

    if (response.status === 429) {
      notifyApiCall(onApiCall, { tokens: 0, is429: true });
      return {
        ok: false,
        message: "Hết hạn mức (quota) hoặc bị giới hạn tốc độ (HTTP 429)."
      };
    }

    if (response.status === 400 || response.status === 403) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      return {
        ok: false,
        message: "API key không hợp lệ hoặc tên model không đúng (HTTP " + response.status + ")."
      };
    }

    if (!response.ok) {
      notifyApiCall(onApiCall, { tokens: 0, is429: false });
      return {
        ok: false,
        message: "Lỗi từ máy chủ Gemini (HTTP " + response.status + ")."
      };
    }

    var tokens = 0;
    try {
      var jsonBody = await response.json();
      tokens = extractTokenCount(jsonBody);
    } catch (e) {
      tokens = 0;
    }

    notifyApiCall(onApiCall, { tokens: tokens, is429: false });
    return {
      ok: true,
      message: "Key hợp lệ và kết nối thành công."
    };
  }

  global.QuizAI = {
    DEFAULT_GEMINI_MODEL: DEFAULT_GEMINI_MODEL,
    BATCH_SIZE: BATCH_SIZE,
    buildPrompt: buildPrompt,
    validateBatchOutput: validateBatchOutput,
    solveQuestions: solveQuestions,
    testApiKey: testApiKey
  };
})(window);
