/* Бизибордум · редизайн 2026 — интерактив прототипа (без зависимостей) */
(function () {
  'use strict';

  /* Always open pages at the top (no browser scroll restoration / anchor-like jumps) */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) {
    const scrollPageTop = () => {
      try {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
      } catch (e) {}
    };
    scrollPageTop();
    requestAnimationFrame(() => { scrollPageTop(); requestAnimationFrame(scrollPageTop); });
    setTimeout(scrollPageTop, 60);
    setTimeout(scrollPageTop, 250);
    window.addEventListener('load', scrollPageTop, { once: true });
    window.addEventListener('pageshow', () => {
      scrollPageTop();
      setTimeout(scrollPageTop, 60);
      setTimeout(scrollPageTop, 300);
    });
  }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const nf = new Intl.NumberFormat('ru-RU');
  const money = (n) => nf.format(Math.round(n)) + '\u00A0₽';

  /* ---------- Toast ---------- */
  let toastEl, toastTimer;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      toastEl.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
      document.body.appendChild(toastEl);
    }
    $('span', toastEl).textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  /* ---------- Modal dialogs ---------- */
  const CITIES = ["Москва","Санкт-Петербург","Архангельск","Астрахань","Балашиха","Барнаул","Белгород","Брянск","Видное","Владимир","Волгоград","Волжский","Вологда","Волоколамск","Воронеж","Воскресенск","Дедовск","Дзержинский","Дмитров","Долгопрудный","Домодедово","Дубна","Егорьевск","Екатеринбург","Жуковский","Иваново","Ивантеевка","Ижевск","Иркутск","Казань","Калининград","Калуга","Кашира","Кемерово","Киров","Клин","Коломна","Королёв","Кострома","Котельники","Красногорск","Краснодар","Красноярск","Курск","Липецк","Лобня","Лыткарино","Люберцы","Магнитогорск","Мытищи","Набережные Челны","Наро-Фоминск","Нижнекамск","Нижний Новгород","Новороссийск","Новокузнецк","Новосибирск","Ногинск","Одинцово","Омск","Оренбург","Орехово-Зуево","Орёл","Павловский Посад","Пенза","Пермь","Петрозаводск","Подольск","Псков","Пушкино","Раменское","Реутов","Ростов-на-Дону","Рязань","Самара","Саранск","Саратов","Севастополь","Сергиев Посад","Серпухов","Симферополь","Смоленск","Солнечногорск","Сочи","Ставрополь","Ступино","Сыктывкар","Таганрог","Тамбов","Тверь","Тольятти","Томск","Тула","Тюмень","Ульяновск","Уфа","Фрязино","Химки","Чебоксары","Челябинск","Череповец","Чехов","Чита","Щёлково","Электросталь","Ярославль","Южно-Сахалинск"];
  const CITY_KEY = 'bizibordum-city-v1';
  let currentCity = 'Москва';
  try {
    const savedCity = localStorage.getItem(CITY_KEY);
    if (savedCity && CITIES.includes(savedCity)) currentCity = savedCity;
  } catch (e) {}
  const escHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const normText = (value) => String(value || '').replace(/\s+/g, ' ').trim();

  function applyCity(city) {
    if (!CITIES.includes(city)) return;
    currentCity = city;
    try { localStorage.setItem(CITY_KEY, city); } catch (e) {}
    $$('.topbar__city').forEach((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node, last = null;
      while ((node = walker.nextNode())) { if (node.nodeValue.trim()) last = node; }
      if (last) last.nodeValue = city;
      else el.appendChild(document.createTextNode(city));
    });
    $$('.delivery-card b').forEach((el) => { el.textContent = 'Доставка: ' + city; });
    $$('.drawer__contacts small').forEach((el) => { el.textContent = 'По будням с 9:00 до 18:00 · ' + city; });
  }
  applyCity(currentCity);

  function productFromTrigger(trigger) {
    const card = trigger && trigger.closest('.product-card');
    if (card) {
      const titleEl = $('.product-card__title', card);
      const title = titleEl ? normText(titleEl.textContent) : '';
      if (title) {
        const img = $('.product-card__media img', card);
        const price = $('.price', card);
        return { title, img: img ? (img.getAttribute('src') || '') : '', price: price ? normText(price.textContent) : '' };
      }
    }
    const mainImg = $('[data-gallery-main]');
    if (mainImg) {
      const h1 = $('.p-head h1') || $('main h1');
      if (h1 && normText(h1.textContent)) {
        const price = $('.buybox__price .price') || $('.buybox .price');
        return { title: normText(h1.textContent), img: mainImg.getAttribute('src') || '', price: price ? normText(price.textContent) : '' };
      }
    }
    return null;
  }
  const productSummaryHtml = (product) => {
    if (!product) return '';
    return `<div class="modal-product">${product.img ? `<span class="modal-product__img"><img src="${escHtml(product.img)}" alt=""></span>` : ''}<span class="modal-product__info"><b>${escHtml(product.title)}</b>${product.price ? `<span>${escHtml(product.price)}</span>` : ''}</span></div>`;
  };

  const MODAL_SUCCESS_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const CONSENT_HTML = '<div class="field"><label class="check-row"><input type="checkbox" name="consent"><span>Согласен(на) с <a href="policy.html">политикой обработки персональных данных</a></span></label></div>';
  const modalHead = (title, sub, eyebrow) => `<div class="modal-head">${eyebrow ? `<span class="modal-eyebrow">${escHtml(eyebrow)}</span>` : ''}<h2 class="modal-title" id="modal-title">${escHtml(title)}</h2>${sub ? `<p class="modal-sub">${sub}</p>` : ''}</div>`;
  const fieldHtml = (label, inputHtml) => `<div class="field"><label>${escHtml(label)}</label>${inputHtml}</div>`;
  const phoneInputHtml = (id) => `<input type="tel" inputmode="tel" autocomplete="tel" id="${id}" name="phone" placeholder="+7 (___) ___-__-__" maxlength="18">`;

  const REVIEW_SELECT = '<div class="field"><label for="m-review-product">Товар</label><select id="m-review-product" name="product"><option value="Бизиборд домик Смайлики на ферме со светом 29х35 см">Бизиборд домик Смайлики на ферме со светом 29х35 см</option><option value="Бизиборд дом Смайлики в городе 29х36 см со светом">Бизиборд дом Смайлики в городе 29х36 см со светом</option><option value="Бизиборд домик Карусель 30х35 см со светом">Бизиборд домик Карусель 30х35 см со светом</option><option value="Мягкий бизиборд домик «Домашние животные» 20х25 см">Мягкий бизиборд домик «Домашние животные» 20х25 см</option><option value="О магазине в целом">О магазине в целом</option></select></div>';
  const ratingHtml = '<fieldset class="field rating-field"><legend>Ваша оценка</legend><div class="rating-input">' + [1, 2, 3, 4, 5].map((n) => `<input type="radio" id="m-star-${n}" name="rating" value="${n}"${n === 5 ? ' checked' : ''}><label for="m-star-${n}" data-value="${n}">★</label>`).join('') + '</div></fieldset>';

  const QUIZ_STEPS = [
    { key: 'age', title: 'Сколько лет ребёнку?', options: [['1-2', '1–2 года'], ['3-4', '3–4 года'], ['5-7', '5–7 лет']] },
    { key: 'place', title: 'Куда нужен бизиборд?', options: [['home', 'Домой, для игры'], ['dou', 'В детский сад или ДОУ'], ['gift', 'В подарок']] },
    { key: 'budget', title: 'Какой бюджет вам подходит?', options: [['low', 'До 5 000 ₽'], ['mid', '5 000 – 15 000 ₽'], ['high', 'От 15 000 ₽']] }
  ];
  const QUIZ_PRODUCTS = {
    etbd0506: { title: 'Бизиборд домик Смайлики на ферме со светом 29х35 см', price: '4 990 ₽', img: 'etbd0506-952x952.jpg' },
    etbd0601: { title: 'Бизиборд дом Смайлики в городе 29х36 см со светом', price: '4 490 ₽', img: 'etbd0601-460x460.jpg' },
    etbd0602: { title: 'Бизиборд дом развивающий Лапки 25х29 см', price: '3 490 ₽', img: 'etbd0602-460x460.jpg' },
    etbd0507: { title: 'Бизиборд домик Смайлики на аттракционе со светом', price: '4 990 ₽', img: 'etbd0507-460x460.jpg' },
    etbd0503: { title: 'Бизиборд домик Смайлики на паровозике со светом', price: '4 990 ₽', img: 'etbd0503-460x460.jpg' },
    W007: { title: 'Бизиборд премиум односторонний Питайя 60х90 см', price: '9 490 ₽', img: 'W007-460x460.jpg' },
    W005: { title: 'Бизиборд люкс с магнитно-меловой доской Голубика 50х60 см', price: '8 890 ₽', img: 'W005-636x636.jpg' },
    bzh11: { title: 'Тактильно-развивающая панель «Гусеница Жужа»', price: '150 600 ₽', img: 'bzh11-460x460.jpg' }
  };

  let modalRoot, modalCard, modalBody;
  let modalActive = null;
  let modalLastFocus = null;

  function ensureModalRoot() {
    if (modalRoot) return;
    modalRoot = document.createElement('div');
    modalRoot.className = 'modal-layer';
    modalRoot.setAttribute('aria-hidden', 'true');
    modalRoot.setAttribute('inert', '');
    modalRoot.innerHTML = '<div class="modal-scrim" data-modal-dismiss></div><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1"><button class="icon-btn icon-btn--surface modal-card__close" type="button" data-modal-dismiss aria-label="Закрыть окно"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="modal-card__body" data-modal-body></div></div>';
    document.body.append(modalRoot);
    modalCard = $('.modal-card', modalRoot);
    modalBody = $('[data-modal-body]', modalRoot);
    modalRoot.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-dismiss]')) { closeModal(); return; }
      const switcher = e.target.closest('[data-modal-switch]');
      if (switcher) {
        e.preventDefault();
        const ctx = modalActive && modalActive.ctx ? modalActive.ctx : {};
        openModal(switcher.dataset.modalSwitch, ctx);
      }
    });
  }

  function setModalContent(html, wide) {
    ensureModalRoot();
    modalCard.classList.toggle('modal-card--wide', Boolean(wide));
    modalBody.innerHTML = html;
    modalBody.scrollTop = 0;
  }

  function buildModal(type, ctx) {
    const product = productFromTrigger(ctx.trigger);
    if (type === 'callback') {
      return modalHead('Заказать обратный звонок', 'Перезвоним в течение 30 минут в рабочее время — по будням с 9:00 до 18:00.') +
        '<form class="modal-form" novalidate>' +
        fieldHtml('Как к вам обращаться?', '<input type="text" id="m-cb-name" name="name" placeholder="Ваше имя" autocomplete="name">') +
        fieldHtml('Телефон', phoneInputHtml('m-cb-phone')) +
        CONSENT_HTML +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Заказать звонок</button></form>';
    }
    if (type === 'oneclick') {
      return modalHead('Купить в один клик', 'Оформление займёт минуту: перезвоним, уточним детали и оформим заказ.') +
        productSummaryHtml(product) +
        '<form class="modal-form" novalidate>' +
        fieldHtml('Как к вам обращаться?', '<input type="text" id="m-oc-name" name="name" placeholder="Ваше имя" autocomplete="name">') +
        fieldHtml('Телефон', phoneInputHtml('m-oc-phone')) +
        CONSENT_HTML +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Оформить заказ</button></form>';
    }
    if (type === 'discount') {
      return modalHead('Хочу скидку', 'Выберите размер скидки — рассмотрим заявку и перезвоним в течение 30 минут в рабочее время.') +
        productSummaryHtml(product) +
        '<form class="modal-form" novalidate>' +
        '<fieldset class="field"><legend>Размер скидки</legend><div class="option-group option-group--two"><label class="option-pill"><input type="radio" name="discount" value="3%" checked><span>3 %</span></label><label class="option-pill"><input type="radio" name="discount" value="5%"><span>5 %</span></label></div></fieldset>' +
        fieldHtml('Как к вам обращаться?', '<input type="text" id="m-ds-name" name="name" placeholder="Ваше имя" autocomplete="name">') +
        fieldHtml('Телефон', phoneInputHtml('m-ds-phone')) +
        CONSENT_HTML +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Запросить скидку</button></form>';
    }
    if (type === 'credit') {
      const check = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
      return modalHead('Онлайн-кредит', 'Получите товар сейчас, а платите по частям — раз в месяц.') +
        productSummaryHtml(product) +
        '<div class="credit-info">' +
        `<div class="credit-info__item">${check}<div><b>Срок 6 или 12 месяцев</b><span>Выберите удобный ежемесячный платёж.</span></div></div>` +
        `<div class="credit-info__item">${check}<div><b>Первый месяц — без процентов</b><span>30 дней без процентов и переплат.</span></div></div>` +
        `<div class="credit-info__item">${check}<div><b>Оформление онлайн</b><span>После подтверждения заказа менеджер пришлёт ссылку на оплату в Яндекс Кассе.</span></div></div>` +
        '</div>' +
        '<p class="modal-note">При оформлении заказа выберите способ оплаты «Онлайн-кредит» — менеджер поможет всё оформить.</p>' +
        '<div class="modal-actions"><button class="btn btn-primary btn-lg btn-block" type="button" data-modal-switch="oneclick">Оформить заявку</button><a class="btn btn-secondary btn-lg btn-block" href="delivery.html">Условия доставки и оплаты</a></div>';
    }
    if (type === 'review' || type === 'review-photo') {
      const photo = type === 'review-photo';
      const head = photo
        ? modalHead('Отправить фото отзыв', 'Расскажите о покупке и приложите фото — после публикации вернём 279 ₽ на карту.', 'Кешбэк 279 ₽')
        : modalHead('Оставить отзыв', 'Расскажите, как вам бизиборд — отзыв поможет другим родителям выбрать.');
      const productBlock = product ? productSummaryHtml(product) : REVIEW_SELECT;
      const photoField = photo
        ? '<div class="field"><span class="field-label">Фото отзыва</span><label class="file-drop"><input class="sr-only" type="file" name="photo" accept="image/*" multiple><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span><b>Добавить фото</b><span data-file-names>Нажмите, чтобы выбрать фото</span></span></label></div>'
        : '';
      return head + productBlock +
        '<form class="modal-form" novalidate>' +
        ratingHtml +
        '<div class="field"><label for="m-rv-plus">Достоинства</label><textarea id="m-rv-plus" name="plus" rows="2" placeholder="Что понравилось? Например: качественная сборка, яркие детали"></textarea></div>' +
        '<div class="field"><label for="m-rv-minus">Недостатки</label><textarea id="m-rv-minus" name="minus" rows="2" placeholder="Если недостатков нет — оставьте поле пустым"></textarea></div>' +
        '<div class="field"><label for="m-rv-text">Ваш отзыв</label><textarea id="m-rv-text" name="text" rows="4" placeholder="Напишите ваш отзыв"></textarea></div>' +
        fieldHtml('Ваше имя', '<input type="text" id="m-rv-name" name="name" placeholder="Введите имя" autocomplete="name">') +
        photoField + CONSENT_HTML +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Отправить отзыв</button></form>';
    }
    if (type === 'city') {
      const list = CITIES.map((city) => `<button class="city-list__item${city === currentCity ? ' is-active' : ''}" type="button" data-city="${escHtml(city)}">${escHtml(city)}</button>`).join('');
      return modalHead('Ваш город', `Сейчас выбран: <b>${escHtml(currentCity)}</b>. От города зависят сроки и стоимость доставки.`) +
        '<div class="city-search"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="text" data-city-search placeholder="Начните вводить название города" aria-label="Поиск города" autocomplete="off"></div>' +
        `<div class="city-list" data-city-list>${list}</div>` +
        '<p class="city-empty" data-city-empty hidden>Город не найден. Попробуйте другое название.</p>';
    }
    if (type === 'quiz') {
      return modalHead('Подбор бизиборда', 'Ответьте на 3 вопроса — подберём бизиборд под возраст и интересы ребёнка.') + '<div data-quiz></div>';
    }
    if (type === 'question') {
      return modalHead('Задать вопрос', 'Напишите вопрос о товаре, доставке или заказе — ответим в течение рабочего дня.') +
        '<form class="modal-form" novalidate>' +
        fieldHtml('Ваше имя', '<input type="text" id="m-q-name" name="name" placeholder="Введите имя" autocomplete="name">') +
        '<div class="field"><label for="m-q-text">Ваш вопрос</label><textarea id="m-q-text" name="question" rows="4" placeholder="Напишите ваш вопрос"></textarea></div>' +
        '<button class="btn btn-primary btn-lg btn-block" type="submit">Отправить вопрос</button></form>' +
        '<div class="modal-question-callback"><p class="modal-note">Хотите быстрее? Закажите звонок — менеджер ответит на вопрос по телефону.</p><button class="btn btn-secondary btn-lg btn-block" type="button" data-modal-switch="callback">Заказать звонок</button></div>';
    }
    if (type === 'catalog-filters') {
      const sourcePanel = $('.catalog-layout .filter-panel') || $('.filter-panel');
      return modalHead('Фильтры', 'Отметьте подходящие параметры и нажмите «Применить».') +
        `<div class="modal-filters"><aside class="filter-panel" aria-label="Фильтры каталога">${sourcePanel ? sourcePanel.innerHTML : ''}</aside></div>`;
    }
    if (type === 'catalog-sort') {
      const select = $('#catalog-sort');
      const options = select ? $$('option', select) : [];
      const currentIndex = select ? select.selectedIndex : 0;
      return modalHead('Сортировка', 'Выберите, в каком порядке показать товары.') +
        '<div class="sort-options" role="radiogroup" aria-label="Сортировка товаров">' +
        options.map((opt, i) => `<label class="sort-option"><input type="radio" name="catalog-sort-sheet" value="${i}"${i === currentIndex ? ' checked' : ''}><span>${escHtml(opt.textContent)}</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></label>`).join('') +
        '</div>';
    }
    return '';
  }

  function setFieldError(input, message) {
    const host = input.closest('.field') || input.closest('.check-row') || input.parentElement;
    if (!host) return;
    input.setAttribute('aria-invalid', 'true');
    let err = host.querySelector('.field-error');
    if (!err) { err = document.createElement('span'); err.className = 'field-error'; host.appendChild(err); }
    err.textContent = message;
  }
  function clearFieldError(input) {
    const host = input.closest('.field') || input.closest('.check-row') || input.parentElement;
    if (!host) return;
    input.removeAttribute('aria-invalid');
    const err = host.querySelector('.field-error');
    if (err) err.remove();
  }
  function bindPhoneInput(input) {
    input.addEventListener('input', () => {
      let digits = input.value.replace(/\D/g, '');
      if (!digits) { input.value = ''; return; }
      if (digits[0] === '8') digits = '7' + digits.slice(1);
      if (digits[0] !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);
      let out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 4) out += ')';
      if (digits.length > 4) out += ' ' + digits.slice(4, 7);
      if (digits.length > 7) out += '-' + digits.slice(7, 9);
      if (digits.length > 9) out += '-' + digits.slice(9, 11);
      input.value = out;
    });
  }
  const formField = (form, name) => form.querySelector(`[name="${name}"]`);
  function validateLeadForm(form) {
    const errors = [];
    const name = formField(form, 'name');
    if (name && !name.value.trim()) errors.push({ input: name, message: 'Укажите, как к вам обращаться' });
    const phone = formField(form, 'phone');
    if (phone && !/^7\d{10}$/.test(phone.value.replace(/\D/g, ''))) errors.push({ input: phone, message: 'Введите телефон полностью: +7 (___) ___-__-__' });
    const consent = formField(form, 'consent');
    if (consent && !consent.checked) errors.push({ input: consent, message: 'Отметьте согласие на обработку персональных данных' });
    return errors;
  }
  function attachModalForm(form, validate, onSuccess) {
    $$('input[type="tel"]', form).forEach(bindPhoneInput);
    form.addEventListener('input', (e) => { if (e.target.matches('input, textarea, select')) clearFieldError(e.target); });
    form.addEventListener('change', (e) => {
      if (e.target.matches('input[type="checkbox"], select, input[type="file"], input[type="radio"]')) clearFieldError(e.target);
      if (e.target.matches('input[type="file"]')) {
        const names = $('[data-file-names]', form);
        if (names) {
          const files = Array.from(e.target.files || []);
          names.textContent = files.length ? files.map((file) => file.name).join(', ') : 'Нажмите, чтобы выбрать фото';
        }
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      $$('.field-error', form).forEach((el) => el.remove());
      $$('[aria-invalid="true"]', form).forEach((el) => el.removeAttribute('aria-invalid'));
      const errors = validate(form) || [];
      if (errors.length) {
        errors.forEach(({ input, message }) => setFieldError(input, message));
        const first = errors[0].input;
        if (first && first.focus) first.focus();
        return;
      }
      onSuccess(form);
    });
  }
  function showModalSuccess(title, text) {
    const photoWide = modalActive ? modalActive.wide : false;
    setModalContent(modalHead(title, '') + `<div class="modal-success"><span class="modal-success__icon">${MODAL_SUCCESS_ICON}</span><p>${escHtml(text)}</p><button class="btn btn-primary btn-lg btn-block" type="button" data-modal-dismiss>Хорошо</button></div>`, photoWide);
    const ok = $('.modal-success [data-modal-dismiss]', modalBody);
    if (ok) ok.focus({ preventScroll: true });
    else modalCard.focus({ preventScroll: true });
  }

  function initCityModal() {
    const search = $('[data-city-search]', modalBody);
    const list = $('[data-city-list]', modalBody);
    const empty = $('[data-city-empty]', modalBody);
    if (!search || !list) return;
    search.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      let shown = 0;
      $$('.city-list__item', list).forEach((btn) => {
        const visible = !query || btn.dataset.city.toLowerCase().includes(query);
        btn.hidden = !visible;
        if (visible) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
    list.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-city]');
      if (!btn) return;
      applyCity(btn.dataset.city);
      closeModal();
      toast('Город: ' + currentCity);
    });
  }

  function initQuizModal() {
    const host = $('[data-quiz]', modalBody);
    if (!host) return;
    const state = { step: 0, answers: {} };
    const renderStep = () => {
      const step = QUIZ_STEPS[state.step];
      const bars = QUIZ_STEPS.map((_, i) => `<span${i <= state.step ? ' class="is-on"' : ''}></span>`).join('');
      host.innerHTML = `<div class="quiz-progress" aria-hidden="true">${bars}</div><p class="quiz-question" data-quiz-title tabindex="-1">${escHtml(step.title)}</p><div class="quiz-options">${step.options.map(([value, label]) => `<button class="quiz-option" type="button" data-quiz-value="${value}"><span>${escHtml(label)}</span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('')}</div>${state.step > 0 ? '<button class="btn btn-secondary btn-block quiz-back" type="button" data-quiz-back>Назад</button>' : ''}`;
      $$('[data-quiz-value]', host).forEach((btn) => {
        btn.addEventListener('click', () => {
          state.answers[step.key] = btn.dataset.quizValue;
          state.step++;
          render();
        });
      });
      const back = $('[data-quiz-back]', host);
      if (back) back.addEventListener('click', () => { state.step--; render(); });
      const title = $('[data-quiz-title]', host);
      if (title) title.focus({ preventScroll: true });
    };
    const renderResult = () => {
      const a = state.answers;
      let ids, title, note;
      if (a.place === 'dou') {
        ids = ['bzh11', 'etbd0601'];
        title = 'Для детского сада подойдут настенные панели и домики';
        note = 'Обратите внимание на крупные тактильные панели и прочные бизиборды-домики для группы.';
      } else if (a.budget === 'high') {
        ids = ['W007', 'W005'];
        title = 'Вам подойдут премиальные бизиборды';
        note = 'Большие бизиборды с магнитной доской и насыщенной игровой зоной — надолго увлекут ребёнка.';
      } else if (a.age === '1-2') {
        ids = ['etbd0506', 'etbd0602'];
        title = 'Вам подойдут простые бизиборды-домики';
        note = 'Для малышей важны крупные детали, безопасные материалы и знакомые сюжеты.';
      } else if (a.age === '5-7') {
        ids = ['etbd0507', 'etbd0503'];
        title = 'Вам подойдут бизиборды с сюжетной игрой';
        note = 'Ребёнку постарше интересны шестерёнки, лабиринты, сортеры и подвижные элементы.';
      } else {
        ids = ['etbd0506', 'etbd0601'];
        title = 'Вам подойдут бизиборды-домики со светом';
        note = 'Это наши популярные модели для дома и подарка — с яркими деталями и безопасной сборкой.';
      }
      host.innerHTML = `<p class="quiz-question">${escHtml(title)}</p><p class="modal-sub">${escHtml(note)}</p><div class="quiz-result">${ids.map((id) => { const p = QUIZ_PRODUCTS[id]; return `<a class="quiz-result__item" href="product.html"><img src="assets/img/${p.img}" alt="" loading="lazy"><div class="quiz-result__info"><b>${escHtml(p.title)}</b><span>${escHtml(p.price)}</span></div></a>`; }).join('')}</div><div class="modal-actions"><a class="btn btn-primary btn-lg btn-block" href="catalog.html">Смотреть каталог</a><button class="btn btn-secondary btn-lg btn-block" type="button" data-modal-switch="callback">Задать вопрос менеджеру</button></div><button class="btn btn-ghost quiz-restart" type="button" data-quiz-restart>Пройти тест заново</button>`;
      const restart = $('[data-quiz-restart]', host);
      if (restart) restart.addEventListener('click', () => { state.step = 0; state.answers = {}; render(); });
      const titleEl = $('.quiz-question', host);
      if (titleEl) { titleEl.setAttribute('tabindex', '-1'); titleEl.focus({ preventScroll: true }); }
    };
    const render = () => { if (state.step >= QUIZ_STEPS.length) renderResult(); else renderStep(); };
    render();
  }

  function initCatalogFiltersModal() {
    const panel = $('.filter-panel', modalBody);
    const source = $('.catalog-layout .filter-panel');
    if (!panel) return;
    syncFilterState(source, panel);
    $$('.filter-more', panel).forEach((btn) => {
      btn.addEventListener('click', () => {
        const hidden = btn.parentElement.querySelector('.filter-hidden');
        if (!hidden) return;
        const open = hidden.hidden;
        hidden.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? 'Свернуть' : 'Показать ещё';
      });
    });
    const reset = $('[data-filter-reset]', panel);
    if (reset) reset.addEventListener('click', () => {
      resetFilterPanel(panel);
      resetFilterPanel(source);
      toast('Фильтры сброшены');
    });
    const apply = $('.filter-actions .btn-primary', panel);
    if (apply) apply.addEventListener('click', () => {
      syncFilterState(panel, source);
      const message = apply.dataset.demoMessage || 'Фильтры применены';
      closeModal();
      toast(message);
    });
  }

  function initCatalogSortModal() {
    const select = $('#catalog-sort');
    $$('input[name="catalog-sort-sheet"]', modalBody).forEach((input) => {
      const apply = () => {
        if (select) {
          select.selectedIndex = Number(input.value);
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        closeModal();
      };
      input.addEventListener('change', apply);
      input.addEventListener('click', apply);
    });
  }

  function initModal(type, ctx) {
    if (type === 'city') { initCityModal(); return; }
    if (type === 'quiz') { initQuizModal(); return; }
    if (type === 'catalog-filters') { initCatalogFiltersModal(); return; }
    if (type === 'catalog-sort') { initCatalogSortModal(); return; }
    const form = $('.modal-form', modalBody);
    if (!form) return;
    if (type === 'callback') {
      attachModalForm(form, validateLeadForm, () => showModalSuccess('Спасибо за заявку!', 'Мы свяжемся с вами в течение 30 минут в рабочее время (по будням с 9:00 до 18:00).'));
    } else if (type === 'oneclick') {
      attachModalForm(form, validateLeadForm, () => showModalSuccess('Заявка отправлена!', 'Перезвоним в течение 15 минут в рабочее время, уточним детали и оформим заказ.'));
    } else if (type === 'discount') {
      attachModalForm(form, validateLeadForm, () => showModalSuccess('Заявка на скидку отправлена!', 'Мы свяжемся с вами в течение 30 минут в рабочее время и согласуем возможные варианты скидки.'));
    } else if (type === 'review' || type === 'review-photo') {
      const ratingInputs = $$('.rating-input input', form);
      const ratingLabels = $$('.rating-input label', form);
      const syncRating = () => {
        const checked = $('.rating-input input:checked', form);
        const value = checked ? Number(checked.value) : 5;
        ratingLabels.forEach((label) => label.classList.toggle('is-on', Number(label.dataset.value) <= value));
      };
      ratingInputs.forEach((input) => input.addEventListener('change', syncRating));
      syncRating();
      const photo = type === 'review-photo';
      attachModalForm(form, (f) => {
        const errors = [];
        const name = formField(f, 'name');
        if (name && !name.value.trim()) errors.push({ input: name, message: 'Укажите имя' });
        const text = formField(f, 'text');
        if (text && text.value.trim().length < 5) errors.push({ input: text, message: 'Напишите пару слов о товаре' });
        if (photo) {
          const file = formField(f, 'photo');
          if (file && (!file.files || !file.files.length)) errors.push({ input: file, message: 'Прикрепите хотя бы одно фото' });
        }
        const consent = formField(f, 'consent');
        if (consent && !consent.checked) errors.push({ input: consent, message: 'Отметьте согласие на обработку персональных данных' });
        return errors;
      }, () => {
        if (photo) showModalSuccess('Отзыв с фото отправлен!', 'Спасибо! Опубликуем отзыв после проверки и переведём 279 ₽ на карту.');
        else showModalSuccess('Спасибо за отзыв!', 'Отзыв отправлен на модерацию — опубликуем его в ближайшее время.');
      });
    } else if (type === 'question') {
      attachModalForm(form, (f) => {
        const errors = [];
        const name = formField(f, 'name');
        if (name && !name.value.trim()) errors.push({ input: name, message: 'Укажите имя' });
        const question = formField(f, 'question');
        if (question && !question.value.trim()) errors.push({ input: question, message: 'Напишите вопрос' });
        return errors;
      }, () => showModalSuccess('Вопрос отправлен!', 'Спасибо! Ответим на вопрос в течение рабочего дня.'));
    }
  }

  function openModal(type, ctx) {
    ensureModalRoot();
    ctx = ctx || {};
    const wasOpen = modalRoot.classList.contains('is-open');
    if (!wasOpen) modalLastFocus = document.activeElement;
    const wide = ['review', 'review-photo', 'city'].includes(type);
    modalActive = { type, ctx, wide };
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--modal-scrollbar', scrollbar > 0 ? scrollbar + 'px' : '0px');
    document.body.classList.add('modal-open');
    setModalContent(buildModal(type, ctx), wide);
    modalRoot.classList.add('is-open');
    modalRoot.setAttribute('aria-hidden', 'false');
    modalRoot.removeAttribute('inert');
    initModal(type, ctx);
    requestAnimationFrame(() => { if (modalRoot.classList.contains('is-open')) modalCard.focus({ preventScroll: true }); });
  }

  function closeModal() {
    if (!modalRoot || !modalRoot.classList.contains('is-open')) return;
    modalRoot.classList.remove('is-open');
    modalRoot.setAttribute('aria-hidden', 'true');
    modalRoot.setAttribute('inert', '');
    document.body.classList.remove('modal-open');
    document.documentElement.style.removeProperty('--modal-scrollbar');
    const restore = modalLastFocus;
    modalLastFocus = null;
    modalActive = null;
    if (restore && typeof restore.focus === 'function' && document.contains(restore)) {
      try { restore.focus({ preventScroll: true }); } catch (e) { restore.focus(); }
    }
  }

  function modalKindFromMessage(message) {
    if (/заказа звонка/i.test(message)) return 'callback';
    if (/Хочу скидку/i.test(message)) return 'discount';
    if (/онлайн-кредит/i.test(message)) return 'credit';
    if (/отзыва с фото/i.test(message)) return 'review-photo';
    if (/форма отзыва/i.test(message)) return 'review';
    if (/Marquiz/i.test(message)) return 'quiz';
    if (/город не меняется/i.test(message)) return 'city';
    return null;
  }

  document.addEventListener('click', (e) => {
    const one = e.target.closest('[data-oneclick]');
    if (one) { e.preventDefault(); openModal('oneclick', { trigger: one }); return; }
    const trigger = e.target.closest('[data-modal-open]');
    if (trigger) { e.preventDefault(); openModal(trigger.dataset.modalOpen, { trigger }); }
  });

  document.addEventListener('keydown', (e) => {
    if (!modalActive) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    const items = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])', modalCard)
      .filter((el) => !el.hidden && el.offsetParent !== null && (el.type !== 'radio' || el.checked));
    if (!items.length) { e.preventDefault(); modalCard.focus(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === modalCard)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }, true);

  /* ---------- Mobile drawer ---------- */
  const drawer = $('[data-drawer]');
  const scrim = $('[data-scrim]');
  const drawerOpeners = $$('[data-drawer-open]');
  let lastFocus = null;
  function openDrawer(e) {
    if (!drawer) return;
    lastFocus = (e && e.currentTarget) || document.activeElement;
    drawer.classList.add('is-open');
    scrim.classList.add('is-open');
    drawer.removeAttribute('inert');
    document.body.classList.add('no-scroll');
    drawerOpeners.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    const close = $('[data-drawer-close]', drawer);
    if (close) setTimeout(() => close.focus(), 60);
  }
  function closeDrawer() {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    scrim.classList.remove('is-open');
    drawer.setAttribute('inert', '');
    document.body.classList.remove('no-scroll');
    drawerOpeners.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (drawer) {
    drawer.setAttribute('inert', '');
    drawerOpeners.forEach((b) => b.addEventListener('click', openDrawer));
    $$('[data-drawer-close]').forEach((b) => b.addEventListener('click', closeDrawer));
    if (scrim) scrim.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
      if (e.key === 'Tab' && drawer.classList.contains('is-open')) {
        const items = $$('a[href], button:not([disabled]), input', drawer).filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Sticky header: compact middle row on scroll down, full on scroll up ---------- */
  const header = $('.site-header');
  if (header) {
    let lastY = window.scrollY;
    let ticking = false;
    const setHeaderCompact = (compact) => {
      document.body.classList.toggle('header-compact', compact);
    };
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      const isMobile = window.matchMedia('(max-width: 960px)').matches;
      const menuOpen = document.body.classList.contains('catalog-open') || document.body.classList.contains('viewed-open');
      if (isMobile) {
        setHeaderCompact(false);
        if (!document.body.classList.contains('no-scroll')) {
          const diff = y - lastY;
          if (Math.abs(diff) > 8) {
            if (diff > 0 && y > 120) header.classList.add('is-hidden');
            else if (diff < 0) header.classList.remove('is-hidden');
            lastY = y;
          }
        }
      } else {
        header.classList.remove('is-hidden');
        if (!menuOpen) {
          const diff = y - lastY;
          if (y <= 40) {
            setHeaderCompact(false);
            lastY = y;
          } else if (Math.abs(diff) > 6) {
            if (diff > 0 && y > 120) setHeaderCompact(true);
            else if (diff < 0) setHeaderCompact(false);
            lastY = y;
          }
        }
      }
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    if (window.matchMedia('(min-width: 961px)').matches && window.scrollY > 120) setHeaderCompact(true);
  }

  /* ---------- Home banner carousel ---------- */
  const bannerTrack = $('[data-banner-track]');
  if (bannerTrack) {
    enableShelfDrag(bannerTrack);
    const bannerSlides = $$('.banner-slide', bannerTrack);
    const bannerPrev = $('[data-banner-prev]');
    const bannerNext = $('[data-banner-next]');
    const bannerBar = $('[data-banner-bar]');
    const bannerThumb = $('[data-banner-thumb]');
    const animatedBanners = $$('[data-promo-banner], [data-placeholder-banner]', bannerTrack);
    if (animatedBanners.length) {
      animatedBanners.forEach((el) => el.classList.add('is-anim'));
      if ('IntersectionObserver' in window) {
        const bannerAnimObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle('is-active', entry.isIntersecting && entry.intersectionRatio >= 0.5);
          });
        }, { root: bannerTrack, threshold: [0, 0.25, 0.5, 0.75, 1] });
        animatedBanners.forEach((el) => bannerAnimObserver.observe(el));
      } else {
        animatedBanners.forEach((el) => el.classList.add('is-active'));
      }
    }
    const BANNER_AUTOPLAY_MS = 7000;
    let bannerAutoTimer = null;
    const stopBannerAuto = () => {
      if (bannerAutoTimer) {
        clearInterval(bannerAutoTimer);
        bannerAutoTimer = null;
      }
    };
    const startBannerAuto = () => {
      stopBannerAuto();
      if (bannerSlides.length <= 1) return;
      bannerAutoTimer = setInterval(() => {
        if (document.hidden) return;
        bannerGoTo((bannerIndex() + 1) % bannerSlides.length);
      }, BANNER_AUTOPLAY_MS);
    };
    if (bannerSlides.length <= 1) {
      if (bannerPrev) bannerPrev.hidden = true;
      if (bannerNext) bannerNext.hidden = true;
      if (bannerBar) bannerBar.hidden = true;
    }
    const bannerIndex = () => Math.round(bannerTrack.scrollLeft / Math.max(1, bannerTrack.clientWidth));
    const bannerGoTo = (i) => {
      const idx = Math.min(bannerSlides.length - 1, Math.max(0, i));
      bannerTrack.scrollTo({ left: idx * bannerTrack.clientWidth, behavior: 'smooth' });
    };
    const updateBanner = () => {
      const max = bannerTrack.scrollWidth - bannerTrack.clientWidth;
      const ratio = bannerTrack.clientWidth / Math.max(1, bannerTrack.scrollWidth);
      if (bannerBar && bannerThumb) {
        const bw = bannerBar.clientWidth;
        const tw = Math.max(32, Math.round(bw * ratio));
        bannerThumb.style.width = tw + 'px';
        const pos = max > 0 ? bannerTrack.scrollLeft / max : 0;
        bannerThumb.style.transform = `translateX(${pos * (bw - tw)}px)`;
      }
      if (bannerPrev) bannerPrev.disabled = bannerTrack.scrollLeft <= 1;
      if (bannerNext) bannerNext.disabled = bannerTrack.scrollLeft >= max - 1;
    };
    if (bannerPrev) bannerPrev.addEventListener('click', () => { bannerGoTo(bannerIndex() - 1); startBannerAuto(); });
    if (bannerNext) bannerNext.addEventListener('click', () => { bannerGoTo(bannerIndex() + 1); startBannerAuto(); });
    bannerTrack.addEventListener('scroll', () => requestAnimationFrame(updateBanner), { passive: true });
    bannerTrack.addEventListener('pointerdown', startBannerAuto, { passive: true });
    bannerTrack.addEventListener('pointerup', startBannerAuto, { passive: true });
    bannerTrack.addEventListener('pointercancel', startBannerAuto, { passive: true });
    bannerTrack.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); bannerGoTo(bannerIndex() + 1); startBannerAuto(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); bannerGoTo(bannerIndex() - 1); startBannerAuto(); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopBannerAuto(); else startBannerAuto();
    });
    window.addEventListener('resize', updateBanner);
    window.addEventListener('load', updateBanner, { once: true });
    if (bannerBar && bannerThumb) {
      let dragging = false;
      const moveBannerBar = (clientX) => {
        const r = bannerBar.getBoundingClientRect();
        const tw = bannerThumb.offsetWidth;
        const x = Math.min(Math.max(clientX - r.left - tw / 2, 0), r.width - tw);
        const max = bannerTrack.scrollWidth - bannerTrack.clientWidth;
        bannerTrack.scrollLeft = (x / Math.max(1, r.width - tw)) * max;
      };
      bannerBar.addEventListener('pointerdown', (e) => {
        dragging = true;
        startBannerAuto();
        if (bannerBar.setPointerCapture) bannerBar.setPointerCapture(e.pointerId);
        moveBannerBar(e.clientX);
      });
      bannerBar.addEventListener('pointermove', (e) => { if (dragging) moveBannerBar(e.clientX); });
      const stopDrag = () => { dragging = false; startBannerAuto(); };
      bannerBar.addEventListener('pointerup', stopDrag);
      bannerBar.addEventListener('pointercancel', stopDrag);
    }
    updateBanner();
    startBannerAuto();
  }

  /* ---------- Catalog mega menu ---------- */
  const catalogToggle = $('[data-catalog-toggle]');
  const catalogMega = $('[data-catalog-menu]');
  const catalogScrim = $('[data-catalog-close]');
  if (catalogToggle && catalogMega) {
    const catalogClose = $('[data-catalog-close-circle]');
    let catalogScrollLock = 0;
    const setCatalogOpen = (open) => {
      if (open) catalogScrollLock = window.scrollY;
      document.body.classList.toggle('catalog-open', open);
      catalogToggle.setAttribute('aria-expanded', String(open));
      catalogMega.setAttribute('aria-hidden', String(!open));
      if (catalogScrim) catalogScrim.classList.toggle('is-open', open);
      if (open) document.documentElement.style.removeProperty('--catalog-scrollbar');
    };
    catalogToggle.addEventListener('click', (e) => {
      e.preventDefault();
      setCatalogOpen(!document.body.classList.contains('catalog-open'));
    });
    if (catalogScrim) catalogScrim.addEventListener('click', () => setCatalogOpen(false));
    if (catalogClose) catalogClose.addEventListener('click', () => setCatalogOpen(false));
    const catalogGrid = $('.catalog-mega__grid', catalogMega);
    const catalogCanScroll = () => catalogGrid && catalogGrid.scrollHeight > catalogGrid.clientHeight + 1;
    const blockCatalogScroll = (e) => {
      if (!document.body.classList.contains('catalog-open')) return;
      if ((e.type === 'wheel' || e.type === 'touchmove') && catalogCanScroll() && catalogGrid.contains(e.target)) return;
      e.preventDefault();
    };
    document.addEventListener('wheel', blockCatalogScroll, { passive: false });
    document.addEventListener('touchmove', blockCatalogScroll, { passive: false });
    window.addEventListener('scroll', () => {
      if (document.body.classList.contains('catalog-open') && window.scrollY !== catalogScrollLock) {
        window.scrollTo(0, catalogScrollLock);
      }
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('catalog-open')) return;
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('input,textarea,select')) {
        e.preventDefault();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('catalog-open')) setCatalogOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 960 && document.body.classList.contains('catalog-open')) setCatalogOpen(false);
    });
    catalogMega.addEventListener('click', (e) => {
      if (e.target.closest('a')) setCatalogOpen(false);
    });
    setCatalogOpen(false);
  }

  /* ---------- Viewed products panel (header eye) ---------- */
  const VIEWED_KEY = 'bizibordum-viewed-v1';
  let viewed = [];
  try {
    const saved = JSON.parse(localStorage.getItem(VIEWED_KEY) || '[]');
    if (Array.isArray(saved)) viewed = saved.filter((x) => x && x.id && x.title).slice(0, 20);
  } catch (e) { viewed = []; }
  const normViewed = (value) => String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const viewedPlural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'товар' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'товара' : 'товаров'));
  const saveViewed = () => { try { localStorage.setItem(VIEWED_KEY, JSON.stringify(viewed.slice(0, 20))); } catch (e) {} };
  const productInfoFromPage = () => {
    const h1 = $('.p-head h1') || $('.product-info h1') || $('main h1');
    const title = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!title) return null;
    const img = $('[data-gallery-main]') || $('.gallery__main img') || $('.gallery__thumb img');
    const price = $('.buybox__price .price') || $('.product-price .price') || $('.price');
    return { id: normViewed(title), title, price: price ? price.textContent.replace(/\s+/g, ' ').trim() : '', img: img ? (img.getAttribute('src') || '') : '', href: 'product.html' };
  };
  // Record the current product when its page is viewed
  if (document.querySelector('.product--v3, [data-gallery-main]')) {
    const info = productInfoFromPage();
    if (info && info.id) {
      viewed = viewed.filter((x) => x.id !== info.id);
      viewed.unshift(info);
      viewed = viewed.slice(0, 20);
      saveViewed();
    }
  }
  let viewedPanel = null;
  let viewedScrim = null;
  let viewedOpen = false;
  let viewedLastFocus = null;
  const renderViewedPanel = () => {
    if (!viewedPanel) return;
    const list = $('[data-viewed-list]', viewedPanel);
    if (!list) return;
    list.textContent = '';
    if (!viewed.length) {
      const p = document.createElement('p');
      p.className = 'viewed-empty';
      p.textContent = 'Список просмотренных товаров пока пуст. Вы можете начать свой выбор с каталога товаров или воспользоваться поиском, если ищете что-то конкретное.';
      list.appendChild(p);
      return;
    }
    viewed.forEach((item) => {
      const link = document.createElement('a');
      link.className = 'viewed-item';
      link.href = item.href || 'product.html';
      const imgWrap = document.createElement('span'); imgWrap.className = 'viewed-item__img';
      if (item.img) {
        const img = document.createElement('img');
        img.src = item.img; img.alt = item.title; img.loading = 'lazy';
        imgWrap.appendChild(img);
      }
      const info = document.createElement('span'); info.className = 'viewed-item__info';
      const b = document.createElement('b'); b.textContent = item.title;
      info.appendChild(b);
      if (item.price) { const price = document.createElement('span'); price.textContent = item.price; info.appendChild(price); }
      link.append(imgWrap, info);
      list.appendChild(link);
    });
  };
  const refreshViewed = () => {
    const n = viewed.length;
    $$('[data-viewed-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0; });
    $$('[data-viewed-toggle]').forEach((el) => el.setAttribute('aria-label', n ? `Вы смотрели: ${n} ${viewedPlural(n)}` : 'Вы смотрели: пусто'));
    if (viewedOpen) renderViewedPanel();
  };
  const ensureViewedPanel = () => {
    if (viewedPanel) return;
    viewedScrim = document.createElement('div');
    viewedScrim.className = 'viewed-scrim';
    viewedPanel = document.createElement('aside');
    viewedPanel.id = 'viewed-panel';
    viewedPanel.className = 'viewed-panel';
    viewedPanel.setAttribute('aria-label', 'Вы смотрели');
    viewedPanel.setAttribute('aria-hidden', 'true');
    viewedPanel.setAttribute('inert', '');
    viewedPanel.innerHTML = '<div class="viewed-panel__head"><h2>Вы смотрели</h2><button class="icon-btn icon-btn--surface" type="button" data-viewed-close aria-label="Закрыть список просмотренных"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="viewed-panel__body" data-viewed-list></div><div class="viewed-panel__foot"><a class="btn btn-primary btn-block" href="catalog.html">Перейти в каталог</a></div>';
    document.body.append(viewedScrim, viewedPanel);
    viewedScrim.addEventListener('click', () => setViewedOpen(false));
    $('[data-viewed-close]', viewedPanel).addEventListener('click', () => setViewedOpen(false));
    viewedPanel.addEventListener('click', (e) => { if (e.target.closest('a')) setViewedOpen(false); });
    viewedPanel.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const items = $$('a[href], button:not([disabled])', viewedPanel).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  };
  const setViewedOpen = (open) => {
    ensureViewedPanel();
    viewedOpen = open;
    if (open) viewedLastFocus = document.activeElement;
    viewedPanel.classList.toggle('is-open', open);
    viewedScrim.classList.toggle('is-open', open);
    viewedPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) viewedPanel.removeAttribute('inert'); else viewedPanel.setAttribute('inert', '');
    $$('[data-viewed-toggle]').forEach((el) => el.setAttribute('aria-expanded', String(open)));
    document.body.classList.toggle('viewed-open', open);
    if (open) {
      renderViewedPanel();
      const closeBtn = $('[data-viewed-close]', viewedPanel);
      if (closeBtn) closeBtn.focus();
    } else if (viewedLastFocus && typeof viewedLastFocus.focus === 'function' && document.contains(viewedLastFocus)) {
      try { viewedLastFocus.focus({ preventScroll: true }); } catch (e) { viewedLastFocus.focus(); }
      viewedLastFocus = null;
    }
  };
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-viewed-toggle]');
    if (!trigger) return;
    e.preventDefault();
    setViewedOpen(!viewedOpen);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && viewedOpen) { e.preventDefault(); setViewedOpen(false); } });
  refreshViewed();

  /* ---------- Header cart demo state ---------- */
  const cartState = { count: 1, total: 4990 };
  function renderHeaderCart() {
    const empty = cartState.count <= 0;
    $$('[data-cart-badge]').forEach((el) => { el.textContent = String(cartState.count); el.hidden = empty; });
    $$('[data-cart-total]').forEach((el) => { el.textContent = money(cartState.total); el.hidden = empty; });
    $$('.header-cart').forEach((el) => {
      el.classList.toggle('is-empty', empty);
      const n = cartState.count;
      const word = n % 10 === 1 && n % 100 !== 11 ? 'товар' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'товара' : 'товаров');
      el.setAttribute('aria-label', empty ? 'Корзина пуста' : `Корзина: ${n} ${word}, ${money(cartState.total)}`);
    });
  }

  /* ---------- Mobile sticky buy bar ---------- */
  const mobileBuybarEl = $('[data-mobile-buybar]');
  const productBuyboxEl = $('.buybox');
  function syncMobileBuybar() {
    if (!mobileBuybarEl || !productBuyboxEl) return;
    const inCart = productBuyboxEl.classList.contains('is-in-cart');
    const input = $('[data-product-qty-input]');
    const qty = Math.max(1, parseInt(input && input.value, 10) || 1);
    const addBtn = $('.mobile-buybar__add', mobileBuybarEl);
    const cartWrap = $('.mobile-buybar__incart', mobileBuybarEl);
    const count = $('[data-buybar-count]', mobileBuybarEl);
    const minus = $('[data-buybar-minus]', mobileBuybarEl);
    if (addBtn) addBtn.hidden = inCart;
    if (cartWrap) cartWrap.hidden = !inCart;
    if (count) count.textContent = qty + ' шт';
    if (minus) minus.setAttribute('aria-label', qty <= 1 ? 'Удалить товар из корзины' : 'Уменьшить количество');
  }
  if (mobileBuybarEl && productBuyboxEl) {
    const buybarAnchorEl = $('.buybox__buy', productBuyboxEl) || productBuyboxEl;
    const updateBuybarVisibility = (inView) => {
      const show = !inView;
      mobileBuybarEl.hidden = !show;
      document.body.classList.toggle('has-buybar', show);
    };
    if ('IntersectionObserver' in window) {
      const buybarObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => updateBuybarVisibility(entry.isIntersecting));
      }, { threshold: 0 });
      buybarObserver.observe(buybarAnchorEl);
    } else {
      const checkBuybar = () => {
        const rect = buybarAnchorEl.getBoundingClientRect();
        updateBuybarVisibility(rect.bottom > 0 && rect.top < window.innerHeight);
      };
      window.addEventListener('scroll', checkBuybar, { passive: true });
      window.addEventListener('resize', checkBuybar);
      checkBuybar();
    }
  }

  /* ---------- Add to cart buttons (home, product, related) ---------- */
  $$('[data-add-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (btn.closest('.product-card') && btn.classList.contains('is-in-cart')) {
        window.location.href = 'cart.html';
        return;
      }
      const price = Number(btn.dataset.price || 0);
      const qty = btn.dataset.addCart === 'qty' ? Math.max(1, Number($('[data-product-qty-input]')?.value || 1)) : 1;
      if (price > 0) {
        cartState.count += qty;
        cartState.total += price * qty;
        renderHeaderCart();
      }
      const productBuybox = btn.dataset.addCart === 'qty' ? (btn.closest('.buybox') || document.querySelector('.buybox')) : null;
      if (productBuybox && $('.buybox__in-cart', productBuybox)) {
        const addBtn = $('.buybox__add', productBuybox);
        const inCart = $('.buybox__in-cart', productBuybox);
        const qtyBox = $('[data-product-qty]', productBuybox);
        productBuybox.classList.add('is-in-cart');
        productBuybox.dataset.cartQty = String(qty);
        if (addBtn) addBtn.hidden = true;
        if (inCart) inCart.hidden = false;
        if (qtyBox) qtyBox.hidden = false;
        syncMobileBuybar();
      }
      if (btn.closest('.product-card')) {
        const price = Number(btn.dataset.price || 0);
        const productName = btn.dataset.name ? '«' + btn.dataset.name + '» ' : '';
        let qty = 1;
        const bar = document.createElement('div');
        bar.className = 'card-cart';
        bar.dataset.qty = '1';
        bar.innerHTML = '<button type="button" class="card-cart__qty card-cart__minus" aria-label="Удалить товар из корзины"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>' +
          '<a class="card-cart__center" href="cart.html"><b class="card-cart__count">1 шт</b><span>В корзине</span></a>' +
          '<button type="button" class="card-cart__qty card-cart__plus" aria-label="Добавить ещё один товар"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>';
        const countEl = $('.card-cart__count', bar);
        const minus = $('.card-cart__minus', bar);
        const plus = $('.card-cart__plus', bar);
        minus.addEventListener('click', (ev) => {
          ev.preventDefault(); ev.stopPropagation();
          if (qty <= 1) {
            cartState.count = Math.max(0, cartState.count - qty);
            cartState.total = Math.max(0, cartState.total - price * qty);
            renderHeaderCart();
            bar.replaceWith(btn);
            toast('Товар ' + productName + 'удалён из корзины');
            return;
          }
          qty -= 1;
          bar.dataset.qty = String(qty);
          countEl.textContent = qty + ' шт';
          cartState.count = Math.max(0, cartState.count - 1);
          cartState.total = Math.max(0, cartState.total - price);
          renderHeaderCart();
        });
        plus.addEventListener('click', (ev) => {
          ev.preventDefault(); ev.stopPropagation();
          qty += 1;
          bar.dataset.qty = String(qty);
          countEl.textContent = qty + ' шт';
          cartState.count += 1;
          cartState.total += price;
          renderHeaderCart();
        });
        btn.replaceWith(bar);
      } else {
        const label = btn.dataset.label || btn.innerHTML;
        if (btn.dataset.label) {
          btn.classList.add('is-added');
          btn.innerHTML = 'Добавлено';
          setTimeout(() => { btn.classList.remove('is-added'); btn.innerHTML = label; }, 1400);
        }
      }
      const name = btn.dataset.name ? '«' + btn.dataset.name + '» ' : '';
      toast('Товар ' + name + 'в корзине');
    });
  });

  /* ---------- Demo-only actions ---------- */
  $$('[data-demo-message]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (el.getAttribute('href') === '#') e.preventDefault();
      const message = el.dataset.demoMessage || '';
      const kind = modalKindFromMessage(message);
      if (kind) { openModal(kind, { trigger: el }); return; }
      toast(message);
    });
  });

  /* ---------- Reviews: читать далее ---------- */
  $$('[data-review-more]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.previousElementSibling;
      if (!text) return;
      const clamped = text.classList.toggle('is-clamped');
      btn.textContent = clamped ? 'Читать далее' : 'Свернуть';
    });
  });

  /* ---------- Product quantity stepper ---------- */
  const pq = $('[data-product-qty]');
  if (pq) {
    const input = $('[data-product-qty-input]', pq);
    const minus = $('[data-qty-minus]', pq);
    const plus = $('[data-qty-plus]', pq);
    const mobileMinus = $('[data-mobile-qty-minus]');
    const mobilePlus = $('[data-mobile-qty-plus]');
    const mobileCount = $('[data-mobile-qty-count]');
    const sync = () => {
      let v = parseInt(input.value, 10);
      if (!Number.isFinite(v) || v < 1) v = 1;
      if (v > 99) v = 99;
      input.value = String(v);
      if (minus) {
        minus.disabled = false;
        minus.setAttribute('aria-label', v <= 1 ? 'Удалить товар из корзины' : 'Уменьшить количество');
      }
      if (mobileMinus) {
        mobileMinus.disabled = false;
        mobileMinus.setAttribute('aria-label', v <= 1 ? 'Удалить товар из корзины' : 'Уменьшить количество');
      }
      if (mobileCount) mobileCount.textContent = v + ' шт';
      const bar = $('[data-buybar-price]');
      if (bar) bar.textContent = money(4990 * v);
      const buybox = pq.closest('.buybox');
      if (buybox && buybox.classList.contains('is-in-cart')) {
        const prev = parseInt(buybox.dataset.cartQty || '1', 10) || 1;
        const delta = v - prev;
        if (delta !== 0) {
          buybox.dataset.cartQty = String(v);
          cartState.count = Math.max(0, cartState.count + delta);
          cartState.total = Math.max(0, cartState.total + 4990 * delta);
          renderHeaderCart();
        }
      }
      syncMobileBuybar();
    };
    const removeProductFromCart = () => {
      const buybox = pq.closest('.buybox');
      if (!buybox || !buybox.classList.contains('is-in-cart')) return;
      const addBtn = $('.buybox__add', buybox);
      const inCart = $('.buybox__in-cart', buybox);
      const qtyInCart = Math.max(1, parseInt(buybox.dataset.cartQty || input.value, 10) || 1);
      const price = Number(addBtn && addBtn.dataset.price ? addBtn.dataset.price : 0) || 4990;
      cartState.count = Math.max(0, cartState.count - qtyInCart);
      cartState.total = Math.max(0, cartState.total - price * qtyInCart);
      renderHeaderCart();
      buybox.classList.remove('is-in-cart');
      delete buybox.dataset.cartQty;
      if (addBtn) addBtn.hidden = false;
      if (inCart) inCart.hidden = true;
      pq.hidden = true;
      input.value = '1';
      if (mobileCount) mobileCount.textContent = '1 шт';
      sync();
      const name = addBtn && addBtn.dataset.name ? '«' + addBtn.dataset.name + '» ' : '';
      toast('Товар ' + name + 'удалён из корзины');
    };
    const decreaseProductQty = () => {
      const current = Math.max(1, parseInt(input.value, 10) || 1);
      const buybox = pq.closest('.buybox');
      if (current <= 1 && buybox && buybox.classList.contains('is-in-cart')) {
        removeProductFromCart();
        return;
      }
      input.value = String(Math.max(1, current - 1));
      sync();
    };
    if (minus) minus.addEventListener('click', decreaseProductQty);
    if (plus) plus.addEventListener('click', () => { input.value = String(Math.min(99, (+input.value || 1) + 1)); sync(); });
    if (mobileMinus) mobileMinus.addEventListener('click', decreaseProductQty);
    if (mobilePlus) mobilePlus.addEventListener('click', () => { input.value = String(Math.min(99, (+input.value || 1) + 1)); sync(); });
    const buybarMinus = $('[data-buybar-minus]');
    const buybarPlus = $('[data-buybar-plus]');
    if (buybarMinus) buybarMinus.addEventListener('click', decreaseProductQty);
    if (buybarPlus) buybarPlus.addEventListener('click', () => { input.value = String(Math.min(99, (+input.value || 1) + 1)); sync(); });
    input.addEventListener('change', sync);
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, ''); });
    sync();
  }

  /* ---------- Gallery ---------- */
  const mainImg = $('[data-gallery-main]');
  const thumbs = $$('[data-gallery-thumb]');
  if (mainImg && thumbs.length) {
    thumbs.forEach((t) => {
      t.addEventListener('click', () => {
        thumbs.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        t.setAttribute('aria-pressed', 'true');
        mainImg.src = t.dataset.src;
        mainImg.alt = mainImg.alt.replace(/^[^:]*:\s*/, '') ;
        mainImg.alt = t.dataset.alt || mainImg.alt;
      });
    });
  }

  /* ---------- Tabs (product page, popular, journal) ---------- */
  $$('.tabs__list[role="tablist"]').forEach((tabList) => {
    const tabs = $$('[role="tab"]', tabList);
    const select = (tab, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      if (tab.scrollIntoView && tabList.scrollWidth > tabList.clientWidth) {
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
    const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    select(initial);
  });

  /* ---------- Product shelves (horizontal carousels) ---------- */
  function enableShelfDrag(shelf) {
    let pointerId = null, startX = 0, startScroll = 0, dragging = false;
    shelf.querySelectorAll('img').forEach((img) => img.setAttribute('draggable', 'false'));
    shelf.addEventListener('dragstart', (e) => e.preventDefault());
    shelf.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startScroll = shelf.scrollLeft;
      dragging = false;
    });
    const move = (e) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        shelf.classList.add('is-dragging');
        try { shelf.setPointerCapture(pointerId); } catch (err) {}
      }
      if (!dragging) return;
      e.preventDefault();
      shelf.scrollLeft = startScroll - dx;
    };
    const end = (e) => {
      if (pointerId === null || (e.pointerId !== undefined && e.pointerId !== pointerId)) return;
      if (dragging) {
        shelf.classList.remove('is-dragging');
        try { shelf.releasePointerCapture(pointerId); } catch (err) {}
        const suppressClick = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        shelf.addEventListener('click', suppressClick, true);
        setTimeout(() => shelf.removeEventListener('click', suppressClick, true), 0);
      }
      pointerId = null;
      dragging = false;
    };
    shelf.addEventListener('pointermove', move);
    shelf.addEventListener('pointerup', end);
    shelf.addEventListener('pointercancel', end);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
  const shelfStates = [];
  $$('[data-shelf]').forEach((shelf) => {
    enableShelfDrag(shelf);
    const scope = shelf.closest('[data-shelf-scope]') || shelf.closest('section') || document;
    const prev = scope.querySelector('[data-shelf-prev]');
    const next = scope.querySelector('[data-shelf-next]');
    if (!prev || !next) return;
    const update = () => {
      const max = shelf.scrollWidth - shelf.clientWidth - 2;
      const noOverflow = shelf.scrollWidth <= shelf.clientWidth + 2;
      prev.disabled = noOverflow || shelf.scrollLeft <= 2;
      next.disabled = noOverflow || shelf.scrollLeft >= max;
    };
    const step = () => {
      const first = shelf.firstElementChild;
      if ((shelf.classList.contains('reviews-carousel') || shelf.classList.contains('cert-slider')) && first) {
        const cardW = first.getBoundingClientRect().width;
        const gap = parseFloat(getComputedStyle(shelf).columnGap || getComputedStyle(shelf).gap) || 0;
        const perView = Math.max(1, Math.round(shelf.clientWidth / (cardW + gap)));
        return perView * (cardW + gap);
      }
      return Math.max(240, Math.round(shelf.clientWidth * 0.8));
    };
    prev.addEventListener('click', () => shelf.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => shelf.scrollBy({ left: step(), behavior: 'smooth' }));
    shelf.addEventListener('scroll', update, { passive: true });
    shelfStates.push(update);
    update();
    setTimeout(update, 250);
    setTimeout(update, 900);
  });
  window.addEventListener('resize', () => shelfStates.forEach((fn) => fn()));

  /* ---------- Cart page ---------- */
  const cartRoot = $('[data-cart-root]');
  if (cartRoot) {
    const items = () => $$('[data-cart-item]', cartRoot);
    const discountRow = $('[data-discount-row]');
    const promoMsg = $('[data-promo-msg]');
    let discountRate = 0;

    function updateCart() {
      let subtotal = 0;
      let count = 0;
      items().forEach((item) => {
        const price = Number(item.dataset.price);
        const qty = Math.max(1, parseInt($('[data-qty-input]', item).value, 10) || 1);
        const line = price * qty;
        subtotal += line;
        count += qty;
        $('[data-line-total]', item).textContent = money(line);
        $('[data-line-unit]', item).textContent = money(price) + ' за шт.';
        const minus = $('[data-qty-minus]', item);
        if (minus) minus.disabled = qty <= 1;
      });
      const discount = Math.round(subtotal * discountRate);
      const total = subtotal - discount;
      const cashback = Math.round(total * 0.0559); // 279 ₽ при 4 990 ₽ — как в карточке товара

      const hasItems = items().length > 0;
      const layout = $('[data-cart-layout]', cartRoot);
      const empty = $('[data-cart-empty]', cartRoot);
      const mbar = document.querySelector('[data-mobile-cart-bar]');
      if (layout) layout.hidden = !hasItems;
      if (empty) empty.hidden = hasItems;
      if (mbar) mbar.hidden = !hasItems;
      document.body.classList.toggle('has-mobile-bar', hasItems);

      const set = (sel, val) => $$(sel).forEach((el) => { el.textContent = val; });
      const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'товар' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'товара' : 'товаров'));
      set('[data-subtotal]', money(subtotal));
      set('[data-total]', money(total));
      set('[data-mobile-total]', money(total));
      set('[data-cashback]', nf.format(cashback));
      set('[data-cart-count]', String(count));
      set('[data-cart-count-label]', plural(count));
      if (discountRow) {
        discountRow.hidden = discount <= 0;
        set('[data-discount]', '−' + money(discount));
      }

      // header cart
      cartState.count = count;
      cartState.total = total;
      renderHeaderCart();
    }

    items().forEach((item) => {
      const input = $('[data-qty-input]', item);
      $('[data-qty-minus]', item).addEventListener('click', () => {
        input.value = String(Math.max(1, (parseInt(input.value, 10) || 1) - 1));
        updateCart();
      });
      $('[data-qty-plus]', item).addEventListener('click', () => {
        input.value = String(Math.min(99, (parseInt(input.value, 10) || 1) + 1));
        updateCart();
      });
      input.addEventListener('change', () => {
        input.value = String(Math.min(99, Math.max(1, parseInt(input.value, 10) || 1)));
        updateCart();
      });
      $('[data-remove]', item).addEventListener('click', () => {
        item.remove();
        updateCart();
        toast('Товар удалён из корзины');
      });
    });

    const promoForm = $('[data-promo-form]', cartRoot);
    if (promoForm) {
      promoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('[data-promo-input]', promoForm);
        const code = (input.value || '').trim().toUpperCase();
        if (!code) {
          promoMsg.textContent = 'Введите код';
          promoMsg.classList.add('is-error');
          input.focus();
          return;
        }
        if (code === 'ДОМ10' || code === 'DOM10') {
          discountRate = 0.10;
          promoMsg.textContent = 'Промокод применён: скидка 10%';
          promoMsg.classList.remove('is-error');
          toast('Промокод применён');
        } else {
          discountRate = 0;
          promoMsg.textContent = 'Такой промокод не найден. Попробуйте «ДОМ10»';
          promoMsg.classList.add('is-error');
        }
        updateCart();
      });
    }

    updateCart();
  }

  /* ---------- Blog category filter ---------- */
  const blogFilters = $$('[data-blog-filter]');
  const blogCards = $$('[data-blog-item]');
  if (blogFilters.length && blogCards.length) {
    blogFilters.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.blogFilter;
        blogFilters.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        blogCards.forEach((card) => {
          const show = cat === 'all' || card.dataset.blogItem === cat;
          card.hidden = !show;
        });
      });
    });
  }

  /* ---------- Catalog filters ---------- */
  function resetFilterPanel(panel) {
    if (!panel) return;
    $$('input[type="checkbox"]', panel).forEach((i) => { i.checked = false; });
    const prices = $$('.filter-prices input', panel);
    if (prices[0]) prices[0].value = '200';
    if (prices[1]) prices[1].value = '1098300';
    $$('.filter-more', panel).forEach((b) => {
      const hidden = b.parentElement.querySelector('.filter-hidden');
      if (hidden) hidden.hidden = true;
      b.setAttribute('aria-expanded', 'false');
      b.textContent = 'Показать ещё';
    });
  }
  function syncFilterState(from, to) {
    if (!from || !to) return;
    const fromInputs = $$('input', from);
    const toInputs = $$('input', to);
    fromInputs.forEach((input, i) => {
      const target = toInputs[i];
      if (!target) return;
      if (input.type === 'checkbox' || input.type === 'radio') target.checked = input.checked;
      else if (input.type !== 'file') target.value = input.value;
    });
    const fromMores = $$('.filter-more', from);
    const toMores = $$('.filter-more', to);
    fromMores.forEach((btn, i) => {
      const target = toMores[i];
      if (!target) return;
      const fromHidden = btn.parentElement.querySelector('.filter-hidden');
      const toHidden = target.parentElement.querySelector('.filter-hidden');
      if (fromHidden && toHidden) toHidden.hidden = fromHidden.hidden;
      target.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') || 'false');
      target.textContent = btn.textContent;
    });
  }
  $$('.filter-more').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hidden = btn.parentElement.querySelector('.filter-hidden');
      if (!hidden) return;
      const open = hidden.hidden;
      hidden.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Свернуть' : 'Показать ещё';
    });
  });
  $$('[data-filter-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = btn.closest('.filter-panel');
      if (!panel) return;
      resetFilterPanel(panel);
      toast('Фильтры сброшены');
    });
  });
  $$('[data-catalog-filters]').forEach((btn) => {
    btn.addEventListener('click', () => openModal('catalog-filters', { trigger: btn }));
  });
  $$('[data-catalog-sort]').forEach((btn) => {
    btn.addEventListener('click', () => openModal('catalog-sort', { trigger: btn }));
  });

  /* ---------- Catalog mobile layout: blog cards after "Показать ещё" ---------- */
  const catalogLayout = $('.catalog-layout');
  if (catalogLayout) {
    const catalogSidebar = $('.catalog-sidebar', catalogLayout);
    const catalogMainCol = catalogSidebar ? catalogSidebar.nextElementSibling : null;
    const catalogBlog = $('.catalog-blog-sticky', catalogLayout);
    const catalogMore = $('.catalog-more', catalogLayout);
    const mobileQuery = window.matchMedia('(max-width: 960px)');
    const placeCatalogBlog = () => {
      if (!catalogSidebar || !catalogMainCol || !catalogBlog) return;
      if (mobileQuery.matches) {
        if (catalogMore && catalogMore.parentElement === catalogMainCol) {
          if (catalogMore.nextElementSibling !== catalogBlog) catalogMore.insertAdjacentElement('afterend', catalogBlog);
        } else if (catalogBlog.parentElement !== catalogMainCol) {
          catalogMainCol.appendChild(catalogBlog);
        }
      } else if (catalogBlog.parentElement !== catalogSidebar) {
        catalogSidebar.appendChild(catalogBlog);
      }
    };
    placeCatalogBlog();
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', placeCatalogBlog);
    else if (mobileQuery.addListener) mobileQuery.addListener(placeCatalogBlog);
  }

  /* ---------- Demo forms (заявки, подписка, обратная связь) ---------- */
  $$('[data-demo-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = form.dataset.demoForm || 'Заявка отправлена — свяжемся с вами в ближайшее время';
      toast(msg);
      form.reset();
    });
  });

  /* ---------- Reviews: полезен ли отзыв (прототип) ---------- */
  $$('[data-helpful]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const count = $('[data-helpful-count]', btn);
      if (count) count.textContent = String(Number(count.textContent || 0) + 1);
      btn.disabled = true;
    });
  });

  /* ---------- FAQ: only one item open, animated expand/collapse ---------- */
  const faqItems = $$('.faq-item');
  if (faqItems.length) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FAQ_MS = 280;
    const faqFinishing = new WeakMap();

    const finishFaq = (item) => {
      const finish = faqFinishing.get(item);
      if (finish) { faqFinishing.delete(item); finish(); }
    };
    const resetFaqStyle = (item) => {
      item.classList.remove('is-animating');
      item.style.height = '';
    };

    const openFaq = (item) => {
      finishFaq(item);
      if (item.open) return;
      const summary = $('summary', item);
      const from = item.getBoundingClientRect().height;
      item.open = true;
      if (summary) summary.setAttribute('aria-expanded', 'true');
      if (reduceMotion) { resetFaqStyle(item); return; }
      const to = item.getBoundingClientRect().height;
      item.classList.add('is-animating');
      item.style.height = from + 'px';
      void item.offsetHeight;
      item.style.height = to + 'px';
      let done = false;
      let timer;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        item.removeEventListener('transitionend', onEnd);
        faqFinishing.delete(item);
        resetFaqStyle(item);
      };
      const onEnd = (e) => { if (e.target === item && e.propertyName === 'height') finish(); };
      faqFinishing.set(item, finish);
      item.addEventListener('transitionend', onEnd);
      timer = setTimeout(finish, FAQ_MS + 80);
    };

    const closeFaq = (item) => {
      finishFaq(item);
      if (!item.open) return;
      const summary = $('summary', item);
      if (summary) summary.setAttribute('aria-expanded', 'false');
      if (reduceMotion) { item.open = false; resetFaqStyle(item); return; }
      const from = item.getBoundingClientRect().height;
      const style = getComputedStyle(item);
      const summaryHeight = summary ? summary.getBoundingClientRect().height : 0;
      const borders = (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0);
      const to = summaryHeight + borders;
      item.classList.add('is-animating');
      item.style.height = from + 'px';
      void item.offsetHeight;
      item.style.height = to + 'px';
      let done = false;
      let timer;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        item.removeEventListener('transitionend', onEnd);
        faqFinishing.delete(item);
        item.open = false;
        resetFaqStyle(item);
      };
      const onEnd = (e) => { if (e.target === item && e.propertyName === 'height') finish(); };
      faqFinishing.set(item, finish);
      item.addEventListener('transitionend', onEnd);
      timer = setTimeout(finish, FAQ_MS + 80);
    };

    faqItems.forEach((item) => {
      const summary = $('summary', item);
      if (!summary) return;
      summary.setAttribute('aria-expanded', String(item.open));
      summary.addEventListener('click', (e) => {
        e.preventDefault();
        if (item.open) {
          closeFaq(item);
        } else {
          faqItems.forEach((other) => { if (other !== item && other.open) closeFaq(other); });
          openFaq(item);
        }
      });
    });
  }


  /* ---------- Product card photo sliders (pills + hover preview zones + drag photos) ---------- */
  const CARD_GALLERIES = {
    "10231": [
      "assets/img/gallery/10231_1-460x460.jpg",
      "assets/img/gallery/10231_2-460x460.jpg",
      "assets/img/gallery/10231_3-460x460.jpg"
    ],
    "etbd0506": [
      "assets/img/etbd0506_1-800x800.jpg",
      "assets/img/etbd0506_2-800x800.jpg",
      "assets/img/etbd0506_3-800x800.jpg",
      "assets/img/etbd0506_4-800x800.jpg",
      "assets/img/etbd0506_5-800x800.jpg",
      "assets/img/etbd0506_6-800x800.jpg"
    ],
    "k21": [
      "assets/img/gallery/k21_1-460x460.jpg",
      "assets/img/gallery/k21_2-460x460.jpg",
      "assets/img/gallery/k21_3-460x460.jpg"
    ],
    "ksd25pets": [
      "assets/img/gallery/ksd25pets_1-460x460.jpg",
      "assets/img/gallery/ksd25pets_2-460x460.jpg",
      "assets/img/gallery/ksd25pets_3-460x460.jpg"
    ],
    "etbd0507": [
      "assets/img/gallery/etbd0507_1-460x460.jpg",
      "assets/img/gallery/etbd0507_2-460x460.jpg",
      "assets/img/gallery/etbd0507_3-460x460.jpg"
    ],
    "fibd0501": [
      "assets/img/gallery/fibd0501_1-460x460.jpg",
      "assets/img/gallery/fibd0501_2-460x460.jpg",
      "assets/img/gallery/fibd0501_3-460x460.jpg"
    ],
    "W005": [
      "assets/img/gallery/W005_1-636x636.jpg",
      "assets/img/gallery/W005_2-636x636.jpg",
      "assets/img/gallery/W005_3-636x636.jpg"
    ],
    "etbd0601": [
      "assets/img/gallery/etbd0601_1-460x460.jpg",
      "assets/img/gallery/etbd0601_2-460x460.jpg",
      "assets/img/gallery/etbd0601_3-460x460.jpg"
    ],
    "etbd0605": [
      "assets/img/gallery/etbd0605_1-460x460.jpg",
      "assets/img/gallery/etbd0605_2-460x460.jpg",
      "assets/img/gallery/etbd0605_3-460x460.jpg"
    ],
    "bd016": [
      "assets/img/gallery/bd016_1-460x460.jpg",
      "assets/img/gallery/bd016_2-460x460.jpg",
      "assets/img/gallery/bd016_3-460x460.jpg"
    ],
    "W007": [
      "assets/img/gallery/W007_1-460x460.jpg",
      "assets/img/gallery/W007_2-460x460.jpg",
      "assets/img/gallery/W007_3-460x460.jpg"
    ],
    "etbd0503": [
      "assets/img/gallery/etbd0503_1-460x460.jpg",
      "assets/img/gallery/etbd0503_2-460x460.jpg",
      "assets/img/gallery/etbd0503_3-460x460.jpg"
    ],
    "etbd0602": [
      "assets/img/gallery/etbd0602_1-460x460.jpg",
      "assets/img/gallery/etbd0602_2-460x460.jpg",
      "assets/img/gallery/etbd0602_3-460x460.jpg"
    ],
    "bd0111": [
      "assets/img/gallery/bd0111_1-460x460.jpg",
      "assets/img/gallery/bd0111_2-460x460.jpg",
      "assets/img/gallery/bd0111_3-460x460.jpg"
    ],
    "etbd0603": [
      "assets/img/gallery/etbd0603_1-460x460.jpg",
      "assets/img/gallery/etbd0603_2-460x460.jpg",
      "assets/img/gallery/etbd0603_3-460x460.jpg"
    ],
    "W008": [
      "assets/img/gallery/W008_1-636x636.jpg",
      "assets/img/gallery/W008_2-636x636.jpg",
      "assets/img/gallery/W008_3-460x460.jpg"
    ],
    "ksetkm15l": [
      "assets/img/gallery/ksetkm15l_1-460x460.jpg",
      "assets/img/gallery/ksetkm15l_2-460x460.jpg",
      "assets/img/gallery/ksetkm15l_3-460x460.jpg"
    ],
    "bd015": [
      "assets/img/gallery/bd015_1-460x460.jpg",
      "assets/img/gallery/bd015_2-460x460.jpg",
      "assets/img/gallery/bd015_3-460x460.jpg"
    ],
    "kssb200frog": [
      "assets/img/gallery/kssb200frog_1-460x460.jpg",
      "assets/img/gallery/kssb200frog_2-460x460.jpg",
      "assets/img/gallery/kssb200frog_3-460x460.jpg"
    ],
    "ksst001": [
      "assets/img/gallery/ksst001_1-460x460.jpg",
      "assets/img/gallery/ksst001_2-460x460.jpg",
      "assets/img/gallery/ksst001_3-460x460.jpg"
    ],
    "bzh11": [
      "assets/img/gallery/bzh11_1-460x460.jpg",
      "assets/img/gallery/bzh11_2-460x460.jpg",
      "assets/img/gallery/bzh11_3-460x460.jpg"
    ],
    "nbk100": [
      "assets/img/gallery/nbk100_1-460x460.jpg",
      "assets/img/gallery/nbk100_2-460x460.jpg",
      "assets/img/gallery/nbk100_3-460x460.jpg"
    ],
    "nbzh003": [
      "assets/img/gallery/nbzh003_1-460x460.jpg",
      "assets/img/gallery/nbzh003_2-460x460.jpg",
      "assets/img/gallery/nbzh003_3-460x460.jpg"
    ],
    "zheltyj": [
      "assets/img/gallery/zheltyj_1-460x460.jpg",
      "assets/img/gallery/zheltyj_2-460x460.jpg",
      "assets/img/gallery/zheltyj_3-460x460.jpg"
    ],
    "hk1383860s": [
      "assets/img/gallery/hk1383860s_1-460x460.jpg",
      "assets/img/gallery/hk1383860s_2-460x460.jpg",
      "assets/img/gallery/hk1383860s_3-460x460.jpg"
    ],
    "esk02": [
      "assets/img/gallery/esk02_1-460x460.jpg",
      "assets/img/gallery/esk02_2-460x460.jpg",
      "assets/img/gallery/esk02_3-460x460.jpg"
    ],
    "esk01": [
      "assets/img/gallery/esk01_1-460x460.jpg",
      "assets/img/gallery/esk01_2-460x460.jpg",
      "assets/img/gallery/esk01_3-460x460.jpg"
    ],
    "esk04": [
      "assets/img/gallery/esk04_1-460x460.jpg",
      "assets/img/gallery/esk04_2-460x460.jpg",
      "assets/img/gallery/esk04_3-460x460.jpg"
    ],
    "esk03": [
      "assets/img/gallery/esk03_1-460x460.jpg",
      "assets/img/gallery/esk03_2-460x460.jpg",
      "assets/img/gallery/esk03_3-460x460.jpg"
    ]
  };
  function initProductCardSliders() {
    const codeOf = (src) => {
      const base = String(src || '').split('/').pop().split('?')[0];
      const m = base.match(/^([A-Za-z0-9]+?)(?:_\d+)?-\d+x\d+\.[a-z]+$/i);
      return m ? m[1] : null;
    };
    const indexOf = (src) => {
      const m = String(src || '').split('/').pop().match(/_(\d+)-\d+x\d+\.[a-z]+$/i);
      return m ? Number(m[1]) : null;
    };
    $$('.product-card').forEach((card) => {
      if (card.dataset.cardSliderReady === '1') return;
      const media = $('.product-card__media', card);
      if (!media) return;
      const mainImg = $('img', media);
      if (!mainImg) return;
      const mainSrc = mainImg.getAttribute('src');
      if (!mainSrc) return;
      const code = codeOf(mainSrc);
      const extras = (code && CARD_GALLERIES[code]) || [];
      const mainIndex = indexOf(mainSrc);
      const slides = [{ src: mainSrc, alt: mainImg.getAttribute('alt') || 'Фото товара' }];
      const seen = new Set([mainSrc]);
      extras.forEach((src) => {
        if (!src || seen.has(src)) return;
        if (mainIndex !== null && indexOf(src) === mainIndex) return;
        seen.add(src);
        slides.push({ src, alt: (mainImg.getAttribute('alt') || 'Фото товара') + ' — фото ' + (slides.length + 1) });
      });
      if (slides.length < 2) {
        const placeholder = document.createElement('div');
        placeholder.className = 'card-dots';
        placeholder.setAttribute('aria-hidden', 'true');
        media.after(placeholder);
        return;
      }
      card.dataset.cardSliderReady = '1';
      media.classList.add('has-card-slider');

      const slider = document.createElement('div');
      slider.className = 'card-slider';
      slider.setAttribute('role', 'group');
      slider.setAttribute('aria-label', 'Фотографии товара');
      slides.forEach((item) => {
        const slide = document.createElement('div');
        slide.className = 'card-slider__slide';
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = item.alt;
        img.loading = 'lazy';
        img.setAttribute('draggable', 'false');
        slide.appendChild(img);
        slider.appendChild(slide);
      });
      media.innerHTML = '';
      media.appendChild(slider);

      const zones = document.createElement('div');
      zones.className = 'card-hover-zones';
      zones.setAttribute('aria-hidden', 'true');
      slides.forEach(() => {
        const zone = document.createElement('span');
        zone.className = 'card-hover-zone';
        zones.appendChild(zone);
      });
      media.appendChild(zones);

      const dots = document.createElement('div');
      dots.className = 'card-dots';
      dots.setAttribute('role', 'tablist');
      dots.setAttribute('aria-label', 'Фото товара');
      const dotBtns = slides.map((_, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'card-dot' + (i === 0 ? ' is-active' : '');
        btn.dataset.index = String(i);
        btn.setAttribute('aria-label', 'Фото ' + (i + 1) + ' из ' + slides.length);
        btn.setAttribute('aria-current', i === 0 ? 'true' : 'false');
        dots.appendChild(btn);
        return btn;
      });
      media.after(dots);

      const currentIndex = () => {
        const w = slider.clientWidth || 1;
        return Math.max(0, Math.min(slides.length - 1, Math.round(slider.scrollLeft / w)));
      };
      const setActive = (idx) => {
        dotBtns.forEach((btn, i) => {
          const on = i === idx;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-current', on ? 'true' : 'false');
        });
      };
      const showInstant = (idx) => {
        const i = Math.max(0, Math.min(slides.length - 1, idx));
        slider.scrollLeft = i * slider.clientWidth;
        setActive(i);
      };
      const goTo = (i) => {
        const idx = Math.max(0, Math.min(slides.length - 1, i));
        slider.scrollTo({ left: idx * slider.clientWidth, behavior: 'smooth' });
        setActive(idx);
      };
      let raf = 0;
      slider.addEventListener('scroll', () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => setActive(currentIndex()));
      }, { passive: true });
      setActive(0);

      dotBtns.forEach((btn, i) => {
        btn.addEventListener('pointerdown', (e) => e.stopPropagation());
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          goTo(i);
        });
      });

      let dragging = false, hoverLocked = false, previewBase = null;
      zones.addEventListener('mousemove', (e) => {
        if (dragging || hoverLocked) return;
        const r = zones.getBoundingClientRect();
        const ratio = Math.min(0.999999, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
        const idx = Math.floor(ratio * slides.length);
        if (previewBase === null) previewBase = currentIndex();
        if (idx !== currentIndex()) showInstant(idx);
      });
      zones.addEventListener('mouseleave', () => {
        if (previewBase === null) return;
        const base = previewBase;
        previewBase = null;
        if (!dragging && !hoverLocked) showInstant(base);
      });
      media.addEventListener('pointerleave', () => { hoverLocked = false; });
      media.addEventListener('pointerenter', () => { if (!dragging) hoverLocked = false; });

      let pointerId = null, startX = 0, startScroll = 0, suppressClick = false;
      const onMove = (e) => {
        if (pointerId === null || e.pointerId !== pointerId) return;
        const dx = e.clientX - startX;
        if (!dragging && Math.abs(dx) > 4) {
          dragging = true;
          hoverLocked = true;
          previewBase = null;
          slider.classList.add('is-dragging');
          media.classList.add('is-dragging');
          try { slider.setPointerCapture(pointerId); } catch (err) {}
        }
        if (!dragging) return;
        e.preventDefault();
        slider.scrollLeft = startScroll - dx;
      };
      const onUp = (e) => {
        if (pointerId === null || (e.pointerId !== undefined && e.pointerId !== pointerId)) return;
        window.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('pointerup', onUp, true);
        window.removeEventListener('pointercancel', onUp, true);
        try { slider.releasePointerCapture(pointerId); } catch (err) {}
        if (dragging) {
          slider.classList.remove('is-dragging');
          media.classList.remove('is-dragging');
          const idx = currentIndex();
          slider.scrollTo({ left: idx * slider.clientWidth, behavior: 'smooth' });
          setActive(idx);
          hoverLocked = true;
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 80);
        }
        pointerId = null;
        dragging = false;
      };
      slider.addEventListener('dragstart', (e) => e.preventDefault());
      media.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        e.stopPropagation();
        pointerId = e.pointerId;
        startX = e.clientX;
        startScroll = slider.scrollLeft;
        dragging = false;
        previewBase = null;
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onUp, true);
      });
      media.addEventListener('click', (e) => {
        if (suppressClick) {
          e.preventDefault();
          e.stopPropagation();
          suppressClick = false;
          return;
        }
        const link = $('.product-card__title a', card);
        if (link) {
          e.preventDefault();
          link.click();
        }
      });
    });
  }
  initProductCardSliders();

  /* ---------- Opt hero banner: assemble animation like the main promo banner ---------- */
  (function initHeroBannerAnimation() {
    const heroes = $$('.opt-hero.is-anim, .about-hero.is-anim');
    if (!heroes.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { heroes.forEach((hero) => hero.classList.remove('is-anim')); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => heroes.forEach((hero) => hero.classList.add('is-active'))));
  })();

  /* ---------- Subtle reveal animation for sections and cards ---------- */
  (function initReveal() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const selectors = [
      'main .page-title', 'main .section-head', 'main .p-head', 'main .product--v3',
      'main .p-card', 'main .p-cashback', 'main .product-grid > .product-card',
      'main .blog-feature', 'main .blog-grid > .blog-card', 'main .shelf > .news-card',
      'main .shelf > .product-card', 'main .feature-grid > .feature-card',
      'main .faq-list > .faq-item', 'main .cta-band', 'main .quiz-banner',
      'main .reviews-grid > *', 'main .review-list > .review-item',
      'main .article-head', 'main .article-cover', 'main .article-aside__card',
      'main .form-card', 'main .split__text', 'main .benefit', 'main .step-card',
      'main .cart-layout', 'main .cart-summary', 'main .articles-grid > .article-card'
    ];
    const targets = $$(selectors.join(',')).filter((el) => !el.closest('.modal-layer, .drawer, .catalog-mega, .viewed-panel, .mobile-buybar, header, footer'));
    if (!targets.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      visible.forEach((entry, index) => {
        observer.unobserve(entry.target);
        const el = entry.target;
        if (!el.animate) return;
        el.animate(
          [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 420, delay: Math.min(index * 35, 140), easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' }
        );
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    targets.forEach((el) => observer.observe(el));
  })();

  /* ---------- Product reviews tabs: reviews / questions ---------- */
  const reviewTabs = $$('.p-reviews-tabs [role="tab"]');
  if (reviewTabs.length) {
    const syncReviewSides = () => {
      const active = reviewTabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
      const kind = active && active.id === 'p-reviews-tab-questions' ? 'questions' : 'reviews';
      $$('.p-reviews-side').forEach((side) => { side.hidden = side.dataset.reviewsSide !== kind; });
    };
    reviewTabs.forEach((tab) => {
      tab.addEventListener('click', syncReviewSides);
      tab.addEventListener('keydown', () => requestAnimationFrame(syncReviewSides));
    });
    syncReviewSides();
  }

  /* ---------- Image lightbox: reviews, certificates, product gallery ---------- */
  (function initImageLightbox() {
    let layer = null, imgEl = null, capEl = null, countEl = null, prevBtn = null, nextBtn = null, closeBtn = null, stage = null, figure = null;
    let items = [], index = 0, isOpen = false, lastFocus = null;

    function ensureLightbox() {
      if (layer) return;
      layer = document.createElement('div');
      layer.className = 'lightbox';
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('inert', '');
      layer.innerHTML = `
        <div class="lightbox__scrim" data-lightbox-close></div>
        <div class="lightbox__stage" role="dialog" aria-modal="true" aria-label="Просмотр изображения" tabindex="-1">
          <button class="lightbox__close icon-btn" type="button" data-lightbox-close aria-label="Закрыть просмотр"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          <button class="lightbox__nav lightbox__nav--prev icon-btn" type="button" data-lightbox-prev aria-label="Предыдущее изображение"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
          <figure class="lightbox__figure">
            <img class="lightbox__img" data-lightbox-img alt="" draggable="false">
            <figcaption class="lightbox__caption" data-lightbox-caption></figcaption>
          </figure>
          <button class="lightbox__nav lightbox__nav--next icon-btn" type="button" data-lightbox-next aria-label="Следующее изображение"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
          <div class="lightbox__count" data-lightbox-count aria-live="polite"></div>
        </div>`;
      document.body.appendChild(layer);
      imgEl = $('[data-lightbox-img]', layer);
      capEl = $('[data-lightbox-caption]', layer);
      countEl = $('[data-lightbox-count]', layer);
      prevBtn = $('[data-lightbox-prev]', layer);
      nextBtn = $('[data-lightbox-next]', layer);
      closeBtn = $('.lightbox__close', layer);
      stage = $('.lightbox__stage', layer);
      figure = $('.lightbox__figure', layer);
      layer.addEventListener('dragstart', (e) => e.preventDefault());
      layer.addEventListener('click', (e) => {
        if (e.target.closest('[data-lightbox-close]') || e.target === stage) { e.preventDefault(); closeLightbox(); return; }
        if (e.target.closest('[data-lightbox-prev]')) { e.preventDefault(); show(index - 1); return; }
        if (e.target.closest('[data-lightbox-next]')) { e.preventDefault(); show(index + 1); }
      });
      let swipe = null;
      figure.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
        try { figure.setPointerCapture(e.pointerId); } catch (err) {}
      });
      const endSwipe = (e) => {
        if (!swipe || (e.pointerId !== undefined && e.pointerId !== swipe.id)) return;
        const dx = e.clientX - swipe.x;
        const dy = e.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) show(index + (dx < 0 ? 1 : -1));
      };
      figure.addEventListener('pointerup', endSwipe);
      figure.addEventListener('pointercancel', () => { swipe = null; });
    }
    function renderLightbox() {
      const item = items[index];
      if (!item) return;
      imgEl.src = item.src;
      imgEl.alt = item.alt || '';
      capEl.textContent = item.alt || '';
      const many = items.length > 1;
      prevBtn.hidden = !many;
      nextBtn.hidden = !many;
      countEl.hidden = !many;
      countEl.textContent = many ? `${index + 1} / ${items.length}` : '';
    }
    function show(i) {
      if (!items.length) return;
      index = ((i % items.length) + items.length) % items.length;
      renderLightbox();
    }
    function openLightbox(list, start, trigger) {
      if (!list || !list.length) return;
      ensureLightbox();
      items = list.map((x) => ({ src: x.src, alt: x.alt || '' }));
      index = Math.min(items.length - 1, Math.max(0, start || 0));
      lastFocus = trigger || document.activeElement;
      isOpen = true;
      const scrollbar = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--modal-scrollbar', scrollbar > 0 ? scrollbar + 'px' : '0px');
      document.body.classList.add('lightbox-open');
      layer.classList.add('is-open');
      layer.setAttribute('aria-hidden', 'false');
      layer.removeAttribute('inert');
      renderLightbox();
      requestAnimationFrame(() => { if (isOpen) closeBtn.focus({ preventScroll: true }); });
    }
    function closeLightbox() {
      if (!isOpen || !layer) return;
      isOpen = false;
      layer.classList.remove('is-open');
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('inert', '');
      document.body.classList.remove('lightbox-open');
      document.documentElement.style.removeProperty('--modal-scrollbar');
      const restore = lastFocus;
      lastFocus = null;
      if (restore && typeof restore.focus === 'function' && document.contains(restore)) {
        try { restore.focus({ preventScroll: true }); } catch (err) { restore.focus(); }
      }
    }
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLightbox(); return; }
      if (e.key === 'ArrowLeft' && items.length > 1) { e.preventDefault(); e.stopPropagation(); show(index - 1); return; }
      if (e.key === 'ArrowRight' && items.length > 1) { e.preventDefault(); e.stopPropagation(); show(index + 1); return; }
      if (e.key === 'Tab') {
        const f = [closeBtn, prevBtn, nextBtn].filter((el) => el && !el.hidden && el.offsetParent !== null);
        if (!f.length) { e.preventDefault(); stage.focus(); return; }
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === stage)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }, true);

    const srcOf = (img) => img.currentSrc || img.src;
    function prepareTrigger(el, getList, openLabel) {
      if (!el || el.dataset.lightboxReady === '1') return;
      el.dataset.lightboxReady = '1';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-haspopup', 'dialog');
      const alt = el.tagName === 'IMG' ? (el.getAttribute('alt') || '') : '';
      el.setAttribute('aria-label', (openLabel || 'Открыть изображение крупнее') + (alt ? ': ' + alt : ''));
      const open = (e) => {
        e.preventDefault();
        const data = getList();
        if (data && data.items && data.items.length) openLightbox(data.items, data.index, el);
      };
      el.addEventListener('click', open);
      if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); }
        });
      }
    }
    // Review photos: browse within the attached photo set of that review
    $$('.review-card__photos, .review-item__photos').forEach((group) => {
      const imgs = $$('img', group);
      if (!imgs.length) return;
      const list = imgs.map((img) => ({ src: srcOf(img), alt: img.getAttribute('alt') || 'Фото покупателя' }));
      imgs.forEach((img, i) => prepareTrigger(img, () => ({ items: list, index: i }), 'Открыть фото крупнее'));
    });
    // Certificates: click card opens the certificate grid as a gallery
    $$('.cert-grid').forEach((grid) => {
      const cards = $$('.cert-card', grid);
      if (!cards.length) return;
      const list = cards.map((card) => {
        const img = $('img', card);
        return { src: img ? srcOf(img) : '', alt: (img && img.getAttribute('alt')) || 'Сертификат соответствия' };
      }).filter((x) => x.src);
      if (!list.length) return;
      cards.forEach((card, i) => prepareTrigger(card, () => ({ items: list, index: i }), 'Открыть сертификат'));
    });
    // Product gallery: open current main photo and allow browsing all gallery photos
    const galleryMain = $('[data-gallery-main]');
    const galleryThumbs = $$('[data-gallery-thumb]');
    if (galleryMain && galleryThumbs.length) {
      const list = galleryThumbs.map((thumb) => {
        const src = thumb.dataset.src ? new URL(thumb.dataset.src, location.href).href : (($('img', thumb) || {}).src || '');
        return { src, alt: thumb.dataset.alt || galleryMain.getAttribute('alt') || 'Фото товара' };
      }).filter((x) => x.src);
      if (list.length) {
        prepareTrigger(galleryMain, () => {
          const current = galleryMain.currentSrc || galleryMain.src;
          let idx = list.findIndex((x) => x.src === current);
          if (idx < 0) idx = Math.max(0, galleryThumbs.findIndex((t) => t.getAttribute('aria-pressed') === 'true'));
          return { items: list, index: idx };
        }, 'Открыть фото товара крупнее');
      }
    }
  })();

  /* Delivery card: pin "Изменить город" to the left when it wraps to a new line */
  $$('.delivery-card').forEach((card) => {
    const city = $('.delivery-card__city', card);
    const text = $('div', card);
    if (!city || !text) return;
    const update = () => {
      const cr = city.getBoundingClientRect();
      const tr = text.getBoundingClientRect();
      city.classList.toggle('is-wrapped', cr.top >= tr.bottom - 1);
    };
    update();
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(card);
    window.addEventListener('resize', update);
  });
})();
