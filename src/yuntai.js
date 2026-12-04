const sources = {
  guide: 'https://whlyj.beijing.gov.cn/zwgk/xwzx/gzdt/202210/t20221001_2828857.html',
  conservation: 'https://wwj.beijing.gov.cn/bjww/resource/cms/article/bjww_362762/10872052/2020101016413536793.pdf#page=94',
};

const scripts = [
  ['梵文', '文旅局的云台讲解把梵文列为券洞内六种文字之一。展开证据可找到原文。'],
  ['藏文', '和梵文一样，藏文是资料列出的券洞石刻文字之一。比对时可以分别记录两者。'],
  ['八思巴文', '修缮资料将这里的八思巴文称作“八思巴蒙文”。和文旅局讲解中的“蒙古”对照看看。'],
  ['回鹘文', '修缮资料将这项写作“维吾尔文”。比较不同的名称时，可以先检查它们是否指向同一处石刻。'],
  ['西夏文', '修缮资料明确列出西夏文。查看六种文字时，记得把这一项计入。'],
  ['汉文', '两份资料都把汉文列在云台六种文字中。石刻题材包括经咒和造塔记。'],
];

const hotspots = document.querySelector('#script-hotspots');
const note = document.querySelector('#script-note');
const progress = document.querySelector('#script-progress');
const round = document.querySelector('#yuntai-round');
const seen = new Set();

for (const [name, description] of scripts) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    hotspots.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    button.dataset.seen = '';
    seen.add(name);
    progress.textContent = `已查看 ${seen.size} / ${scripts.length}`;
    note.replaceChildren();
    const title = document.createElement('strong');
    title.textContent = name;
    const text = document.createElement('p');
    text.textContent = description;
    note.append(title, text);
  });
  hotspots.append(button);
}

function renderQuestion() {
  round.innerHTML = `
    <h2 tabindex="-1">在名单中找到对应项</h2>
    <dl class="evidence-pair">
      <div><dt>文旅讲解</dt><dd>蒙古</dd></div>
      <div><dt>修缮资料</dt><dd>待匹配</dd></div>
    </dl>
    <p>两份资料都在介绍云台的六体石刻。修缮资料里，哪一项和「蒙古」对应？</p>
    <div class="choice-actions">
      <button type="button" data-match="tibetan">藏文</button>
      <button type="button" data-match="phags-pa">八思巴蒙文</button>
      <button type="button" data-match="tangut">西夏文</button>
      <button type="button" data-match="evidence">先看证据</button>
    </div>
    <p class="feedback" role="status"></p>`;
  for (const button of round.querySelectorAll('[data-match]')) {
    button.addEventListener('click', () => {
      const match = button.dataset.match;
      if (match === 'phags-pa' || match === 'evidence') {
        renderEvidence(match === 'phags-pa');
        return;
      }
      round.querySelector('.feedback').textContent = `两份名单都已单列「${button.textContent}」。试试找名称里带有「蒙文」的一项。`;
    });
  }
}

function renderEvidence(matched) {
  round.innerHTML = `
    <h2 tabindex="-1">证据揭示</h2>
    <p>${matched ? '匹配正确。' : ''}对照两份名单，找出它们对同一项的不同叫法。</p>
    <dl class="evidence-pair">
      <div><dt>文旅讲解</dt><dd>梵、藏、<mark>蒙古</mark>、西夏、维吾尔、汉</dd></div>
      <div><dt>修缮资料</dt><dd>梵文、藏文、<mark>八思巴蒙文</mark>、维吾尔文、西夏文、汉文</dd></div>
    </dl>
    <p>两份资料讲的是同一处石刻。修缮资料把「蒙古」具体写作「八思巴蒙文」。</p>
    <ul class="source-links">
      <li><a href="${sources.guide}" target="_blank" rel="noopener">北京市文旅局 · 云台讲解</a></li>
      <li><a href="${sources.conservation}" target="_blank" rel="noopener">北京市文物局 · 云台保护与修缮</a></li>
    </ul>
    <button type="button">重新比对</button>`;
  round.querySelector('button').addEventListener('click', () => {
    renderQuestion();
    round.querySelector('h2').focus();
  });
  round.querySelector('h2').focus();
}

renderQuestion();
