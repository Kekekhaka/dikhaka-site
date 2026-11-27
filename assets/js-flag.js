document.documentElement.classList.add('js');
// Visitor chose "Pause motion" before: apply it before the page paints.
try { if (localStorage.getItem('dk-motion') === 'paused') document.documentElement.classList.add('motion-paused'); } catch (e) { /* storage blocked */ }
