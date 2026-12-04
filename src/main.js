import './yuntai.js';
import { setupGestures } from './input/gestures.js';

const cases = [
  {
    name: '凤饰', mark: '◆', record: 4, exhibit: 9,
    groups: [{ label: '冠前', count: 8 }, { label: '冠后', count: 1 }],
    observation: '国博记录冠前有八只点翠金凤，冠后另有一只金凤。',
  },
  {
    name: '翠云', mark: '●', record: 40, exhibit: 44,
    groups: Array.from({ length: 4 }, () => ({ count: 11 })),
    observation: '国博记载翠凤之间有四十四片翠云。清点图按数量分行展示。',
  },
];

const regulationUrl = 'https://ctext.org/wiki.pl?chapter=884136&if=gb';
const museumUrl = 'https://www.chnmuseum.cn/zx/gbxw/202603/t20260306_278223.shtml';

const round = document.querySelector('#round');
const progress = document.querySelector('#round-progress');
const choices = ['可能对应不同场合', '可能记录于不同时间', '先看证据'];

let index = 0;
let results = [];

const comparison = document.querySelector('#comparison-panel');
const openComparison = document.querySelector('#open-comparison');
const panels = { crown: comparison, yuntai: document.querySelector('#yuntai-panel') };
const exhibitButtons = document.querySelectorAll('[data-exhibit]');
let activeExhibit = 'crown';

function setStep(activeStep) {
  for (const step of comparison.querySelectorAll('[data-step]')) {
    if (step.dataset.step === activeStep) {
      step.setAttribute('aria-current', 'step');
    } else {
      step.removeAttribute('aria-current');
    }
  }
}

function closePanel(returnFocus = true) {
  panels[activeExhibit].hidden = true;
  openComparison.setAttribute('aria-expanded', 'false');
  if (returnFocus) openComparison.focus();
}

openComparison.addEventListener('click', () => {
  const panel = panels[activeExhibit];
  panel.hidden = false;
  openComparison.setAttribute('aria-expanded', 'true');
  panel.querySelector('h2').focus();
});

for (const panel of Object.values(panels)) {
  panel.querySelector('.muse-close').addEventListener('click', () => closePanel());
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePanel();
  });
}

for (const button of exhibitButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.exhibit === activeExhibit) return;
    closePanel(false);
    activeExhibit = button.dataset.exhibit;
    openComparison.setAttribute('aria-controls', panels[activeExhibit].id);

    for (const tab of exhibitButtons) {
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    for (const section of document.querySelectorAll('[data-scene]')) {
      section.hidden = section.dataset.scene !== activeExhibit;
    }
    loadExhibitModel(activeExhibit);
  });
}

function renderCase() {
  setStep('count');
  const item = cases[index];
  progress.textContent = `对账 ${index + 1} / ${cases.length}`;
  round.innerHTML = `
    <form id="count-form">
      <h2 tabindex="-1">清点${item.name}</h2>
      <ul class="marks" aria-label="${item.name}清点示意">
        ${item.groups.map(({ label, count }) => `
          <li>${label ? `<span>${label}</span>` : ''}
            <span class="mark-row">${Array.from({ length: count }, () => `<span aria-label="${item.name}" role="img">${item.mark}</span>`).join('')}</span>
          </li>`).join('')}
      </ul>
      <label for="count">图上有多少${item.name}？</label>
      ${item.name === '凤饰' ? '<p class="task-hint">转看冠后找一找。模型用于观察，计数请以展签示意为准。</p>' : ''}
      <div class="count-actions">
        <input id="count" type="number" min="0" step="1" required>
        <button type="submit">核对数量</button>
      </div>
      <p class="feedback" role="status"></p>
    </form>`;

  round.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const count = round.querySelector('input');
    if (count.valueAsNumber !== item.exhibit) {
      round.querySelector('.feedback').textContent = '再数一次，每个符号代表一个构件。';
      count.focus();
      return;
    }
    renderComparison(item);
  });
}

function renderComparison(item) {
  setStep('compare');
  round.innerHTML = `
    <h2 tabindex="-1">比对${item.name}</h2>
    <dl class="evidence-pair">
      <div><dt>永乐三年定制</dt><dd>${item.record}</dd></div>
      <div><dt>国博馆藏实物</dt><dd>${item.exhibit}</dd></div>
    </dl>
    <form>
      <label for="difference">实物比条文记载多多少？</label>
      <div class="count-actions">
        <input id="difference" type="number" min="0" step="1" required>
        <button type="submit">核对差值</button>
      </div>
      <p class="feedback" role="status"></p>
    </form>
    <fieldset class="followup" hidden>
      <legend>你想先查什么？</legend>
      <div class="choice-actions">
        ${choices.map((choice, choiceIndex) => `<button type="button" data-choice="${choiceIndex}">${choice}</button>`).join('')}
      </div>
    </fieldset>`;

  const differenceForm = round.querySelector('form');
  differenceForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = round.querySelector('#difference');
    if (input.valueAsNumber !== item.exhibit - item.record) {
      round.querySelector('.feedback').textContent = '再用实物数量减去条文所列数量。';
      input.focus();
      return;
    }
    const followup = round.querySelector('.followup');
    input.readOnly = true;
    round.querySelector('button[type="submit"]').disabled = true;
    round.querySelector('.feedback').textContent = '差值核对正确。';
    followup.hidden = false;
    followup.querySelector('button').focus();
  });
  round.querySelectorAll('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => showEvidence(item, Number(button.dataset.choice)));
  });
  round.querySelector('h2').focus();
}

function showEvidence(item, choiceIndex) {
  setStep('evidence');
  const notes = [
    '可以先查两份材料是否对应同一种礼仪场合。这组数量只能确认差异，具体用途还需结合其他材料。',
    '可以先查条文版本和实物年代。条文在这里记录的是永乐三年定制，实物属于万历时期。仅凭这组数量无法确认差异何时出现。',
    '两份材料能确认数量有差异。解释差异还需要用途、版本或年代等信息。',
  ];

  results.push({ name: item.name, difference: item.exhibit - item.record, choice: choices[choiceIndex] });
  round.innerHTML = `
    <h2 tabindex="-1">证据揭示</h2>
    <p>国博馆藏实物比条文所载多 ${item.exhibit - item.record} 个${item.name}。</p>
    <p>${item.observation}</p>
    <p>${notes[choiceIndex]}</p>
    <ul class="source-links">
      <li><a href="${regulationUrl}" target="_blank" rel="noopener">《大明会典》卷六十 · 皇后冠服</a></li>
      <li><a href="${museumUrl}" target="_blank" rel="noopener">中国国家博物馆 · 孝端皇后九龙九凤冠</a></li>
    </ul>
    <button type="button">${index + 1 < cases.length ? '继续清点' : '查看本局记录'}</button>`;

  round.querySelector('button').addEventListener('click', () => {
    index += 1;
    if (index === cases.length) {
      renderSummary();
      return;
    }
    renderCase();
    round.querySelector('h2').focus();
  });
  round.querySelector('h2').focus();
}

function renderSummary() {
  setStep('summary');
  progress.textContent = '本局完成';
  round.innerHTML = `
    <h2 tabindex="-1">本局记录</h2>
    <ul>${results.map(({ name, difference, choice }) => `<li>${name}多 ${difference} 个 · ${choice}</li>`).join('')}</ul>
    <p>已核对两项数量差异。还可以继续查两份材料的年代、用途和适用范围。</p>
    <button type="button">再玩一轮</button>`;
  round.querySelector('button').addEventListener('click', () => {
    index = 0;
    results = [];
    renderCase();
    round.querySelector('h2').focus();
  });
  round.querySelector('h2').focus();
}

renderCase();

const models = {
  crown: { asset: 'xiaoduan-crown-web.glb', reset: '#reset-view' },
  yuntai: { asset: 'juyongguan-yuntai-web.glb', reset: '#reset-yuntai-view', displayHeight: .36, wide: true, heading: -Math.PI / 2 },
};
const startedModels = new Set();
const modelControls = new Map();

async function loadExhibitModel(exhibit) {
  if (startedModels.has(exhibit)) return;
  startedModels.add(exhibit);
  const viewer = document.querySelector(`#${exhibit}-viewer`);
  const options = models[exhibit];
  const reset = document.querySelector(options.reset);
  const opposite = viewer.closest('.showcase').querySelector('[data-opposite]');
  try {
    const { mountModel } = await import('./crown-viewer.js');
    const controls = await mountModel(viewer, options);
    modelControls.set(exhibit, controls);
    reset.disabled = false;
    reset.addEventListener('click', () => controls.reset());
    opposite.disabled = false;
    opposite.addEventListener('click', () => controls.lookOpposite());
  } catch {
    viewer.textContent = '当前无法显示三维模型，可继续深度探索。';
  }
}

loadExhibitModel('crown');

setupGestures({
  getControls: () => modelControls.get(activeExhibit),
  canPoint: () => activeExhibit === 'yuntai' && panels.yuntai.hidden,
  switchExhibit(step) {
    const index = [...exhibitButtons].findIndex((button) => button.dataset.exhibit === activeExhibit);
    exhibitButtons[(index + step + exhibitButtons.length) % exhibitButtons.length].click();
  },
});
