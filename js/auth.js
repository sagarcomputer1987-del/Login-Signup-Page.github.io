/* auth.js – authentication layer.
   Choose a provider in AUTH_CONFIG. Passwords are only ever sent over HTTPS to the
   auth provider; they are never stored, logged or kept in localStorage here.
   Only PUBLIC values (Supabase URL + anon key) belong in this file. Never put a
   service_role key, Firebase Admin credentials or OAuth client secrets in front-end code. */
(function () {
  'use strict';

  var AUTH_CONFIG = {
    provider: 'demo',                 // 'demo' | 'supabase' | 'firebase'
    redirectAfterAuth: 'index.html',  // where to go after a successful sign in
    supabase: { url: '', anonKey: '' },      // e.g. https://xxxx.supabase.co  +  public anon key
    oauth: { google: false, apple: false }   // set true ONLY after enabling the provider in your dashboard
  };

  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function fail(msg) { var e = new Error(msg); e.userMessage = msg; return e; }

  /* ---------- Providers ---------- */
  var demo = {
    signIn: function (d) {
      return wait(1100).then(function () {
        if (/^fail@/i.test(d.email)) throw fail('Incorrect email or password. Please try again.');
        return { session: true };
      });
    },
    signUp: function (d) { return wait(1300).then(function () { return { session: false, confirmEmail: true }; }); },
    reset: function () { return wait(1000); },
    oauth: function () { throw fail('Demo mode: social sign-in is not connected. See README.md to enable it.'); }
  };

  function sbRequest(path, body) {
    var c = AUTH_CONFIG.supabase;
    if (!c.url || !c.anonKey) throw fail('Supabase is not configured. Add your project URL and anon key in js/auth.js.');
    return fetch(c.url.replace(/\/$/, '') + '/auth/v1' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: c.anonKey },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw fail(data.error_description || data.msg || data.message || 'Request failed. Please try again.');
        return data;
      });
    }, function () { throw fail('Network error. Check your connection and try again.'); });
  }

  var supabase = {
    signIn: function (d) {
      return sbRequest('/token?grant_type=password', { email: d.email, password: d.password }).then(function (data) {
        // Prefer supabase-js or httpOnly cookies set by your backend for production sessions.
        (d.remember ? localStorage : sessionStorage).setItem('nexora.session', JSON.stringify({
          access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at }));
        return { session: true };
      });
    },
    signUp: function (d) {
      return sbRequest('/signup', { email: d.email, password: d.password, data: { full_name: d.name } })
        .then(function (data) { return { session: !!data.access_token, confirmEmail: !data.access_token }; });
    },
    reset: function (d) {
      return sbRequest('/recover', { email: d.email, redirect_to: location.origin + '/login.html' });
    },
    oauth: function (provider) {
      var c = AUTH_CONFIG.supabase;
      if (!AUTH_CONFIG.oauth[provider]) throw fail(provider[0].toUpperCase() + provider.slice(1) + ' sign-in is not enabled yet. See README.md.');
      location.href = c.url.replace(/\/$/, '') + '/auth/v1/authorize?provider=' + encodeURIComponent(provider) +
        '&redirect_to=' + encodeURIComponent(location.origin + '/' + AUTH_CONFIG.redirectAfterAuth);
      return new Promise(function () {});
    }
  };

  var firebase = {
    signIn: function () { throw fail('Firebase needs its SDK. Follow the Firebase section in README.md.'); },
    signUp: function () { throw fail('Firebase needs its SDK. Follow the Firebase section in README.md.'); },
    reset: function () { throw fail('Firebase needs its SDK. Follow the Firebase section in README.md.'); },
    oauth: function () { throw fail('Firebase needs its SDK. Follow the Firebase section in README.md.'); }
  };

  var providers = { demo: demo, supabase: supabase, firebase: firebase };
  function api() { return providers[AUTH_CONFIG.provider] || demo; }
  function call(fn) { try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); } }

  window.Auth = {
    config: AUTH_CONFIG,
    signIn: function (d) { return call(function () { return api().signIn(d); }); },
    signUp: function (d) { return call(function () { return api().signUp(d); }); },
    resetPassword: function (d) { return call(function () { return api().reset(d); }); },
    oauth: function (p) { return call(function () { return api().oauth(p); }); }
  };

  /* ---------- Page wiring ---------- */
  var ICON = { error: 'circle-alert', success: 'circle-check', info: 'info' };
  function showAlert(type, text) {
    var box = document.getElementById('formAlert');
    if (!box) return;
    box.className = 'alert alert--' + type;
    box.innerHTML = '<i data-lucide="' + ICON[type] + '"></i><span></span>';
    box.lastChild.textContent = text;
    box.hidden = false;
    if (window.lucide) lucide.createIcons();
  }
  function setLoading(btn, on) {
    btn.disabled = on; btn.classList.toggle('is-loading', on); btn.setAttribute('aria-busy', on);
    var l = btn.querySelector('.btn-label');
    if (l) { if (on) { btn.dataset.label = l.textContent; l.textContent = btn.dataset.loading || 'Please wait…'; } else if (btn.dataset.label) l.textContent = btn.dataset.label; }
  }
  function go(url) {
    document.body.classList.add('is-leaving');
    setTimeout(function () { location.href = url; }, 350);
  }

  function wire(id, loadingText, handler) {
    var form = document.getElementById(id);
    if (!form) return;
    var validateAll = Validation.attach(form);
    var btn = form.querySelector('button[type=submit]');
    btn.dataset.loading = loadingText;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var alertBox = document.getElementById('formAlert'); if (alertBox) alertBox.hidden = true;
      if (!validateAll()) return;
      setLoading(btn, true);
      handler(form, btn).catch(function (err) {
        showAlert('error', err.userMessage || 'Something went wrong. Please try again.');
        setLoading(btn, false);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wire('loginForm', 'Signing in…', function (f, btn) {
      return Auth.signIn({ email: f.email.value.trim(), password: f.password.value, remember: f.remember.checked })
        .then(function () { showAlert('success', 'Signed in. Redirecting to your workspace…'); setTimeout(function () { go(AUTH_CONFIG.redirectAfterAuth); }, 900); });
    });
    wire('signupForm', 'Creating account…', function (f, btn) {
      return Auth.signUp({ name: f.name.value.trim(), email: f.email.value.trim(), password: f.password.value })
        .then(function (r) {
          showAlert('success', r.confirmEmail ? 'Account created. Check your inbox to confirm your email, then sign in.' : 'Account created. Redirecting…');
          setLoading(btn, false); f.reset(); f.querySelectorAll('.field').forEach(function (x) { x.classList.remove('is-valid', 'is-invalid'); });
          var m = f.querySelector('[data-strength]'); if (m) m.hidden = true;
          if (!r.confirmEmail) setTimeout(function () { go(AUTH_CONFIG.redirectAfterAuth); }, 900);
        });
    });
    wire('forgotForm', 'Sending link…', function (f, btn) {
      return Auth.resetPassword({ email: f.email.value.trim() }).then(function () {
        // Same message whether or not the account exists, to prevent account enumeration.
        showAlert('success', 'If an account exists for that email, a reset link is on its way.');
        setLoading(btn, false); f.reset(); f.querySelector('.field').classList.remove('is-valid');
      });
    });

    document.querySelectorAll('[data-oauth]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.dataset.oauth;
        b.disabled = true;
        Auth.oauth(name).catch(function (err) { showAlert('info', err.userMessage || 'Social sign-in failed.'); b.disabled = false; });
      });
    });
  });
})();
