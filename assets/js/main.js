/* K.OTSUKA — main.js（依存なし）
   1. ヘッダーのスクロール状態  2. スマホメニュー  3. スクロール表示（IntersectionObserver 1本）
   4. スマホ固定CTA  5. 相談フォーム（メールソフトへ引き継ぎ）  6. 計測フック（data-track） */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. header */
  var header = document.querySelector('[data-header]');
  var spCta = document.querySelector('[data-sp-cta]');
  var hero = document.querySelector('.hero, .page-hero');
  // レイアウト値はスクロールのたびに読まず、読み込み・リサイズ時にだけ測る（強制リフロー対策）
  var limit = 320, docH = 0, vh = 0, ticking = false;
  // 読み進めた位置の線：CSS のスクロール連動アニメーションが使えないブラウザだけ JS で動かす
  var bar = document.querySelector('.scroll-progress');
  var cssProgress = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
  function measure() {
    limit = hero ? hero.offsetHeight * 0.6 : 320;
    docH = document.documentElement.scrollHeight;
    vh = window.innerHeight;
  }
  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (spCta) spCta.classList.toggle('is-visible', y > limit && (vh + y) < (docH - 160));
    if (bar && !cssProgress) bar.style.transform = 'scaleX(' + Math.min(1, y / Math.max(1, docH - vh)) + ')';
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); }, { passive: true });
  window.addEventListener('load', function () { measure(); onScroll(); });
  window.requestAnimationFrame(function () { measure(); update(); });
  if (spCta) document.body.classList.add('has-sp-cta');

  /* 2. mobile menu */
  var btn = document.querySelector('[data-menu-btn]');
  var nav = document.getElementById('gnav');
  function setMenu(open) {
    if (!btn || !header) return;
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.menu-label').textContent = open ? '閉じる' : 'メニュー';
    if (open) { var first = nav.querySelector('a'); if (first) first.focus(); }
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); btn.focus(); }
      // メニュー内でフォーカスを循環させる
      if (e.key === 'Tab' && header.classList.contains('is-open')) {
        var items = [btn].concat(Array.prototype.slice.call(nav.querySelectorAll('a')));
        var idx = items.indexOf(document.activeElement);
        if (e.shiftKey && idx <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && idx === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* 3. reveal（transform / opacity のみ。reduced-motion では即表示） */
  var targets = document.querySelectorAll('.reveal, [data-observe]');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (el) {
      // ファーストビュー（ヒーロー）は最初から見えている場所なので、スクロールを待たずに順に表示する
      if (el.closest('.hero')) { window.requestAnimationFrame(function () { el.classList.add('is-in'); }); return; }
      io.observe(el);
    });
  }

  /* 4b. 装飾：数字のカウントアップ。HTML には最終値が入っているので、JS なし・動きを減らす設定でも正しい数字が出る */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = null, dur = 1600;
        function tick(ts) {
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { el.textContent = '0'; cio.observe(el); });
  }

  /* 4c. 装飾：事業内容カードの光をマウスの位置に合わせる（タッチ操作では動かさない） */
  document.querySelectorAll('.svc8 a').forEach(function (a) {
    a.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = a.getBoundingClientRect();
      a.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      a.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* 4d. 装飾：背景のグラデーションの光は、画面に見えている間だけ動かす（画面外では止めて負荷を下げる） */
  var auroras = document.querySelectorAll('.aurora');
  if (auroras.length && !reduce && 'IntersectionObserver' in window) {
    var aio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); });
    }, { rootMargin: '80px 0px' });
    auroras.forEach(function (el) { aio.observe(el); });
  }

  /* 4e. 縦動画：画面に見えている間だけ自動再生（ミュート・ループ）。左下のボタンで再生／停止。
         停止ボタンで止めた動画は、スクロールで戻っても勝手に再生しない。
         「動きを減らす」設定の端末では自動再生せず、ボタンを押したときだけ再生する */
  var reels = document.querySelectorAll('[data-reel]');
  if (reels.length) {
    var setBtn = function (v, playing) {
      var btn = v.parentNode.querySelector('[data-reel-btn]');
      if (!btn) return;
      btn.classList.toggle('is-playing', playing);
      btn.querySelector('[data-reel-label]').textContent = playing ? '動画を一時停止' : '動画を再生';
    };
    var tryPlay = function (v) {
      var p = v.play();
      if (p && p.catch) p.catch(function () { setBtn(v, false); });
    };
    reels.forEach(function (v) {
      v.muted = true; // 自動再生の条件（音声なし）を確実にする
      v.addEventListener('play', function () { setBtn(v, true); });
      v.addEventListener('pause', function () { setBtn(v, false); });
      v.parentNode.querySelector('[data-reel-btn]').addEventListener('click', function () {
        if (v.paused) { v.userPaused = false; tryPlay(v); }
        else { v.userPaused = true; v.pause(); }
      });
    });
    // コンセプトムービー：音声オン／オフ（最初は必ず音声なし。オンにしたら止まっていれば再生する）
    document.querySelectorAll('[data-sound-btn]').forEach(function (btn) {
      var v = btn.closest('.movie-frame').querySelector('video');
      btn.addEventListener('click', function () {
        v.muted = !v.muted;
        btn.classList.toggle('is-on', !v.muted);
        btn.querySelector('[data-sound-label]').textContent = v.muted ? '音声をオンにする' : '音声をオフにする';
        if (!v.muted && v.paused) { v.userPaused = false; tryPlay(v); }
      });
    });
    if ('IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting) { if (!reduce && !v.userPaused && v.paused) tryPlay(v); }
          else if (!v.paused) v.pause(); // 画面外では止めて、通信と電池を節約
        });
      }, { threshold: 0.35 });
      reels.forEach(function (v) { rio.observe(v); });
    }
  }

  /* 5. 相談フォーム：サーバー送信は未実装（送信先確定後に差し替え）。
        入力内容を検証し、メールソフトの新規作成画面へ引き継ぐ。送信済みとは表示しない。 */
  var form = document.querySelector('[data-mail-form]');
  if (form) {
    var status = form.querySelector('[data-form-status]');
    var to = form.getAttribute('data-to');
    function fieldOf(el) { return el.closest('.field'); }
    function validate(el) {
      // 空白だけの入力・文字数不足は、入力方法に関わらず不可にする
      if (el.tagName === 'TEXTAREA' || el.type === 'text' || el.type === 'email' || el.type === 'tel') {
        var val = el.value.trim();
        el.setCustomValidity('');
        if (el.required && !val) el.setCustomValidity('required');
        else if (el.minLength > 0 && val && val.length < el.minLength) el.setCustomValidity('short');
      }
      var ok = el.checkValidity();
      var f = fieldOf(el);
      if (f) f.classList.toggle('is-invalid', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      return ok;
    }
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value || el.type === 'checkbox') validate(el); });
      el.addEventListener('input', function () { if (fieldOf(el) && fieldOf(el).classList.contains('is-invalid')) validate(el); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.querySelector('[name="website"]').value) return; // スパム対策（人には見えない欄）
      var els = Array.prototype.slice.call(form.querySelectorAll('input:not([type=hidden]), select, textarea'));
      var firstBad = null;
      els.forEach(function (el) { if (!validate(el) && !firstBad) firstBad = el; });
      if (firstBad) {
        status.hidden = false;
        status.className = 'form-status is-error';
        status.innerHTML = '<h3>入力内容をご確認ください</h3><p>赤字で表示している項目を修正してください。</p>';
        firstBad.focus();
        return;
      }
      var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
      var body = [
        '【ご相談の種類】' + v('topic'),
        '【会社名】' + v('company'),
        '【お名前】' + v('name'),
        '【メールアドレス】' + v('email'),
        '【電話番号】' + (v('tel') || '（未記入）'),
        '',
        '【ご相談内容】',
        v('message'),
        '',
        '―――',
        '有限会社K.OTSUKA ホームページの相談フォームから作成'
      ].join('\n');
      var subject = '【ご相談】' + v('topic') + '（' + v('company') + '）';
      var href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.hidden = false;
      status.className = 'form-status';
      status.innerHTML = '<h3>メールソフトで送信してください</h3>'
        + '<p>入力内容を引き継いだメールの作成画面を開きます。<strong>まだ送信は完了していません。</strong>メールソフトの「送信」を押すと当社に届きます。'
        + '画面が開かない場合は、下の内容をコピーして <a class="text-link" href="mailto:' + to + '">' + to + '</a> 宛てにお送りください。</p>'
        + '<pre></pre>';
      status.querySelector('pre').textContent = '件名：' + subject + '\n\n' + body;
      status.setAttribute('tabindex', '-1');
      status.focus();
      track('form_mail_compose', { topic: v('topic') }); // 本文・氏名は計測に送らない
      window.location.href = href;
    });
  }

  /* 6. 計測フック：GA4（gtag）/ Microsoft Clarity が読み込まれているときだけ送る（個人情報は送らない）。
        タグは本番用ビルドで ID を設定したときだけ出力される（build.mjs の ANALYTICS） */
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    if (typeof window.clarity === 'function') window.clarity('event', name);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-track]');
    if (a) track('contact_click', { method: a.getAttribute('data-track'), page: location.pathname });
  });
})();
