/* Rent Green — demo behaviour for the static site.
   Everything the "account" does is stored only in this browser (localStorage). */
(function () {
  'use strict';
  var D = window.RG_DATA;
  var ROOT = document.body.getAttribute('data-root') || '';
  var PAGE = document.body.getAttribute('data-page') || '';
  var TIER_PRICE = { S: 2, M: 4, L: 6, XL: 10 };
  var PLAN_PRICE = { adult: 6, student: 3 };
  var byId = {};
  D.items.forEach(function (i) { byId[i.id] = i; });
  var libById = {};
  D.libraries.forEach(function (l) { libById[l.id] = l; });

  /* ---------- storage (safe) ---------- */
  var mem = {};
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return key in mem ? mem[key] : fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { mem[key] = val; }
  }

  function iso(d) { return d.toISOString().slice(0, 10); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(s) { return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }

  function seed() {
    var today = new Date();
    var first = new Date(today.getFullYear(), today.getMonth(), 1);
    var r1start = first; // returned earlier this month
    var r2start = today.getDate() > 2 ? addDays(today, -2) : today;
    return {
      v: 2,
      name: 'Koraniella',
      student: true,
      plan: 'none',
      points: 8,
      referralCode: 'KORA-7F3K',
      invited: 1,
      marketing: false,
      rentals: [
        { id: 'r1', itemId: byIdName('Cake Molds Set'), start: iso(r1start), end: iso(addDays(r1start, 6)), status: 'returned', cost: 2, reviewed: true },
        { id: 'r2', itemId: byIdName('Hand Mixer'), start: iso(r2start), end: iso(addDays(r2start, 6)), status: 'active', cost: 4, reviewed: false }
      ],
      myReviews: []
    };
  }
  function byIdName(n) { for (var k in byId) if (byId[k].name === n) return k; return D.items[0].id; }
  function state() { var s = load('rg-demo', null); if (!s || s.v !== 2) { s = seed(); save('rg-demo', s); } return s; }
  function setState(s) { save('rg-demo', s); }

  /* ---------- helpers ---------- */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function itemUrl(i) { return ROOT + 'items/' + i.slug + '.html'; }
  function img(i) { return ROOT + 'assets/img/items/' + i.image + '.webp'; }

  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
  }

  function reviewsFor(id) {
    var s = state();
    var base = (byId[id] && byId[id].reviews) || [];
    var mine = s.myReviews.filter(function (r) { return r.itemId === id; }).map(function (r) { return [r.rating, s.name + ' (you)', r.comment]; });
    return mine.concat(base);
  }
  function stats(id) {
    var r = reviewsFor(id); if (!r.length) return null;
    var sum = 0; r.forEach(function (x) { sum += x[0]; });
    return { avg: sum / r.length, count: r.length };
  }
  function starStr(avg) { var n = Math.round(avg); return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n); }

  function paintRatings() {
    $all('[data-rating-for]').forEach(function (el) {
      var st = stats(el.getAttribute('data-rating-for'));
      el.innerHTML = st ? '<span class="s" aria-hidden="true">' + starStr(st.avg) + '</span><span>' + st.avg.toFixed(1) + ' (' + st.count + ')</span><span class="sr-only">Rated ' + st.avg.toFixed(1) + ' out of 5</span>' : '<span>New item</span>';
    });
  }

  function paintPrices() {
    var s = state();
    $all('[data-price-for]').forEach(function (el) {
      var it = byId[el.getAttribute('data-price-for')];
      if (s.plan !== 'none') { var st = el.querySelector('strong'); st.textContent = '€0'; el.querySelector('span').textContent = 'with your membership (€' + it.price + ' without)'; }
    });
  }

  /* ---------- referral banner ---------- */
  function referral() {
    var m = /[?&]ref=([A-Za-z0-9-]+)/.exec(location.search);
    if (m) save('rg-ref', m[1]);
    var ref = load('rg-ref', null);
    if (ref && PAGE !== 'account') {
      var b = document.createElement('div');
      b.className = 'ref-banner';
      b.textContent = 'A friend invited you (' + ref + '): your first borrow is free.';
      var slot = $('#ref-slot'); if (slot) slot.appendChild(b);
    }
  }

  /* ---------- cookie banner ---------- */
  function cookies(forceOpen) {
    var choice = load('rg-cookies', null);
    var existing = $('.cookie'); if (existing) existing.remove();
    if (choice && !forceOpen) return;
    var c = choice || { analytics: false, marketing: false };
    var el = document.createElement('section');
    el.className = 'cookie'; el.setAttribute('aria-label', 'Cookie choices');
    el.innerHTML = '<h2 style="font-size:1rem">Cookies on Rent Green</h2>' +
      '<p>We use essential cookies to make the site work. With your permission we\'d also use analytics cookies to understand which pages help people borrow. You can change this anytime in the footer.</p>' +
      '<div class="cookie-prefs" hidden>' +
      '<div class="toggle-row"><div><strong class="small">Essential</strong><p class="xs">Needed for reservations and your demo account. Always on.</p></div><label class="switch"><input type="checkbox" checked disabled aria-label="Essential cookies"><span></span></label></div>' +
      '<div class="toggle-row"><div><strong class="small">Analytics</strong><p class="xs">Anonymous visit statistics.</p></div><label class="switch"><input type="checkbox" data-ck="analytics" aria-label="Analytics cookies"' + (c.analytics ? ' checked' : '') + '><span></span></label></div>' +
      '<div class="toggle-row"><div><strong class="small">Marketing</strong><p class="xs">Measure our ads and campaigns.</p></div><label class="switch"><input type="checkbox" data-ck="marketing" aria-label="Marketing cookies"' + (c.marketing ? ' checked' : '') + '><span></span></label></div>' +
      '</div>' +
      '<div class="row"><button class="btn btn-secondary" data-act="reject">Reject all</button><button class="btn btn-secondary" data-act="custom">Customise</button><button class="btn btn-secondary" data-act="accept">Accept all</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-act'); if (!a) return;
      if (a === 'custom') {
        var p = $('.cookie-prefs', el);
        if (p.hidden) { p.hidden = false; e.target.textContent = 'Save choices'; return; }
        save('rg-cookies', { analytics: $('[data-ck=analytics]', el).checked, marketing: $('[data-ck=marketing]', el).checked, at: new Date().toISOString() });
      } else {
        var on = a === 'accept';
        save('rg-cookies', { analytics: on, marketing: on, at: new Date().toISOString() });
      }
      el.remove(); toast('Cookie preferences saved');
    });
  }

  /* ---------- footer newsletter ---------- */
  function newsletter() {
    $all('form.news').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var email = f.querySelector('input').value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Please enter a valid email address'); return; }
        var list = load('rg-newsletter', []); list.push({ email: email, at: new Date().toISOString(), source: PAGE }); save('rg-newsletter', list);
        f.outerHTML = '<p class="small" style="margin-top:10px;color:#fff">Thanks! Your first borrowing tips arrive next month. Unsubscribe in one click from any email.</p>';
      });
    });
    var cs = $('#cookie-settings'); if (cs) cs.addEventListener('click', function () { cookies(true); });
  }

  /* ---------- browse page ---------- */
  function browse() {
    var params = new URLSearchParams(location.search);
    var cat = params.get('category') || 'all';
    var lib = params.get('library') || 'all';
    var q = params.get('q') || '';
    var input = $('#q'), libSel = $('#library');
    input.value = q; libSel.value = libById[lib] ? lib : 'all';
    var STOP = ['a','an','the','for','to','in','on','at','of','and','or','with','my','me','i','need','want','some','paris','rent','rental','renting','borrow','borrowing','hire','near','nearby','cheap','best','de','le','la','les','un','une'];
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function stem(w) { if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y'; if (w.length > 4 && /(ches|shes|xes)$/.test(w)) return w.slice(0, -2); if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1); return w; }
    function words(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean).map(stem); }
    var cards = $all('[data-item]').map(function (c) { return { el: c, words: words(c.getAttribute('data-search')) }; });
    function apply() {
      var raw = input.value.trim();
      var terms = words(raw).filter(function (t) { return t.length > 1 && STOP.indexOf(t) === -1; });
      var scored = cards.map(function (c) {
        var ok = (cat === 'all' || c.el.getAttribute('data-cat') === cat) && (libSel.value === 'all' || c.el.getAttribute('data-lib') === libSel.value);
        var score = 0;
        if (ok && terms.length) terms.forEach(function (t) { if (c.words.some(function (w) { return w.indexOf(t) === 0; })) score++; });
        return { c: c, ok: ok, score: score };
      });
      var best = 0; scored.forEach(function (s) { if (s.ok && s.score > best) best = s.score; });
      var n = 0;
      scored.forEach(function (s) {
        var show = s.ok && (!terms.length || (best > 0 && s.score === best));
        s.c.el.hidden = !show; if (show) n++;
      });
      $all('.chip[data-cat]').forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-cat') === cat ? 'true' : 'false'); });
      $('#count').textContent = n + (n === 1 ? ' item' : ' items') + (raw ? ' for \u201c' + raw + '\u201d' : '');
      $('#empty').hidden = n !== 0;
      var p = new URLSearchParams();
      if (cat !== 'all') p.set('category', cat);
      if (libSel.value !== 'all') p.set('library', libSel.value);
      if (raw) p.set('q', raw);
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    }
    var form = $('#search-form'); if (form) form.addEventListener('submit', function (e) { e.preventDefault(); apply(); input.blur(); });
    $all('.chip[data-cat]').forEach(function (c) { c.addEventListener('click', function () { cat = c.getAttribute('data-cat'); apply(); }); });
    input.addEventListener('input', apply); libSel.addEventListener('change', apply);
    $('#reset-filters').addEventListener('click', function () { cat = 'all'; input.value = ''; libSel.value = 'all'; apply(); });
    apply();
  }

  /* ---------- item page ---------- */
  function itemPage() {
    var id = document.body.getAttribute('data-item-id'), it = byId[id];
    var s = state();
    var date = $('#pickup'); var t = new Date();
    date.min = iso(t); date.max = iso(addDays(t, 60)); date.value = iso(addDays(t, 1));
    function updEnd() { if (date.value) $('#return-date').textContent = fmtDate(iso(addDays(new Date(date.value + 'T12:00:00'), it.maxDuration - 1))); }
    date.addEventListener('change', updEnd); updEnd();
    if (s.plan !== 'none') { $('#member-note').hidden = false; $('#nonmember-note').hidden = true; }

    var dlg = $('#reserve-dialog');
    function place() {
      var v = $('#pickup-place') ? $('#pickup-place').value : 'lib';
      if (v === 'lib') return { name: libById[it.library].name, campus: false };
      var c = (D.campus || []).filter(function (x) { return x.id === v; })[0];
      return { name: c.name, campus: true };
    }
    $('#reserve-btn').addEventListener('click', function () {
      s = state();
      if (!date.value) { toast('Choose a pickup date'); return; }
      var member = s.plan !== 'none';
      var refCode = load('rg-ref', null), offer = load('rg-offer', null);
      var ref = (refCode || offer) && !s.usedRefOffer;
      var canFree = !member && s.points >= 10;
      var pl = place();
      var start = pl.campus ? iso(addDays(new Date(date.value + 'T12:00:00'), 1)) : date.value, end = iso(addDays(new Date(start + 'T12:00:00'), it.maxDuration - 1));
      var html = '<div class="line"><span>' + esc(it.name) + '</span><span class="mono">€' + it.price + '</span></div>' +
        '<div class="line"><span>Pick up</span><span>' + fmtDate(start) + ' · ' + esc(pl.name) + '</span></div>' +
        '<div class="line"><span>Return by</span><span>' + fmtDate(end) + '</span></div>';
      if (member) html += '<div class="line"><span>Membership</span><span class="mono">−€' + it.price + '</span></div>';
      else if (ref) html += '<div class="line"><span>' + (refCode ? 'Friend\'s invite' : 'Welcome offer') + ': first borrow free</span><span class="mono">−€' + it.price + '</span></div>';
      else if (canFree) html += '<label class="check"><input type="checkbox" id="use-free"> Use 10 loyalty points for a free borrow (you have ' + s.points + ')</label>';
      html += '<div class="line total"><span>Total</span><span class="mono" id="dlg-total">€' + ((member || ref) ? 0 : it.price) + '</span></div>';
      if (!member) html += '<p class="xs muted mt-1">Members borrow this for €0. Membership from €3/month with the student discount. <a class="link" href="' + ROOT + 'plans.html">See plans</a></p>';
      $('#dlg-body').innerHTML = html;
      var uf = $('#use-free'); if (uf) uf.addEventListener('change', function () { $('#dlg-total').textContent = '€' + (uf.checked ? 0 : it.price); });
      dlg.showModal();
      $('#confirm-btn').onclick = function () {
        var free = member || ref || (uf && uf.checked);
        var cost = free ? 0 : it.price;
        if (uf && uf.checked) s.points -= 10;
        if (ref) s.usedRefOffer = true;
        s.rentals.unshift({ id: 'r' + Date.now(), itemId: id, start: start, end: end, status: 'active', cost: cost, reviewed: false, place: pl.name });
        setState(s); dlg.close();
        $('#reserved').hidden = false;
        $('#reserved-text').textContent = 'Reserved! Pick up your ' + it.name + ' at ' + pl.name + ' on ' + fmtDate(start) + '. We\'ll remind you 2 days before your return date.';
        $('#reserved').scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });
    $('#cancel-btn').addEventListener('click', function () { dlg.close(); });
    renderItemReviews(id);
  }
  function renderItemReviews(id) {
    var box = $('#reviews'); if (!box) return;
    var r = reviewsFor(id);
    if (!r.length) { box.innerHTML = '<p class="muted">No reviews yet. Borrow it and be the first to review.</p>'; return; }
    box.innerHTML = r.map(function (x) {
      return '<article class="card review"><span class="s" aria-label="' + x[0] + ' out of 5 stars">' + starStr(x[0]) + '</span><blockquote>' + esc(x[2] || '') + '</blockquote><cite>' + esc(x[1]) + '</cite></article>';
    }).join('');
  }

  /* ---------- plans page ---------- */
  function plansPage() {
    var who = state().student ? 'student' : 'adult';
    function paint() {
      var s = state();
      $all('.seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-who') === who ? 'true' : 'false'); });
      $('#member-amount').innerHTML = '€' + PLAN_PRICE[who] + '<small> /month</small>';
      $('#member-who').textContent = who === 'student' ? 'Student discount: for high school and university students. Show a valid student card at your first pickup.' : 'Standard price. In education? The student discount is €3/month.';
      var btn = $('#member-btn'), payg = $('#payg-btn');
      if (s.plan !== 'none') {
        btn.textContent = s.plan === who ? 'Your current plan' : 'Switch to the ' + (who === 'student' ? 'student discount' : 'standard price');
        btn.disabled = s.plan === who;
        payg.textContent = 'Switch to pay per borrow';
      } else {
        btn.textContent = 'Become a member'; btn.disabled = false;
        payg.textContent = 'Your current plan';
      }
      payg.disabled = s.plan === 'none';
    }
    $all('.seg button').forEach(function (b) { b.addEventListener('click', function () { who = b.getAttribute('data-who'); paint(); }); });
    $('#member-btn').addEventListener('click', function () {
      var s = state(); s.plan = who; s.student = who === 'student'; setState(s); paint();
      toast('Welcome to Rent Green membership! Unlimited borrowing for €' + PLAN_PRICE[who] + '/month.');
    });
    $('#payg-btn').addEventListener('click', function () { var s = state(); s.plan = 'none'; setState(s); paint(); toast('Switched to pay per borrow.'); });
    paint();
  }

  /* ---------- account page ---------- */
  function accountPage() {
    var dlg = $('#review-dialog'), rating = 0, current = null;
    function render() {
      var s = state();
      $('#acct-name').textContent = s.name;
      var planTxt = s.plan === 'none' ? 'Pay per borrow' : (s.plan === 'student' ? 'Membership · student discount · €3/month' : 'Membership · standard price · €6/month');
      $('#acct-plan').textContent = planTxt;
      $('#cancel-member').hidden = s.plan === 'none';
      $('#points-card').hidden = s.plan !== 'none';
      $('#member-card').hidden = s.plan === 'none';
      $('#points').textContent = s.points;
      var pct = Math.min((s.points % 10) * 10, 100);
      $('#points-bar').style.width = (s.points >= 10 ? 100 : pct) + '%';
      $('#points-left').textContent = s.points >= 10 ? 'You have a free borrow ready to use at checkout.' : (10 - s.points) + ' more borrow' + (10 - s.points === 1 ? '' : 's') + ' until a free one.';
      // nudge
      var now = new Date(), month = s.rentals.filter(function (r) { var d = new Date(r.start + 'T12:00:00'); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
      var spent = month.reduce(function (a, r) { return a + r.cost; }, 0);
      var showNudge = s.plan === 'none' && month.length >= 2;
      $('#nudge').hidden = !showNudge;
      if (showNudge) $('#nudge-text').textContent = 'You\'ve spent €' + spent + ' on ' + month.length + ' borrows this month. Membership is €6/month for unlimited borrowing, or €3/month with the student discount.';
      // rentals
      var list = $('#rentals');
      list.innerHTML = s.rentals.length ? s.rentals.map(function (r) {
        var it = byId[r.itemId]; if (!it) return '';
        var act = r.status === 'active' ? '<div class="rental-actions"><button class="btn btn-ghost" data-extend="' + r.id + '" style="min-height:40px">+3 days · €1</button><button class="btn btn-secondary" data-return="' + r.id + '" style="min-height:40px">Mark returned</button></div>'
          : (!r.reviewed ? '<button class="btn btn-ghost" data-review="' + r.id + '" style="min-height:40px">Review</button>' : '<span class="status returned">Returned</span>');
        return '<div class="rental"><img src="' + img(it) + '" alt="' + esc(it.name) + '"><div><a class="link" style="color:var(--fg)" href="' + itemUrl(it) + '">' + esc(it.name) + '</a>' +
          '<p class="xs muted">' + fmtDate(r.start) + ' → ' + fmtDate(r.end) + ' · ' + esc(r.place || libById[it.library].name) + ' · ' + (r.cost ? '€' + r.cost : 'Free') + '</p>' +
          (r.status === 'active' ? '<span class="status active">Borrowed</span>' : '') + '</div>' + act + '</div>';
      }).join('') : '<p class="muted">No borrows yet. <a class="link" href="' + ROOT + 'browse.html">Find something to borrow</a>.</p>';
      // impact
      var returned = s.rentals.filter(function (r) { return r.status === 'returned'; });
      var co2 = returned.reduce(function (a, r) { return a + ((byId[r.itemId] && byId[r.itemId].co2) || 0); }, 0);
      $('#impact-co2').textContent = co2.toFixed(1) + ' kg';
      $('#impact-items').textContent = returned.length;
      $('#impact-borrows').textContent = s.rentals.length;
      // referral
      var link = location.origin + location.pathname.replace(/account\.html.*$/, '') + 'index.html?ref=' + s.referralCode;
      $('#ref-link').value = link;
      $('#ref-count').textContent = s.invited;
      $('#marketing').checked = !!s.marketing;
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-return],[data-review],[data-extend]'); if (!t) return;
      var s = state();
      if (t.hasAttribute('data-extend')) {
        var x = s.rentals.filter(function (y) { return y.id === t.getAttribute('data-extend'); })[0];
        x.end = iso(addDays(new Date(x.end + 'T12:00:00'), 3)); x.cost += 1; x.extended = (x.extended || 0) + 1;
        setState(s); render(); toast('Extended: return by ' + fmtDate(x.end) + ' (+€1)'); return;
      }
      if (t.hasAttribute('data-return')) {
        var r = s.rentals.filter(function (x) { return x.id === t.getAttribute('data-return'); })[0];
        r.status = 'returned';
        if (s.plan === 'none') { s.points += 1; toast('Item returned! You earned 1 loyalty point.'); } else toast('Item returned. Thanks for borrowing!');
        setState(s); render(); openReview(r);
      } else {
        openReview(s.rentals.filter(function (x) { return x.id === t.getAttribute('data-review'); })[0]);
      }
    });
    function openReview(r) {
      current = r; rating = 0; paintStars();
      $('#review-title').textContent = 'How was the ' + byId[r.itemId].name + '?';
      $('#review-comment').value = '';
      dlg.showModal();
    }
    function paintStars() { $all('.rate button').forEach(function (b, i) { b.classList.toggle('on', i < rating); b.setAttribute('aria-pressed', i < rating ? 'true' : 'false'); }); }
    $all('.rate button').forEach(function (b, i) { b.addEventListener('click', function () { rating = i + 1; paintStars(); }); });
    $('#review-later').addEventListener('click', function () { dlg.close(); });
    $('#review-send').addEventListener('click', function () {
      if (!rating) { toast('Choose 1 to 5 stars'); return; }
      var s = state();
      s.myReviews.push({ itemId: current.itemId, rating: rating, comment: $('#review-comment').value.trim() });
      s.rentals.forEach(function (x) { if (x.id === current.id) x.reviewed = true; });
      setState(s); dlg.close(); render(); toast('Thanks! Your review helps the next borrower.');
    });
    $('#cancel-member').addEventListener('click', function () {
      if (!confirmCancel()) return;
      var s = state(); s.plan = 'none'; setState(s); render(); toast('Membership cancelled. You can still borrow per item.');
    });
    function confirmCancel() { return window.confirm('Cancel your membership? You can keep borrowing per item and rejoin anytime.'); }
    $('#copy-ref').addEventListener('click', function () {
      var v = $('#ref-link').value;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast('Link copied'); }, function () { $('#ref-link').select(); toast('Select and copy the link'); });
    });
    var share = $('#share-ref');
    if (navigator.share) share.addEventListener('click', function () { navigator.share({ title: 'Rent Green', text: 'Borrow what you need from a library near you. We both get a free borrow:', url: $('#ref-link').value }).catch(function () {}); });
    else share.hidden = true;
    $('#marketing').addEventListener('change', function (e) { var s = state(); s.marketing = e.target.checked; setState(s); toast(e.target.checked ? 'We\'ll email you only if you haven\'t borrowed in a while' : 'Emails turned off'); });
    $('#reset-demo').addEventListener('click', function () { setState(seed()); save('rg-ref', null); save('rg-offer', null); render(); toast('Demo account reset'); });
    render();
  }

  /* ---------- libraries page ---------- */
  function librariesPage() {
    var libs = window.RG_LIBS || [];
    var mapEl = $('#map');
    if (!mapEl) return;
    var g = (window.RG_GMAP || mapEl.getAttribute('data-gmap') || '').trim();
    var m1 = /src="([^"]+)"/.exec(g); if (m1) g = m1[1];
    if (/^https:\/\/www\.google\.[a-z.]+\/maps\//.test(g)) {
      mapEl.innerHTML = '<iframe src="' + esc(g) + '" title="Google map of the Rent Green libraries and campus corners in Paris" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
      mapEl.classList.add('gmap');
      $('.map-note').textContent = 'Click a pin to see the library. Exact addresses are shared after you reserve.';
      return;
    }
    if (!window.L) { var mc = $('#map-card'); if (mc) mc.hidden = true; return; }
    var map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    var markers = {};
    var bounds = [];
    libs.forEach(function (l) {
      var icon = L.divIcon({ className: 'rg-marker' + (l.campus ? ' campus' : ''), html: '<span>' + (l.campus ? 'U' : l.items) + '</span>', iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -18] });
      var m = L.marker([l.lat, l.lng], { icon: icon, title: l.name, alt: l.name, keyboard: true }).addTo(map);
      m.bindPopup('<div class="rg-pop"><strong>' + esc(l.name) + '</strong><span>' + esc(l.area) + ' · ' + esc(l.hours) + '</span><p>' + esc(l.desc) + '</p>' + (l.campus ? '<span>Proposed partnership (student project)</span>' : '<a href="browse.html?library=' + l.id + '">See the ' + l.items + ' items here &rarr;</a>') + '</div>');
      markers[l.id] = m; bounds.push([l.lat, l.lng]);
    });
    map.fitBounds(bounds, { padding: [40, 40] });
    $all('.show-on-map').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        var m = markers[b.getAttribute('data-lib')];
        mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        map.flyTo(m.getLatLng(), 15, { duration: 0.8 }); setTimeout(function () { m.openPopup(); }, 850);
      });
    });
    var h = location.hash.replace('#lib-', '');
    if (markers[h]) setTimeout(function () { markers[h].openPopup(); }, 300);
  }

  /* ---------- init ---------- */
  if (document.body.hasAttribute('data-offer')) save('rg-offer', true);
  referral();
  paintRatings();
  paintPrices();
  newsletter();
  if (PAGE === 'browse') browse();
  if (PAGE === 'item') itemPage();
  if (PAGE === 'plans') plansPage();
  if (PAGE === 'account') accountPage();
  if (PAGE === 'libraries') librariesPage();
  cookies(false);
})();
