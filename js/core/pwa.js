/* FOXPIPO — service worker registration (offline app shell)
   file: js/core/pwa.js */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

FP.mod('js/core/pwa.js');
