(function (global) {
  "use strict";

  var idCounter = 0;
  function makeId() {
    if (global.QuizStorage && typeof global.QuizStorage.generateId === "function") {
      return global.QuizStorage.generateId("q");
    }
    idCounter += 1;
    return "q_" + Date.now().toString(36) + "_" + idCounter;
  }

  var LMS_BOUNDARY_JUNK_RE = /^Câu\s+hỏi\s+\d+\s*:?\s*$/i;
  var LMS_FEEDBACK_HEADER_RE = /^(?:Phản\s+hồi|Feedback)\s*:?\s*$/i;
  var LMS_JUNK_PATTERNS = [
    /^Chưa\s+trả\s+lời\s*$/i,
    /^Đạt\s+điểm\s+[\d.,]+\s+trên\s+[\d.,]+\s*$/i,
    /^Đặt\s+cờ\s*$/i,
    /^Chọn\s+một(?:\s+câu\s+trả\s+lời)?\s*:?\s*$/i,
    /^Select\s+one\s*:?\s*$/i,
    /^(?:Your\s+answer\s+is\s+(?:correct|incorrect)\.?|Câu\s+trả\s+lời\s+của\s+bạn\s+(?:đúng|sai)\.?)$/i,
    /^(?:Xóa\s+lựa\s+chọn\s+của\s+tôi|Clear\s+my\s+choice)\s*$/i
  ];

  var TRAILING_LMS_PROMPT_RE = /\s*(?:Chọn\s+một\s+câu\s+trả\s+lời|Chọn\s+một\s*:|Select\s+one\s*:)\s*$/i;
  var QUESTION_START_RE = /^(?:Câu|Question)\s+\d+(?:\s*[:.)\-]\s*|\s+|$)/i;
  var OPTION_RE = /^\s*([a-e])\s*[.)]\s*(.*)$/i;
  var ANSWER_LINE_RE = /^(?:The\s+correct\s+answer\s+is|Correct\s+answer|Đáp\s+án(?:\s+đúng(?:\s+là)?)?|Câu\s+trả\s+lời\s+đúng(?:\s+là)?|Answer)\s*[:\-]\s*(.*)$/i;
  var SINGLE_LETTER_RE = /^([a-e])[.)]?$/i;

  function isLmsJunk(trimmedLine) {
    for (var i = 0; i < LMS_JUNK_PATTERNS.length; i++) {
      if (LMS_JUNK_PATTERNS[i].test(trimmedLine)) {
        return true;
      }
    }
    return false;
  }

  function normalizeForMatch(str) {
    return String(str || "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function stripTrailingPunct(str) {
    return str.replace(/[.;,]+$/, "").trim();
  }

  function createEmptyBlock() {
    return {
      stemLines: [],
      options: [],
      correctKey: null,
      correctAnswerTextLines: [],
      inFeedbackSection: false,
      inAnswerSection: false
    };
  }

  function hasBlockContent(block) {
    return block.stemLines.length > 0 || block.options.length > 0;
  }

  function finalizeBlock(block, questions, warnings) {
    if (!hasBlockContent(block)) return;

    var stemText = block.stemLines.join("\n").trim();
    var options = block.options.map(function (opt) {
      return {
        key: opt.key,
        text: opt.lines.join("\n").trim()
      };
    });

    if (options.length < 2) {
      var snippetSource = stemText || (options[0] ? options[0].key + ". " + options[0].text : "");
      var snippet = snippetSource.replace(/\s+/g, " ").trim();
      if (snippet.length > 60) snippet = snippet.slice(0, 57) + "...";
      warnings.push("Bỏ qua khối có ít hơn 2 đáp án" + (snippet ? ': "' + snippet + '"' : "."));
      return;
    }

    var correctKey = block.correctKey;
    if (correctKey) {
      var hasKey = options.some(function (opt) {
        return opt.key === correctKey;
      });
      if (!hasKey) correctKey = null;
    }

    if (!correctKey && block.correctAnswerTextLines.length > 0) {
      var targetNorm = normalizeForMatch(block.correctAnswerTextLines.join(" "));
      if (targetNorm) {
        for (var i = 0; i < options.length; i++) {
          if (normalizeForMatch(options[i].text) === targetNorm) {
            correctKey = options[i].key;
            break;
          }
        }
        if (!correctKey) {
          var targetStripped = stripTrailingPunct(targetNorm);
          for (var j = 0; j < options.length; j++) {
            if (stripTrailingPunct(normalizeForMatch(options[j].text)) === targetStripped) {
              correctKey = options[j].key;
              break;
            }
          }
        }
      }
    }

    questions.push({
      id: makeId(),
      text: stemText,
      options: options,
      correctKey: correctKey
    });
  }

  function parseQuestions(rawText) {
    var questions = [];
    var warnings = [];

    if (!rawText || typeof rawText !== "string") {
      return { questions: questions, warnings: warnings };
    }

    var normalized = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var lines = normalized.split("\n");

    var currentBlock = createEmptyBlock();
    var sawBlankLine = false;

    for (var i = 0; i < lines.length; i++) {
      var rawLine = lines[i];
      var trimmed = rawLine.trim();

      if (trimmed === "") {
        sawBlankLine = true;
        currentBlock.inAnswerSection = false;
        continue;
      }

      if (LMS_BOUNDARY_JUNK_RE.test(trimmed)) {
        if (hasBlockContent(currentBlock)) {
          finalizeBlock(currentBlock, questions, warnings);
          currentBlock = createEmptyBlock();
        }
        sawBlankLine = false;
        continue;
      }

      if (LMS_FEEDBACK_HEADER_RE.test(trimmed)) {
        if (hasBlockContent(currentBlock)) {
          currentBlock.inFeedbackSection = true;
        }
        sawBlankLine = false;
        continue;
      }

      if (isLmsJunk(trimmed)) {
        continue;
      }

      var answerMatch = trimmed.match(ANSWER_LINE_RE);
      if (answerMatch) {
        var ansRaw = (answerMatch[1] || "").trim();
        var letterMatch = ansRaw.match(SINGLE_LETTER_RE);
        if (letterMatch) {
          currentBlock.correctKey = letterMatch[1].toLowerCase();
          currentBlock.inAnswerSection = false;
        } else {
          currentBlock.correctAnswerTextLines = ansRaw ? [ansRaw] : [];
          currentBlock.inAnswerSection = true;
        }
        currentBlock.inFeedbackSection = true;
        sawBlankLine = false;
        continue;
      }

      var isExplicitQuestionStart = QUESTION_START_RE.test(trimmed);
      var optionMatch = rawLine.match(OPTION_RE);

      if (isExplicitQuestionStart) {
        if (hasBlockContent(currentBlock)) {
          finalizeBlock(currentBlock, questions, warnings);
          currentBlock = createEmptyBlock();
        }
        var strippedStem = trimmed
          .replace(QUESTION_START_RE, "")
          .replace(TRAILING_LMS_PROMPT_RE, "")
          .trim();
        if (strippedStem) {
          currentBlock.stemLines.push(strippedStem);
        }
        sawBlankLine = false;
        continue;
      }

      if (sawBlankLine && hasBlockContent(currentBlock) && !optionMatch) {
        finalizeBlock(currentBlock, questions, warnings);
        currentBlock = createEmptyBlock();
      }
      sawBlankLine = false;

      if (currentBlock.inAnswerSection && !optionMatch) {
        currentBlock.correctAnswerTextLines.push(trimmed);
        continue;
      }

      if (currentBlock.inFeedbackSection && !optionMatch) {
        continue;
      }

      if (optionMatch) {
        currentBlock.inFeedbackSection = false;
        currentBlock.inAnswerSection = false;
        var optKey = optionMatch[1].toLowerCase();
        var optText = (optionMatch[2] || "").trim();
        var optObj = {
          key: optKey,
          lines: optText ? [optText] : []
        };
        currentBlock.options.push(optObj);
        continue;
      }

      if (currentBlock.options.length > 0) {
        var lastOpt = currentBlock.options[currentBlock.options.length - 1];
        lastOpt.lines.push(trimmed);
      } else {
        var cleanStemLine = trimmed.replace(TRAILING_LMS_PROMPT_RE, "").trim();
        if (cleanStemLine) {
          currentBlock.stemLines.push(cleanStemLine);
        }
      }
    }

    if (hasBlockContent(currentBlock)) {
      finalizeBlock(currentBlock, questions, warnings);
    }

    return {
      questions: questions,
      warnings: warnings
    };
  }

  global.QuizParser = {
    parseQuestions: parseQuestions
  };
})(window);
