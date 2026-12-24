'use strict';

(() => {
  const LAST_KEY = 'hub.lastPlayed';
  /** 타일 위를 스쳐 지나갈 때 배경이 번쩍거리지 않도록 잠깐 머문 것만 고른 것으로 본다 */
  const HOVER_DELAY_MS = 90;

  const $ = (id) => document.getElementById(id);
  const tiles = [...document.querySelectorAll('.tile')];
  const backdrop = $('backdrop');
  const hero = $('hero');
  let selected = null;
  let hoverTimer = 0;

  // 저장소를 막아 둔 브라우저에서도 화면은 그대로 떠야 한다. 이때는 최근 게임만 기억하지 않는다
  const readLast = () => {
    try { return localStorage.getItem(LAST_KEY); } catch { return null; }
  };
  const writeLast = (id) => {
    try { localStorage.setItem(LAST_KEY, id); } catch { /* 위와 같은 이유 */ }
  };

  const scenes = new Map(tiles.map((tile) => {
    const img = new Image();
    img.alt = '';
    backdrop.append(img);
    return [tile, img];
  }));
  const loadScene = (tile) => {
    const img = scenes.get(tile);
    // data-v: 그림을 바꿨을 때 브라우저에 남은 옛 그림 대신 새로 받게 하는 판 번호
    if (!img.src) img.src = `img/${tile.dataset.id}-bg.webp${tile.dataset.v ? `?v=${tile.dataset.v}` : ''}`;
    return img;
  };

  function select(tile) {
    if (tile === selected) return;
    selected = tile;
    loadScene(tile);
    for (const t of tiles) {
      t.classList.toggle('on', t === tile);
      scenes.get(t).classList.toggle('on', t === tile);
    }
    $('heroName').textContent = tile.querySelector('.name').textContent;
    $('heroDesc').textContent = tile.querySelector('.desc').textContent;
    $('heroTags').replaceChildren(...[...tile.querySelectorAll('.genre i')].map((tag) => {
      const li = document.createElement('li');
      li.textContent = tag.textContent;
      return li;
    }));
    $('heroPlay').href = tile.href;
    hero.classList.remove('swap');
    void hero.offsetWidth; // 같은 등장 움직임을 처음부터 다시 재생
    hero.classList.add('swap');
  }

  function showRecent() {
    const last = readLast();
    for (const t of tiles) t.querySelector('.recent').hidden = t.dataset.id !== last;
    return tiles.find((t) => t.dataset.id === last);
  }

  tiles.forEach((tile, i) => {
    tile.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => select(tile), HOVER_DELAY_MS);
    });
    tile.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    tile.addEventListener('focus', () => select(tile));
    tile.addEventListener('click', () => writeLast(tile.dataset.id));
    tile.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      tiles[(i + step + tiles.length) % tiles.length].focus();
    });
  });
  $('heroPlay').addEventListener('click', () => writeLast(selected.dataset.id));

  // 게임에서 뒤로 가기로 돌아오면 화면이 그대로 되살아나므로 그때도 표시를 고친다
  window.addEventListener('pageshow', (e) => {
    const last = showRecent();
    if (e.persisted && last) select(last);
  });

  hero.hidden = false;
  select(showRecent() ?? tiles[0]);
  // 휴대폰 배치에서는 배경을 쓰지 않으므로 나머지 장면을 미리 받지 않는다
  window.addEventListener('load', () => {
    if (window.matchMedia('(min-width: 768px)').matches) tiles.forEach(loadScene);
  });
})();
