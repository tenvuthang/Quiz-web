(function (global) {
  "use strict";

  var ENTRY_RE = /(?:(?:câu|question)\s*)?(\d+)\s*[-.:)]?\s*([a-z])(?![a-z0-9])/gi;
  var VALID_LETTER_RE = /^[a-e]$/;

  function parseAnswerKey(text, totalQuestions) {
    var map = {};
    var invalid = [];
    var missing = [];
    var total = typeof totalQuestions === "number" && totalQuestions > 0 ? Math.floor(totalQuestions) : 0;

    if (typeof text === "string" && text.trim()) {
      ENTRY_RE.lastIndex = 0;
      var match;
      while ((match = ENTRY_RE.exec(text)) !== null) {
        var num = parseInt(match[1], 10);
        var letter = match[2].toLowerCase();

        if (!VALID_LETTER_RE.test(letter)) {
          invalid.push("Câu " + num + ": đáp án '" + match[2] + "' không hợp lệ (chỉ nhận từ a đến e).");
          continue;
        }

        if (num < 1 || num > total) {
          invalid.push("Số câu " + num + " nằm ngoài phạm vi (1-" + total + "), đã bỏ qua.");
          continue;
        }

        if (Object.prototype.hasOwnProperty.call(map, num)) {
          invalid.push("Trùng đáp án cho câu " + num + ", đã lấy giá trị cuối '" + letter + "'.");
        }
        map[num] = letter;
      }
    }

    for (var i = 1; i <= total; i++) {
      if (!Object.prototype.hasOwnProperty.call(map, i)) {
        missing.push(i);
      }
    }

    return {
      map: map,
      invalid: invalid,
      missing: missing
    };
  }

  global.QuizAnswers = {
    parseAnswerKey: parseAnswerKey
  };
})(window);
