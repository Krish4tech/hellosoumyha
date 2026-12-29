// before the first paint: day or evening, as last chosen on this device
(function () { var d = document.documentElement, t = null; try { t = localStorage.getItem('hs-theme'); } catch (e) { /* private mode */ } d.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light'); d.className = 'js pw-shut'; })();
