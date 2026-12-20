'use strict';
const $ = selector => document.querySelector(selector);
const root = document.documentElement;
// Keep the viewport anchored to the start of the newly inserted article.
window.addEventListener('hexo-blog-decrypt',()=>{
  const body=$('.prose');
  const lock=body.querySelector('.hbe-button');
  if(lock) lock.textContent='重新上锁';
  body.tabIndex=-1;
  body.focus({preventScroll:true});
  const align=()=>body.scrollIntoView({block:'start'});
  requestAnimationFrame(align);
  const viewport=window.visualViewport;
  viewport?.addEventListener('resize',align);
  setTimeout(()=>viewport?.removeEventListener('resize',align),550);
});
const protectedPost=$('#hexo-blog-encrypt');
if (protectedPost) {
  protectedPost.dataset.wpm='密码不正确，请重试。';
  const hint=protectedPost.querySelector('.hbe-input-label-content');
  if (hint?.textContent==='Hey, password is required here.') hint.textContent='这篇文章已加密，请输入密码后按回车。';
}
const pass=$('#hbePass');
if(pass){
  const form=document.createElement('form');
  const wrap=pass.parentNode;
  wrap.before(form);
  const submit=document.createElement('button');
  submit.type='submit';
  submit.textContent='解锁文章';
  form.append(wrap,submit);
  pass.enterKeyHint='go';
  pass.autocomplete='current-password';
  pass.required=true;
  pass.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.isComposing || event.keyCode===229) return;
    if(event.key==='Enter'||event.keyCode===13){
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.onsubmit=event=>{
    event.preventDefault();
    pass.blur();
    // Only forward confirmed submissions to the installed Hexo plugin.
    const key=new KeyboardEvent('keydown',{key:'Enter',keyCode:13});
    protectedPost.dispatchEvent(key);
  };
}
const menu = $('#menu');
menu.onclick = () => {
  menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
};
document.addEventListener('click', e => {
  if (!e.target.closest('.bar')) {
    $('#nav').classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  }
});
$('#mode').onclick = () => {
  const mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
  root.dataset.mode = mode;
  try {localStorage.setItem('ember-mode', mode)} catch {}
};

const filters = $('#filters');
if (filters) {
  function selectFilter(button) {
    const kind = button.textContent;
    for (const b of filters.children) b.setAttribute('aria-pressed', b===button);
    let shown = 0;
    for (const row of $('#recent').children) {
      const match = kind==='全部' ? !(row.dataset.group==='速查表' && $('.collection')) : row.dataset.group===kind;
      row.hidden = !match || (kind==='全部' && ++shown>9);
    }
  }
  filters.onclick = e => {
    if (e.target.matches('button')) selectFilter(e.target);
  };
  selectFilter(filters.firstElementChild);
}

const finder = $('#finder');
const input = finder.querySelector('input');
const results = $('#results');
let entries;
function renderSearch() {
  if (!entries) return;
  const words = input.value.toLowerCase().trim().split(/\s+/);
  const primary = [], secondary = [];
  for (const entry of entries) {
    const header = (entry.title+' '+entry.terms+' '+entry.date).toLowerCase();
    if (words.every(word => header.includes(word))) primary.push(entry);
    else if (words.every(word => (header+' '+entry.text.toLowerCase()).includes(word))) secondary.push(entry);
  }
  const hits = primary.concat(secondary);
  results.replaceChildren();
  if (!hits.length) results.textContent='没有找到相关文章';
  for (const hit of hits) {
    const a = document.createElement('a');
    a.href = finder.dataset.root + hit.path;
    a.textContent = hit.title;
    const date = document.createElement('time');
    date.textContent = hit.date;
    a.append(date);
    results.append(a);
  }
  results.scrollTop=0;
}
$('#search').onclick = async () => {
  finder.showModal();
  input.focus();
  input.select();
  if (!entries) {
    results.textContent='正在加载…';
    try {
      const response = await fetch(finder.dataset.src);
      if (!response.ok) throw Error();
      entries = await response.json();
    } catch {
      results.textContent='索引加载失败，请稍后重试。';
    }
  }
  renderSearch();
};
input.oninput=renderSearch;
input.onkeydown=e=>{
  if (e.key==='Enter' && !e.isComposing) {
    e.preventDefault();
    results.querySelector('a')?.click();
  }
};
finder.onclick=e=>{if(e.target===finder) finder.close()};
document.addEventListener('keydown', e => {
  if (e.key==='/' && !e.ctrlKey && !e.metaKey && !e.altKey &&
      !e.target.closest('input, textarea, [contenteditable]') && !finder.open) {
    e.preventDefault();
    $('#search').click();
  }
});

for (const figure of document.querySelectorAll('.prose figure.highlight')) {
  const button = document.createElement('button');
  button.className='copy';
  button.textContent='复制';
  button.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(figure.querySelector('.code').innerText);
      button.textContent='已复制';
    } catch {button.textContent='请手动复制'}
    setTimeout(()=>button.textContent='复制',1800);
  };
  figure.prepend(button);
}
const comments=$('#comments');
if (comments) comments.onclick=()=>{
  comments.disabled=true;
  comments.textContent='正在加载评论…';
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/valine@1.5.1/dist/Valine.min.js';
  script.onload=()=>{
    new window.Valine({...JSON.parse(comments.dataset.settings), el:'#valine', path:location.pathname});
    comments.remove();
  };
  script.onerror=()=>{
    comments.disabled=false;
    comments.textContent='评论加载失败，点击重试';
  };
  document.head.append(script);
};
