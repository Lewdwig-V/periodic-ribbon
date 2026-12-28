export const $ = i => document.getElementById(i);
// Speaks to screen readers alone, for results that show somewhere else on the page
export const say = t => ($('said').textContent = t);
