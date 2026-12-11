/* Единая форма заявки «По рекомендации».
   Отправляет заявку в ту же облачную функцию, что и alimenty.html,
   поэтому письмо приходит в едином формате (с UTM, yclid, ClientID).
   Использование: RekoLead.mount(element, {topic, answers, onSuccess}) */
(function () {
  var ENDPOINT = 'https://functions.yandexcloud.net/d4edv2kovfk0aumqr376';
  var METRIKA = 110730303;
  var seq = 0;

  var ad = {
    client_id: '',
    yclid: new URLSearchParams(location.search).get('yclid') || '',
    landing_url: location.href,
    referrer: document.referrer || ''
  };
  function readClientId(cb) {
    try { ym(METRIKA, 'getClientID', function (id) { if (id) ad.client_id = String(id); if (cb) cb(); }); }
    catch (e) { if (cb) cb(); }
  }
  readClientId();

  function goal(name, params) {
    try { if (typeof ym === 'function') ym(METRIKA, 'reachGoal', name, params); } catch (e) {}
  }
  function utm() {
    var p = new URLSearchParams(location.search), o = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { o[k] = p.get(k) || ''; });
    return o;
  }
  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 11 && (d[0] === '7' || d[0] === '8')) d = '7' + d.slice(1);
    return d.length === 11 && d[0] === '7' ? '+' + d : '';
  }
  function maskPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8' || d[0] === '7') d = '7' + d.slice(1); else d = '7' + d;
    d = d.slice(0, 11);
    var o = '+7';
    if (d.length > 1) o += ' (' + d.slice(1, 4);
    if (d.length >= 4) o += ')';
    if (d.length > 4) o += ' ' + d.slice(4, 7);
    if (d.length > 7) o += '-' + d.slice(7, 9);
    if (d.length > 9) o += '-' + d.slice(9, 11);
    return o;
  }
  function injectCss() {
    if (document.getElementById('reko-lead-css')) return;
    var s = document.createElement('style');
    s.id = 'reko-lead-css';
    s.textContent =
      '.rl{max-width:520px;margin:0 auto;text-align:left;font-family:inherit}' +
      '.rl label.rl-l{display:block;font-size:13px;font-weight:600;color:#c8d0dc;margin:14px 0 6px}' +
      '.rl input[type=text],.rl input[type=tel],.rl select{width:100%;box-sizing:border-box;padding:12px 14px;font:inherit;font-size:15px;color:#f4f1ea;background:#16243b;border:1px solid rgba(255,255,255,.14);border-radius:10px;outline:none}' +
      '.rl input:focus,.rl select:focus{border-color:#c9a84c}' +
      '.rl .rl-c{display:flex;gap:10px;align-items:flex-start;margin-top:16px;font-size:12.5px;line-height:1.55;color:#a9b4c7}' +
      '.rl .rl-c input{margin-top:3px;width:16px;height:16px;flex-shrink:0;accent-color:#c9a84c}' +
      '.rl .rl-c a{color:#c9a84c}' +
      '.rl .rl-b{width:100%;margin-top:18px;padding:14px;border:0;border-radius:999px;background:#c9a84c;color:#1a1306;font-weight:700;font-size:15px;cursor:pointer}' +
      '.rl .rl-b:disabled{opacity:.6;cursor:default}' +
      '.rl .rl-e{display:none;margin-top:12px;font-size:13px;color:#ff8a80;line-height:1.5}' +
      '.rl .rl-hp{position:absolute;left:-9999px;opacity:0;height:0;width:0}';
    document.head.appendChild(s);
  }

  function mount(target, opts) {
    if (!target) return;
    injectCss();
    opts = opts || {};
    var id = 'rl' + (++seq);
    var dirs = opts.directions || null;
    target.innerHTML =
      '<form class="rl" novalidate autocomplete="on">' +
      '<label class="rl-l" for="' + id + 'n">Ваше имя</label>' +
      '<input type="text" id="' + id + 'n" name="name" autocomplete="given-name" maxlength="80">' +
      '<label class="rl-l" for="' + id + 'p">Телефон (WhatsApp / Telegram)</label>' +
      '<input type="tel" id="' + id + 'p" name="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__">' +
      (dirs ? '<label class="rl-l" for="' + id + 'd">Что вас интересует</label>' +
        '<select id="' + id + 'd" name="direction"><option value="">Выберите направление</option>' +
        dirs.map(function (d) { return '<option>' + d + '</option>'; }).join('') + '</select>' : '') +
      '<input class="rl-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="rl-c"><input type="checkbox" id="' + id + 'c"><label for="' + id + 'c">Я соглашаюсь с ' +
      '<a href="/privacy-policy.html" target="_blank" rel="noopener">Политикой конфиденциальности</a> и даю ' +
      '<a href="/consent-personal-data.html" target="_blank" rel="noopener">согласие на обработку персональных данных</a></label></div>' +
      '<div class="rl-e" role="alert"></div>' +
      '<button type="submit" class="rl-b">' + (opts.submitLabel || 'Отправить заявку') + '</button>' +
      '</form>';

    var form = target.querySelector('form');
    var nameEl = form.querySelector('[name=name]');
    var telEl = form.querySelector('[name=tel]');
    var dirEl = form.querySelector('[name=direction]');
    var hp = form.querySelector('[name=website]');
    var chk = form.querySelector('input[type=checkbox]');
    var err = form.querySelector('.rl-e');
    var btn = form.querySelector('.rl-b');
    var busy = false;

    telEl.addEventListener('input', function () { telEl.value = maskPhone(telEl.value); });

    function fail(msg, el) { err.textContent = msg; err.style.display = 'block'; if (el) el.focus(); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      err.style.display = 'none';
      var name = nameEl.value.trim();
      var phone = normPhone(telEl.value);
      var direction = dirEl ? dirEl.value : '';
      if (!name) return fail('Пожалуйста, укажите ваше имя.', nameEl);
      if (!phone) return fail('Введите корректный российский номер телефона.', telEl);
      if (dirEl && !direction) return fail('Выберите, с чем нужна помощь.', dirEl);
      if (!chk.checked) return fail('Для отправки нужно согласие на обработку персональных данных.', chk);

      busy = true; btn.disabled = true; btn.textContent = 'Отправляем…';
      var finish = function () {
        var base = typeof opts.answers === 'function' ? opts.answers() : (opts.answers || {});
        var answers = {};
        Object.keys(base || {}).forEach(function (k) { if (base[k]) answers[k] = base[k]; });
        if (direction) answers.direction = direction;
        var topic = direction || (typeof opts.topic === 'function' ? opts.topic() : opts.topic);
        var payload = {
          topic: topic || 'Общая заявка',
          source_page: opts.sourcePage || location.pathname,
          name: name,
          contact: phone,
          city: '',
          answers: answers,
          utm: utm(),
          consent: true,
          website: hp.value || '',
          submitted_at: new Date().toISOString(),
          client_id: ad.client_id,
          yclid: ad.yclid,
          landing_url: ad.landing_url,
          referrer: ad.referrer
        };
        fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            busy = false; btn.disabled = false; btn.textContent = opts.submitLabel || 'Отправить заявку';
            if (d && d.ok) {
              goal('lead'); if (opts.goal) goal(opts.goal, { form_type: topic });
              form.reset();
              if (typeof opts.onSuccess === 'function') opts.onSuccess(d);
            } else fail('Не удалось отправить заявку. Попробуйте ещё раз или напишите в Telegram: t.me/a_likhacheva2026');
          })
          .catch(function () {
            busy = false; btn.disabled = false; btn.textContent = opts.submitLabel || 'Отправить заявку';
            fail('Ошибка соединения. Проверьте интернет и попробуйте ещё раз или напишите в Telegram: t.me/a_likhacheva2026');
          });
      };
      if (ad.client_id) finish();
      else {
        var done = false, t = setTimeout(function () { if (!done) { done = true; finish(); } }, 1500);
        readClientId(function () { if (!done) { done = true; clearTimeout(t); finish(); } });
      }
    });
  }

  window.RekoLead = { mount: mount };
})();
