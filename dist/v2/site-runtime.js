// Resolve routes from the script so the same pages work at /v2/ and at a domain root.
(() => {
  const root = new URL('./', document.currentScript.src);
  const launch = location.hostname === 'www.tripledown.group' ? window.tdgLaunch : null;
  const staticPreview = root.origin === 'https://frompaulxam-gif.github.io' && root.pathname === '/triple-down-rotunda-preview/v2/';
  window.tdgSite = Object.freeze({
    submit(url, options) {
      // GitHub Pages has no form handler. Exercise the confirmation flow entirely in the browser.
      return staticPreview ? Promise.resolve(Response.json({ok:true})) : fetch(url, options);
    },
    root,
    contact: launch ? launch.contact : new URL('__review/contact', root).href,
    quiz: launch ? launch.quiz : new URL('__review/quiz', root).href,
    measurementId: launch?.measurementId || '',
    preview: !launch
  });
  if (!launch) document.addEventListener('DOMContentLoaded', () => {
    const contexts = document.querySelectorAll('#pack-enquiry, #s-details, [data-confirmed], #s-thanks');
    for (const area of contexts) {
      const text = document.createElement('p');
      text.className = 'pack-review-note';
      text.textContent = area.matches('[data-confirmed], #s-thanks')
        ? 'Preview confirmation. No enquiry was sent to Nico.'
        : 'Preview only. Use sample details to try the enquiry journey.';
      area.prepend(text);
    }
  });
})();
