/* validation.js – client-side UX validation only.
   The server (Supabase / Firebase / your API) MUST re-validate everything. */
(function () {
  'use strict';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function strength(pw) {
    if (!pw) return { score: 0, label: 'Password strength' };
    var s = 0;
    if (pw.length >= 8) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 14) s++;
    if (pw.length < 8) s = Math.min(s, 1);
    var labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return { score: s, label: labels[s] + (s < 3 ? ' – add length, numbers and symbols' : '') };
  }

  var rules = {
    name: function (v) { v = v.trim(); return !v ? 'Please enter your full name.' : v.length < 2 ? 'Name is too short.' : ''; },
    email: function (v) { v = v.trim(); return !v ? 'Email address is required.' : !EMAIL_RE.test(v) ? 'Enter a valid email, like name@company.com.' : ''; },
    loginPassword: function (v) { return v ? '' : 'Password is required.'; },
    password: function (v) {
      if (!v) return 'Password is required.';
      if (v.length < 8) return 'Use at least 8 characters.';
      if (!/[a-z]/.test(v) || !/[A-Z]/.test(v)) return 'Mix upper and lower case letters.';
      if (!/\d/.test(v)) return 'Add at least one number.';
      return '';
    },
    confirm: function (v, form) {
      if (!v) return 'Please confirm your password.';
      return v !== form.elements.password.value ? 'Passwords do not match.' : '';
    },
    terms: function (v, form, el) { return el.checked ? '' : 'Accept the terms to create your account.'; }
  };

  function validateField(el, form) {
    var rule = rules[el.dataset.rule];
    if (!rule) return true;
    var msg = rule(el.value, form, el);
    var wrap = el.closest('.field');
    wrap.classList.toggle('is-invalid', !!msg);
    wrap.classList.toggle('is-valid', !msg && el.type !== 'checkbox' && !!el.value);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    var out = wrap.querySelector('.field-error');
    if (out) out.textContent = msg;
    return !msg;
  }

  function updateMeter(form, el) {
    var meter = form.querySelector('[data-strength]');
    if (!meter || el.dataset.rule !== 'password') return;
    var r = strength(el.value);
    meter.hidden = !el.value;
    meter.dataset.score = r.score;
    meter.querySelector('.strength-label').textContent = r.label;
  }

  function attach(form) {
    var fields = [].slice.call(form.querySelectorAll('[data-rule]'));
    fields.forEach(function (el) {
      var evt = el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        updateMeter(form, el);
        if (el.dataset.touched || el.value || el.type === 'checkbox') validateField(el, form);
        var confirm = form.elements.confirmPassword;
        if (el.dataset.rule === 'password' && confirm && confirm.dataset.touched) validateField(confirm, form);
      });
      el.addEventListener('blur', function () { el.dataset.touched = '1'; validateField(el, form); });
    });
    return function validateAll() {
      var firstBad = null;
      fields.forEach(function (el) {
        el.dataset.touched = '1';
        if (!validateField(el, form) && !firstBad) firstBad = el;
      });
      if (firstBad) firstBad.focus();
      return !firstBad;
    };
  }

  window.Validation = { EMAIL_RE: EMAIL_RE, strength: strength, validateField: validateField, attach: attach };
})();
