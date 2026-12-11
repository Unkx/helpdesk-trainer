// Runs before first paint (loaded synchronously in <head>) so there is no flash of the wrong theme.
(function () {
  var root = document.documentElement, KEY = 'helpdesk-theme';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked: follow the system */ }
  var mq = window.matchMedia('(prefers-color-scheme: light)');
  var SUN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';
  function current() { return saved || (mq.matches ? 'light' : 'dark'); }
  function apply() {
    root.setAttribute('data-theme', current());
    var b = document.getElementById('themebtn');
    if (b) { b.innerHTML = current() === 'light' ? MOON + '<span>Dark</span>' : SUN + '<span>Light</span>'; b.setAttribute('aria-pressed', current() === 'light' ? 'true' : 'false'); }
  }
  apply();
  mq.addEventListener('change', function () { if (!saved) apply(); });
  document.addEventListener('DOMContentLoaded', function () {
    apply();
    document.getElementById('themebtn').addEventListener('click', function () {
      saved = current() === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(KEY, saved); } catch (e) { /* not persisted */ }
      apply();
    });
  });
})();
