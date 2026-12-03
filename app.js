/* PhishSafe prototype – TECH330 PD2
   Browser-only app: all logic runs on the user's device. Messages are never stored or sent. */
(function () {
  'use strict';

  // ===================== DATA: quiz question bank =====================
  // All names, companies and links are made up for teaching.
  const QUESTIONS = [
    {
      type: 'Email', from: 'security@nationalbank-verify.co', subject: 'URGENT: Your account will be locked in 24 hours',
      body: 'Dear Customer,\nWe noticed unusual activity on your account. To avoid suspension, please verify your identity now by entering your username and password at the link below.\nhttp://nationalbank-verify.co/login\nThank you,\nSecurity Team',
      answer: 'phishing',
      why: 'The sender domain is not the real bank, the message creates panic ("locked in 24 hours"), and it asks for your password. Real banks never ask for passwords by email.'
    },
    {
      type: 'Email', from: 'noreply@courseportal.edu', subject: 'New grade posted: TECH330 Quiz 3',
      body: 'Hello,\nA new grade has been posted for TECH330 Quiz 3. Log in to the course portal the way you normally do to see your result.\nThis is an automatic message. Please do not reply.',
      answer: 'safe',
      why: 'There is no link, no pressure and no request for personal details. It tells you to log in the usual way, which is what real services do.'
    },
    {
      type: 'Text message (SMS)', from: '+965 5xxx 1290 (unknown number)', subject: '',
      body: 'Your parcel is on hold at our warehouse. Pay the 0.350 KD delivery fee within 12 hours or it will be returned: http://track-parcel-help.top/pay',
      answer: 'phishing',
      why: 'A small "delivery fee", a short deadline, an unknown number and a strange .top link are classic parcel-scam signs. The link leads to a page that steals card details.'
    },
    {
      type: 'Email', from: 'orders@shopnest.com', subject: 'Your order #48213 has shipped',
      body: 'Hi Sara,\nGood news! Your order #48213 (wireless mouse) has shipped and should arrive on Thursday.\nYou can track it any time from "My Orders" on our website or in the ShopNest app.\nThanks for shopping with us.',
      answer: 'safe',
      why: 'It uses your real name and order details, asks for nothing, and tells you to check your orders through the official website or app.'
    },
    {
      type: 'Email', from: 'rewards@giftcard-winners.xyz', subject: 'Congratulations! You won a $500 gift card',
      body: 'Congratulations!! You have been selected as our lucky winner. Claim your $500 gift card now: https://bit.ly/claim-500-gift\nYou only need to enter your card details to pay the small processing fee. Offer expires today!',
      answer: 'phishing',
      why: 'You cannot win a prize you never entered. The shortened link hides the real website, and paying a "processing fee" with your card is how the scam takes your money.'
    },
    {
      type: 'Email', from: 'IT Help Desk <it-support@unl-mail.net>', subject: 'Mailbox full – action required',
      body: 'Your mailbox has reached its storage limit and you will stop receiving emails.\nClick here to verify your password and get more space: http://192.168.4.20/mail-upgrade\nIT Help Desk',
      answer: 'phishing',
      why: 'The link is a bare IP address instead of a real website name, the sender domain is not your organization, and it asks you to verify your password.'
    },
    {
      type: 'Chat message', from: 'Noura (saved contact)', subject: '',
      body: 'Hey! Are we still meeting at the library at 3? I will bring the notes for the project.',
      answer: 'safe',
      why: 'It comes from a saved contact, matches a real plan, and has no links or requests for information or money.'
    },
    {
      type: 'Email', from: 'Ahmed Al-Salem <ahmed.office.manager@gmail.com>', subject: 'Quick favor',
      body: 'Hi,\nI need you to buy 5 gift cards (50 KD each) for a client right away and send me the codes. I am in a meeting so don\'t call me. I will pay you back today.\nAhmed',
      answer: 'phishing',
      why: 'This is "boss fraud". A manager using a personal Gmail address, asking for gift card codes urgently and telling you not to call are all red flags. Always confirm by phone.'
    },
    {
      type: 'Text message (SMS)', from: 'StudyCloud', subject: '',
      body: 'Your StudyCloud verification code is 482193. Do not share this code with anyone. If you did not try to sign in, ignore this message.',
      answer: 'safe',
      why: 'This is a normal sign-in code that you requested. It warns you not to share it and has no link. It only becomes a scam if someone asks you to send them the code.'
    },
    {
      type: 'Email', from: 'billing@streamflix-billing-update.com', subject: 'Payment failed – update your details',
      body: 'Hello user,\nYour last payment was declined and your StreamFlix account will be suspended. Update your credit card details immediately at:\nhttp://streamflix-billing-update.com/account\nStreamFlix Billing',
      answer: 'phishing',
      why: 'The generic greeting ("Hello user"), the threat of suspension, the fake-looking domain with "billing-update", and the request for card details all show this is phishing.'
    }
  ];

  const HINTS = [
    'Look at the sender address. Is it the real company?',
    'Does the message ask you for anything? Real services rarely do.',
    'Would a real delivery company ask for a fee by text?',
    'Does the message ask for personal details or just give information?',
    'Did you enter any competition? Where does the link really go?',
    'Look closely at the link. Is it a normal website name?',
    'Do you know this person, and does the message make sense?',
    'Is a manager asking for gift cards normal? Why can\'t you call?',
    'Did you just try to sign in? Is anyone asking you to send the code?',
    'How does it greet you? What does it want you to type in?'
  ];

  // ===================== DATA: checker samples =====================
  const SAMPLES = [
    'Congratulations! You have won a free smartphone. Click here within 1 hour to claim your prize: http://free-prize-claim.xyz/win and enter your card details to pay delivery.',
    'Dear customer, we detected unauthorized login attempts on your bank account. Your account has been suspended. Please confirm your PIN and password immediately at https://secure-login.mybank-alert.top/verify to restore access.',
    'Hi Ghala, the group meeting for our TECH330 project is moved to Sunday at 2 pm in room B204. Please bring your laptop. Thanks!'
  ];

  // ===================== DATA: phishing rules =====================
  // Each text rule: id, label, points, regex, explanation.
  const TEXT_RULES = [
    { id: 'urgency', label: 'Urgent or time pressure', points: 20,
      re: /\b(urgent|urgently|immediately|right away|act now|asap|final notice|last warning|expires? (today|soon)|within \d+ ?(hours?|hrs?|minutes?|mins?|days?))\b/i,
      why: 'Scammers rush you so you do not stop to think.' },
    { id: 'threat', label: 'Threat or scary warning', points: 15,
      re: /\b(suspend(ed)?|suspension|locked|deactivat\w*|terminat\w*|unusual activity|unauthori[sz]ed|blocked|legal action)\b/i,
      why: 'Messages that threaten to close your account try to scare you into acting.' },
    { id: 'credentials', label: 'Asks for a password, PIN or code', points: 25,
      re: /\b(enter|confirm|verify|update|send|provide|reply with|share|type)\b\W+(?:\w+\W+){0,4}?(password|passcode|pin|otp|one[- ]time (password|code)|verification code|code|login details|username|identity)\b/ig,
      negatable: true,
      why: 'Real companies never ask you to send or type your password, PIN or codes through a message link.' },
    { id: 'money', label: 'Asks for money, card or bank details', points: 25,
      re: /\b(card details|card number|credit card|debit card|cvv|bank details|iban|payment details|gift ?cards?|wire transfer|bitcoin|crypto|processing fee|delivery fee|pay (the |a )?(small )?fee)\b/i,
      why: 'Asking for card details, fees or gift cards is how most scams take money.' },
    { id: 'prize', label: 'Prize that is too good to be true', points: 20,
      re: /\b(congratulations|you('ve| have)? (won|been selected)|lucky winner|winner|prize|lottery|free (iphone|gift|money|phone)|claim your)\b/i,
      why: 'You cannot win a prize you never entered.' },
    { id: 'greeting', label: 'Generic greeting', points: 10,
      re: /\b(dear (customer|user|client|member|valued customer|account holder|sir\/madam)|hello (user|customer))\b/i,
      why: 'Real companies usually use your name. "Dear customer" is common in mass phishing.' },
    { id: 'click', label: 'Pushes you to click or open something', points: 10,
      re: /\b(click (here|the link|below|now)|open the attachment|download the (file|attachment)|tap the link)\b/i,
      why: 'Phishing messages push you to click a link or open a file.' },
    { id: 'secrecy', label: 'Asks for secrecy or blocks checking', points: 15,
      re: /\b(don'?t (tell|call)|do not (tell|call)|keep (this|it) (private|confidential|secret|between us)|i'?m in a meeting|i am in a meeting)\b/i,
      why: 'Scammers stop you from checking with someone else.' }
  ];

  const SUSPICIOUS_TLDS = ['xyz', 'top', 'click', 'zip', 'info', 'ru', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'loan', 'rest', 'country', 'support'];
  const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'ow.ly', 'rb.gy', 'shorturl.at'];
  const BAIT_WORDS = /(verify|secure|login|log-in|signin|update|account|billing|support|alert|claim|prize|winner|help|confirm|unlock)/i;

  // ===================== ANALYSIS ENGINE =====================
  function findUrls(text) {
    const re = /\b((?:https?:\/\/|www\.)[^\s<>"')]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/[^\s<>"')]*)/gi;
    const out = []; let m;
    while ((m = re.exec(text))) out.push(m[1].replace(/[.,!?;:]+$/, ''));
    return out;
  }

  function hostOf(url) {
    let u = url.replace(/^https?:\/\//i, '');
    const at = u.lastIndexOf('@', u.indexOf('/') === -1 ? u.length : u.indexOf('/'));
    if (at !== -1) u = u.slice(at + 1);
    return u.split(/[\/?#:]/)[0].toLowerCase();
  }

  function analyze(text) {
    const reasons = [];
    const add = (label, points, why, example) => reasons.push({ label, points, why, example });

    TEXT_RULES.forEach(rule => {
      let hit = null;
      if (rule.negatable) {
        rule.re.lastIndex = 0; let m;
        while ((m = rule.re.exec(text))) {
          const before = text.slice(Math.max(0, m.index - 8), m.index).toLowerCase();
          if (!/(not|never|n't)\s*$/.test(before)) { hit = m[0]; break; }
        }
      } else {
        const m = text.match(rule.re); if (m) hit = m[0];
      }
      if (hit) add(rule.label, rule.points, rule.why, hit);
    });

    const urls = findUrls(text);
    const seen = new Set();
    const once = (key, label, points, why, example) => { if (!seen.has(key)) { seen.add(key); add(label, points, why, example); } };
    urls.forEach(url => {
      const host = hostOf(url);
      const tld = host.split('.').pop();
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) once('ip', 'Link uses a number (IP address) instead of a website name', 30, 'Real companies use their name in links, not a string of numbers.', url);
      if (/^http:\/\//i.test(url)) once('http', 'Link is not secure (http, not https)', 10, 'Login or payment pages should always use https.', url);
      if (SUSPICIOUS_TLDS.includes(tld)) once('tld', 'Link ends in an unusual domain (.' + tld + ')', 20, 'Endings like .xyz or .top are cheap and often used for scam sites.', url);
      if (SHORTENERS.some(s => host === s || host.endsWith('.' + s))) once('short', 'Shortened link hides the real website', 15, 'Short links hide where you will really end up.', url);
      if (/^(https?:\/\/)?[^\/]*@/i.test(url)) once('at', 'Link contains an "@" trick', 25, 'Everything before the "@" in a link is ignored, so it can fake a real name.', url);
      const name = host.split('.').slice(0, -1).join('.');
      if (name.includes('-') && BAIT_WORDS.test(name)) once('bait', 'Fake-looking website name', 20, 'Names like "bank-verify" or "billing-update" copy a real brand to look trustworthy.', host);
      if (host.split('.').length > 4) once('subs', 'Link has many sub-parts', 10, 'Long chains like secure.login.bank.example.top hide the real site at the end.', host);
    });

    let score = reasons.reduce((s, r) => s + r.points, 0);
    score = Math.min(100, score);
    let level = 'safe';
    if (score >= 70) level = 'dan';
    else if (score >= 31) level = 'sus';
    return { score, level, reasons, urls };
  }

  const LEVELS = {
    safe: { name: 'Safe', icon: '✓', summary: 'We did not find strong signs of phishing in this message.',
      tips: ['Still check that you know the sender.', 'If it has a link, open the website yourself instead of clicking.', 'Never share passwords or codes, even with messages that look safe.'] },
    sus: { name: 'Suspicious', icon: '!', summary: 'This message has some warning signs. Be careful before you act on it.',
      tips: ['Do not click links or open attachments yet.', 'Contact the company or person using a phone number or website you already know.', 'Do not share any personal, bank or login details.', 'If it turns out to be fake, delete it and block the sender.'] },
    dan: { name: 'Dangerous', icon: '!', summary: 'This message shows strong signs of phishing. Do not click the link.',
      tips: ['Do not click the link or reply.', 'Never share card details, passwords or codes.', 'Delete the message and block the sender.', 'Report it to your email or phone provider, or to your IT department.', 'If you already entered details, change your password and call your bank right away.'] }
  };

  // ===================== HELPERS =====================
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: ignore */ } }
  };

  // ===================== ROUTER =====================
  const PAGES = ['home', 'objective', 'diagram', 'prototype', 'quiz', 'quizresult', 'checker', 'result', 'exited'];
  const NAV_OF = { home: 'home', objective: 'objective', diagram: 'diagram', prototype: 'prototype', quiz: 'prototype', quizresult: 'prototype', checker: 'prototype', result: 'prototype' };
  let lastResult = null;

  function show(page) {
    if (!PAGES.includes(page)) page = 'home';
    if (page === 'result' && !lastResult) page = 'checker';
    if (page === 'quizresult' && quiz.answers.length < QUESTIONS.length) page = 'quiz';
    if (page === 'quiz' && (quiz.finished || quiz.index === 0 && quiz.answers.length === 0)) startQuiz();
    PAGES.forEach(p => { $('page-' + p).hidden = p !== page; });
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === NAV_OF[page]));
    document.title = (page === 'home' ? 'PhishSafe – Phishing Awareness and Detection' : 'PhishSafe – ' + ($('page-' + page).querySelector('h1') || {}).textContent);
    window.scrollTo(0, 0);
    $('app').focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  // ===================== QUIZ =====================
  const quiz = { index: 0, score: 0, answers: [], finished: false };

  function startQuiz() {
    quiz.index = 0; quiz.score = 0; quiz.answers = []; quiz.finished = false;
    renderQuestion();
  }

  function renderQuestion() {
    const q = QUESTIONS[quiz.index];
    $('q-count').textContent = 'Question ' + (quiz.index + 1) + ' of ' + QUESTIONS.length;
    $('q-bar').style.width = (quiz.index / QUESTIONS.length * 100) + '%';
    $('q-type').textContent = q.type;
    $('q-from').textContent = q.from;
    $('q-subject').textContent = q.subject;
    $('q-subject-row').hidden = !q.subject;
    $('q-body').textContent = q.body;
    $('q-hint').textContent = HINTS[quiz.index];
    $('q-score').textContent = quiz.score + ' / ' + quiz.answers.length;
    $('q-feedback').hidden = true;
    $('q-next-row').hidden = true;
    document.querySelectorAll('#q-answers .ans').forEach(b => { b.disabled = false; b.classList.remove('picked'); });
  }

  function answer(choice, btn) {
    if (quiz.answers.length > quiz.index) return; // already answered
    const q = QUESTIONS[quiz.index];
    const correct = choice === q.answer;
    if (correct) quiz.score++;
    quiz.answers.push({ choice, correct });
    document.querySelectorAll('#q-answers .ans').forEach(b => { b.disabled = true; });
    btn.classList.add('picked');
    const fb = $('q-feedback');
    fb.replaceChildren(el('strong', null, correct ? 'Correct! This message is ' + (q.answer === 'phishing' ? 'phishing.' : 'safe.') : 'Not quite. This message is ' + (q.answer === 'phishing' ? 'phishing.' : 'safe.')), el('span', null, q.why));
    fb.className = 'feedback ' + (correct ? 'right' : 'wrong');
    fb.hidden = false;
    $('q-score').textContent = quiz.score + ' / ' + quiz.answers.length;
    $('q-bar').style.width = ((quiz.index + 1) / QUESTIONS.length * 100) + '%';
    $('q-next').textContent = quiz.index === QUESTIONS.length - 1 ? 'See my results' : 'Next question';
    $('q-next-row').hidden = false;
    $('q-next').focus();
  }

  function nextQuestion() {
    if (quiz.index < QUESTIONS.length - 1) { quiz.index++; renderQuestion(); window.scrollTo(0, 0); }
    else finishQuiz();
  }

  function finishQuiz() {
    quiz.finished = true;
    const best = Math.max(quiz.score, parseInt(store.get('phishsafe-best') || '0', 10));
    store.set('phishsafe-best', String(best));
    $('qr-score').textContent = quiz.score + ' / ' + QUESTIONS.length;
    let label, msg;
    if (quiz.score >= 9) { label = 'Excellent!'; msg = 'You can spot phishing very well. Keep using these habits every day.'; }
    else if (quiz.score >= 7) { label = 'Good job!'; msg = 'You caught most of them. Read the explanations below for the ones you missed.'; }
    else if (quiz.score >= 5) { label = 'Getting there'; msg = 'Some phishing messages fooled you. Review the warning signs and try again.'; }
    else { label = 'Keep practicing'; msg = 'Phishing can be tricky. Read each explanation below, then try the quiz again.'; }
    $('qr-label').textContent = label;
    $('qr-msg').textContent = msg;
    $('qr-best').textContent = 'Your best score on this device: ' + best + ' / ' + QUESTIONS.length;
    const list = $('qr-list'); list.replaceChildren();
    QUESTIONS.forEach((q, i) => {
      const a = quiz.answers[i];
      const li = el('li');
      li.append(el('span', a.correct ? 'ok' : 'no', a.correct ? '✓ Correct – ' : '✗ Wrong – '),
        el('b', null, (q.subject || q.body.slice(0, 50) + '…')), el('br'),
        el('span', 'muted small', 'Answer: ' + (q.answer === 'phishing' ? 'Phishing' : 'Safe') + '. ' + q.why));
      list.append(li);
    });
    location.hash = '#quizresult';
  }

  document.querySelectorAll('#q-answers .ans').forEach(b => b.addEventListener('click', () => answer(b.dataset.answer, b)));
  $('q-next').addEventListener('click', nextQuestion);
  $('q-quit').addEventListener('click', () => { startQuiz(); location.hash = '#prototype'; });
  $('qr-retry').addEventListener('click', () => { startQuiz(); location.hash = '#quiz'; show('quiz'); });

  // ===================== CHECKER =====================
  function runCheck() {
    const text = $('msg').value.trim();
    if (!text) { $('msg-error').hidden = false; $('msg').focus(); return; }
    $('msg-error').hidden = true;
    lastResult = { text, ...analyze(text) };
    renderResult();
    location.hash = '#result';
  }

  function renderResult() {
    const r = lastResult, L = LEVELS[r.level];
    $('r-card').className = 'result-card level-' + r.level;
    $('r-icon').textContent = L.icon;
    $('r-level').textContent = L.name;
    $('r-summary').textContent = L.summary;
    $('r-score').textContent = r.score + ' / 100';
    $('r-meter').style.left = r.score + '%';
    const ul = $('r-reasons'); ul.replaceChildren();
    if (!r.reasons.length) ul.append(el('li', null, 'No warning signs found. Still be careful with links and requests for information.'));
    r.reasons.forEach(x => {
      const li = el('li', 'reason');
      li.append(el('b', null, x.label + ' (+' + x.points + ')'), document.createTextNode(': ' + x.why + ' Found: '), el('q', null, x.example));
      ul.append(li);
    });
    const tl = $('r-tips'); tl.replaceChildren(...L.tips.map(t => el('li', null, t)));
    $('r-message').textContent = r.text;
  }

  $('check-btn').addEventListener('click', runCheck);
  $('clear-btn').addEventListener('click', () => { $('msg').value = ''; $('msg-error').hidden = true; $('msg').focus(); });
  $('msg').addEventListener('input', () => { if ($('msg').value.trim()) $('msg-error').hidden = true; });
  $('msg').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runCheck(); });
  document.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => {
    $('msg').value = SAMPLES[+b.dataset.sample]; $('msg-error').hidden = true; $('msg').focus();
  }));
  $('r-again').addEventListener('click', () => { $('msg').value = ''; });

  // ===================== EXIT =====================
  const modal = $('exit-modal');
  let lastFocus = null;
  function openExit() { lastFocus = document.activeElement; modal.hidden = false; $('exit-no').focus(); }
  function closeExit() { modal.hidden = true; if (lastFocus) lastFocus.focus(); }
  document.querySelectorAll('[data-action="exit"]').forEach(b => b.addEventListener('click', openExit));
  $('exit-no').addEventListener('click', closeExit);
  modal.addEventListener('click', e => { if (e.target === modal) closeExit(); });
  modal.addEventListener('keydown', e => { if (e.key === 'Escape') closeExit(); });
  $('exit-yes').addEventListener('click', () => {
    modal.hidden = true;
    startQuiz(); lastResult = null; $('msg').value = '';
    location.hash = '#exited';
    try { window.close(); } catch (e) { /* most browsers only let scripts close tabs they opened */ }
  });

  // expose engine for testing in the console
  window.PhishSafe = { analyze };

  // ===================== START =====================
  startQuiz();
  show(location.hash.slice(1) || 'home');
})();
