/* 아이칸 매뉴얼 사이트 공통 스크립트. 없어도 모든 내용은 읽힙니다. */
(function () {
  'use strict';
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* 저장 불가 환경 */ } }
  };
  /* 처음 열 때는 바로 그 자리로, 그 뒤 목차 이동은 부드럽게 */
  window.addEventListener('load', function () { window.setTimeout(function () { document.documentElement.classList.add('ik-smooth'); }, 50); });
  var norm = function (s) { return (s || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
  var index = window.IKAN_INDEX || { programs: [], entries: [], synonyms: [] };

  /* 검색어 → 단어 목록(동의어 포함). 각 단어는 [원래 말, 같은 뜻...] */
  function terms(q) {
    return norm(q).split(' ').filter(Boolean).map(function (w) {
      var alts = [w];
      (index.synonyms || []).forEach(function (pair) {
        var a = pair[0].toLowerCase(), b = pair[1].toLowerCase();
        if (w.indexOf(a) >= 0) alts.push(w.replace(a, b));
        if (w.indexOf(b) >= 0) alts.push(w.replace(b, a));
      });
      return alts;
    });
  }
  function hits(text, ts) {
    var t = norm(text);
    return ts.every(function (alts) { return alts.some(function (a) { return t.indexOf(a) >= 0; }); });
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function markText(s, ts) {
    var out = esc(s);
    ts.forEach(function (alts) {
      alts.forEach(function (a) {
        if (!a) return;
        var re = new RegExp('(' + esc(a).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
        out = out.replace(re, '<mark>$1</mark>');
      });
    });
    return out.replace(/<mark>(<mark>)+/g, '<mark>').replace(/(<\/mark>)+/g, '</mark>');
  }
  function snippet(text, ts) {
    var t = text.replace(/\s+/g, ' ');
    var low = t.toLowerCase(), at = -1;
    ts.some(function (alts) { return alts.some(function (a) { at = low.indexOf(a); return at >= 0; }); });
    var start = Math.max(0, at - 36);
    var s = (start > 0 ? '… ' : '') + t.slice(start, start + 150) + (t.length > start + 150 ? ' …' : '');
    return markText(s, ts);
  }

  /* '/' 키로 검색칸 */
  function slashFocus(input) {
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (document.activeElement && document.activeElement.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) return;
      e.preventDefault(); input.focus(); input.select();
    });
  }

  /* 다른 매뉴얼 메뉴: 바깥을 누르거나 Esc면 닫기 */
  document.querySelectorAll('.ik-apps').forEach(function (d) {
    document.addEventListener('click', function (e) { if (d.open && !d.contains(e.target)) d.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); } });
  });

  /* ── 홈: 매뉴얼 전체 검색 ── */
  var q = document.getElementById('hub-q');
  if (q) {
    var box = document.getElementById('hub-results');
    var progs = {};
    index.programs.forEach(function (p) { progs[p.id] = p; });
    var run = function () {
      var ts = terms(q.value);
      if (!ts.length) { box.hidden = true; box.innerHTML = ''; return; }
      var found = [];
      index.entries.forEach(function (e) {
        var title = e[1] + ' ' + (e[2] || '');
        if (!hits(title + ' ' + e[4], ts)) return;
        var score = (hits(title, ts) ? 10 : 0) + (e[2] ? 0 : 1);
        found.push({ e: e, score: score });
      });
      found.sort(function (a, b) { return b.score - a.score; });
      var html = '<div class="hub-results-head"><span>' + (found.length ? '찾은 곳 ' + found.length + '개' + (found.length > 40 ? ' · 앞 40개 표시' : '') : '찾은 곳 없음') + '</span><span>Enter: 첫 결과 열기</span></div>';
      if (!found.length) {
        html += '<div class="none">일치하는 내용이 없습니다. 더 짧은 단어나 다른 표현으로 찾아보세요. 예: 싱크볼 → 씽크볼, 뒤턱 → 뒷턱</div>';
      } else {
        html += '<ol>' + found.slice(0, 40).map(function (f) {
          var e = f.e, p = progs[e[0]];
          var title = e[2] || e[1];
          return '<li><a href="' + esc(e[3]) + '"><img src="' + esc(p.icon) + '" alt=""><span><b>' + markText(title, ts) + '</b>' +
            '<span class="where">' + esc(p.name) + (e[2] ? ' · ' + esc(e[1]) : '') + '</span>' +
            '<span class="snip">' + snippet(e[4], ts) + '</span></span></a></li>';
        }).join('') + '</ol>';
      }
      box.innerHTML = html; box.hidden = false;
    };
    q.addEventListener('input', run);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var a = box.querySelector('a'); if (a) { e.preventDefault(); window.location.href = a.getAttribute('href'); } }
      if (e.key === 'Escape') { q.value = ''; run(); }
    });
    var go = document.querySelector('[data-hub-go]');
    if (go) go.addEventListener('click', function (e) {
      e.preventDefault(); run();
      var a = box.querySelector('a');
      if (a) window.location.href = a.getAttribute('href'); else q.focus();
    });
    document.querySelectorAll('[data-hint]').forEach(function (b) {
      b.addEventListener('click', function () { q.value = b.getAttribute('data-hint'); run(); q.focus(); });
    });
    slashFocus(q);
  }

  /* ── 매뉴얼 페이지 ── */
  var sheet = document.querySelector('.ik-sheet[data-manual]');
  if (!sheet) return;
  var key = 'ikan.manual.fs';

  /* 글자 크기 */
  var sizes = [14.5, 15.5, 16.5, 18, 19.5];
  var cur = Math.max(0, sizes.indexOf(parseFloat(store.get(key)) || 15.5));
  var apply = function () { document.documentElement.style.setProperty('--ik-fs', sizes[cur] + 'px'); };
  apply();
  document.querySelectorAll('[data-font]').forEach(function (b) {
    b.addEventListener('click', function () {
      cur = Math.min(sizes.length - 1, Math.max(0, cur + parseInt(b.getAttribute('data-font'), 10)));
      apply(); store.set(key, String(sizes[cur]));
    });
  });
  document.querySelectorAll('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.ik-qa').forEach(function (d) { d.open = true; });
      var imgs = [].slice.call(document.querySelectorAll('img[loading=lazy]'));
      imgs.forEach(function (img) { img.loading = 'eager'; });
      Promise.all(imgs.map(function (img) { return img.complete ? 0 : new Promise(function (r) { img.onload = img.onerror = r; }); })).then(function () { window.print(); });
    });
  });
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('.ik-qa').forEach(function (d) { d.open = true; });
    document.querySelectorAll('img[loading=lazy]').forEach(function (img) { img.loading = 'eager'; });
  });

  /* 실제 화면: 번호 ↔ 설명 강조, 크게 보기 */
  document.querySelectorAll('.ik-shot').forEach(function (fig) {
    var on = function (n, flag) { fig.querySelectorAll('[data-pin="' + n + '"]').forEach(function (el) { el.classList.toggle('is-on', flag); }); };
    fig.querySelectorAll('[data-pin]').forEach(function (el) {
      var n = el.getAttribute('data-pin');
      el.addEventListener('mouseenter', function () { on(n, true); });
      el.addEventListener('mouseleave', function () { on(n, false); });
      el.addEventListener('focus', function () { on(n, true); });
      el.addEventListener('blur', function () { on(n, false); });
      if (el.classList.contains('ik-pin')) {
        el.addEventListener('click', function () {
          var li = fig.querySelector('li[data-pin="' + n + '"]');
          if (!li) return;
          li.scrollIntoView({ block: 'nearest' });
          li.classList.add('is-on');
          setTimeout(function () { li.classList.remove('is-on'); }, 1800);
        });
      }
    });
  });
  var dlg = document.getElementById('ik-zoom');
  if (dlg && typeof dlg.showModal === 'function') {
    var zb = document.getElementById('ik-zoom-body'), zn = document.getElementById('ik-zoom-note'), zt = document.getElementById('ik-zoom-title');
    document.querySelectorAll('.ik-shot-frame img').forEach(function (img) {
      img.addEventListener('click', function () { var b = img.closest('.ik-shot').querySelector('[data-zoom]'); if (b) b.click(); });
    });
    document.querySelectorAll('.ik-shot [data-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var fig = btn.closest('.ik-shot'), frame = fig.querySelector('.ik-shot-frame').cloneNode(true), img = frame.querySelector('img');
        frame.removeAttribute('style');
        img.loading = 'eager';
        frame.style.width = img.getAttribute('width') + 'px';
        zb.innerHTML = ''; zb.appendChild(frame);
        var capText = fig.querySelector('.ik-shot-cap');
        zt.textContent = capText ? capText.textContent : '화면 크게 보기';
        var pins = frame.querySelectorAll('.ik-pin');
        zn.textContent = pins.length ? '번호를 누르면 설명이 여기에 나옵니다.' : '';
        pins.forEach(function (pin) {
          pin.addEventListener('click', function () {
            var li = fig.querySelector('li[data-pin="' + pin.getAttribute('data-pin') + '"]');
            zn.innerHTML = li ? '<b>' + pin.getAttribute('data-pin') + '</b>' + li.lastElementChild.innerHTML : '';
            pins.forEach(function (x) { x.classList.toggle('is-on', x === pin); });
          });
        });
        dlg.showModal();
        zb.scrollTop = 0; zb.scrollLeft = 0;
      });
    });
    dlg.querySelector('[data-zoom-close]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  } else {
    document.querySelectorAll('.ik-shot [data-zoom]').forEach(function (b) { b.hidden = true; });
  }

  /* 현재 장: 목차 · 장 눈금자 · 이 장에서 */
  var links = [].slice.call(document.querySelectorAll('.ik-toc a[href^="#"]'));
  var map = {};
  links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) map[t.id] = a; });
  var ticks = [].slice.call(document.querySelectorAll('.ik-ruler a[href^="#"]'));
  var tickMap = {};
  ticks.forEach(function (a, i) { tickMap[a.getAttribute('href').slice(1)] = i; });
  var rulerPos = document.getElementById('ruler-pos');
  var railHere = document.getElementById('rail-here');
  var railTitle = document.getElementById('rail-title');
  var spySections = [].slice.call(sheet.querySelectorAll('section.ik-chapter[id]'));
  var bar = document.querySelector('.ik-bar');
  var curId = null, curSub = null, railLinks = [], railHeads = [];
  var offset = function () { return (bar ? bar.getBoundingClientRect().bottom : 90) + 28; };
  var buildRail = function (sec) {
    if (!railHere) return;
    railHere.innerHTML = '';
    railLinks = []; railHeads = [];
    if (!sec || sec.id === 'cover') { if (railTitle) railTitle.textContent = '이 매뉴얼에서'; }
    else if (railTitle) railTitle.textContent = '이 장에서';
    var heads = sec ? [].slice.call(sec.querySelectorAll('h2[id]')) : [];
    if (sec && sec.id === 'cover') heads = [];
    heads.forEach(function (h) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent.replace(/\s+/g, ' ').trim();
      li.appendChild(a); railHere.appendChild(li); railLinks.push(a); railHeads.push(h);
    });
    if (sec && sec.id === 'cover') {
      var qs = [].slice.call(sec.querySelectorAll('.ik-quick a'));
      qs.forEach(function (q) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = q.getAttribute('href'); a.textContent = (q.querySelector('b') || q).textContent;
        li.appendChild(a); railHere.appendChild(li);
      });
    }
  };
  var spy = function () {
    var y = offset(), cur = null;
    for (var i = 0; i < spySections.length; i++) {
      var s = spySections[i];
      if (s.hidden) continue;
      if (s.getBoundingClientRect().top <= y) cur = s; else break;
    }
    if (!cur) cur = spySections.filter(function (s) { return !s.hidden; })[0] || null;
    var shown = spySections.filter(function (s) { return !s.hidden; });
    if (shown.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      var lastS = shown[shown.length - 1];
      if (lastS.getBoundingClientRect().top < window.innerHeight * 0.6) cur = lastS;
    }
    var id = cur ? cur.id : null;
    if (id !== curId) {
      curId = id;
      links.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (id && map[id]) map[id].setAttribute('aria-current', 'true');
      var at = id in tickMap ? tickMap[id] : -1;
      ticks.forEach(function (a, i) {
        if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        a.classList.toggle('is-read', i < at);
      });
      if (rulerPos) rulerPos.textContent = at >= 0 ? (cur.getAttribute('data-num') || String(at + 1)) + ' / ' + ticks.length + '장' : '표지 · ' + ticks.length + '장';
      buildRail(cur);
      curSub = null;
    }
    var sub = null;
    railHeads.forEach(function (h, i) { if (h.getBoundingClientRect().top <= y + 40) sub = i; });
    if (sub !== curSub) {
      curSub = sub;
      railLinks.forEach(function (a, i) { if (i === sub) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
  };
  var spyQueued = false;
  var spyLater = function () { if (spyQueued) return; spyQueued = true; window.requestAnimationFrame(function () { spyQueued = false; spy(); }); };
  window.addEventListener('scroll', spyLater, { passive: true });
  window.addEventListener('resize', spyLater);
  window.addEventListener('hashchange', spyLater);
  spy();
  var tocBox = document.getElementById('toc-box');
  var narrow = window.matchMedia('(max-width:900px)');
  if (tocBox && narrow.matches) tocBox.removeAttribute('open');
  links.forEach(function (a) { a.addEventListener('click', function () { if (tocBox && narrow.matches) tocBox.removeAttribute('open'); }); });
  document.querySelectorAll('[data-find-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = document.getElementById('find');
      if (!f) return;
      if (tocBox) tocBox.setAttribute('open', '');
      if (narrow.matches) tocBox.scrollIntoView({ block: 'start' });
      f.focus(); f.select();
    });
  });

  /* 이 매뉴얼에서 찾기: 일치하지 않는 장은 접고, 찾은 말은 표시 */
  var find = document.getElementById('find');
  if (!find) return;
  var state = document.getElementById('find-state');
  var empty = document.getElementById('find-empty');
  var chapters = [].slice.call(sheet.querySelectorAll('section.ik-chapter[data-chapter]'));
  var hideable = [].slice.call(sheet.querySelectorAll('.ik-div-chap, .ik-chapnav'));
  var clearMarks = function () {
    sheet.querySelectorAll('mark[data-find]').forEach(function (m) {
      var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize();
    });
  };
  var markIn = function (root, ts) {
    var words = [];
    ts.forEach(function (alts) { alts.forEach(function (a) { if (a) words.push(a); }); });
    if (!words.length) return;
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentNode.closest('script,style,svg,mark');
        return p ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      if (!re.test(n.nodeValue)) { re.lastIndex = 0; return; }
      re.lastIndex = 0;
      var frag = document.createDocumentFragment(), last = 0, s = n.nodeValue, m;
      while ((m = re.exec(s))) {
        frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var mk = document.createElement('mark'); mk.setAttribute('data-find', ''); mk.textContent = m[0]; frag.appendChild(mk);
        last = m.index + m[0].length;
      }
      frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  };
  var timer = null;
  var runFind = function () {
    clearMarks();
    var ts = terms(find.value);
    if (!ts.length) {
      chapters.forEach(function (c) { c.hidden = false; });
      hideable.forEach(function (h) { h.hidden = false; });
      links.forEach(function (a) { a.classList.remove('is-miss'); });
      ticks.forEach(function (a) { a.classList.remove('is-miss'); });
      spyLater();
      state.textContent = ''; empty.hidden = true; return;
    }
    var n = 0;
    chapters.forEach(function (c) {
      var ok = hits(c.textContent, ts);
      c.hidden = !ok;
      var a = map[c.id]; if (a) a.classList.toggle('is-miss', !ok);
      if (c.id in tickMap) ticks[tickMap[c.id]].classList.toggle('is-miss', !ok);
      if (ok) { n++; markIn(c, ts); c.querySelectorAll('.ik-qa').forEach(function (d) { if (hits(d.textContent, ts)) d.open = true; }); }
    });
    hideable.forEach(function (h) { h.hidden = true; });
    state.textContent = n ? n + '개 장에서 찾았습니다 · Esc로 지우기' : '';
    empty.hidden = n > 0;
    spyLater();
  };
  find.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runFind, 140); });
  find.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { find.value = ''; runFind(); }
    if (e.key === 'Enter') { var m = sheet.querySelector('mark[data-find]'); if (m) { e.preventDefault(); m.scrollIntoView({ block: 'center' }); } }
  });
  slashFocus(find);
  var params = new URLSearchParams(window.location.search);
  if (params.get('q')) { find.value = params.get('q'); runFind(); }
})();
