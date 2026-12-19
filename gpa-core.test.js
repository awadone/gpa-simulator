'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const GpaCore = require('./gpa-core.js');

const {
  convertTenToLetter,
  convertTenToFour,
  convertLetterToFour,
  estimateTenScaleFromGpa4,
  classifyDegree,
  calculateGpaFromCourses,
  suggestGradeMix,
  parseScannedCoursesJson,
  calculateMaintainGpa,
  simulateGraduation,
  buildTargetComparison,
  parseNumber,
} = GpaCore;

function assertApprox(actual, expected, tolerance = 1e-6, msg) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    msg || `Expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test('parseNumber: hỗ trợ cả dấu chấm và dấu phẩy thập phân', () => {
  assert.equal(parseNumber('3.25'), 3.25);
  assert.equal(parseNumber('3,25'), 3.25);
  assert.equal(parseNumber('  8,5 '), 8.5);
  assert.equal(parseNumber(4), 4);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber(NaN), null);
});

test('convertTenToLetter & convertTenToFour: kiểm tra toàn bộ bậc và giá trị biên', () => {
  const cases = [
    [10.0, 'A', 4.0],
    [8.5, 'A', 4.0],
    [8.49, 'B+', 3.5],
    [8.0, 'B+', 3.5],
    [7.99, 'B', 3.0],
    [7.0, 'B', 3.0],
    [6.99, 'C+', 2.5],
    [6.5, 'C+', 2.5],
    [6.49, 'C', 2.0],
    [5.5, 'C', 2.0],
    [5.49, 'D+', 1.5],
    [5.0, 'D+', 1.5],
    [4.99, 'D', 1.0],
    [4.0, 'D', 1.0],
    [3.99, 'F', 0.0],
    [0.0, 'F', 0.0],
  ];

  for (const [score10, expectedLetter, expected4] of cases) {
    assert.equal(convertTenToLetter(score10), expectedLetter, `Letter mismatch for ${score10}`);
    assert.equal(convertTenToFour(score10), expected4, `GPA4 mismatch for ${score10}`);
  }

  // Đầu vào ngoài miền hoặc không hợp lệ
  assert.equal(convertTenToLetter(-0.1), null);
  assert.equal(convertTenToLetter(10.1), null);
  assert.equal(convertTenToFour('invalid'), null);
  assert.equal(convertTenToFour(''), null);
});

test('convertLetterToFour: không phân biệt hoa/thường và xử lý khoảng trắng', () => {
  assert.equal(convertLetterToFour('A'), 4.0);
  assert.equal(convertLetterToFour('a'), 4.0);
  assert.equal(convertLetterToFour(' b+ '), 3.5);
  assert.equal(convertLetterToFour('B'), 3.0);
  assert.equal(convertLetterToFour('c+'), 2.5);
  assert.equal(convertLetterToFour('C'), 2.0);
  assert.equal(convertLetterToFour('d+'), 1.5);
  assert.equal(convertLetterToFour('D'), 1.0);
  assert.equal(convertLetterToFour('f'), 0.0);

  // Ký tự không hợp lệ
  assert.equal(convertLetterToFour('A+'), null);
  assert.equal(convertLetterToFour('E'), null);
  assert.equal(convertLetterToFour(''), null);
});

test('estimateTenScaleFromGpa4: quy đổi ngược đơn điệu tăng và đúng mốc biên', () => {
  const e0 = estimateTenScaleFromGpa4(0.0);
  assert.equal(e0.min10, 0.0);
  assert.equal(e0.max10, 3.9);
  assert.equal(e0.suggestedLetter, 'F');

  const e2 = estimateTenScaleFromGpa4(2.0);
  assert.equal(e2.min10, 5.5);
  assert.equal(e2.max10, 6.4);
  assert.equal(e2.suggestedLetter, 'C');

  const e3 = estimateTenScaleFromGpa4(3.0);
  assert.equal(e3.min10, 7.0);
  assert.equal(e3.max10, 7.9);
  assert.equal(e3.suggestedLetter, 'B');

  const e32 = estimateTenScaleFromGpa4(3.2);
  assertApprox(e32.min10, 7.4, 1e-6);
  assert.equal(e32.suggestedLetter, 'B+');

  const e4 = estimateTenScaleFromGpa4(4.0);
  assert.equal(e4.min10, 8.5);
  assert.equal(e4.max10, 10.0);
  assert.equal(e4.suggestedLetter, 'A');

  // Kiểm tra tính đơn điệu tăng
  const samples = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.2, 3.5, 3.6, 4.0];
  let prevMin = -1;
  let prevMax = -1;
  for (const s of samples) {
    const res = estimateTenScaleFromGpa4(s);
    assert.ok(res.min10 >= prevMin, `min10 must be monotonic at ${s}`);
    assert.ok(res.max10 >= prevMax, `max10 must be monotonic at ${s}`);
    assert.ok(res.min10 <= res.max10, `min10 <= max10 at ${s}`);
    prevMin = res.min10;
    prevMax = res.max10;
  }

  assert.equal(estimateTenScaleFromGpa4(-0.5), null);
  assert.equal(estimateTenScaleFromGpa4(4.1), null);
});

test('classifyDegree: kiểm tra đúng các mốc biên xếp loại tốt nghiệp', () => {
  assert.equal(classifyDegree(4.0).label, 'Xuất sắc');
  assert.equal(classifyDegree(3.6).label, 'Xuất sắc');
  assert.equal(classifyDegree(3.59).label, 'Giỏi');
  assert.equal(classifyDegree(3.2).label, 'Giỏi');
  assert.equal(classifyDegree(3.19).label, 'Khá');
  assert.equal(classifyDegree(2.5).label, 'Khá');
  assert.equal(classifyDegree(2.49).label, 'Trung bình');
  assert.equal(classifyDegree(2.0).label, 'Trung bình');
  assert.equal(classifyDegree(1.99).label, 'Chưa đạt chuẩn tốt nghiệp');
  assert.equal(classifyDegree(0.0).label, 'Chưa đạt chuẩn tốt nghiệp');
  assert.equal(classifyDegree(4.5), null);
});

test('calculateGpaFromCourses: trộn nhiều hệ điểm và loại trừ môn không tính GPA', () => {
  const result = calculateGpaFromCourses([
    { name: 'Giải tích 1', credits: 3, inputMode: '10', score10: 8.6, includeInGpa: true }, // A = 4.0 -> 12
    { name: 'Lập trình C', credits: 3, inputMode: 'letter', letter: 'B+', includeInGpa: true }, // 3.5 -> 10.5
    { name: 'Cấu trúc dữ liệu', credits: 4, inputMode: '4', score4: 3.0, includeInGpa: true }, // 3.0 -> 12
    { name: 'GDTC 1', credits: 2, inputMode: '10', score10: 9.0, includeInGpa: false }, // bỏ qua
    { name: 'Môn lỗi', credits: 0, inputMode: '10', score10: 8.0, includeInGpa: true }, // không hợp lệ
  ]);

  assert.equal(result.earnedCredits, 10);
  assert.equal(result.countedCourses, 3);
  assert.equal(result.excludedCourses, 1);
  assert.equal(result.invalidCourses, 1);
  assertApprox(result.qualityPoints, 34.5, 1e-6);
  assertApprox(result.rawGpa, 3.45, 1e-6);
  assert.equal(result.gpa, 3.45);
  assert.equal(result.classification.label, 'Giỏi');
});

test('calculateGpaFromCourses: danh sách rỗng trả về 0', () => {
  const result = calculateGpaFromCourses([]);
  assert.equal(result.earnedCredits, 0);
  assert.equal(result.gpa, 0);
  assert.equal(result.countedCourses, 0);
});

test('simulateGraduation: trường hợp khả thi bình thường', () => {
  // Đã học 90 TC, GPA 3.0; toàn khóa 120 TC; mục tiêu 3.2
  // Điểm cần = (3.2 * 120 - 3.0 * 90) / 30 = (384 - 270) / 30 = 114 / 30 = 3.8
  const sim = simulateGraduation({
    earnedCredits: 90,
    currentGpa: 3.0,
    totalProgramCredits: 120,
    targetGpa: 3.2,
  });

  assert.equal(sim.valid, true);
  assert.equal(sim.status, 'feasible');
  assert.equal(sim.isAchievable, true);
  assert.equal(sim.remainingCredits, 30);
  assertApprox(sim.requiredRemainingGpaRaw, 3.8, 1e-6);
  assert.equal(sim.requiredRemainingGpa, 3.8);
  assertApprox(sim.maxPossibleGpaRaw, 3.25, 1e-6);
  assert.equal(sim.maxPossibleGpa, 3.25);
  assert.ok(sim.estimate10 !== null);
  assert.equal(sim.estimate10.suggestedLetter, 'A');
  assert.ok(sim.gradeMix !== null);
});

test('simulateGraduation: cảnh báo khi mục tiêu vượt quá tối đa có thể đạt', () => {
  // Đã học 90 TC, GPA 3.0; toàn khóa 120 TC; mục tiêu 3.6 (Xuất sắc)
  // Tối đa = (90*3.0 + 30*4.0) / 120 = 3.25
  const sim = simulateGraduation({
    earnedCredits: 90,
    currentGpa: 3.0,
    totalProgramCredits: 120,
    targetGpa: 3.6,
  });

  assert.equal(sim.valid, true);
  assert.equal(sim.status, 'impossible');
  assert.equal(sim.isAchievable, false);
  assertApprox(sim.maxPossibleGpaRaw, 3.25, 1e-6);
  assert.equal(sim.maxPossibleGpa, 3.25);
  assert.equal(sim.shortfall, 0.35);
  assert.equal(sim.highestAchievableBenchmark.label, 'Giỏi');
  assert.equal(sim.requiredRemainingGpaRaw > 4.0, true);
});

test('simulateGraduation: đã đủ/vượt mục tiêu từ trước (required <= 0)', () => {
  // Đã học 100 TC, GPA 3.8; toàn khóa 120 TC; mục tiêu 2.5
  const sim = simulateGraduation({
    earnedCredits: 100,
    currentGpa: 3.8,
    totalProgramCredits: 120,
    targetGpa: 2.5,
  });

  assert.equal(sim.valid, true);
  assert.equal(sim.status, 'achieved');
  assert.equal(sim.isAchievable, true);
  assert.equal(sim.requiredRemainingGpa, 0);
  assert.ok(sim.requiredRemainingGpaRaw < 0);
});

test('simulateGraduation: đã hoàn thành toàn khóa (remainingCredits === 0)', () => {
  const simPass = simulateGraduation({
    earnedCredits: 120,
    currentGpa: 3.4,
    totalProgramCredits: 120,
    targetGpa: 3.2,
  });
  assert.equal(simPass.status, 'completed');
  assert.equal(simPass.isAchievable, true);
  assert.equal(simPass.remainingCredits, 0);

  const simFail = simulateGraduation({
    earnedCredits: 120,
    currentGpa: 3.1,
    totalProgramCredits: 120,
    targetGpa: 3.2,
  });
  assert.equal(simFail.status, 'completed');
  assert.equal(simFail.isAchievable, false);
  assert.equal(simFail.shortfall, 0.1);
});

test('simulateGraduation: kịch bản what-if với điểm dự kiến cho một số môn kỳ cuối', () => {
  // Đã học 100 TC GPA 3.0 (300 điểm); toàn khóa 120 TC; mục tiêu 3.2 (384 điểm)
  // Dự kiến Khóa luận 10 TC đạt A (4.0 -> 40 điểm). Còn 10 TC chưa nhập điểm cần 44/10 = 4.4 -> bất khả thi!
  const simImpossible = simulateGraduation({
    earnedCredits: 100,
    currentGpa: 3.0,
    totalProgramCredits: 120,
    targetGpa: 3.2,
    plannedCourses: [
      { name: 'Khóa luận tốt nghiệp', credits: 10, expectedLetter: 'A' },
      { name: 'Chuyên đề 1', credits: 4 },
      { name: 'Chuyên đề 2', credits: 6 },
    ],
  });

  assert.equal(simImpossible.planned.plannedCredits, 20);
  assert.equal(simImpossible.planned.creditDelta, 0);
  assert.equal(simImpossible.whatIf.creditsLeftAfterGraded, 10);
  assert.equal(simImpossible.whatIf.status, 'impossible');
  assert.equal(simImpossible.whatIf.isAchievable, false);

  // Giảm mục tiêu xuống 3.1 (372 điểm): sau 10 TC đạt A (340 điểm), còn 10 TC cần 32/10 = 3.2 (khả thi!)
  const simFeasible = simulateGraduation({
    earnedCredits: 100,
    currentGpa: 3.0,
    totalProgramCredits: 120,
    targetGpa: 3.1,
    plannedCourses: [
      { name: 'Khóa luận tốt nghiệp', credits: 10, expectedLetter: 'A' },
      { name: 'Chuyên đề 1', credits: 4 },
      { name: 'Chuyên đề 2', credits: 6 },
    ],
  });
  assert.equal(simFeasible.whatIf.status, 'feasible');
  assertApprox(simFeasible.whatIf.requiredAfterGradedGpaRaw, 3.2, 1e-6);
  assert.equal(simFeasible.whatIf.requiredAfterGradedGpa, 3.2);
});

test('simulateGraduation: kiểm tra dữ liệu đầu vào không hợp lệ', () => {
  assert.equal(
    simulateGraduation({ earnedCredits: 130, currentGpa: 3.0, totalProgramCredits: 120, targetGpa: 3.2 }).valid,
    false
  );
  assert.equal(
    simulateGraduation({ earnedCredits: 90, currentGpa: 4.5, totalProgramCredits: 120, targetGpa: 3.2 }).valid,
    false
  );
  assert.equal(
    simulateGraduation({ earnedCredits: 90, currentGpa: 3.0, totalProgramCredits: 120, targetGpa: -1 }).valid,
    false
  );
  assert.equal(
    simulateGraduation({ earnedCredits: -5, currentGpa: 3.0, totalProgramCredits: 120, targetGpa: 3.2 }).valid,
    false
  );
});

test('suggestGradeMix: tổ hợp điểm gợi ý luôn đạt >= mức GPA yêu cầu và không gợi ý điểm F', () => {
  const mix = suggestGradeMix(3.25, 20);
  assert.ok(mix !== null);
  const totalCredits = mix.parts.reduce((acc, p) => acc + p.credits, 0);
  const weighted = mix.parts.reduce((acc, p) => acc + p.credits * p.gpa4, 0) / totalCredits;
  assert.equal(totalCredits, 20);
  assert.ok(weighted + 1e-9 >= 3.25, `Mix GPA ${weighted} should be >= 3.25`);

  const passMix = suggestGradeMix(0.5, 10);
  assert.equal(passMix.parts.length, 1);
  assert.equal(passMix.parts[0].letter, 'D');
});

test('buildTargetComparison: trả về đủ 4 mốc xếp loại chuẩn', () => {
  const rows = buildTargetComparison({
    earnedCredits: 90,
    currentGpa: 3.0,
    totalProgramCredits: 120,
  });

  assert.equal(rows.length, 4);
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(byKey.average.status, 'achieved');
  assert.equal(byKey.good.status, 'feasible');
  assert.equal(byKey.very_good.status, 'feasible');
  assert.equal(byKey.excellent.status, 'impossible');
});

test('parseScannedCoursesJson: đọc JSON sạch, markdown fence, key thay thế và lọc dòng lỗi', () => {
  const clean = parseScannedCoursesJson('[{"name":"Cơ sở dữ liệu","credits":3},{"name":"Lập trình Web","credits":"4"}]');
  assert.equal(clean.valid, true);
  assert.equal(clean.courses.length, 2);
  assert.equal(clean.courses[0].name, 'Cơ sở dữ liệu');
  assert.equal(clean.courses[0].credits, 3);
  assert.equal(clean.courses[1].credits, 4);
  assert.equal(clean.skippedCount, 0);

  const fenced = parseScannedCoursesJson('```json\n[{"tenMon":"Trí tuệ nhân tạo","soTinChi":"2,5"},{"name":"","credits":3},{"name":"Sai TC","credits":0}]\n```');
  assert.equal(fenced.valid, true);
  assert.equal(fenced.courses.length, 1);
  assert.equal(fenced.courses[0].name, 'Trí tuệ nhân tạo');
  assert.equal(fenced.courses[0].credits, 2.5);
  assert.equal(fenced.skippedCount, 2);

  const wrapped = parseScannedCoursesJson({ courses: [{ title: 'Hệ điều hành', credit: 3 }] });
  assert.equal(wrapped.valid, true);
  assert.equal(wrapped.courses.length, 1);

  assert.equal(parseScannedCoursesJson('').valid, false);
  assert.equal(parseScannedCoursesJson('không phải json').valid, false);
  assert.equal(parseScannedCoursesJson('[]').valid, false);
});

test('calculateMaintainGpa: tính đúng điểm tối thiểu để duy trì GPA mục tiêu trên bảng môn học', () => {
  // Đã tích lũy 60 TC GPA 3.0 (180đ). Bảng có 15 TC (6 TC dự kiến A=4.0 -> 24đ; 9 TC chưa có điểm).
  // Tổng mới = 75 TC. Mục tiêu 3.2 -> cần 240đ. Còn thiếu cho 9 TC = 240 - 204 = 36 -> 4.00/4.00
  const exact = calculateMaintainGpa({
    earnedCredits: 60,
    currentGpa: 3.0,
    targetGpa: 3.2,
    courses: [
      { name: 'Môn 1', credits: 6, expectedLetter: 'A' },
      { name: 'Môn 2', credits: 3 },
      { name: 'Môn 3', credits: 6 },
    ],
  });
  assert.equal(exact.valid, true);
  assert.equal(exact.status, 'feasible');
  assert.equal(exact.ungradedCredits, 9);
  assertApprox(exact.requiredRemainingGpaRaw, 4.0, 1e-6);
  assert.equal(exact.estimate10.suggestedLetter, 'A');

  // Mục tiêu 3.3 -> cần 247.5đ -> thiếu 43.5đ / 9 TC = 4.83 -> không thể đạt!
  const impossible = calculateMaintainGpa({
    earnedCredits: 60,
    currentGpa: 3.0,
    targetGpa: 3.3,
    courses: [
      { name: 'Môn 1', credits: 6, expectedLetter: 'A' },
      { name: 'Môn 2', credits: 9 },
    ],
  });
  assert.equal(impossible.status, 'impossible');
  assert.equal(impossible.isAchievable, false);
  assert.equal(impossible.maxPossibleGpa, 3.2);

  // Đã đạt sẵn mục tiêu 2.5
  const achieved = calculateMaintainGpa({
    earnedCredits: 60,
    currentGpa: 3.5,
    targetGpa: 2.5,
    courses: [{ name: 'Môn 1', credits: 3 }],
  });
  assert.equal(achieved.status, 'achieved');
  assert.equal(achieved.isAchievable, true);

  // Tất cả các môn đã có điểm dự kiến -> completed
  const completed = calculateMaintainGpa({
    earnedCredits: 10,
    currentGpa: 3.0,
    targetGpa: 3.2,
    courses: [{ name: 'Môn 1', credits: 10, expectedLetter: 'B+' }], // (30+35)/20 = 3.25
  });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.isAchievable, true);
  assert.equal(completed.projectedGpa, 3.25);

  // Bảng rỗng
  assert.equal(
    calculateMaintainGpa({ earnedCredits: 60, currentGpa: 3.0, targetGpa: 3.2, courses: [] }).status,
    'empty'
  );
});
