(function () {
  document.querySelectorAll('.prompt').forEach(function (box) {
    var pre = box.querySelector('pre'), btn = box.querySelector('.copy'), label = btn.textContent, timer;
    function select() {
      var r = document.createRange(); r.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    function done(ok) {
      btn.textContent = ok ? 'Copied' : 'Selected. Now tap Copy';
      clearTimeout(timer);
      timer = setTimeout(function () { btn.textContent = label; }, 2500);
    }
    function fallback() {
      select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      done(ok);
    }
    btn.hidden = false;
    btn.setAttribute('aria-live', 'polite');
    btn.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(function () { done(true); }, fallback);
      else fallback();
    });
  });
})();
// Open every question block for printing, then put them back
(function () {
  var opened = [];
  window.addEventListener('beforeprint', function () {
    opened = [].slice.call(document.querySelectorAll('details:not([open])'));
    opened.forEach(function (d) { d.open = true; });
  });
  window.addEventListener('afterprint', function () {
    opened.forEach(function (d) { d.open = false; });
  });
})();
