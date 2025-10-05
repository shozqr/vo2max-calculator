class VO2MaxCalculator {
  constructor() {
    this.validationRanges = {
      female: { heart_rate: { min: 120, max: 172 }, work_load: { min: 300, max: 900 } },
      male: { heart_rate: { min: 122, max: 170 }, work_load: { min: 300, max: 1500 } },
    };
    this.init();
  }

  init() {
    this.bindEvents();
    this.updateRangeTexts();

    this.validateInputs(false);
  }


  setFieldError(inputId, msg) {
    const input = document.getElementById(inputId);
    const fb = document.getElementById(inputId + 'Feedback');
    if (input) input.classList.add('is-invalid');
    if (fb) fb.textContent = msg || '';
  }
  clearFieldError(inputId) {
    const input = document.getElementById(inputId);
    const fb = document.getElementById(inputId + 'Feedback');
    if (input) input.classList.remove('is-invalid');
    if (fb) fb.textContent = '';
  }

  bindEvents() {
    document.getElementById('vo2Form').addEventListener('submit', (e) => {
      e.preventDefault();

      const ok = this.validateInputs(true);
      if (!ok) {
        const firstInvalid = document.querySelector('.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      this.calculate();
    });

    document.getElementById('gender').addEventListener('change', () => {
      this.updateRangeTexts();
      this.validateInputs(true);
    });

    ['heartRate', 'workLoad', 'age', 'weight'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => this.validateInputs(true));
      document.getElementById(id).addEventListener('blur', () => this.validateInputs(true));
    });


    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', () => this.resetForm());

    window.addEventListener('resize', () => this.redrawNomogram());
  }

  updateRangeTexts() {
    const gender = document.getElementById('gender').value;
    const hrRange = document.getElementById('hrRange');
    const wlRange = document.getElementById('wlRange');

    if (gender) {
      const ranges = this.validationRanges[gender];
      hrRange.textContent = `Aralık: ${ranges.heart_rate.min} - ${ranges.heart_rate.max} bpm`;
      wlRange.textContent = `Aralık: ${ranges.work_load.min} - ${ranges.work_load.max} kgm/dak`;
      document.getElementById('heartRate').min = ranges.heart_rate.min;
      document.getElementById('heartRate').max = ranges.heart_rate.max;
      document.getElementById('workLoad').min = ranges.work_load.min;
      document.getElementById('workLoad').max = ranges.work_load.max;
    } else {
      hrRange.textContent = 'Aralık cinsiyete göre güncellenecek';
      wlRange.textContent = 'Aralık cinsiyete göre güncellenecek';
    }
  }

  showLoading() { document.getElementById('loading').style.display = 'block'; }
  hideLoading() { document.getElementById('loading').style.display = 'none'; }
  showError(msg) {
    const el = document.getElementById('errorAlert');
    el.textContent = msg;
    el.style.display = 'block';
  }
  hideError() { document.getElementById('errorAlert').style.display = 'none'; }

  validateInputs(showMessages = true) {
    const gender = document.getElementById('gender').value;
    const heartRateStr = document.getElementById('heartRate').value;
    const workLoadStr = document.getElementById('workLoad').value;
    const ageStr = document.getElementById('age').value;
    const weightStr = document.getElementById('weight').value;


    ['gender', 'age', 'weight', 'heartRate', 'workLoad'].forEach((id) => this.clearFieldError(id));

    const hasAllRequired = Boolean(gender && heartRateStr !== '' && workLoadStr !== '' && ageStr !== '' && weightStr !== '');
    const submitBtn = document.querySelector('#vo2Form button[type="submit"]');
    if (submitBtn) submitBtn.disabled = !hasAllRequired;

    let isValid = true; const errors = [];

    if (showMessages) {
      if (!gender) { this.setFieldError('gender', 'Bu alan zorunludur.'); isValid = false; }
      if (ageStr === '') { this.setFieldError('age', 'Bu alan zorunludur.'); isValid = false; }
      if (weightStr === '') { this.setFieldError('weight', 'Bu alan zorunludur.'); isValid = false; }
      if (heartRateStr === '') { this.setFieldError('heartRate', 'Bu alan zorunludur.'); isValid = false; }
      if (workLoadStr === '') { this.setFieldError('workLoad', 'Bu alan zorunludur.'); isValid = false; }
    }

    if (!hasAllRequired) { this.hideError(); return false; }

    const heartRate = parseInt(heartRateStr, 10);
    const workLoad = parseInt(workLoadStr, 10);
    const age = parseInt(ageStr, 10);
    const weight = parseFloat(weightStr);

    if (age < 15 || age > 100) {
      this.setFieldError('age', 'Yaş 15-100 arasında olmalıdır');
      errors.push('Yaş 15-100 arasında olmalıdır'); isValid = false;
    }
    if (weight < 30 || weight > 200) {
      this.setFieldError('weight', 'Kilo 30-200 aralığında olmalıdır');
      errors.push('Kilo 30-200 aralığında olmalıdır'); isValid = false;
    }

    if (gender) {
      const ranges = this.validationRanges[gender];
      if (heartRate < ranges.heart_rate.min || heartRate > ranges.heart_rate.max) {
        const msg = `Nabız ${ranges.heart_rate.min}-${ranges.heart_rate.max} aralığında olmalıdır (${gender === 'female' ? 'Kadın' : 'Erkek'})`;
        this.setFieldError('heartRate', msg); errors.push(msg); isValid = false;
      }
      if (workLoad < ranges.work_load.min || workLoad > ranges.work_load.max) {
        const msg = `Yük ${ranges.work_load.min}-${ranges.work_load.max} aralığında olmalıdır (${gender === 'female' ? 'Kadın' : 'Erkek'})`;
        this.setFieldError('workLoad', msg); errors.push(msg); isValid = false;
      }
    }

    if (errors.length && showMessages) this.showError(errors.join('. ')); else this.hideError();
    if (errors.length === 0) { ['gender', 'age', 'weight', 'heartRate', 'workLoad'].forEach((id) => this.clearFieldError(id)); }

    return isValid;
  }

  vo2maxLinearRegression(gender, hr, wl) {
    let intercept = 8.776883112058274;
    let hr_coef = -0.05101304;
    let wl_coef = 0.00277989;
    if (gender === 'male') { intercept = 9.057608052164078; hr_coef = -0.05382434; wl_coef = 0.00238701; }
    return intercept + hr * hr_coef + wl * wl_coef;
  }

  getCorrectionFactor(age) {
    if (age >= 15 && age < 25) return 1.10;
    if (age >= 25 && age < 35) return 1.00;
    if (age >= 35 && age < 40) return 0.87;
    if (age >= 40 && age < 45) return 0.83;
    if (age >= 45 && age < 50) return 0.78;
    if (age >= 50 && age < 55) return 0.75;
    if (age >= 55 && age < 60) return 0.71;
    if (age >= 60 && age < 65) return 0.68;
    return 0.65;
  }

  getFitnessState(gender, age, vo2max) {
    if (gender === 'female') {
      if (age >= 13 && age <= 19) {
        if (vo2max < 25) return 1; else if (vo2max <= 30) return 2; else if (vo2max <= 34) return 3; else if (vo2max <= 38) return 4; else if (vo2max <= 41) return 5; else return 6;
      } else if (age >= 20 && age <= 29) {
        if (vo2max < 24) return 1; else if (vo2max <= 28) return 2; else if (vo2max <= 32) return 3; else if (vo2max <= 36) return 4; else if (vo2max <= 41) return 5; else return 6;
      } else if (age >= 30 && age <= 39) {
        if (vo2max < 23) return 1; else if (vo2max <= 27) return 2; else if (vo2max <= 31) return 3; else if (vo2max <= 36) return 4; else if (vo2max <= 40) return 5; else return 6;
      } else if (age >= 40 && age <= 49) {
        if (vo2max < 21) return 1; else if (vo2max <= 24) return 2; else if (vo2max <= 28) return 3; else if (vo2max <= 32) return 4; else if (vo2max <= 36) return 5; else return 6;
      } else if (age >= 50 && age <= 59) {
        if (vo2max < 20) return 1; else if (vo2max <= 22) return 2; else if (vo2max <= 26) return 3; else if (vo2max <= 31) return 4; else if (vo2max <= 35) return 5; else return 6;
      } else {
        if (vo2max < 17) return 1; else if (vo2max <= 19) return 2; else if (vo2max <= 24) return 3; else if (vo2max <= 29) return 4; else if (vo2max <= 31) return 5; else return 6;
      }
    } else {
      if (age >= 13 && age <= 19) {
        if (vo2max < 35) return 1; else if (vo2max <= 37) return 2; else if (vo2max <= 44) return 3; else if (vo2max <= 50) return 4; else if (vo2max <= 55) return 5; else return 6;
      } else if (age >= 20 && age <= 29) {
        if (vo2max < 33) return 1; else if (vo2max <= 35) return 2; else if (vo2max <= 41) return 3; else if (vo2max <= 45) return 4; else if (vo2max <= 52) return 5; else return 6;
      } else if (age >= 30 && age <= 39) {
        if (vo2max < 31) return 1; else if (vo2max <= 34) return 2; else if (vo2max <= 40) return 3; else if (vo2max <= 44) return 4; else if (vo2max <= 49) return 5; else return 6;
      } else if (age >= 40 && age <= 49) {
        if (vo2max < 30) return 1; else if (vo2max <= 32) return 2; else if (vo2max <= 38) return 3; else if (vo2max <= 42) return 4; else if (vo2max <= 47) return 5; else return 6;
      } else if (age >= 50 && age <= 59) {
        if (vo2max < 26) return 1; else if (vo2max <= 30) return 2; else if (vo2max <= 35) return 3; else if (vo2max <= 40) return 4; else if (vo2max <= 45) return 5; else return 6;
      } else {
        if (vo2max < 20) return 1; else if (vo2max <= 25) return 2; else if (vo2max <= 31) return 3; else if (vo2max <= 35) return 4; else if (vo2max <= 44) return 5; else return 6;
      }
    }
  }

  getFitnessLevelText(val) {
    const map = { 1: 'Çok Zayıf', 2: 'Zayıf', 3: 'Orta', 4: 'İyi', 5: 'Çok İyi', 6: 'Üstün' };
    return map[val] || 'Üstün';
  }

  getCoordinates(gender, hr, wl) {
    let wl_x, hr_x = 47, hr_y = 0, wl_y = 0, hr_factor = 0, wl_factor = 0;
    if (gender === 'female') {
      wl_x = 295;
      if (hr >= 120 && hr < 140) { hr_factor = (490 - 382) / (140 - 120); hr_y = 382 + Math.round((140 - hr) * hr_factor); }
      else if (hr >= 140 && hr < 160) { hr_factor = (382 - 275) / (160 - 140); hr_y = 275 + Math.round((160 - hr) * hr_factor); }
      else if (hr >= 160 && hr <= 172) { hr_factor = (275 - 211) / (172 - 160); hr_y = 211 + Math.round((172 - hr) * hr_factor); }

      if (wl >= 300 && wl < 450) { wl_factor = (166 - 103) / (450 - 300); wl_y = 103 + Math.round((wl - 300) * wl_factor); }
      else if (wl >= 450 && wl < 600) { wl_factor = (230 - 166) / (600 - 450); wl_y = 166 + Math.round((wl - 450) * wl_factor); }
      else if (wl >= 600 && wl < 750) { wl_factor = (290 - 230) / (750 - 600); wl_y = 230 + Math.round((wl - 600) * wl_factor); }
      else if (wl >= 750 && wl <= 900) { wl_factor = (352 - 290) / (900 - 750); wl_y = 290 + Math.round((wl - 750) * wl_factor); }
      else { return [0, 0, 0, 0]; }
      return [hr_x, hr_y, wl_x, wl_y];
    } else {
      wl_x = 328;
      if (hr >= 122 && hr < 138) { hr_factor = (425 - 339) / (138 - 122); hr_y = 339 + Math.round((138 - hr) * hr_factor); }
      else if (hr >= 138 && hr < 154) { hr_factor = (339 - 254) / (154 - 138); hr_y = 254 + Math.round((154 - hr) * hr_factor); }
      else if (hr >= 154 && hr <= 170) { hr_factor = (254 - 169) / (170 - 154); hr_y = 169 + Math.round((170 - hr) * hr_factor); }

      if (wl >= 300 && wl < 450) { wl_factor = (166 - 103) / (450 - 300); wl_y = 103 + Math.round((wl - 300) * wl_factor); }
      else if (wl >= 450 && wl < 600) { wl_factor = (230 - 166) / (600 - 450); wl_y = 166 + Math.round((wl - 450) * wl_factor); }
      else if (wl >= 600 && wl < 750) { wl_factor = (290 - 230) / (750 - 600); wl_y = 230 + Math.round((wl - 600) * wl_factor); }
      else if (wl >= 750 && wl < 900) { wl_factor = (352 - 290) / (900 - 750); wl_y = 290 + Math.round((wl - 750) * wl_factor); }
      else if (wl >= 900 && wl <= 1500) { wl_factor = (415 - 352) / (1500 - 900); wl_y = 352 + Math.round((wl - 900) * wl_factor); }
      else { return [0, 0, 0, 0]; }
      return [hr_x, hr_y, wl_x, wl_y];
    }
  }

  drawNomogramLine(coordinates) {
    if (!coordinates || coordinates.every(c => c === 0)) return;
    const img = document.getElementById('nomogramImage');
    const canvas = document.getElementById('nomogramCanvas');
    const ctx = canvas.getContext('2d');

    const render = () => {
      canvas.width = img.offsetWidth;
      canvas.height = img.offsetHeight;
      canvas.style.display = 'block';
      const scaleX = canvas.width / img.naturalWidth;
      const scaleY = canvas.height / img.naturalHeight;
      const [hrX, hrY, wlX, wlY] = coordinates;
      const sHrX = hrX * scaleX, sHrY = hrY * scaleY, sWlX = wlX * scaleX, sWlY = wlY * scaleY;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath(); ctx.moveTo(sHrX, sHrY); ctx.lineTo(sWlX, sWlY); ctx.strokeStyle = '#ff0000'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(sHrX, sHrY, 5, 0, Math.PI * 2); ctx.fillStyle = '#ff0000'; ctx.fill();
      ctx.beginPath(); ctx.arc(sWlX, sWlY, 5, 0, Math.PI * 2); ctx.fillStyle = '#ff0000'; ctx.fill();
    };

    if (img.complete) render(); else img.onload = render;
  }

  redrawNomogram() {
    if (this.lastCoordinates) this.drawNomogramLine(this.lastCoordinates);
  }

  updateFitnessLevel(levelText, levelValue) {
    const badge = document.getElementById('fitnessLevel');
    const text = document.getElementById('fitnessText');
    text.textContent = levelText;
    badge.className = 'fitness-badge';
    const levelClass = {
      1: 'fitness-very-poor',
      2: 'fitness-poor',
      3: 'fitness-fair',
      4: 'fitness-good',
      5: 'fitness-excellent',
      6: 'fitness-superior',
    };
    if (levelClass[levelValue]) badge.classList.add(levelClass[levelValue]);
  }

  resetForm() {
    const form = document.getElementById('vo2Form');
    form.reset();
    ['gender', 'age', 'weight', 'heartRate', 'workLoad'].forEach((id) => this.clearFieldError(id));
    this.hideError(); this.hideLoading();
    
    document.getElementById('results').style.display = 'none';
    document.getElementById('noResults').style.display = 'block';
    
    ['rawVO2', 'estimatedVO2', 'correctionFactor', 'correctedVO2', 'finalVO2Max'].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = '';
    });

    this.clearNomogram();

    this.updateRangeTexts();

    const submitBtn = document.querySelector('#vo2Form button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
  }

  calculate() {
    if (!this.validateInputs(true)) return;
    this.showLoading(); this.hideError();

    const gender = document.getElementById('gender').value;
    const age = parseInt(document.getElementById('age').value);
    let weight = parseFloat(document.getElementById('weight').value);
    const heart_rate = parseInt(document.getElementById('heartRate').value);
    const work_load = parseInt(document.getElementById('workLoad').value);
    const weight_unit = document.getElementById('weightUnit').value;

    if (weight_unit === 'lbs') weight = weight / 2.205;

    const raw = this.vo2maxLinearRegression(gender, heart_rate, work_load);
    const rounded = Math.floor(raw * 10) / 10;
    const cf = this.getCorrectionFactor(age);
    const corrected = rounded * cf;
    const estimated = Math.round((corrected * 1000) / weight * 10) / 10;

    const fitnessState = this.getFitnessState(gender, age, estimated);
    const fitnessLevel = this.getFitnessLevelText(fitnessState);

    const coordinates = this.getCoordinates(gender, heart_rate, work_load);
    this.lastCoordinates = coordinates;

    document.getElementById('results').style.display = 'block';
    document.getElementById('noResults').style.display = 'none';
    document.getElementById('rawVO2').value = raw.toFixed(3);
    document.getElementById('estimatedVO2').value = rounded.toFixed(1);
    document.getElementById('correctionFactor').value = cf.toFixed(2);
    document.getElementById('correctedVO2').value = corrected.toFixed(3);
    document.getElementById('finalVO2Max').value = estimated.toFixed(1);
    this.updateFitnessLevel(fitnessLevel, fitnessState);

    document.getElementById('results').classList.add('fade-in');
    document.getElementById('finalVO2Max').classList.add('pulse');

    this.drawNomogramLine(coordinates);
    this.hideLoading();
  }
}

window.addEventListener('DOMContentLoaded', () => new VO2MaxCalculator());