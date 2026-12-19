(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.GpaCore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EPSILON = 1e-9;

  /**
   * Thang quy đổi điểm Việt Nam phổ biến (hệ 10 ↔ điểm chữ ↔ hệ 4.0)
   * Sắp xếp giảm dần để duyệt ngưỡng biên chính xác (vd: 8.49 -> B+, 8.5 -> A).
   */
  const GRADE_SCALE = Object.freeze([
    { letter: 'A', min10: 8.5, max10: 10.0, displayRange: '8.5 – 10.0', gpa4: 4.0 },
    { letter: 'B+', min10: 8.0, max10: 8.49, displayRange: '8.0 – 8.4', gpa4: 3.5 },
    { letter: 'B', min10: 7.0, max10: 7.99, displayRange: '7.0 – 7.9', gpa4: 3.0 },
    { letter: 'C+', min10: 6.5, max10: 6.99, displayRange: '6.5 – 6.9', gpa4: 2.5 },
    { letter: 'C', min10: 5.5, max10: 6.49, displayRange: '5.5 – 6.4', gpa4: 2.0 },
    { letter: 'D+', min10: 5.0, max10: 5.49, displayRange: '5.0 – 5.4', gpa4: 1.5 },
    { letter: 'D', min10: 4.0, max10: 4.99, displayRange: '4.0 – 4.9', gpa4: 1.0 },
    { letter: 'F', min10: 0.0, max10: 3.99, displayRange: '< 4.0', gpa4: 0.0 },
  ]);

  /**
   * Các mốc xếp loại tốt nghiệp hệ 4.0
   */
  const DEGREE_CLASSIFICATIONS = Object.freeze([
    { key: 'excellent', label: 'Xuất sắc', min: 3.6, max: 4.0, rangeLabel: '3.60 – 4.00' },
    { key: 'very_good', label: 'Giỏi', min: 3.2, max: 3.59, rangeLabel: '3.20 – 3.59' },
    { key: 'good', label: 'Khá', min: 2.5, max: 3.19, rangeLabel: '2.50 – 3.19' },
    { key: 'average', label: 'Trung bình', min: 2.0, max: 2.49, rangeLabel: '2.00 – 2.49' },
    { key: 'below_standard', label: 'Chưa đạt chuẩn tốt nghiệp', min: 0.0, max: 1.99, rangeLabel: '< 2.00' },
  ]);

  const TARGET_BENCHMARKS = Object.freeze([
    { key: 'average', label: 'Trung bình', targetGpa: 2.0 },
    { key: 'good', label: 'Khá', targetGpa: 2.5 },
    { key: 'very_good', label: 'Giỏi', targetGpa: 3.2 },
    { key: 'excellent', label: 'Xuất sắc', targetGpa: 3.6 },
  ]);

  const LETTER_MAP = new Map(GRADE_SCALE.map((item) => [item.letter, item]));

  // Các mốc nội suy tuyến tính quy đổi ngược tham khảo từ hệ 4 -> hệ 10
  const REVERSE_MIN_ANCHORS = Object.freeze([
    [0.0, 0.0],
    [1.0, 4.0],
    [1.5, 5.0],
    [2.0, 5.5],
    [2.5, 6.5],
    [3.0, 7.0],
    [3.5, 8.0],
    [4.0, 8.5],
  ]);

  const REVERSE_MAX_ANCHORS = Object.freeze([
    [0.0, 3.9],
    [1.0, 4.9],
    [1.5, 5.4],
    [2.0, 6.4],
    [2.5, 6.9],
    [3.0, 7.9],
    [3.5, 8.4],
    [4.0, 10.0],
  ]);

  function round(value, decimals = 2) {
    if (!Number.isFinite(value)) return value;
    const factor = 10 ** decimals;
    const rounded = Math.round((value + Math.sign(value) * Number.EPSILON) * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function parseNumber(raw) {
    if (typeof raw === 'number') {
      return Number.isFinite(raw) ? raw : null;
    }
    if (typeof raw !== 'string') return null;
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '') return null;
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function normalizeLetterGrade(letter) {
    if (typeof letter !== 'string') return null;
    const cleaned = letter.trim().toUpperCase().replace(/\s+/g, '');
    return LETTER_MAP.has(cleaned) ? cleaned : null;
  }

  function convertTenToEntry(score10) {
    const num = parseNumber(score10);
    if (num === null || num < 0 || num > 10) return null;
    for (const entry of GRADE_SCALE) {
      if (num + EPSILON >= entry.min10) {
        return entry;
      }
    }
    return GRADE_SCALE[GRADE_SCALE.length - 1];
  }

  function convertTenToLetter(score10) {
    const entry = convertTenToEntry(score10);
    return entry ? entry.letter : null;
  }

  function convertTenToFour(score10) {
    const entry = convertTenToEntry(score10);
    return entry ? entry.gpa4 : null;
  }

  function convertLetterToEntry(letter) {
    const normalized = normalizeLetterGrade(letter);
    return normalized ? LETTER_MAP.get(normalized) : null;
  }

  function convertLetterToFour(letter) {
    const entry = convertLetterToEntry(letter);
    return entry ? entry.gpa4 : null;
  }

  function interpolateAnchors(gpa4, anchors) {
    const clamped = clamp(gpa4, 0, 4);
    for (let i = 0; i < anchors.length - 1; i += 1) {
      const [x0, y0] = anchors[i];
      const [x1, y1] = anchors[i + 1];
      if (clamped <= x1 + EPSILON) {
        if (Math.abs(x1 - x0) < EPSILON) return y1;
        const ratio = (clamped - x0) / (x1 - x0);
        return y0 + ratio * (y1 - y0);
      }
    }
    return anchors[anchors.length - 1][1];
  }

  /**
   * Tìm bậc điểm chữ nhỏ nhất đạt được mức điểm hệ 4 yêu cầu
   */
  function getMinLetterForGpa4(gpa4) {
    const num = parseNumber(gpa4);
    if (num === null || num < 0 || num > 4) return null;
    for (let i = GRADE_SCALE.length - 1; i >= 0; i -= 1) {
      if (GRADE_SCALE[i].gpa4 + EPSILON >= num) {
        return GRADE_SCALE[i];
      }
    }
    return GRADE_SCALE[0];
  }

  /**
   * Tìm bậc điểm chữ gần nhất với một giá trị GPA hệ 4
   */
  function getNearestLetterForGpa4(gpa4) {
    const num = parseNumber(gpa4);
    if (num === null || num < 0 || num > 4) return null;
    let best = GRADE_SCALE[0];
    let minDiff = Math.abs(num - best.gpa4);
    for (let i = 1; i < GRADE_SCALE.length; i += 1) {
      const diff = Math.abs(num - GRADE_SCALE[i].gpa4);
      if (diff < minDiff) {
        minDiff = diff;
        best = GRADE_SCALE[i];
      }
    }
    return best;
  }

  /**
   * Quy đổi ngược tham khảo từ hệ 4.0 sang khoảng điểm hệ 10.
   * Lưu ý: chỉ mang tính tham khảo vì mỗi bậc hệ 4 tương ứng với 1 khoảng điểm hệ 10.
   */
  function estimateTenScaleFromGpa4(gpa4) {
    const num = parseNumber(gpa4);
    if (num === null || num < 0 || num > 4) return null;

    const min10 = round(interpolateAnchors(num, REVERSE_MIN_ANCHORS), 2);
    const max10 = round(interpolateAnchors(num, REVERSE_MAX_ANCHORS), 2);
    const suggestedEntry = getMinLetterForGpa4(num);
    const nearestEntry = getNearestLetterForGpa4(num);

    return {
      gpa4: round(num, 2),
      min10,
      max10,
      rangeLabel: `${min10.toFixed(1)} – ${max10.toFixed(1)}`,
      suggestedLetter: suggestedEntry.letter,
      suggestedLetterGpa4: suggestedEntry.gpa4,
      nearestLetter: nearestEntry.letter,
      nearestLetterGpa4: nearestEntry.gpa4,
    };
  }

  function classifyDegree(gpa4) {
    const num = parseNumber(gpa4);
    if (num === null || num < 0 || num > 4 + EPSILON) return null;
    const clamped = clamp(num, 0, 4);
    for (const item of DEGREE_CLASSIFICATIONS) {
      if (clamped + EPSILON >= item.min) {
        return item;
      }
    }
    return DEGREE_CLASSIFICATIONS[DEGREE_CLASSIFICATIONS.length - 1];
  }

  /**
   * Phân tích và chuẩn hóa điểm của 1 môn học.
   * Hỗ trợ 3 chế độ nhập: '10' (hệ 10), 'letter' (điểm chữ), '4' (hệ 4).
   */
  function resolveCourseGrade(course) {
    const includeInGpa = !(course && course.includeInGpa === false);
    const credits = parseNumber(course ? course.credits : null);
    const inputMode = (course && course.inputMode) || '10';
    const name = course && typeof course.name === 'string' ? course.name.trim() : '';

    if (credits === null || credits <= 0) {
      return {
        valid: false,
        error: 'Số tín chỉ phải lớn hơn 0.',
        name,
        credits,
        inputMode,
        includeInGpa,
        gpa4: null,
        score10: null,
        letter: null,
        displayRange10: null,
      };
    }

    if (inputMode === '10') {
      const score10 = parseNumber(course.score10);
      const entry = convertTenToEntry(score10);
      if (!entry) {
        return {
          valid: false,
          error: 'Điểm hệ 10 phải nằm trong khoảng 0 – 10.',
          name,
          credits,
          inputMode,
          includeInGpa,
          gpa4: null,
          score10,
          letter: null,
          displayRange10: null,
        };
      }
      return {
        valid: true,
        error: null,
        name,
        credits,
        inputMode,
        includeInGpa,
        gpa4: entry.gpa4,
        score10: round(score10, 2),
        letter: entry.letter,
        displayRange10: entry.displayRange,
      };
    }

    if (inputMode === 'letter') {
      const entry = convertLetterToEntry(course.letter);
      if (!entry) {
        return {
          valid: false,
          error: 'Điểm chữ không hợp lệ (chấp nhận A, B+, B, C+, C, D+, D, F).',
          name,
          credits,
          inputMode,
          includeInGpa,
          gpa4: null,
          score10: null,
          letter: null,
          displayRange10: null,
        };
      }
      return {
        valid: true,
        error: null,
        name,
        credits,
        inputMode,
        includeInGpa,
        gpa4: entry.gpa4,
        score10: null,
        letter: entry.letter,
        displayRange10: entry.displayRange,
      };
    }

    if (inputMode === '4') {
      const score4 = parseNumber(course.score4);
      if (score4 === null || score4 < 0 || score4 > 4) {
        return {
          valid: false,
          error: 'Điểm hệ 4 phải nằm trong khoảng 0 – 4.',
          name,
          credits,
          inputMode,
          includeInGpa,
          gpa4: null,
          score10: null,
          letter: null,
          displayRange10: null,
        };
      }
      const nearest = getNearestLetterForGpa4(score4);
      return {
        valid: true,
        error: null,
        name,
        credits,
        inputMode,
        includeInGpa,
        gpa4: round(score4, 2),
        score10: null,
        letter: nearest ? nearest.letter : null,
        displayRange10: nearest ? nearest.displayRange : null,
      };
    }

    return {
      valid: false,
      error: 'Chế độ nhập điểm không hợp lệ.',
      name,
      credits,
      inputMode,
      includeInGpa,
      gpa4: null,
      score10: null,
      letter: null,
      displayRange10: null,
    };
  }

  /**
   * Tính GPA hiện tại từ danh sách môn học
   */
  function calculateGpaFromCourses(courses) {
    const list = Array.isArray(courses) ? courses : [];
    let earnedCredits = 0;
    let totalAllValidCredits = 0;
    let qualityPoints = 0;
    let countedCourses = 0;
    let excludedCourses = 0;
    let invalidCourses = 0;

    const courseResults = list.map((course) => {
      const result = resolveCourseGrade(course);
      if (!result.valid) {
        invalidCourses += 1;
        return result;
      }
      totalAllValidCredits += result.credits;
      if (!result.includeInGpa) {
        excludedCourses += 1;
        return result;
      }
      countedCourses += 1;
      earnedCredits += result.credits;
      qualityPoints += result.credits * result.gpa4;
      return result;
    });

    const rawGpa = earnedCredits > 0 ? qualityPoints / earnedCredits : 0;

    return {
      gpa: round(rawGpa, 2),
      rawGpa,
      earnedCredits: round(earnedCredits, 2),
      totalAllValidCredits: round(totalAllValidCredits, 2),
      qualityPoints: round(qualityPoints, 4),
      totalCourses: list.length,
      countedCourses,
      excludedCourses,
      invalidCourses,
      classification: classifyDegree(rawGpa),
      courseResults,
    };
  }

  /**
   * Gợi ý tổ hợp điểm chữ đơn giản (2 bậc điểm liền kề) cho số tín chỉ còn lại
   * để đạt ít nhất mức GPA yêu cầu.
   */
  function suggestGradeMix(requiredGpa4, credits) {
    const req = parseNumber(requiredGpa4);
    const totalCredits = parseNumber(credits);
    if (req === null || totalCredits === null || totalCredits <= 0) return null;
    if (req <= 1.0 + EPSILON) {
      return {
        description: `Chỉ cần qua môn (tối thiểu D / 1.0) cho toàn bộ ${round(totalCredits, 2)} tín chỉ còn lại.`,
        parts: [{ letter: 'D', gpa4: 1.0, credits: round(totalCredits, 2) }],
      };
    }
    if (req > 4.0 + EPSILON) return null;

    // Nếu khớp chính xác hoặc rất gần 1 bậc điểm chuẩn
    for (let i = GRADE_SCALE.length - 1; i >= 0; i -= 1) {
      const entry = GRADE_SCALE[i];
      if (Math.abs(entry.gpa4 - req) < 0.01 || (entry.gpa4 >= req && i === GRADE_SCALE.length - 1)) {
        return {
          description: `Đạt đều ${entry.letter} (${entry.gpa4.toFixed(1)}) cho toàn bộ ${round(totalCredits, 2)} tín chỉ.`,
          parts: [{ letter: entry.letter, gpa4: entry.gpa4, credits: round(totalCredits, 2) }],
        };
      }
    }

    // Tìm cặp bậc điểm liền kề (low < req <= high)
    let high = GRADE_SCALE[0];
    let low = GRADE_SCALE[1];
    for (let i = GRADE_SCALE.length - 2; i >= 0; i -= 1) {
      if (GRADE_SCALE[i].gpa4 + EPSILON >= req && GRADE_SCALE[i + 1].gpa4 < req) {
        high = GRADE_SCALE[i];
        low = GRADE_SCALE[i + 1];
        break;
      }
    }

    const intCredits = Math.round(totalCredits);
    const isIntegerCredits = Math.abs(totalCredits - intCredits) < EPSILON;
    if (isIntegerCredits) {
      const neededHighRaw = ((req - low.gpa4) * intCredits) / (high.gpa4 - low.gpa4);
      const highCredits = clamp(Math.ceil(neededHighRaw - EPSILON), 0, intCredits);
      const lowCredits = intCredits - highCredits;
      const parts = [];
      if (highCredits > 0) parts.push({ letter: high.letter, gpa4: high.gpa4, credits: highCredits });
      if (lowCredits > 0) parts.push({ letter: low.letter, gpa4: low.gpa4, credits: lowCredits });
      const description = parts
        .map((p) => `${p.credits} TC đạt ${p.letter} (${p.gpa4.toFixed(1)})`)
        .join(' + ');
      return { description, parts };
    }

    // Nếu số tín chỉ có phần thập phân
    const exactHigh = clamp(((req - low.gpa4) * totalCredits) / (high.gpa4 - low.gpa4), 0, totalCredits);
    const highRounded = round(exactHigh, 1);
    const lowRounded = round(totalCredits - highRounded, 1);
    const parts = [];
    if (highRounded > 0) parts.push({ letter: high.letter, gpa4: high.gpa4, credits: highRounded });
    if (lowRounded > 0) parts.push({ letter: low.letter, gpa4: low.gpa4, credits: lowRounded });
    const description = parts
      .map((p) => `${p.credits} TC đạt ${p.letter} (${p.gpa4.toFixed(1)})`)
      .join(' + ');
    return { description, parts };
  }

  /**
   * Trích xuất điểm dự kiến của môn kỳ cuối (nếu người dùng có nhập)
   */
  function resolvePlannedCourse(course) {
    const name = course && typeof course.name === 'string' ? course.name.trim() : '';
    const credits = parseNumber(course ? course.credits : null);
    if (credits === null || credits <= 0) {
      return { valid: false, name, credits: null, hasGrade: false, gpa4: null, letter: null };
    }

    // Kiểm tra điểm dự kiến (ưu tiên trường expectedLetter / expectedScore10 / expectedGpa4)
    const expectedLetter = course.expectedLetter ? normalizeLetterGrade(course.expectedLetter) : null;
    if (expectedLetter) {
      const entry = LETTER_MAP.get(expectedLetter);
      return { valid: true, name, credits, hasGrade: true, gpa4: entry.gpa4, letter: entry.letter };
    }

    const expectedScore10 = parseNumber(course.expectedScore10);
    if (expectedScore10 !== null && expectedScore10 >= 0 && expectedScore10 <= 10) {
      const entry = convertTenToEntry(expectedScore10);
      return { valid: true, name, credits, hasGrade: true, gpa4: entry.gpa4, letter: entry.letter };
    }

    const expectedGpa4 = parseNumber(course.expectedGpa4);
    if (expectedGpa4 !== null && expectedGpa4 >= 0 && expectedGpa4 <= 4) {
      const nearest = getNearestLetterForGpa4(expectedGpa4);
      return {
        valid: true,
        name,
        credits,
        hasGrade: true,
        gpa4: round(expectedGpa4, 2),
        letter: nearest ? nearest.letter : null,
      };
    }

    return { valid: true, name, credits, hasGrade: false, gpa4: null, letter: null };
  }

  function evaluateRequirement(targetPoints, currentPoints, remainingCredits) {
    if (remainingCredits <= 0) {
      const currentGpa = targetPoints; // caller handles completed case
      return {
        status: 'completed',
        isAchievable: false,
        requiredRaw: null,
        requiredRounded: null,
        estimate10: null,
        gradeMix: null,
        fallbackGpa: currentGpa,
      };
    }
    const rawRequired = (targetPoints - currentPoints) / remainingCredits;
    if (rawRequired <= EPSILON) {
      return {
        status: 'achieved',
        isAchievable: true,
        requiredRaw: rawRequired,
        requiredRounded: 0,
        estimate10: estimateTenScaleFromGpa4(0),
        gradeMix: suggestGradeMix(0, remainingCredits),
      };
    }
    if (rawRequired <= 4.0 + EPSILON) {
      const clamped = Math.min(4.0, rawRequired);
      return {
        status: 'feasible',
        isAchievable: true,
        requiredRaw: rawRequired,
        requiredRounded: round(clamped, 2),
        estimate10: estimateTenScaleFromGpa4(clamped),
        gradeMix: suggestGradeMix(clamped, remainingCredits),
      };
    }
    return {
      status: 'impossible',
      isAchievable: false,
      requiredRaw: rawRequired,
      requiredRounded: round(rawRequired, 2),
      estimate10: null,
      gradeMix: null,
    };
  }

  /**
   * Tạo chuỗi dữ liệu biểu đồ đường (Line Chart) mô phỏng biến động GPA tích lũy
   * từ điểm hiện tại đi qua từng môn học trong bảng.
   * - Môn đã có điểm dự kiến: tính theo điểm thực tế (đường liền).
   * - Môn chưa có điểm dự kiến: dự phóng theo điểm tối thiểu cần đạt (đường nét đứt).
   */
  function buildGpaTrajectory(input) {
    const maintain = calculateMaintainGpa(input);
    if (!maintain.valid) {
      return {
        valid: false,
        error: maintain.error,
        points: [],
        targetGpa: null,
        finalGpa: null,
        totalDelta: 0,
        minY: 0,
        maxY: 4,
        hasProjected: false,
        maintain: null,
      };
    }

    const currentGpa = maintain.currentGpa;
    const earnedCredits = maintain.earnedCredits;
    const targetGpa = maintain.targetGpa;

    // Điểm giả định cho các môn chưa nhập điểm dự kiến
    let fallbackGpa = 0;
    if (maintain.status === 'feasible' && maintain.requiredRemainingGpaRaw !== null) {
      fallbackGpa = clamp(maintain.requiredRemainingGpaRaw, 0, 4.0);
    } else if (maintain.status === 'impossible') {
      fallbackGpa = 4.0;
    } else if (maintain.status === 'achieved') {
      fallbackGpa = 1.0; // Mức sàn qua môn D để thấy vẫn trên/chạm mục tiêu
    }

    const points = [
      {
        label: 'Hiện tại',
        fullName: 'GPA tích lũy hiện tại',
        credits: earnedCredits,
        courseCredits: 0,
        gpa: round(currentGpa, 2),
        gpaRaw: currentGpa,
        courseGpa4: null,
        letter: null,
        isCurrent: true,
        isProjected: false,
        deltaFromCurrent: 0,
        deltaFromPrev: 0,
      },
    ];

    let runningCredits = earnedCredits;
    let runningPoints = earnedCredits * currentGpa;
    let prevGpa = currentGpa;
    let hasProjected = false;
    let minVal = Math.min(currentGpa, targetGpa);
    let maxVal = Math.max(currentGpa, targetGpa);

    maintain.courseResults.forEach((course, idx) => {
      if (!course.valid) return;
      const isProjected = !course.hasGrade;
      const usedGpa = course.hasGrade ? course.gpa4 : fallbackGpa;
      if (isProjected) hasProjected = true;

      runningCredits += course.credits;
      runningPoints += course.credits * usedGpa;
      const newGpaRaw = runningCredits > 0 ? runningPoints / runningCredits : 0;
      const newGpa = round(newGpaRaw, 2);

      const displayName = course.name || `Môn ${idx + 1}`;
      const shortLabel = displayName.length > 14 ? `${displayName.slice(0, 12)}…` : displayName;
      const letterEntry = course.hasGrade
        ? course.letter
        : (getMinLetterForGpa4(usedGpa) ? getMinLetterForGpa4(usedGpa).letter : null);

      points.push({
        label: shortLabel,
        fullName: displayName,
        credits: round(runningCredits, 2),
        courseCredits: round(course.credits, 2),
        gpa: newGpa,
        gpaRaw: newGpaRaw,
        courseGpa4: round(usedGpa, 2),
        letter: letterEntry,
        isCurrent: false,
        isProjected,
        deltaFromCurrent: round(newGpaRaw - currentGpa, 2),
        deltaFromPrev: round(newGpaRaw - prevGpa, 2),
      });

      prevGpa = newGpaRaw;
      if (newGpaRaw < minVal) minVal = newGpaRaw;
      if (newGpaRaw > maxVal) maxVal = newGpaRaw;
    });

    const last = points[points.length - 1];
    // Tính trục Y tự động zoom hợp lý nhưng luôn trong [0, 4]
    const minY = round(clamp(Math.floor((minVal - 0.18) * 10) / 10, 0, 3.5), 1);
    const maxY = round(clamp(Math.ceil((maxVal + 0.18) * 10) / 10, minY + 0.4, 4.0), 1);

    return {
      valid: true,
      error: null,
      points,
      targetGpa: round(targetGpa, 2),
      finalGpa: last.gpa,
      totalDelta: round(last.gpaRaw - currentGpa, 2),
      minY,
      maxY,
      hasProjected,
      maintain,
    };
  }

  /**
   * Tính điểm trung bình tối thiểu cần đạt cho các môn CÒN LẠI (chưa có điểm dự kiến)
   * ngay trong bảng môn học để duy trì GPA mục tiêu sau khi hoàn thành bảng này.
   */
  function calculateMaintainGpa(input) {
    const earnedCredits = parseNumber(input ? input.earnedCredits : null);
    const targetGpa = parseNumber(input ? input.targetGpa : null);
    const rawCurrentGpa = input && input.currentGpa !== undefined && input.currentGpa !== '' && input.currentGpa !== null
      ? parseNumber(input.currentGpa)
      : (earnedCredits === 0 ? 0 : null);
    const courses = Array.isArray(input && input.courses) ? input.courses : [];

    if (earnedCredits === null || earnedCredits < 0) {
      return { valid: false, error: 'Tổng tín chỉ đã tích lũy phải là số không âm.' };
    }
    if (rawCurrentGpa === null || rawCurrentGpa < 0 || rawCurrentGpa > 4) {
      return { valid: false, error: 'GPA tích lũy hiện tại phải nằm trong khoảng 0.00 – 4.00.' };
    }
    if (targetGpa === null || targetGpa < 0 || targetGpa > 4) {
      return { valid: false, error: 'GPA mục tiêu cần duy trì phải nằm trong khoảng 0.00 – 4.00.' };
    }

    const currentGpa = earnedCredits === 0 ? 0 : rawCurrentGpa;
    const currentPoints = earnedCredits * currentGpa;

    let gradedCredits = 0;
    let gradedPoints = 0;
    let ungradedCredits = 0;
    let invalidCourses = 0;

    const courseResults = courses.map((c) => {
      const resolved = resolvePlannedCourse(c);
      if (!resolved.valid) {
        invalidCourses += 1;
        return resolved;
      }
      if (resolved.hasGrade) {
        gradedCredits += resolved.credits;
        gradedPoints += resolved.credits * resolved.gpa4;
      } else {
        ungradedCredits += resolved.credits;
      }
      return resolved;
    });

    const totalPlannedCredits = gradedCredits + ungradedCredits;
    const newTotalCredits = earnedCredits + totalPlannedCredits;
    const pointsAfterGraded = currentPoints + gradedPoints;
    const creditsAfterGraded = earnedCredits + gradedCredits;
    const projectedAfterGradedGpaRaw = creditsAfterGraded > 0 ? pointsAfterGraded / creditsAfterGraded : 0;

    if (totalPlannedCredits <= EPSILON) {
      return {
        valid: true,
        error: null,
        status: 'empty',
        isAchievable: currentGpa + EPSILON >= targetGpa,
        earnedCredits: round(earnedCredits, 2),
        currentGpa: round(currentGpa, 2),
        targetGpa: round(targetGpa, 2),
        totalPlannedCredits: 0,
        gradedCredits: 0,
        ungradedCredits: 0,
        newTotalCredits: round(earnedCredits, 2),
        invalidCourses,
        requiredRemainingGpa: null,
        requiredRemainingGpaRaw: null,
        projectedGpa: round(currentGpa, 2),
        projectedAfterGradedGpa: round(currentGpa, 2),
        maxPossibleGpa: round(currentGpa, 2),
        shortfall: 0,
        estimate10: null,
        gradeMix: null,
        courseResults,
      };
    }

    if (ungradedCredits <= EPSILON) {
      const finalRaw = newTotalCredits > 0 ? pointsAfterGraded / newTotalCredits : 0;
      const isAchievable = finalRaw + EPSILON >= targetGpa;
      return {
        valid: true,
        error: null,
        status: 'completed',
        isAchievable,
        earnedCredits: round(earnedCredits, 2),
        currentGpa: round(currentGpa, 2),
        targetGpa: round(targetGpa, 2),
        totalPlannedCredits: round(totalPlannedCredits, 2),
        gradedCredits: round(gradedCredits, 2),
        ungradedCredits: 0,
        newTotalCredits: round(newTotalCredits, 2),
        invalidCourses,
        requiredRemainingGpa: null,
        requiredRemainingGpaRaw: null,
        projectedGpa: round(finalRaw, 2),
        projectedGpaRaw: finalRaw,
        projectedClassification: classifyDegree(finalRaw),
        projectedAfterGradedGpa: round(finalRaw, 2),
        maxPossibleGpa: round(finalRaw, 2),
        shortfall: isAchievable ? 0 : round(targetGpa - finalRaw, 2),
        estimate10: null,
        gradeMix: null,
        courseResults,
      };
    }

    const neededTotalPoints = targetGpa * newTotalCredits;
    const req = evaluateRequirement(neededTotalPoints, pointsAfterGraded, ungradedCredits);
    const maxPossibleRaw = (pointsAfterGraded + ungradedCredits * 4.0) / newTotalCredits;
    const minPassRaw = (pointsAfterGraded + ungradedCredits * 1.0) / newTotalCredits;

    return {
      valid: true,
      error: null,
      status: req.status,
      isAchievable: req.isAchievable,
      earnedCredits: round(earnedCredits, 2),
      currentGpa: round(currentGpa, 2),
      targetGpa: round(targetGpa, 2),
      totalPlannedCredits: round(totalPlannedCredits, 2),
      gradedCredits: round(gradedCredits, 2),
      ungradedCredits: round(ungradedCredits, 2),
      newTotalCredits: round(newTotalCredits, 2),
      invalidCourses,
      requiredRemainingGpa: req.requiredRounded,
      requiredRemainingGpaRaw: req.requiredRaw,
      projectedGpa: round(projectedAfterGradedGpaRaw, 2),
      projectedAfterGradedGpa: round(projectedAfterGradedGpaRaw, 2),
      projectedClassification: classifyDegree(projectedAfterGradedGpaRaw),
      maxPossibleGpa: round(maxPossibleRaw, 2),
      maxPossibleClassification: classifyDegree(maxPossibleRaw),
      minPassGpa: round(minPassRaw, 2),
      shortfall: req.status === 'impossible' ? round(targetGpa - maxPossibleRaw, 2) : 0,
      estimate10: req.estimate10,
      gradeMix: req.gradeMix,
      courseResults,
    };
  }

  /**
   * Mô phỏng điểm tốt nghiệp hệ 4.0
   */
  function simulateGraduation(input) {
    const earnedCredits = parseNumber(input ? input.earnedCredits : null);
    const totalProgramCredits = parseNumber(input ? input.totalProgramCredits : null);
    const targetGpa = parseNumber(input ? input.targetGpa : null);
    const rawCurrentGpa = input && input.currentGpa !== undefined && input.currentGpa !== '' && input.currentGpa !== null
      ? parseNumber(input.currentGpa)
      : (earnedCredits === 0 ? 0 : null);
    const plannedCourses = Array.isArray(input && input.plannedCourses) ? input.plannedCourses : [];

    // Validate đầu vào
    if (earnedCredits === null || earnedCredits < 0) {
      return { valid: false, error: 'Số tín chỉ đã tích lũy phải là số không âm.' };
    }
    if (rawCurrentGpa === null || rawCurrentGpa < 0 || rawCurrentGpa > 4) {
      return { valid: false, error: 'GPA hiện tại phải nằm trong khoảng 0.00 – 4.00.' };
    }
    if (totalProgramCredits === null || totalProgramCredits <= 0) {
      return { valid: false, error: 'Tổng số tín chỉ toàn khóa phải lớn hơn 0.' };
    }
    if (earnedCredits > totalProgramCredits + EPSILON) {
      return {
        valid: false,
        error: 'Số tín chỉ đã tích lũy không được lớn hơn tổng số tín chỉ toàn khóa.',
      };
    }
    if (targetGpa === null || targetGpa < 0 || targetGpa > 4) {
      return { valid: false, error: 'GPA mục tiêu phải nằm trong khoảng 0.00 – 4.00.' };
    }

    const currentGpa = earnedCredits === 0 ? 0 : rawCurrentGpa;
    const currentPoints = earnedCredits * currentGpa;
    const remainingCredits = Math.max(0, totalProgramCredits - earnedCredits);
    const targetPoints = totalProgramCredits * targetGpa;

    const maxPossibleRaw = (currentPoints + remainingCredits * 4.0) / totalProgramCredits;
    const minPassRaw = (currentPoints + remainingCredits * 1.0) / totalProgramCredits;
    const minZeroRaw = currentPoints / totalProgramCredits;

    const maxPossibleGpa = round(maxPossibleRaw, 2);
    const minPassGpa = round(minPassRaw, 2);
    const minZeroGpa = round(minZeroRaw, 2);

    const currentClassification = classifyDegree(currentGpa);
    const targetClassification = classifyDegree(targetGpa);
    const maxClassification = classifyDegree(maxPossibleRaw);

    // Mốc xếp loại cao nhất còn khả thi (trong các mốc chuẩn 2.0 / 2.5 / 3.2 / 3.6)
    let highestAchievableBenchmark = null;
    for (let i = TARGET_BENCHMARKS.length - 1; i >= 0; i -= 1) {
      if (maxPossibleRaw + EPSILON >= TARGET_BENCHMARKS[i].targetGpa) {
        highestAchievableBenchmark = TARGET_BENCHMARKS[i];
        break;
      }
    }

    let status;
    let isAchievable;
    let requiredRemainingGpa = null;
    let requiredRemainingGpaRaw = null;
    let shortfall = 0;
    let estimate10 = null;
    let gradeMix = null;

    if (remainingCredits <= EPSILON) {
      status = 'completed';
      isAchievable = currentGpa + EPSILON >= targetGpa;
      shortfall = isAchievable ? 0 : round(targetGpa - currentGpa, 2);
    } else {
      const req = evaluateRequirement(targetPoints, currentPoints, remainingCredits);
      status = req.status;
      isAchievable = req.isAchievable;
      requiredRemainingGpaRaw = req.requiredRaw;
      requiredRemainingGpa = req.requiredRounded;
      estimate10 = req.estimate10;
      gradeMix = req.gradeMix;
      if (status === 'impossible') {
        shortfall = round(targetGpa - maxPossibleRaw, 2);
      }
    }

    // Phân tích danh sách môn học kỳ tới/kỳ cuối (nếu có)
    let plannedCredits = 0;
    let gradedPlannedCredits = 0;
    let gradedPlannedPoints = 0;
    let ungradedPlannedCredits = 0;
    let invalidPlannedCourses = 0;

    const plannedResults = plannedCourses.map((c) => {
      const resolved = resolvePlannedCourse(c);
      if (!resolved.valid) {
        invalidPlannedCourses += 1;
        return resolved;
      }
      plannedCredits += resolved.credits;
      if (resolved.hasGrade) {
        gradedPlannedCredits += resolved.credits;
        gradedPlannedPoints += resolved.credits * resolved.gpa4;
      } else {
        ungradedPlannedCredits += resolved.credits;
      }
      return resolved;
    });

    const creditDelta = round(plannedCredits - remainingCredits, 2);
    const hasPlannedGrades = gradedPlannedCredits > 0;
    let whatIf = null;

    if (hasPlannedGrades) {
      const projectedEarnedCredits = earnedCredits + gradedPlannedCredits;
      const projectedPoints = currentPoints + gradedPlannedPoints;
      const projectedGpaAfterGraded = projectedEarnedCredits > 0
        ? projectedPoints / projectedEarnedCredits
        : 0;
      const creditsLeftAfterGraded = Math.max(0, totalProgramCredits - projectedEarnedCredits);
      const exceedsTotal = projectedEarnedCredits > totalProgramCredits + EPSILON;

      if (exceedsTotal) {
        whatIf = {
          exceedsTotal: true,
          projectedEarnedCredits: round(projectedEarnedCredits, 2),
          projectedGpaAfterGraded: round(projectedGpaAfterGraded, 2),
          projectedClassification: classifyDegree(projectedGpaAfterGraded),
          creditsLeftAfterGraded: 0,
          status: 'overflow',
          isAchievable: false,
          requiredAfterGradedGpa: null,
          maxAfterGradedGpa: round(projectedGpaAfterGraded, 2),
          estimate10: null,
          gradeMix: null,
        };
      } else if (creditsLeftAfterGraded <= EPSILON) {
        const achieved = projectedGpaAfterGraded + EPSILON >= targetGpa;
        whatIf = {
          exceedsTotal: false,
          projectedEarnedCredits: round(projectedEarnedCredits, 2),
          projectedGpaAfterGraded: round(projectedGpaAfterGraded, 2),
          projectedClassification: classifyDegree(projectedGpaAfterGraded),
          creditsLeftAfterGraded: 0,
          status: 'completed',
          isAchievable: achieved,
          shortfall: achieved ? 0 : round(targetGpa - projectedGpaAfterGraded, 2),
          requiredAfterGradedGpa: null,
          maxAfterGradedGpa: round(projectedGpaAfterGraded, 2),
          estimate10: null,
          gradeMix: null,
        };
      } else {
        const reqAfter = evaluateRequirement(targetPoints, projectedPoints, creditsLeftAfterGraded);
        const maxAfterRaw = (projectedPoints + creditsLeftAfterGraded * 4.0) / totalProgramCredits;
        whatIf = {
          exceedsTotal: false,
          projectedEarnedCredits: round(projectedEarnedCredits, 2),
          projectedGpaAfterGraded: round(projectedGpaAfterGraded, 2),
          projectedClassification: classifyDegree(projectedGpaAfterGraded),
          creditsLeftAfterGraded: round(creditsLeftAfterGraded, 2),
          status: reqAfter.status,
          isAchievable: reqAfter.isAchievable,
          shortfall: reqAfter.status === 'impossible' ? round(targetGpa - maxAfterRaw, 2) : 0,
          requiredAfterGradedGpa: reqAfter.requiredRounded,
          requiredAfterGradedGpaRaw: reqAfter.requiredRaw,
          maxAfterGradedGpa: round(maxAfterRaw, 2),
          maxAfterGradedClassification: classifyDegree(maxAfterRaw),
          estimate10: reqAfter.estimate10,
          gradeMix: reqAfter.gradeMix,
        };
      }
    }

    return {
      valid: true,
      error: null,
      earnedCredits: round(earnedCredits, 2),
      currentGpa: round(currentGpa, 2),
      currentGpaRaw: currentGpa,
      totalProgramCredits: round(totalProgramCredits, 2),
      remainingCredits: round(remainingCredits, 2),
      targetGpa: round(targetGpa, 2),
      status,
      isAchievable,
      requiredRemainingGpa,
      requiredRemainingGpaRaw,
      maxPossibleGpa,
      maxPossibleGpaRaw: maxPossibleRaw,
      minPassGpa,
      minZeroGpa,
      shortfall,
      currentClassification,
      targetClassification,
      maxClassification,
      highestAchievableBenchmark,
      estimate10,
      gradeMix,
      planned: {
        totalCourses: plannedCourses.length,
        plannedCredits: round(plannedCredits, 2),
        gradedPlannedCredits: round(gradedPlannedCredits, 2),
        ungradedPlannedCredits: round(ungradedPlannedCredits, 2),
        invalidPlannedCourses,
        creditDelta,
        courseResults: plannedResults,
      },
      whatIf,
    };
  }

  /**
   * Tạo bảng so sánh điểm cần đạt cho các mốc xếp loại tốt nghiệp chuẩn
   */
  function buildTargetComparison(input) {
    return TARGET_BENCHMARKS.map((benchmark) => {
      const sim = simulateGraduation({
        earnedCredits: input.earnedCredits,
        currentGpa: input.currentGpa,
        totalProgramCredits: input.totalProgramCredits,
        targetGpa: benchmark.targetGpa,
      });
      if (!sim.valid) {
        return {
          ...benchmark,
          valid: false,
          status: 'invalid',
          requiredRemainingGpa: null,
          estimate10: null,
        };
      }
      return {
        ...benchmark,
        valid: true,
        status: sim.status,
        isAchievable: sim.isAchievable,
        requiredRemainingGpa: sim.requiredRemainingGpa,
        estimate10: sim.estimate10,
        maxPossibleGpa: sim.maxPossibleGpa,
        shortfall: sim.shortfall,
      };
    });
  }

  return {
    EPSILON,
    GRADE_SCALE,
    DEGREE_CLASSIFICATIONS,
    TARGET_BENCHMARKS,
    round,
    clamp,
    parseNumber,
    normalizeLetterGrade,
    convertTenToEntry,
    convertTenToLetter,
    convertTenToFour,
    convertLetterToEntry,
    convertLetterToFour,
    getMinLetterForGpa4,
    getNearestLetterForGpa4,
    estimateTenScaleFromGpa4,
    classifyDegree,
    resolveCourseGrade,
    calculateGpaFromCourses,
    suggestGradeMix,
    buildGpaTrajectory,
    calculateMaintainGpa,
    simulateGraduation,
    buildTargetComparison,
  };
});
