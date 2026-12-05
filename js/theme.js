// 테마 로더: 그림/배경/이펙트/색상은 모두 themes/<id>/ 안의 파일로만 정의된다.
// 이미지를 쓰고 싶으면 theme.json 의 값을 "img:경로" 로 적으면 이모지 대신 이미지가 표시된다.
const Theme = {
  list: [], current: null,
  async init(){
    this.list = await (await fetch('themes/index.json')).json();
    return this.list;
  },
  async load(id){
    const base = `themes/${id}/`;
    const t = await (await fetch(base + 'theme.json')).json();
    t.id = id; t.base = base;
    document.getElementById('theme-css').href = base + 'theme.css';
    const bg = document.getElementById('bg');
    bg.style.backgroundImage = t.background ? `url(${base}${t.background})` : '';
    document.getElementById('title').textContent = t.title || '용사 마을 지키기';
    this.current = t; return t;
  },
  // "⚔️" 또는 "img:hero.png" 를 DOM 에 그린다
  paint(el, value){
    if (value && value.startsWith('img:')) {
      el.innerHTML = `<img alt="" src="${this.current.base}${value.slice(4)}">`;
    } else el.textContent = value || '';
  },
  pick(arr, i){ return arr[i % arr.length]; }
};
