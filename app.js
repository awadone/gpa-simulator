(function () {
  'use strict';

  const Core = window.GpaCore;
  const STORAGE_KEY = 'gpa_simulator_state_v1';

  let idCounter = 1;
  let gpaChart = null;
  let yScaleMode = 'auto'; // 'auto' | 'full'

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
        { id: nextId('p'), name: 'Chuyên đề tốt nghiệp', credits: '6', expectedLetter: 'B+' },
        { id: nextId('p'), name: 'Quản lý dự án phần mềm', credits: '4', expectedLetter: 'B' },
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

  function formatDelta(value) {
    if (!Number.isFinite(value) || Math.abs(value) < 0.005) return '0.00';
    return value > 0 ? `+${value.toFixed(2)}` : value.toFixed(2);
  }

  function formatCredits(value) {
    if (!Number.isFinite(value)) return '0';
    return Number.isInteger(value) ? String(value) : Core.round(value, 2).toString();
  }

  let state = loadState();

  const el = {
    validationAlert: document.getElementById('validationAlert'),

    // Chart
    chartCanvas: document.getElementById('gpaLineChart'),
    chartFallback: document.getElementById('chartFallback'),
    chartMoodBadge: document.getElementById('chartMoodBadge'),
    chartTrendPill: document.getElementById('chartTrendPill'),
    btnToggleYScale: document.getElementById('btnToggleYScale'),
    yScaleLabel: document.getElementById('yScaleLabel'),

    // Hero
    resultHero: document.getElementById('resultHero'),
    statusBadge: document.getElementById('statusBadge'),
    heroMoodPill: document.getElementById('heroMoodPill'),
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

    // Stats strip
    statEarned: document.getElementById('statEarned'),
    statCurrentClass: document.getElementById('statCurrentClass'),
    statRemaining: document.getElementById('statRemaining'),
    statProgress: document.getElementById('statProgress'),
    statMax: document.getElementById('statMax'),
    statMaxClass: document.getElementById('statMaxClass'),
    statMinPass: document.getElementById('statMinPass'),

    // Table & maintain GPA
    btnAddPlanned: document.getElementById('btnAddPlanned'),
    btnClearPlanned: document.getElementById('btnClearPlanned'),
    maintainCurrentGpa: document.getElementById('maintainCurrentGpa'),
    maintainEarnedCredits: document.getElementById('maintainEarnedCredits'),
    maintainTargetGpa: document.getElementById('maintainTargetGpa'),
    maintainSyncNote: document.getElementById('maintainSyncNote'),
    maintainResultBanner: document.getElementById('maintainResultBanner'),
    maintainBannerTitle: document.getElementById('maintainBannerTitle'),
    maintainMoodBadge: document.getElementById('maintainMoodBadge'),
    maintainBannerDesc: document.getElementById('maintainBannerDesc'),
    maintainBannerValue: document.getElementById('maintainBannerValue'),
    maintainBannerLetter: document.getElementById('maintainBannerLetter'),
    maintainBannerExtra: document.getElementById('maintainBannerExtra'),
    plannedMeta: document.getElementById('plannedMeta'),
    plannedTbody: document.getElementById('plannedTbody'),
    plannedEmptyHint: document.getElementById('plannedEmptyHint'),

    // Config & detailed courses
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

    // What-if & comparison
    whatIfCard: document.getElementById('whatIfCard'),
    whatIfPill: document.getElementById('whatIfPill'),
    whatIfBody: document.getElementById('whatIfBody'),
    comparisonTbody: document.getElementById('comparisonTbody'),

    // Header actions & modal
    btnLoadSample: document.getElementById('btnLoadSample'),
    btnReset: document.getElementById('btnReset'),
    btnShowScale: document.getElementById('btnShowScale'),
    btnCloseScale: document.getElementById('btnCloseScale'),
    scaleModal: document.getElementById('scaleModal'),
    scaleTbody: document.getElementById('scaleTbody'),
    classList: document.getElementById('classList'),
  };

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
      parts.push(`<option value="">${escapeHtml(emptyLabel || 'Chưa chọn điểm')}</option>`);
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
      return `<span class="conv-pill is-error" title="${escapeHtml(res.error)}">Lỗi</span>`;
    }
    if (!res.includeInGpa) {
      return `<span class="conv-pill"><span class="conv-letter">${escapeHtml(res.letter)}</span> Bỏ qua</span>`;
    }
    if (res.inputMode === '10') {
      return `<span class="conv-pill"><span class="conv-letter">${escapeHtml(res.letter)}</span> ${res.gpa4.toFixed(1)}</span>`;
    }
    if (res.inputMode === 'letter') {
      return `<span class="conv-pill">${res.gpa4.toFixed(1)}</span>`;
    }
    return `<span class="conv-pill"><span class="conv-letter">≈${escapeHtml(res.letter)}</span></span>`;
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
              <option value="10"${c.inputMode === '10' ? ' selected' : ''}>10</option>
              <option value="letter"${c.inputMode === 'letter' ? ' selected' : ''}>Chữ</option>
              <option value="4"${c.inputMode === '4' ? ' selected' : ''}>4.0</option>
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
        (p, idx) => `
        <tr data-id="${escapeHtml(p.id)}">
          <td class="col-idx">${idx + 1}</td>
          <td>
            <input type="text" data-field="name" placeholder="Tên môn học..." value="${escapeHtml(p.name)}" aria-label="Tên môn học" />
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
    el.maintainTargetGpa.value = state.targetGpa;
    if (state.mode === 'quick') {
      el.maintainEarnedCredits.value = state.quickCredits;
      el.maintainCurrentGpa.value = state.quickGpa;
    }
    syncModeTabs();
    syncTargetPresetActive();
    renderCoursesTable();
    renderPlannedTable();
  }

  function statusLabel(status, isAchievable) {
    if (status === 'achieved') return 'Đã đủ mục tiêu';
    if (status === 'feasible') return 'Khả thi';
    if (status === 'impossible') return 'Vượt mức tối đa';
    if (status === 'completed') return isAchievable ? 'Hoàn thành (Đạt)' : 'Hoàn thành (Chưa đạt)';
    return '—';
  }

  function pickHeroMood(sim) {
    if (sim.status === 'completed') {
      return sim.isAchievable ? '🎉 Chúc mừng!' : '💙 Tự hào nhé!';
    }
    if (sim.status === 'achieved') return '✨ Quá đỉnh luôn!';
    if (sim.status === 'impossible') return '🥺 Hơi cao rồi nè';
    const req = sim.requiredRemainingGpa || 0;
    if (req <= 2.8) return '😊 Cực kỳ thoải mái!';
    if (req <= 3.4) return '💪 Rất khả thi!';
    return '🔥 Bứt phá thôi!';
  }

  function pickChartMood(traj) {
    if (!traj || !traj.valid || traj.points.length <= 1) {
      return { text: '✨ Thêm môn để vẽ đường', cls: '' };
    }
    const m = traj.maintain;
    if (m.status === 'impossible') {
      return { text: '🥺 Chỉnh nhẹ mục tiêu nhé', cls: 'is-tight' };
    }
    if (m.status === 'achieved' || (m.status === 'completed' && m.isAchievable)) {
      return { text: '🎉 Giữ vững siêu tốt!', cls: 'is-up' };
    }
    if (traj.totalDelta > 0.005) {
      return { text: '🚀 Đang tăng lên nè!', cls: 'is-up' };
    }
    if (traj.totalDelta < -0.005) {
      return { text: '🫶 Hơi giảm nhẹ, cố bù nhé', cls: 'is-down' };
    }
    return { text: '💙 Đang giữ phong độ ổn', cls: '' };
  }

  /**
   * Vẽ & cập nhật biểu đồ đường Chart.js theo thời gian thực
   */
  function renderGpaChart(earnedCredits, currentGpa, targetGpa) {
    const traj = Core.buildGpaTrajectory({
      earnedCredits,
      currentGpa,
      targetGpa,
      courses: state.plannedCourses,
    });

    const mood = pickChartMood(traj);
    el.chartMoodBadge.textContent = mood.text;
    el.chartMoodBadge.className = `mood-badge ${mood.cls}`.trim();

    if (!traj.valid) {
      el.chartTrendPill.className = 'trend-pill';
      el.chartTrendPill.textContent = 'Kiểm tra lại dữ liệu';
      return;
    }

    if (traj.points.length <= 1) {
      el.chartTrendPill.className = 'trend-pill';
      el.chartTrendPill.textContent = `Hiện tại: ${formatGpa(traj.points[0].gpa)}`;
    } else {
      const sign = traj.totalDelta > 0.005 ? 'up' : (traj.totalDelta < -0.005 ? 'down' : '');
      const arrow = sign === 'up' ? '↗' : (sign === 'down' ? '↘' : '→');
      el.chartTrendPill.className = `trend-pill ${sign}`.trim();
      el.chartTrendPill.textContent = `${arrow} ${formatGpa(traj.finalGpa)} (${formatDelta(traj.totalDelta)} so với hiện tại)`;
    }

    if (typeof window.Chart === 'undefined') {
      el.chartCanvas.classList.add('is-hidden');
      el.chartFallback.classList.remove('is-hidden');
      return;
    }
    el.chartCanvas.classList.remove('is-hidden');
    el.chartFallback.classList.add('is-hidden');

    const labels = traj.points.map((p) => p.label);
    const gpaData = traj.points.map((p) => p.gpa);
    const targetData = traj.points.map(() => traj.targetGpa);
    const pointColors = traj.points.map((p) => (p.isProjected ? '#38BDF8' : '#2563EB'));
    const pointRadii = traj.points.map((p) => (p.isCurrent ? 6 : 5));
    const yMin = yScaleMode === 'full' ? 0 : traj.minY;
    const yMax = yScaleMode === 'full' ? 4 : traj.maxY;

    const ctx = el.chartCanvas.getContext('2d');

    if (!gpaChart) {
      const gradient = ctx.createLinearGradient(0, 0, 0, 260);
      gradient.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      gradient.addColorStop(0.65, 'rgba(37, 99, 235, 0.07)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

      gpaChart = new window.Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'GPA tích lũy',
              data: gpaData,
              borderColor: '#2563EB',
              backgroundColor: gradient,
              borderWidth: 3,
              fill: true,
              tension: 0.36,
              pointBackgroundColor: pointColors,
              pointBorderColor: '#FFFFFF',
              pointBorderWidth: 2.5,
              pointRadius: pointRadii,
              pointHoverRadius: 8,
              pointHoverBackgroundColor: '#0F172A',
              pointHoverBorderColor: '#FFFFFF',
              pointHoverBorderWidth: 2.5,
              segment: {
                borderColor: (segCtx) => {
                  const pts = gpaChart.$trajPoints || [];
                  const endPt = pts[segCtx.p1DataIndex];
                  return endPt && endPt.isProjected ? '#38BDF8' : '#2563EB';
                },
                borderDash: (segCtx) => {
                  const pts = gpaChart.$trajPoints || [];
                  const endPt = pts[segCtx.p1DataIndex];
                  return endPt && endPt.isProjected ? [6, 5] : undefined;
                },
              },
            },
            {
              label: 'GPA mục tiêu',
              data: targetData,
              borderColor: '#0F172A',
              borderWidth: 2,
              borderDash: [7, 6],
              fill: false,
              tension: 0,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: {
            duration: 380,
            easing: 'easeOutQuart',
          },
          interaction: {
            mode: 'index',
            intersect: false,
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#0F172A',
              titleColor: '#FFFFFF',
              bodyColor: '#E0F2FE',
              borderColor: '#38BDF8',
              borderWidth: 1,
              padding: 12,
              cornerRadius: 12,
              titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 13, weight: '700' },
              bodyFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12, weight: '500' },
              displayColors: false,
              callbacks: {
                title(items) {
                  const idx = items[0].dataIndex;
                  const pt = gpaChart.$trajPoints[idx];
                  if (!pt) return '';
                  return pt.isCurrent ? pt.fullName : `${pt.fullName} (${formatCredits(pt.courseCredits)} TC)`;
                },
                label(item) {
                  const pt = gpaChart.$trajPoints[item.dataIndex];
                  if (!pt) return '';
                  if (item.datasetIndex === 1) {
                    return `Mục tiêu: ${formatGpa(item.parsed.y)}`;
                  }
                  const lines = [`GPA tích lũy: ${formatGpa(pt.gpa)} (${formatCredits(pt.credits)} TC)`];
                  if (!pt.isCurrent) {
                    const tag = pt.isProjected ? 'dự phóng tối thiểu' : 'dự kiến';
                    lines.push(`Điểm môn (${tag}): ${pt.letter || ''} (${formatGpa(pt.courseGpa4)})`);
                    lines.push(`Thay đổi so với hiện tại: ${formatDelta(pt.deltaFromCurrent)}`);
                  }
                  return lines;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { color: '#E2E8F0' },
              ticks: {
                color: '#475569',
                font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: '600' },
                maxRotation: 25,
                minRotation: 0,
              },
            },
            y: {
              min: yMin,
              max: yMax,
              border: { display: false },
              grid: { color: '#E2E8F0', tickLength: 0 },
              ticks: {
                color: '#64748B',
                padding: 8,
                font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: '600' },
                callback: (val) => Number(val).toFixed(2),
              },
            },
          },
        },
      });
    } else {
      gpaChart.data.labels = labels;
      gpaChart.data.datasets[0].data = gpaData;
      gpaChart.data.datasets[0].pointBackgroundColor = pointColors;
      gpaChart.data.datasets[0].pointRadius = pointRadii;
      gpaChart.data.datasets[1].data = targetData;
      gpaChart.options.scales.y.min = yMin;
      gpaChart.options.scales.y.max = yMax;
    }

    gpaChart.$trajPoints = traj.points;
    gpaChart.update();
  }

  function renderMaintainBanner(earnedCredits, currentGpa, targetGpa) {
    const res = Core.calculateMaintainGpa({
      earnedCredits,
      currentGpa,
      targetGpa,
      courses: state.plannedCourses,
    });

    el.maintainResultBanner.classList.remove('is-hidden', 'state-feasible', 'state-achieved', 'state-impossible');
    el.maintainBannerExtra.classList.add('is-hidden');

    if (!res.valid) {
      el.maintainBannerTitle.textContent = 'Chưa thể tính điểm duy trì GPA';
      el.maintainMoodBadge.textContent = 'Kiểm tra lại';
      el.maintainBannerDesc.textContent = res.error;
      el.maintainBannerValue.textContent = '—';
      el.maintainBannerLetter.textContent = '';
      return;
    }

    if (res.status === 'empty') {
      el.maintainBannerTitle.textContent = 'Chưa có môn học trong bảng';
      el.maintainMoodBadge.textContent = '✨ Bắt đầu thôi!';
      el.maintainBannerDesc.textContent = 'Hãy nhấn "+ Thêm môn" để mô phỏng và vẽ đường biến động GPA nhé.';
      el.maintainBannerValue.textContent = '—';
      el.maintainBannerLetter.textContent = '';
      return;
    }

    if (res.status === 'completed') {
      el.maintainResultBanner.classList.add(res.isAchievable ? 'state-achieved' : 'state-impossible');
      el.maintainBannerTitle.textContent = res.isAchievable
        ? `Đạt mục tiêu duy trì GPA ${formatGpa(res.targetGpa)}!`
        : `Hơi thấp hơn mục tiêu ${formatGpa(res.targetGpa)}`;
      el.maintainMoodBadge.textContent = res.isAchievable ? '🎉 Xuất sắc!' : '🫶 Bù thêm nhé!';
      el.maintainBannerDesc.textContent = res.isAchievable
        ? `Sau ${formatCredits(res.totalPlannedCredits)} TC dự kiến (tổng ${formatCredits(res.newTotalCredits)} TC), GPA dự kiến của bạn là ${formatGpa(res.projectedGpa)} (${res.projectedClassification.label}).`
        : `Với điểm dự kiến hiện tại, GPA sau kỳ là ${formatGpa(res.projectedGpa)} — thấp hơn mục tiêu ${formatGpa(res.shortfall)} điểm.`;
      el.maintainBannerValue.textContent = formatGpa(res.projectedGpa);
      el.maintainBannerLetter.textContent = res.projectedClassification.label;
      return;
    }

    if (res.status === 'achieved') {
      el.maintainResultBanner.classList.add('state-achieved');
      el.maintainBannerTitle.textContent = `Đã đủ duy trì GPA ${formatGpa(res.targetGpa)}`;
      el.maintainMoodBadge.textContent = '✨ Dư sức!';
      el.maintainBannerDesc.textContent = `Với ${formatCredits(res.ungradedCredits)} TC chưa có điểm, bạn chỉ cần qua môn D (1.0) là GPA vẫn đạt ${formatGpa(res.minPassGpa)}.`;
      el.maintainBannerValue.textContent = '≥ 1.00';
      el.maintainBannerLetter.textContent = 'Tối thiểu chữ D';
      return;
    }

    if (res.status === 'feasible') {
      el.maintainResultBanner.classList.add('state-feasible');
      const letter = res.estimate10 ? res.estimate10.suggestedLetter : '';
      const letterGpa = res.estimate10 ? res.estimate10.suggestedLetterGpa4.toFixed(1) : '';
      const range10 = res.estimate10 ? res.estimate10.rangeLabel : '';
      el.maintainBannerTitle.textContent = `Cần đạt cho ${formatCredits(res.ungradedCredits)} TC chưa có điểm`;
      el.maintainMoodBadge.textContent = res.requiredRemainingGpa <= 3.2 ? '😊 Khả thi!' : '💪 Cố lên!';
      el.maintainBannerDesc.textContent = `Để duy trì/đạt GPA ${formatGpa(res.targetGpa)} sau tổng ${formatCredits(res.newTotalCredits)} TC (tham khảo hệ 10: ${range10}).`;
      el.maintainBannerValue.textContent = formatGpa(res.requiredRemainingGpa);
      el.maintainBannerLetter.textContent = letter ? `≈ chữ ${letter} (${letterGpa})` : '';

      if (res.gradeMix) {
        el.maintainBannerExtra.classList.remove('is-hidden');
        el.maintainBannerExtra.innerHTML = `<strong>Gợi ý phân bổ:</strong> ${escapeHtml(res.gradeMix.description)}`;
      }
      return;
    }

    el.maintainResultBanner.classList.add('state-impossible');
    el.maintainBannerTitle.textContent = `Chưa thể chạm mốc ${formatGpa(res.targetGpa)} chỉ với bảng môn này`;
    el.maintainMoodBadge.textContent = '🥺 Hơi căng!';
    el.maintainBannerDesc.textContent = `Dù đạt A (4.0) tất cả ${formatCredits(res.ungradedCredits)} TC còn lại, GPA tối đa sau kỳ là ${formatGpa(res.maxPossibleGpa)} (thiếu ${formatGpa(res.shortfall)}).`;
    el.maintainBannerValue.textContent = `>${formatGpa(4)}`;
    el.maintainBannerLetter.textContent = `Tối đa ${formatGpa(res.maxPossibleGpa)}`;
  }

  function renderPlannedMeta(sim) {
    if (!sim.valid) {
      el.plannedMeta.innerHTML = '';
      return;
    }
    const pills = [`<span class="meta-pill">Còn lại toàn khóa: <strong>${formatCredits(sim.remainingCredits)} TC</strong></span>`];
    if (sim.planned.totalCourses > 0) {
      pills.push(`<span class="meta-pill">Trong bảng: <strong>${formatCredits(sim.planned.plannedCredits)} TC</strong></span>`);
      if (Math.abs(sim.planned.creditDelta) < Core.EPSILON) {
        pills.push('<span class="meta-pill ok">✓ Khớp tín chỉ còn lại</span>');
      } else if (sim.planned.creditDelta < 0) {
        pills.push(`<span class="meta-pill warn">Còn thiếu ${formatCredits(Math.abs(sim.planned.creditDelta))} TC chưa xếp</span>`);
      } else {
        pills.push(`<span class="meta-pill danger">Vượt ${formatCredits(sim.planned.creditDelta)} TC</span>`);
      }
      if (sim.planned.invalidPlannedCourses > 0) {
        pills.push(`<span class="meta-pill warn">${sim.planned.invalidPlannedCourses} môn chưa hợp lệ TC</span>`);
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
      el.whatIfPill.textContent = 'Vượt TC';
      el.whatIfBody.innerHTML = `
        <div class="whatif-row"><span>Tổng tín chỉ dự kiến</span><strong>${formatCredits(wi.projectedEarnedCredits)} / ${formatCredits(sim.totalProgramCredits)} TC</strong></div>
        <div class="whatif-row"><span>GPA tạm tính</span><strong>${formatGpa(wi.projectedGpaAfterGraded)} (${escapeHtml(wi.projectedClassification.label)})</strong></div>
      `;
      return;
    }

    el.whatIfPill.className = `status-pill ${wi.status === 'completed' ? (wi.isAchievable ? 'achieved' : 'impossible') : wi.status}`;
    el.whatIfPill.textContent = statusLabel(wi.status, wi.isAchievable);

    const rows = [
      `<div class="whatif-row"><span>GPA sau môn đã chọn điểm (${formatCredits(wi.projectedEarnedCredits)} TC)</span><strong>${formatGpa(wi.projectedGpaAfterGraded)}</strong></div>`,
      `<div class="whatif-row"><span>Tín chỉ chưa chọn điểm còn lại</span><strong>${formatCredits(wi.creditsLeftAfterGraded)} TC</strong></div>`,
    ];

    if (wi.status === 'completed') {
      rows.push(`<div class="whatif-row"><span>So với mục tiêu ${formatGpa(sim.targetGpa)}</span><strong>${wi.isAchievable ? 'Đạt mục tiêu ✨' : `Thiếu ${formatGpa(wi.shortfall)}`}</strong></div>`);
    } else if (wi.status === 'achieved') {
      rows.push('<div class="whatif-row"><span>Phần còn lại</span><strong>Chỉ cần qua môn ≥ D</strong></div>');
    } else if (wi.status === 'feasible') {
      rows.push(`<div class="whatif-row"><span>Cần đạt trung bình</span><strong>${formatGpa(wi.requiredAfterGradedGpa)} / 4.00</strong></div>`);
      if (wi.estimate10) {
        rows.push(`<div class="whatif-row"><span>Tham khảo hệ 10</span><strong>${escapeHtml(wi.estimate10.rangeLabel)} (${escapeHtml(wi.estimate10.suggestedLetter)})</strong></div>`);
      }
    } else if (wi.status === 'impossible') {
      rows.push(`<div class="whatif-row"><span>GPA tối đa có thể</span><strong>${formatGpa(wi.maxAfterGradedGpa)} (thiếu ${formatGpa(wi.shortfall)})</strong></div>`);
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
          need4 = '>4.00';
          need10 = 'Vượt trần';
        }
        const badgeText = r.status === 'achieved'
          ? 'Đã vượt'
          : r.status === 'feasible'
            ? 'Khả thi'
            : r.status === 'impossible'
              ? 'Khó đạt'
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

    const detailRes = Core.calculateGpaFromCourses(state.courses);
    el.detailTotalCredits.textContent = formatCredits(detailRes.earnedCredits);
    el.detailCalculatedGpa.textContent = formatGpa(detailRes.gpa);
    el.detailClassChip.textContent = detailRes.earnedCredits > 0 ? detailRes.classification.label : '—';

    if (detailRes.invalidCourses > 0) {
      el.coursesWarning.classList.remove('is-hidden');
      el.coursesWarning.textContent = `Có ${detailRes.invalidCourses} dòng nhập chưa hợp lệ (đã tạm bỏ qua).`;
    } else {
      el.coursesWarning.classList.add('is-hidden');
    }

    let earnedCredits;
    let currentGpa;

    if (state.mode === 'detailed') {
      earnedCredits = detailRes.earnedCredits;
      currentGpa = detailRes.rawGpa;
      el.maintainEarnedCredits.value = formatCredits(detailRes.earnedCredits);
      el.maintainCurrentGpa.value = formatGpa(detailRes.gpa);
      el.maintainSyncNote.classList.remove('is-hidden');
      el.maintainSyncNote.textContent = 'Đang đồng bộ từ tab "Theo môn". Sửa trực tiếp 2 ô trên sẽ chuyển sang chế độ Nhập nhanh.';
    } else {
      earnedCredits = state.quickCredits;
      currentGpa = state.quickGpa;
      el.maintainSyncNote.classList.add('is-hidden');
      if (document.activeElement !== el.maintainEarnedCredits) el.maintainEarnedCredits.value = state.quickCredits;
      if (document.activeElement !== el.maintainCurrentGpa) el.maintainCurrentGpa.value = state.quickGpa;
      if (document.activeElement !== el.quickCredits) el.quickCredits.value = state.quickCredits;
      if (document.activeElement !== el.quickGpa) el.quickGpa.value = state.quickGpa;
    }

    if (document.activeElement !== el.maintainTargetGpa) el.maintainTargetGpa.value = state.targetGpa;
    if (document.activeElement !== el.targetGpa) el.targetGpa.value = state.targetGpa;

    // Cập nhật banner duy trì GPA & biểu đồ Chart.js ngay lập tức
    renderMaintainBanner(earnedCredits, currentGpa, state.targetGpa);
    renderGpaChart(earnedCredits, currentGpa, state.targetGpa);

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
      el.resultHero.className = 'bento-card bento-hero-card';
      el.statusBadge.textContent = 'Kiểm tra dữ liệu';
      el.heroMoodPill.textContent = '💡 Xem lại nhé';
      el.heroValue.textContent = '—';
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = '';
      el.heroMessage.textContent = 'Hãy chỉnh lại giá trị chưa hợp lệ để xem kết quả mô phỏng toàn khóa.';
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

    const heroStateClass = sim.status === 'completed'
      ? (sim.isAchievable ? 'state-achieved' : 'state-impossible')
      : `state-${sim.status}`;
    el.resultHero.className = `bento-card bento-hero-card ${heroStateClass}`;
    el.statusBadge.textContent = statusLabel(sim.status, sim.isAchievable);
    el.heroMoodPill.textContent = pickHeroMood(sim);
    el.heroConversions.innerHTML = '';
    el.gradeMixBox.classList.add('is-hidden');

    if (sim.status === 'feasible') {
      el.heroCaption.textContent = `Điểm TB tối thiểu cho ${formatCredits(sim.remainingCredits)} TC còn lại toàn khóa`;
      el.heroValue.textContent = formatGpa(sim.requiredRemainingGpa);
      el.heroUnit.textContent = '/ 4.00';
      if (sim.estimate10) {
        el.heroConversions.innerHTML = `
          <span class="hero-chip">Hệ 10*: <strong>${escapeHtml(sim.estimate10.rangeLabel)}</strong></span>
          <span class="hero-chip">Bậc chữ: <strong>${escapeHtml(sim.estimate10.suggestedLetter)} (${sim.estimate10.suggestedLetterGpa4.toFixed(1)})</strong></span>
          <span class="hero-chip">Bằng: <strong>${escapeHtml(sim.targetClassification.label)}</strong></span>
        `;
      }
      el.heroMessage.textContent = `Chỉ cần giữ trung bình từ ${formatGpa(sim.requiredRemainingGpa)} trở lên là bạn chạm mốc ${formatGpa(sim.targetGpa)} (${sim.targetClassification.label}) rồi!`;
      if (sim.gradeMix) {
        el.gradeMixBox.classList.remove('is-hidden');
        el.gradeMixText.textContent = sim.gradeMix.description;
      }
    } else if (sim.status === 'achieved') {
      el.heroCaption.textContent = 'GPA hiện tại đã vượt ngưỡng an toàn cho mục tiêu!';
      el.heroValue.textContent = '0.00';
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = `
        <span class="hero-chip">Mục tiêu: <strong>${formatGpa(sim.targetGpa)} (${escapeHtml(sim.targetClassification.label)})</strong></span>
        <span class="hero-chip">Nếu đều D: <strong>${formatGpa(sim.minPassGpa)}</strong></span>
      `;
      el.heroMessage.textContent = `Ngay cả khi chỉ qua môn (D) cho ${formatCredits(sim.remainingCredits)} TC còn lại, bạn vẫn đạt ${formatGpa(sim.minPassGpa)}. Tự tin hướng tới mốc cao hơn nhé!`;
    } else if (sim.status === 'impossible') {
      const highestLabel = sim.highestAchievableBenchmark
        ? `${sim.highestAchievableBenchmark.label} (${sim.highestAchievableBenchmark.targetGpa.toFixed(2)})`
        : sim.maxClassification.label;
      el.heroCaption.textContent = `Mục tiêu ${formatGpa(sim.targetGpa)} vượt mức tối đa toàn khóa`;
      el.heroValue.textContent = formatGpa(sim.maxPossibleGpa);
      el.heroUnit.textContent = 'tối đa';
      el.heroConversions.innerHTML = `
        <span class="hero-chip">Thiếu: <strong>${formatGpa(sim.shortfall)}</strong></span>
        <span class="hero-chip">Cần lý thuyết: <strong>${formatGpa(sim.requiredRemainingGpa)}</strong></span>
        <span class="hero-chip">Mốc khả thi: <strong>${escapeHtml(highestLabel)}</strong></span>
      `;
      el.heroMessage.textContent = `Dù đạt A (4.0) tất cả ${formatCredits(sim.remainingCredits)} TC còn lại, GPA tối đa là ${formatGpa(sim.maxPossibleGpa)}. Thử hạ mục tiêu nhẹ hoặc học cải thiện môn cũ nhé!`;
    } else {
      el.heroCaption.textContent = 'Bạn đã tích lũy đủ toàn bộ tín chỉ khóa học';
      el.heroValue.textContent = formatGpa(sim.currentGpa);
      el.heroUnit.textContent = '/ 4.00';
      el.heroConversions.innerHTML = `
        <span class="hero-chip">Xếp loại: <strong>${escapeHtml(sim.currentClassification.label)}</strong></span>
        <span class="hero-chip">Mục tiêu: <strong>${formatGpa(sim.targetGpa)}</strong></span>
      `;
      el.heroMessage.textContent = sim.isAchievable
        ? 'Chúc mừng bạn đã hoàn thành trọn vẹn mục tiêu tốt nghiệp!'
        : `GPA hiện tại thấp hơn mục tiêu ${formatGpa(sim.shortfall)} điểm.`;
    }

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

  function bindEvents() {
    // Toggle Y scale on chart
    el.btnToggleYScale.addEventListener('click', () => {
      yScaleMode = yScaleMode === 'auto' ? 'full' : 'auto';
      el.yScaleLabel.textContent = yScaleMode === 'auto' ? 'Tự động' : '0.0–4.0';
      updateAll();
    });

    // Mode tabs
    [el.tabQuick, el.tabDetailed].forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.dataset.mode;
        syncModeTabs();
        updateAll();
      });
    });

    // Quick / total inputs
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

    // Maintain inputs bar above table
    el.maintainCurrentGpa.addEventListener('input', () => {
      if (state.mode === 'detailed') {
        state.mode = 'quick';
        state.quickCredits = el.maintainEarnedCredits.value;
        syncModeTabs();
      }
      state.quickGpa = el.maintainCurrentGpa.value;
      updateAll();
    });
    el.maintainEarnedCredits.addEventListener('input', () => {
      if (state.mode === 'detailed') {
        state.mode = 'quick';
        state.quickGpa = el.maintainCurrentGpa.value;
        syncModeTabs();
      }
      state.quickCredits = el.maintainEarnedCredits.value;
      updateAll();
    });
    el.maintainTargetGpa.addEventListener('input', () => {
      state.targetGpa = el.maintainTargetGpa.value;
      updateAll();
    });

    // Target presets
    el.targetPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill-btn');
      if (!btn) return;
      state.targetGpa = btn.dataset.target;
      el.targetGpa.value = state.targetGpa;
      el.maintainTargetGpa.value = state.targetGpa;
      updateAll();
    });

    // Detailed courses (past courses)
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
      const last = el.coursesTbody.querySelector('tr:last-child input[data-field="name"]');
      if (last) last.focus();
    });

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
        if (resolved.valid) {
          if (course.inputMode === 'letter' && resolved.letter) course.letter = resolved.letter;
          if (course.inputMode === '4' && resolved.gpa4 !== null) course.score4 = String(resolved.gpa4);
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

    // Planned / semester courses
    el.btnAddPlanned.addEventListener('click', () => {
      state.plannedCourses.push({
        id: nextId('p'),
        name: '',
        credits: '3',
        expectedLetter: '',
      });
      renderPlannedTable();
      updateAll();
      const last = el.plannedTbody.querySelector('tr:last-child input[data-field="name"]');
      if (last) last.focus();
    });

    el.btnClearPlanned.addEventListener('click', () => {
      if (state.plannedCourses.length === 0) return;
      state.plannedCourses = [];
      renderPlannedTable();
      updateAll();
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
    el.btnShowScale.addEventListener('click', () => el.scaleModal.classList.remove('is-hidden'));
    el.btnCloseScale.addEventListener('click', () => el.scaleModal.classList.add('is-hidden'));
    el.scaleModal.addEventListener('click', (e) => {
      if (e.target === el.scaleModal) el.scaleModal.classList.add('is-hidden');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.scaleModal.classList.contains('is-hidden')) {
        el.scaleModal.classList.add('is-hidden');
      }
    });
  }

  // Init
  populateScaleModal();
  syncInputsFromState();
  bindEvents();
  updateAll();
})();
