import {
  calculateHingeWidth,
  generatePattern,
  generateSwatchVariants,
} from './geometry.mjs';
import {
  patternToSvg,
  patternToDxf,
  swatchesToSvg,
} from './exporters.mjs';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const DEFAULTS = {
  mode: 'target',
  unit: 'mm',
  angle: 90,
  radius: 20,
  height: 100,
  manualWidth: 34,
  thickness: 3,
  kerf: 0.15,
  pattern: 'straight',
  cutLength: 15,
  spacing: 4,
  bridge: 3,
  margin: 2,
};

let currentMode = DEFAULTS.mode;
let currentPattern = null;
let currentSvg = '';
let currentDxf = '';
let lastUnit = DEFAULTS.unit;

const form = $('#hinge-form');
const message = $('#form-message');
const actionMessage = $('#action-message');

function inputValue(id) {
  return Number($(id).value);
}

function selectedPattern() {
  return $('input[name="pattern"]:checked')?.value || 'straight';
}

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return '—';
  return Number(value.toFixed(digits)).toString();
}

function unitScale(from, to) {
  if (from === to) return 1;
  return from === 'mm' && to === 'in' ? 1 / 25.4 : 25.4;
}

function convertLinearInputs(from, to) {
  const factor = unitScale(from, to);
  for (const id of ['#radius', '#height', '#manual-width', '#thickness', '#kerf', '#cut-length', '#spacing', '#bridge', '#margin']) {
    const field = $(id);
    const value = Number(field.value);
    if (Number.isFinite(value)) {
      const digits = to === 'mm' ? 2 : 4;
      field.value = Number((value * factor).toFixed(digits));
    }
  }
}

function readSettings() {
  const unit = $('#unit').value;
  const angle = inputValue('#angle');
  const thickness = inputValue('#thickness');
  const radius = inputValue('#radius');
  const computedWidth = calculateHingeWidth({ insideRadius: radius, thickness, angleDeg: angle });
  const width = currentMode === 'target' ? computedWidth : inputValue('#manual-width');

  return {
    unit,
    mode: currentMode,
    angle,
    radius,
    thickness,
    width,
    height: inputValue('#height'),
    kerf: inputValue('#kerf'),
    pattern: selectedPattern(),
    cutLength: inputValue('#cut-length'),
    spacing: inputValue('#spacing'),
    bridge: inputValue('#bridge'),
    margin: inputValue('#margin'),
  };
}

function setMode(mode) {
  currentMode = mode;
  $$('.mode-button').forEach((button) => button.classList.toggle('is-active', button.dataset.mode === mode));
  $('#target-fields').hidden = mode !== 'target';
  $('#manual-width-field').hidden = mode !== 'manual';
  render();
}

function updatePatternSelection() {
  $$('.pattern-option').forEach((option) => {
    option.classList.toggle('is-selected', option.querySelector('input').checked);
  });
}

function drawPreview(pattern) {
  const svg = $('#preview-svg');
  svg.replaceChildren();
  if (!pattern || pattern.errors?.length || !pattern.width || !pattern.height) {
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.innerHTML = '<text x="50" y="50" text-anchor="middle" fill="#94a3b8" font-size="6">Adjust parameters to preview</text>';
    return;
  }

  const pad = Math.max(pattern.width, pattern.height) * 0.04;
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${pattern.width + pad * 2} ${pattern.height + pad * 2}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  const ns = 'http://www.w3.org/2000/svg';
  const rect = document.createElementNS(ns, 'rect');
  rect.setAttribute('x', '0');
  rect.setAttribute('y', '0');
  rect.setAttribute('width', pattern.width);
  rect.setAttribute('height', pattern.height);
  rect.setAttribute('rx', Math.min(pattern.width, pattern.height) * 0.01);
  rect.setAttribute('class', 'sheet');
  svg.append(rect);

  const group = document.createElementNS(ns, 'g');
  group.setAttribute('class', 'cut');
  for (const path of pattern.paths) {
    const polyline = document.createElementNS(ns, 'polyline');
    polyline.setAttribute('points', path.points.map((p) => `${p.x},${p.y}`).join(' '));
    group.append(polyline);
  }
  svg.append(group);

  if (currentMode === 'target') {
    const guide = document.createElementNS(ns, 'path');
    guide.setAttribute('class', 'dimension');
    guide.setAttribute('d', `M 0 ${pattern.height / 2} H ${pattern.width}`);
    svg.append(guide);
  }
}

function setFormMessage(text, type = '') {
  message.textContent = text;
  message.className = `form-message${type ? ` ${type}` : ''}`;
}

function setActionMessage(text, type = '') {
  actionMessage.textContent = text;
  actionMessage.className = `action-message${type ? ` ${type}` : ''}`;
}

function render() {
  updatePatternSelection();
  const settings = readSettings();
  const pattern = generatePattern(settings);
  const unit = settings.unit;

  $$('[data-unit-label]').forEach((node) => { node.textContent = unit; });

  if (pattern.errors?.length) {
    currentPattern = null;
    currentSvg = '';
    currentDxf = '';
    setFormMessage(pattern.errors[0], 'error');
    drawPreview(pattern);
    $('#result-width').textContent = '—';
    $('#result-paths').textContent = '0';
    $('#result-segments').textContent = '0';
    $('#preview-scale').textContent = 'Invalid geometry';
    return;
  }

  currentPattern = pattern;
  currentSvg = patternToSvg(pattern, {
    unit,
    title: 'Living Hinge Pattern',
    description: `${settings.pattern} pattern generated by Living Hinge Generator`,
  });
  currentDxf = patternToDxf(pattern, { unit });

  drawPreview(pattern);
  $('#result-width').textContent = `${formatNumber(pattern.width)} ${unit}`;
  $('#result-paths').textContent = pattern.stats.pathCount.toLocaleString();
  $('#result-segments').textContent = pattern.stats.segmentCount.toLocaleString();
  $('#result-pattern').textContent = settings.pattern[0].toUpperCase() + settings.pattern.slice(1);
  $('#preview-scale').textContent = `${formatNumber(pattern.width)} × ${formatNumber(pattern.height)} ${unit}`;
  setFormMessage(currentMode === 'target' ? `Flexible zone sized to ${formatNumber(pattern.width)} ${unit} from the target bend.` : 'Manual hinge dimensions applied.', 'success');
}

function downloadText(filename, content, mime) {
  if (!content) {
    setActionMessage('Generate a valid pattern first.');
    return;
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function resetForm() {
  $('#unit').value = DEFAULTS.unit;
  $('#angle').value = DEFAULTS.angle;
  $('#radius').value = DEFAULTS.radius;
  $('#height').value = DEFAULTS.height;
  $('#manual-width').value = DEFAULTS.manualWidth;
  $('#thickness').value = DEFAULTS.thickness;
  $('#kerf').value = DEFAULTS.kerf;
  $(`input[name="pattern"][value="${DEFAULTS.pattern}"]`).checked = true;
  $('#cut-length').value = DEFAULTS.cutLength;
  $('#spacing').value = DEFAULTS.spacing;
  $('#bridge').value = DEFAULTS.bridge;
  $('#margin').value = DEFAULTS.margin;
  lastUnit = DEFAULTS.unit;
  setMode(DEFAULTS.mode);
  setActionMessage('');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  render();
  if (currentPattern) setActionMessage('Pattern generated and ready to export.', 'success');
});

form.addEventListener('input', (event) => {
  if (event.target.matches('input[name="pattern"]')) updatePatternSelection();
  render();
});

form.addEventListener('change', (event) => {
  if (event.target.id === 'unit') {
    const nextUnit = event.target.value;
    convertLinearInputs(lastUnit, nextUnit);
    lastUnit = nextUnit;
  }
  render();
});

$$('.mode-button').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
$('#reset-button').addEventListener('click', resetForm);

$('#download-svg').addEventListener('click', () => {
  downloadText('living-hinge-pattern.svg', currentSvg, 'image/svg+xml;charset=utf-8');
  if (currentSvg) setActionMessage('SVG downloaded.', 'success');
});

$('#download-dxf').addEventListener('click', () => {
  downloadText('living-hinge-pattern.dxf', currentDxf, 'application/dxf;charset=utf-8');
  if (currentDxf) setActionMessage('DXF downloaded.', 'success');
});

$('#copy-svg').addEventListener('click', async () => {
  if (!currentSvg) {
    setActionMessage('Generate a valid pattern first.');
    return;
  }
  try {
    await navigator.clipboard.writeText(currentSvg);
    setActionMessage('SVG copied to clipboard.', 'success');
  } catch {
    setActionMessage('Clipboard access is unavailable in this browser. Use Download SVG instead.');
  }
});

$('#download-swatches').addEventListener('click', () => {
  const settings = readSettings();
  const variants = generateSwatchVariants(settings);
  if (!variants.length || variants.some((variant) => variant.pattern.errors?.length)) {
    setActionMessage('Adjust the current geometry before generating test swatches.');
    return;
  }
  const svg = swatchesToSvg(variants, { unit: settings.unit });
  downloadText('living-hinge-test-swatches.svg', svg, 'image/svg+xml;charset=utf-8');
  setActionMessage('Six test swatches downloaded as one SVG.', 'success');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The tool itself remains fully usable when service-worker registration is unavailable.
    });
  });
}

render();
