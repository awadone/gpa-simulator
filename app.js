(function () {
  'use strict';

  const Core = window.GpaCore;
  const STORAGE_KEY = 'gpa_simulator_state_v1';
  const THEME_KEY = 'gpa_simulator_theme';

  let idCounter = 1;
  function nextId(prefix) {
    idCounter += 1;
    return `${prefix}_${Date.now()}_${idCounter}`;
  }

  function createSampleState() {
    return {
      mode: 'quick',
      quickCredits: '90',
      quickGpa: '3.05',
      totalProgramCredits: '120',
      targetGpa: '3.20',
      courses: [
        { id: nextId('c'), name: 'Giải tích 1', credits: '3', inputMode: '10', score10: '8.6', letter: 'A', score4: '4.0', includeInGpa: true },
        { id: nextId('c'), name: 'Đại số tuyến tính', credits: '3', inputMode: '10', score10: '7.5', letter: 'B', score4: '3.0', includeInGpa: true },
        { id: nextId('c'), name: 'Lập trình hướng đối tượng', credits: '4', inputMode: 'letter', score10: '', letter: 'B+', score4: '3.5', includeInGpa: true },
        { id: nextId('c'), name: 'Cơ sở dữ liệu', credits: '3', inputMode: '4', score10: '', letter: 'B', score4: '3.0', includeInGpa: true },
        { id: nextId('c'), name: 'Giáo dục thể chất 1', credits: '2', inputMode: '10', score10: '8.0', letter: 'B+', score4: '3.5', includeInGpa: false },
      ],
      plannedCourses: [
        { id: nextId('p'), name: 'Khóa luận tốt nghiệp', credits: '10', expectedLetter: 'A' },
        { id: nextId('p'), name: 'Chuyên đề tốt nghiệp', credits: '6', expectedLetter: '' },
        { id: nextId('p'), name: 'Quản lý dự án phần mềm', credits: '4', expectedLetter: '' },
        { id: nextId('p'), name: 'An toàn thông tin', credits: '4', expectedLetter: '' },
        { id: nextId('p'), name: 'Điện toán đám mây', credits: '6', expectedLetter: '' },
      ],
    };
  }

  function createEmptyState() {
    return {
      mode: 'quick',
      quickCredits: '0',
      quickGpa: '0',
      totalProgramCredits: '120',
      targetGpa: '3.20',
      courses: [],
      plannedCourses: [],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSampleState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return createSampleState();
      return {
        mode: parsed.mode === 'detailed' ? 'detailed' : 'quick',
        quickCredits: parsed.quickCredits !== undefined ? String(parsed.quickCredits) : '0',
        quickGpa: parsed.quickGpa !== undefined ? String(parsed.quickGpa) : '0',
        totalProgramCredits: parsed.totalProgramCredits !== undefined ? String(parsed.totalProgramCredits) : '120',
        targetGpa: parsed.targetGpa !== undefined ? String(parsed.targetGpa) : '3.20',
        courses: Array.isArray(parsed.courses) ? parsed.courses : [],
        plannedCourses: Array.isArray(parsed.plannedCourses) ? parsed.plannedCourses : [],
      };
    } catch {
      return createSampleState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatGpa(value) {
    return Number.isFinite(value) ? value.toFixed(2) : '—';
  }

  function formatCredits(value) {
    if (!Number.isFinite(value)) return '0';
    return Number.isInteger(value) ? String(value) : Core.round(value, 2).toString();
  }

  let state = loadState();

  // DOM References
  const el = {
    tabQuick: document.getElementById('tabQuick'),
    tabDetailed: document.getElementById('tabDetailed'),
    panelQuick: document.getElementById('panelQuick'),
    panelDetailed: document.getElementById('panelDetailed'),

    quickCredits: document.getElementById('quickCredits'),
    quickGpa: document.getElementById('quickGpa'),
    totalProgramCredits: document.getElementById('totalProgramCredits'),
    targetGpa: document.getElementById('targetGpa'),
    targetPresets: document.getElementById('targetPresets'),

    detailTotalCredits: document.getElementById('detailTotalCredits'),
    detailCalculatedGpa: document.getElementById('detailCalculatedGpa'),
    detailClassChip: document.getElementById('detailClassChip'),
    coursesTbody: document.getElementById('coursesTbody'),
    coursesEmptyHint: document.getElementById('coursesEmptyHint'),
    coursesWarning: document.getElementById('coursesWarning'),
    btnAddCourse: document.getElementById('btnAddCourse'),

    plannedMeta: document.getElementById('plannedMeta'),
    plannedTbody: document.getElementById('plannedTbody'),
    plannedEmptyHint: document.getElementById('plannedEmptyHint'),
    btnAddPlanned: document.getElementById('btnAddPlanned'),

    validationAlert: document.getElementById('validationAlert'),
    resultHero: document.getElementById('resultHero'),
    statusBadge: document.getElementById('statusBadge'),
    heroCaption: document.getElementById('heroCaption'),
    heroValue: document.getElementById('heroValue'),
    heroUnit: document.getElementById('heroUnit'),
    heroConversions: document.getElementById('heroConversions'),
    heroMessage: document.getElementById('heroMessage'),
    gradeMixBox: document.getElementById('gradeMixBox'),
    gradeMixText: document.getElementById('gradeMixText'),

    barPossible: document.getElementById('barPossible'),
    barCurrent: document.getElementById('barCurrent'),
    markerCurrent: document.getElementById('markerCurrent'),
    markerTarget: document.getElementById('markerTarget'),
    markerMax: document.getElementById('markerMax'),
    legCurrent: document.getElementById('legCurrent'),
    legTarget: document.getElementById('legTarget'),
    legMax: document.getElementById('legMax'),

    statEarned: document.getElementById('statEarned'),
    statCurrentClass: document.getElementById('statCurrentClass'),
    statRemaining: document.getElementById('statRemaining'),
    statProgress: document.getElementById('statProgress'),
    statMax: document.getElementById('statMax'),
    statMaxClass: document.getElementById('statMaxClass'),
    statMinPass: document.getElementById('statMinPass'),

    whatIfCard: document.getElementById('whatIfCard'),
    whatIfPill: document.getElementById('whatIfPill'),
    whatIfBody: document.getElementById('whatIfBody'),

    comparisonTbody: document.getElementById('comparisonTbody'),

    btnLoadSample: document.getElementById('btnLoadSample'),
    btnReset: document.getElementById('btnReset'),
    btnShowScale: document.getElementById('btnShowScale'),
    btnCloseScale: document.getElementById('btnCloseScale'),
    scaleModal: document.getElementById('scaleModal'),
    scaleTbody: document.getElementById('scaleTbody'),
    classList: document.getElementById('classList'),

    btnThemeToggle: document.getElementById('btnThemeToggle'),
    themeIcon: document.getElementById('themeIcon'),
  };

  // Theme handling
  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', resolved);
    el.themeIcon.innerHTML = resolved === 'dark' ? '&#9728;' : '&#9790;';
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch {
      // Ignore
    }
  }

  function initTheme() {
    let stored = null;
    try {
      stored = localStorage.getItem(THEME_KEY);
    } catch {
      stored = null;
    }
    if (stored === 'dark' || stored === 'light') {
      applyTheme(stored);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }
  }

  // Modal static content
  function populateScaleModal() {
    el.scaleTbody.innerHTML = Core.GRADE_SCALE.map(
      (g) => `
        <tr>
          <td><strong>${escapeHtml(g.letter)}</strong></td>
          <td>${escapeHtml(g.displayRange)}</td>
          <td><strong>${g.gpa4.toFixed(1)}</strong></td>
        </tr>`
    ).join('');

    el.classList.innerHTML = Core.DEGREE_CLASSIFICATIONS.map(
      (c) => `<li><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.rangeLabel)}</li>`
    ).join('');
  }

  function letterOptionsHtml(selected, includeEmpty, emptyLabel) {
    const parts = [];
    if (includeEmpty) {
      parts.push(`<option value="">${escapeHtml(emptyLabel || 'Chưa nhập điểm')}</option>`);
    }
    for (const g of Core.GRADE_SCALE) {
      const sel = selected === g.letter ? ' selected' : '';
      const label = includeEmpty ? `${g.letter} (${g.gpa4.toFixed(1)})` : g.letter;
      parts.push(`<option value="${escapeHtml(g.letter)}"${sel}>${escapeHtml(label)}</option>`);
    }
    return parts.join('');
  }

  function buildConversionCellHtml(course) {
    const res = Core.resolveCourseGrade(course);
    if (!res.valid) {
      return `<span class="conv-pill is-error" title="${escapeHtml(res.error)}">Lỗi nhập</span>`;
    }
    if (!res.includeInGpa) {
      return `<span class="conv-pill"><span class="conv-letter">${escapeHtml(res.letter)}</span> Không tính</span>`;
    }
    if (res.inputMode === '10') {
      return `<span class="conv-pill"><span class="conv-letter">${escapeHtml(res.letter)}</span> ${res.gpa4.toFixed(1)}</span>`;
    }
    if (res.inputMode === 'letter') {
      return `<span class="conv-pill"><strong>${res.gpa4.toFixed(1)}</strong> (${escapeHtml(res.displayRange10)})</span>`;
    }
    return `<span class="conv-pill"><span class="conv-letter">&asymp; ${escapeHtml(res.letter)}</span> ${escapeHtml(res.displayRange10)}</span>`;
  }

  function buildScoreInputHtml(course) {
    if (course.inputMode === 'letter') {
      return `<select data-field="letter" aria-label="Điểm chữ">${letterOptionsHtml(course.letter || 'B', false)}</select>`;
    }
    if (course.inputMode === '4') {
      return `<input type="number" data-field="score4" min="0" max="4" step="0.01" inputmode="decimal" placeholder="0–4" value="${escapeHtml(course.score4)}" aria-label="Điểm hệ 4" />`;
    }
    return `<input type="number" data-field="score10" min="0" max="10" step="0.1" inputmode="decimal" placeholder="0–10" value="${escapeHtml(course.score10)}" aria-label="Điểm hệ 10" />`;
  }

  function renderCoursesTable() {
    if (state.courses.length === 0) {
      el.coursesTbody.innerHTML = '';
      el.coursesEmptyHint.classList.remove('is-hidden');
      return;
    }
    el.coursesEmptyHint.classList.add('is-hidden');

    el.coursesTbody.innerHTML = state.courses
      .map(
        (c) => `
        <tr data-id="${escapeHtml(c.id)}">
          <td>
            <input type="text" data-field="name" placeholder="Tên môn..." value="${escapeHtml(c.name)}" aria-label="Tên môn học" />
          </td>
          <td>
            <input type="number" data-field="credits" min="0.5" max="30" step="0.5" inputmode="decimal" placeholder="3" value="${escapeHtml(c.credits)}" aria-label="Số tín chỉ" />
          </td>
          <td>
            <select data-field="inputMode" aria-label="Loại điểm nhập">
              <option value="10"${c.inputMode === '10' ? ' selected' : ''}>Hệ 10</option>
              <option value="letter"${c.inputMode === 'letter' ? ' selected' : ''}>Điểm chữ</option>
              <option value="4"${c.inputMode === '4' ? ' selected' : ''}>Hệ 4.0</option>
            </select>
          </td>
          <td class="cell-score">${buildScoreInputHtml(c)}</td>
          <td class="cell-conv">${buildConversionCellHtml(c)}</td>
          <td class="col-gpa-flag">
            <input type="checkbox" data-field="includeInGpa"${c.includeInGpa !== false ? ' checked' : ''} aria-label="Tính vào GPA" />
          </td>
          <td class="col-act">
            <button type="button" class="btn-row-del" data-action="delete-course" title="Xóa môn" aria-label="Xóa môn">&times;</button>
          </td>
        </tr>`
      )
      .join('');
  }

  function renderPlannedTable() {
    if (state.plannedCourses.length === 0) {
      el.plannedTbody.innerHTML = '';
      el.plannedEmptyHint.classList.remove('is-hidden');
      return;
    }
    el.plannedEmptyHint.classList.add('is-hidden');

    el.plannedTbody.innerHTML = state.plannedCourses
      .map(
        (p) => `
        <tr data-id="${escapeHtml(p.id)}">
          <td>
            <input type="text" data-field="name" placeholder="Tên môn kỳ cuối..." value="${escapeHtml(p.name)}" aria-label="Tên môn dự kiến" />
          </td>
          <td>
            <input type="number" data-field="credits" min="0.5" max="30" step="0.5" inputmode="decimal" placeholder="3" value="${escapeHtml(p.credits)}" aria-label="Số tín chỉ" />
          </td>
          <td>
            <select data-field="expectedLetter" aria-label="Điểm dự kiến">
              ${letterOptionsHtml(p.expectedLetter || '', true, 'Chưa chọn điểm')}
            </select>
          </td>
          <td class="col-act">
            <button type="button" class="btn-row-del" data-action="delete-planned" title="Xóa môn" aria-label="Xóa môn">&times;</button>
          </td>
        </tr>`
      )
      .join('');
  }

  function syncModeTabs() {
    const isQuick = state.mode === 'quick';
    el.tabQuick.classList.toggle('is-active', isQuick);
    el.tabQuick.setAttribute('aria-selected', String(isQuick));
    el.tabDetailed.classList.toggle('is-active', !isQuick);
    el.tabDetailed.setAttribute('aria-selected', String(!isQuick));
    el.panelQuick.classList.toggle('is-hidden', !isQuick);
    el.panelDetailed.classList.toggle('is-hidden', isQuick);
  }

  function syncTargetPresetActive() {
    const current = Core.parseNumber(state.targetGpa);
    const buttons = el.targetPresets.querySelectorAll('.pill-btn');
    buttons.forEach((btn) => {
      const val = Core.parseNumber(btn.dataset.target);
      btn.classList.toggle('is-active', current !== null && val !== null && Math.abs(current - val) < 1e-6);
    });
  }

  function syncInputsFromState() {
    el.quickCredits.value = state.quickCredits;
    el.quickGpa.value = state.quickGpa;
    el.totalProgramCredits.value = state.totalProgramCredits;
    el.targetGpa.value = state.targetGpa;
    syncModeTabs();
    syncTargetPresetActive();
    renderCoursesTable();
    renderPlannedTable();
  }

  function statusLabel(status, isAchievable) {
    if (status === 'achieved') return 'Đã đủ mục tiêu';
    if (status === 'feasible') return 'Khả thi';
    if (status === 'impossible') return 'Không thể đạt';
    if (status === 'completed') return isAchievable ? 'Đã hoàn thành (Đạt)' : 'Đã hoàn thành (Chưa đạt)';
    return '—';
  }

  function renderPlannedMeta(sim) {
    const pills = [];
    if (!sim.valid) {
      el.plannedMeta.innerHTML = '';
      return;
    }

    pills.push(`<span class="meta-pill">Cần hoàn thành còn lại: <strong>${formatCredits(sim.remainingCredits)} TC</strong></span>`);

    if (sim.planned.totalCourses > 0) {
      pills.push(`<span class="meta-pill">Đã xếp môn: <strong>${formatCredits(sim.planned.plannedCredits)} TC</strong></span>`);
      if (Math.abs(sim.planned.creditDelta) < Core.EPSILON) {
        pills.push('<span class="meta-pill ok">Khớp đúng số tín chỉ còn lại</span>');
      } else if (sim.planned.creditDelta < 0) {
        pills.push(`<span class="meta-pill warn">Còn thiếu ${formatCredits(Math.abs(sim.planned.creditDelta))} TC chưa xếp môn</span>`);
      } else {
        pills.push(`<span class="meta-pill danger">Vượt ${formatCredits(sim.planned.creditDelta)} TC so với phần còn lại</span>`);
      }

      if (sim.planned.gradedPlannedCredits > 0) {
        pills.push(`<span class="meta-pill">Đã chọn điểm dự kiến: <strong>${formatCredits(sim.planned.gradedPlannedCredits)} TC</strong></span>`);
      }
      if (sim.planned.invalidPlannedCourses > 0) {
        pills.push(`<span class="meta-pill warn">${sim.planned.invalidPlannedCourses} môn chưa hợp lệ số TC</span>`);
      }
    }

    el.plannedMeta.innerHTML = pills.join('');
  }

  function renderWhatIf(sim) {
    if (!sim.valid || !sim.whatIf) {
      el.whatIfCard.classList.add('is-hidden');
      return;
    }
    const wi = sim.whatIf;
    el.whatIfCard.classList.remove('is-hidden');

    if (wi.status === 'overflow') {
      el.whatIfPill.className = 'status-pill impossible';
      el.whatIfPill.textContent = 'Vượt tín chỉ';
      el.whatIfBody.innerHTML = `
        <div class="whatif-row">
          <span>Tổng tín chỉ dự kiến</span>
          <strong>${formatCredits(wi.projectedEarnedCredits)} / ${formatCredits(sim.totalProgramCredits)} TC</strong>
        </div>
        <div class="whatif-row">
          <span>GPA tạm tính</span>
          <strong>${formatGpa(wi.projectedGpaAfterGraded)} (${escapeHtml(wi.projectedClassification.label)})</strong>
        </div>
        <p class="footnote">Số tín chỉ dự kiến đã gán điểm vượt tổng tín chỉ toàn khóa. Hãy kiểm tra lại số tín chỉ.</p>
      `;
      return;
    }

    el.whatIfPill.className = `status-pill ${wi.status === 'completed' ? (wi.isAchievable ? 'achieved' : 'impossible') : wi.status}`;
    el.whatIfPill.textContent = statusLabel(wi.status, wi.isAchievable);

    const rows = [
      `<div class="whatif-row"><span>GPA sau các môn đã gán điểm (${formatCredits(wi.projectedEarnedCredits)} TC)</span><strong>${formatGpa(wi.projectedGpaAfterGraded)} (${escapeHtml(wi.projectedClassification.label)})</strong></div>`,
      `<div class="whatif-row"><span>Tín chỉ chưa gán điểm còn lại</span><strong>${formatCredits(wi.creditsLeftAfterGraded)} TC</strong></div>`,
    ];

    if (wi.status === 'completed') {
      rows.push(
        `<div class="whatif-row"><span>So với mục tiêu ${formatGpa(sim.targetGpa)}</span><strong>${wi.isAchievable ? 'Đạt mục tiêu' : `Thiếu ${formatGpa(wi.shortfall)}`}</strong></div>`
      );
    } else if (wi.status === 'achieved') {
      rows.push(
        `<div class="whatif-row"><span>Điểm cần cho phần còn lại</span><strong style="color:var(--success)">Đã đủ (chỉ cần qua môn &ge; 1.0)</strong></div>`
      );
    } else if (wi.status === 'feasible') {
      rows.push(
        `<div class="whatif-row"><span>Cần đạt trung bình cho ${formatCredits(wi.creditsLeftAfterGraded)} TC còn lại</span><strong>${formatGpa(wi.requiredAfterGradedGpa)} / 4.00</strong></div>`
      );
      if (wi.estimate10) {
        rows.push(
          `<div class="whatif-row"><span>Quy đổi tham khảo hệ 10</span><strong>${escapeHtml(wi.estimate10.rangeLabel)} (tối thiểu ${escapeHtml(wi.estimate10.suggestedLetter)})</strong></div>`
        );
      }
      if (wi.gradeMix) {
        rows.push(
          `<div class="whatif-row"><span>Gợi ý phân bổ</span><strong>${escapeHtml(wi.gradeMix.description)}</strong></div>`
        );
      }
    } else if (wi.status === 'impossible') {
      rows.push(
        `<div class="whatif-row"><span>GPA tối đa còn có thể đạt</span><strong style="color:var(--danger)">${formatGpa(wi.maxAfterGradedGpa)} (thiếu ${formatGpa(wi.shortfall)})</strong></div>`
      );
    }

    el.whatIfBody.innerHTML = rows.join('');
  }

  function renderComparison(earnedCredits, currentGpa, totalProgramCredits) {
    const rows = Core.buildTargetComparison({
      earnedCredits,
      currentGpa,
      totalProgramCredits,
    });

    el.comparisonTbody.innerHTML = rows
      .map((r) => {
        if (!r.valid) {
          return `<tr><td>${escapeHtml(r.label)}</td><td>${r.targetGpa.toFixed(2)}</td><td>&mdash;</td><td>&mdash;</td><td>&mdash;</td></tr>`;
        }
        let need4 = '—';
        let need10 = '—';
        if (r.status === 'achieved') {
          need4 = '0.00';
          need10 = 'Qua môn';
        } else if (r.status === 'feasible') {
          need4 = formatGpa(r.requiredRemainingGpa);
          need10 = r.estimate10 ? r.estimate10.rangeLabel : '—';
        } else if (r.status === 'impossible') {
          need4 = `>${formatGpa(4)}`;
          need10 = 'Vượt trần';
        }
        const badgeText = r.status === 'achieved'
          ? 'Đã vượt'
          : r.status === 'feasible'
            ? 'Khả thi'
            : r.status === 'impossible'
              ? 'Không đạt'
              : (r.isAchievable ? 'Đạt' : 'Chưa đạt');
        const badgeClass = r.status === 'completed' ? (r.isAchievable ? 'achieved' : 'impossible') : r.status;

        return `
          <tr>
            <td><strong>${escapeHtml(r.label)}</strong></td>
            <td>${r.targetGpa.toFixed(2)}</td>
            <td><strong>${escapeHtml(need4)}</strong></td>
            <td>${escapeHtml(need10)}</td>
            <td><span class="status-pill ${badgeClass}">${badgeText}</span></td>
          </tr>`;
      })
      .join('');
  }

  function updateAll() {
    saveState();
    syncTargetPresetActive();

    // Tính dữ liệu hiện tại theo tab đang chọn
    let earnedCredits;
    let currentGpa;

    const detailRes = Core.calculateGpaFromCourses(state.courses);
    el.detailTotalCredits.textContent = formatCredits(detailRes.earnedCredits);
    el.detailCalculatedGpa.textContent = formatGpa(detailRes.gpa);
    el.detailClassChip.textContent = detailRes.earnedCredits > 0 ? detailRes.classification.label : '—';

    if (detailRes.invalidCourses > 0) {
      el.coursesWarning.classList.remove('is-hidden');
      el.coursesWarning.textContent = `Có ${detailRes.invalidCourses} dòng nhập chưa hợp lệ (đã tạm bỏ qua khi tính GPA).`;
    } else {
      el.coursesWarning.classList.add('is-hidden');
    }

    if (state.mode === 'detailed') {
      earnedCredits = detailRes.earnedCredits;
      currentGpa = detailRes.rawGpa;
    } else {
      earnedCredits = state.quickCredits;
      currentGpa = state.quickGpa;
    }

    const sim = Core.simulateGraduation({
      earnedCredits,
      currentGpa,
      totalProgramCredits: state.totalProgramCredits,
      targetGpa: state.targetGpa,
      plannedCourses: state.plannedCourses,
    });

    if (!sim.valid) {
      el.validationAlert.classList.remove('is-hidden');
      el.validationAlert.textContent = sim.error;
      el.resultHero.className = 'card result-hero state-completed';
      el.statusBadge.textContent = 'Cần kiểm tra lại dữ liệu';
      el.heroValue.textContent = '—';
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = '';
      el.heroMessage.textContent = 'Vui lòng sửa lỗi ở biểu mẫu nhập liệu bên trái để xem kết quả mô phỏng.';
      el.gradeMixBox.classList.add('is-hidden');
      el.plannedMeta.innerHTML = '';
      el.whatIfCard.classList.add('is-hidden');
      el.comparisonTbody.innerHTML = '';
      el.barCurrent.style.width = '0%';
      el.barPossible.style.width = '0%';
      el.markerCurrent.style.left = '0%';
      el.markerTarget.style.left = '0%';
      el.markerMax.style.left = '0%';
      el.legCurrent.textContent = '—';
      el.legTarget.textContent = '—';
      el.legMax.textContent = '—';
      el.statEarned.textContent = '—';
      el.statCurrentClass.textContent = '—';
      el.statRemaining.textContent = '—';
      el.statProgress.textContent = '—';
      el.statMax.textContent = '—';
      el.statMaxClass.textContent = '—';
      el.statMinPass.textContent = '—';
      return;
    }

    el.validationAlert.classList.add('is-hidden');

    // Cập nhật Hero card
    const heroStateClass = sim.status === 'completed'
      ? (sim.isAchievable ? 'state-achieved' : 'state-impossible')
      : `state-${sim.status}`;
    el.resultHero.className = `card result-hero ${heroStateClass}`;
    el.statusBadge.textContent = statusLabel(sim.status, sim.isAchievable);
    el.heroConversions.innerHTML = '';
    el.gradeMixBox.classList.add('is-hidden');

    if (sim.status === 'feasible') {
      el.heroCaption.textContent = `Điểm trung bình tối thiểu cần đạt cho ${formatCredits(sim.remainingCredits)} TC còn lại`;
      el.heroValue.textContent = formatGpa(sim.requiredRemainingGpa);
      el.heroUnit.textContent = '/ 4.00';

      if (sim.estimate10) {
        el.heroConversions.innerHTML = `
          <span class="hero-chip">Tham khảo hệ 10: <strong>${escapeHtml(sim.estimate10.rangeLabel)}</strong></span>
          <span class="hero-chip">Bậc chữ gợi ý: <strong>${escapeHtml(sim.estimate10.suggestedLetter)} (${sim.estimate10.suggestedLetterGpa4.toFixed(1)})</strong></span>
          <span class="hero-chip">Mục tiêu: <strong>${escapeHtml(sim.targetClassification.label)}</strong></span>
        `;
      }
      el.heroMessage.textContent = `Bạn có thể đạt mốc ${formatGpa(sim.targetGpa)} (${sim.targetClassification.label}) nếu giữ trung bình tối thiểu ${formatGpa(sim.requiredRemainingGpa)} cho phần tín chỉ còn lại.`;

      if (sim.gradeMix) {
        el.gradeMixBox.classList.remove('is-hidden');
        el.gradeMixText.textContent = sim.gradeMix.description;
      }
    } else if (sim.status === 'achieved') {
      el.heroCaption.textContent = 'GPA hiện tại đã đủ để giữ vững mục tiêu tốt nghiệp';
      el.heroValue.textContent = '0.00';
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = `
        <span class="hero-chip">Mục tiêu: <strong>${formatGpa(sim.targetGpa)} (${escapeHtml(sim.targetClassification.label)})</strong></span>
        <span class="hero-chip">Nếu qua môn (D): <strong>${formatGpa(sim.minPassGpa)}</strong></span>
      `;
      el.heroMessage.textContent = `Ngay cả ở mức sàn qua môn (D / 1.0) cho ${formatCredits(sim.remainingCredits)} TC còn lại, bạn vẫn đạt ${formatGpa(sim.minPassGpa)}. Hãy tiếp tục duy trì để hướng tới mốc cao hơn!`;
    } else if (sim.status === 'impossible') {
      el.heroCaption.textContent = `Cảnh báo: Mục tiêu ${formatGpa(sim.targetGpa)} vượt quá mức tối đa có thể đạt`;
      el.heroValue.textContent = formatGpa(sim.maxPossibleGpa);
      el.heroUnit.textContent = 'tối đa';
      const highestLabel = sim.highestAchievableBenchmark
        ? `${sim.highestAchievableBenchmark.label} (${sim.highestAchievableBenchmark.targetGpa.toFixed(2)})`
        : sim.maxClassification.label;

      el.heroConversions.innerHTML = `
        <span class="hero-chip">Thiếu so với mục tiêu: <strong>${formatGpa(sim.shortfall)}</strong></span>
        <span class="hero-chip">Điểm lý thuyết cần: <strong>${formatGpa(sim.requiredRemainingGpa)}</strong></span>
        <span class="hero-chip">Mốc cao nhất khả thi: <strong>${escapeHtml(highestLabel)}</strong></span>
      `;
      el.heroMessage.textContent = `Dù tất cả ${formatCredits(sim.remainingCredits)} TC còn lại đều đạt A (4.0), GPA tốt nghiệp cao nhất của bạn là ${formatGpa(sim.maxPossibleGpa)} (${sim.maxClassification.label}). Bạn nên cân nhắc điều chỉnh mục tiêu hoặc học cải thiện các môn điểm thấp.`;
    } else {
      el.heroCaption.textContent = 'Bạn đã tích lũy đủ toàn bộ tín chỉ khóa học';
      el.heroValue.textContent = formatGpa(sim.currentGpa);
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = `
        <span class="hero-chip">Xếp loại: <strong>${escapeHtml(sim.currentClassification.label)}</strong></span>
        <span class="hero-chip">Mục tiêu: <strong>${formatGpa(sim.targetGpa)}</strong></span>
      `;
      el.heroMessage.textContent = sim.isAchievable
        ? `Chúc mừng! GPA tốt nghiệp hiện tại của bạn đã đạt/vượt mục tiêu đề ra.`
        : `GPA hiện tại thấp hơn mục tiêu ${formatGpa(sim.shortfall)} điểm (không còn tín chỉ trống để bù).`;
    }

    // Cập nhật Range Bar
    const pct = (v) => `${Core.clamp((v / 4) * 100, 0, 100)}%`;
    el.barCurrent.style.width = pct(sim.currentGpa);
    el.barPossible.style.width = pct(sim.maxPossibleGpa);
    el.markerCurrent.style.left = pct(sim.currentGpa);
    el.markerTarget.style.left = pct(sim.targetGpa);
    el.markerMax.style.left = pct(sim.maxPossibleGpa);
    el.markerTarget.classList.toggle('is-impossible', !sim.isAchievable);

    el.legCurrent.textContent = formatGpa(sim.currentGpa);
    el.legTarget.textContent = formatGpa(sim.targetGpa);
    el.legMax.textContent = formatGpa(sim.maxPossibleGpa);

    // Thống kê nhanh
    const progressPct = sim.totalProgramCredits > 0
      ? Math.round((sim.earnedCredits / sim.totalProgramCredits) * 100)
      : 0;
    el.statEarned.textContent = `${formatCredits(sim.earnedCredits)} TC`;
    el.statCurrentClass.textContent = sim.earnedCredits > 0 ? sim.currentClassification.label : 'Chưa có điểm';
    el.statRemaining.textContent = `${formatCredits(sim.remainingCredits)} TC`;
    el.statProgress.textContent = `${progressPct}% toàn khóa`;
    el.statMax.textContent = formatGpa(sim.maxPossibleGpa);
    el.statMaxClass.textContent = sim.maxClassification.label;
    el.statMinPass.textContent = formatGpa(sim.minPassGpa);

    renderPlannedMeta(sim);
    renderWhatIf(sim);
    renderComparison(sim.earnedCredits, sim.currentGpaRaw, sim.totalProgramCredits);
  }

  // Event Listeners
  function bindEvents() {
    // Tabs
    [el.tabQuick, el.tabDetailed].forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.dataset.mode;
        syncModeTabs();
        updateAll();
      });
    });

    // Quick inputs
    el.quickCredits.addEventListener('input', () => {
      state.quickCredits = el.quickCredits.value;
      updateAll();
    });
    el.quickGpa.addEventListener('input', () => {
      state.quickGpa = el.quickGpa.value;
      updateAll();
    });
    el.totalProgramCredits.addEventListener('input', () => {
      state.totalProgramCredits = el.totalProgramCredits.value;
      updateAll();
    });
    el.targetGpa.addEventListener('input', () => {
      state.targetGpa = el.targetGpa.value;
      updateAll();
    });

    // Presets
    el.targetPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      state.targetGpa = btn.dataset.target;
      el.targetGpa.value = state.targetGpa;
      updateAll();
    });

    // Add Course
    el.btnAddCourse.addEventListener('click', () => {
      state.courses.push({
        id: nextId('c'),
        name: '',
        credits: '3',
        inputMode: '10',
        score10: '',
        letter: 'B',
        score4: '',
        includeInGpa: true,
      });
      renderCoursesTable();
      updateAll();
      const lastInput = el.coursesTbody.querySelector('tr:last-child input[data-field="name"]');
      if (lastInput) lastInput.focus();
    });

    // Courses Table Delegation
    el.coursesTbody.addEventListener('input', (e) => {
      const row = e.target.closest('tr');
      if (!row) return;
      const course = state.courses.find((c) => c.id === row.dataset.id);
      if (!course) return;
      const field = e.target.dataset.field;
      if (!field || field === 'inputMode' || field === 'includeInGpa' || field === 'letter') return;
      course[field] = e.target.value;
      const convCell = row.querySelector('.cell-conv');
      if (convCell) convCell.innerHTML = buildConversionCellHtml(course);
      updateAll();
    });

    el.coursesTbody.addEventListener('change', (e) => {
      const row = e.target.closest('tr');
      if (!row) return;
      const course = state.courses.find((c) => c.id === row.dataset.id);
      if (!course) return;
      const field = e.target.dataset.field;
      if (field === 'includeInGpa') {
        course.includeInGpa = e.target.checked;
      } else if (field === 'inputMode') {
        const resolved = Core.resolveCourseGrade(course);
        course.inputMode = e.target.value;
        // Giữ giá trị quy đổi hợp lý khi người dùng đổi loại nhập điểm
        if (resolved.valid) {
          if (course.inputMode === 'letter' && resolved.letter) {
            course.letter = resolved.letter;
          } else if (course.inputMode === '4' && resolved.gpa4 !== null) {
            course.score4 = String(resolved.gpa4);
          }
        }
        const scoreCell = row.querySelector('.cell-score');
        if (scoreCell) scoreCell.innerHTML = buildScoreInputHtml(course);
      } else if (field === 'letter') {
        course.letter = e.target.value;
      } else {
        return;
      }
      const convCell = row.querySelector('.cell-conv');
      if (convCell) convCell.innerHTML = buildConversionCellHtml(course);
      updateAll();
    });

    el.coursesTbody.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-action="delete-course"]');
      if (!delBtn) return;
      const row = delBtn.closest('tr');
      state.courses = state.courses.filter((c) => c.id !== row.dataset.id);
      renderCoursesTable();
      updateAll();
    });

    // Add Planned Course
    el.btnAddPlanned.addEventListener('click', () => {
      state.plannedCourses.push({
        id: nextId('p'),
        name: '',
        credits: '3',
        expectedLetter: '',
      });
      renderPlannedTable();
      updateAll();
      const lastInput = el.plannedTbody.querySelector('tr:last-child input[data-field="name"]');
      if (lastInput) lastInput.focus();
    });

    el.plannedTbody.addEventListener('input', (e) => {
      const row = e.target.closest('tr');
      if (!row) return;
      const item = state.plannedCourses.find((p) => p.id === row.dataset.id);
      if (!item) return;
      const field = e.target.dataset.field;
      if (field === 'name' || field === 'credits') {
        item[field] = e.target.value;
        updateAll();
      }
    });

    el.plannedTbody.addEventListener('change', (e) => {
      const row = e.target.closest('tr');
      if (!row) return;
      const item = state.plannedCourses.find((p) => p.id === row.dataset.id);
      if (!item) return;
      if (e.target.dataset.field === 'expectedLetter') {
        item.expectedLetter = e.target.value;
        updateAll();
      }
    });

    el.plannedTbody.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-action="delete-planned"]');
      if (!delBtn) return;
      const row = delBtn.closest('tr');
      state.plannedCourses = state.plannedCourses.filter((p) => p.id !== row.dataset.id);
      renderPlannedTable();
      updateAll();
    });

    // Sample & Reset
    el.btnLoadSample.addEventListener('click', () => {
      const currentMode = state.mode;
      state = createSampleState();
      state.mode = currentMode;
      syncInputsFromState();
      updateAll();
    });

    el.btnReset.addEventListener('click', () => {
      state = createEmptyState();
      syncInputsFromState();
      updateAll();
    });

    // Scale Modal
    el.btnShowScale.addEventListener('click', () => {
      el.scaleModal.classList.remove('is-hidden');
    });
    el.btnCloseScale.addEventListener('click', () => {
      el.scaleModal.classList.add('is-hidden');
    });
    el.scaleModal.addEventListener('click', (e) => {
      if (e.target === el.scaleModal) {
        el.scaleModal.classList.add('is-hidden');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.scaleModal.classList.contains('is-hidden')) {
        el.scaleModal.classList.add('is-hidden');
      }
    });

    // Theme toggle
    el.btnThemeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // Init
  initTheme();
  populateScaleModal();
  syncInputsFromState();
  bindEvents();
  updateAll();
})();
