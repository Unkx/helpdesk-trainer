// Runs before first paint (loaded synchronously in <head>) so there is no flash of the wrong theme.
(function () {
  var root = document.documentElement, KEY = 'helpdesk-theme';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked: follow the system */ }
  var mq = window.matchMedia('(prefers-color-scheme: light)');
  function current() { return saved || (mq.matches ? 'light' : 'dark'); }
  function apply() {
    root.setAttribute('data-theme', current());
    var b = document.getElementById('themebtn');
    if (b) { b.textContent = current() === 'light' ? 'Dark' : 'Light'; b.setAttribute('aria-pressed', current() === 'light' ? 'true' : 'false'); }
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
