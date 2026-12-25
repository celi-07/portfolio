const main = document.querySelector('#main');
const header = document.querySelector('#site-header');
const footer = document.querySelector('#site-footer');
const description = document.querySelector('meta[name="description"]');
const detailPrefix = '#/item/';
const toolIcons = {
  'angular': 'angular.svg',
  'asp.net': 'dotnet.svg',
  'azure devops': 'azuredevops.svg',
  'c#': 'csharp.svg',
  'c': 'c.svg',
  'cloudflare': 'cloudflare.svg',
  'expo': 'expo.svg',
  'git': 'git.svg',
  'google gemini api': 'googlegemini.svg',
  'java': 'java.svg',
  'javascript': 'javascript.svg',
  'mediapipe': 'mediapipe.svg',
  'microsoft azure': 'azure.svg',
  'mysql': 'mysql.svg',
  'next.js': 'nextdotjs.svg',
  'pandas': 'pandas.svg',
  'postgresql': 'postgresql.svg',
  'python': 'python.svg',
  'react native cli': 'react.svg',
  'react native': 'react.svg',
  'react': 'react.svg',
  'redux': 'redux.svg',
  'rust': 'rust.svg',
  'scikit-learn': 'scikitlearn.svg',
  'spring boot': 'springboot.svg',
  'sql server': 'microsoftsqlserver.svg',
  'sql': 'sql.svg',
  'supabase': 'supabase.svg',
  'tauri': 'tauri.svg',
  'tensorflow lite (tflite)': 'tensorflow.svg',
  'testflight': 'testflight.png',
  'typescript': 'typescript.svg',
  'xcode': 'xcode.svg',
};
const positions = new Map();
let currentView;
let currentEntry;
let entryNumber = 0;
let cleanupGuide;
let portfolio;
let records;
let mountGuide;
let ignorePosition = false;
let navFrame = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const itemHref = id => detailPrefix + encodeURIComponent(id);
const sectionHref = section => '#' + encodeURIComponent(section.id);

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function add(parent, ...children) {
  parent.append(...children.filter(Boolean));
  return parent;
}

function optional(tag, className, text) {
  return text ? node(tag, className, text) : null;
}

function toolItem(technology) {
  const item = node('li');
  const icon = toolIcons[technology.trim().toLowerCase()];
  if (icon) {
    const image = node('img', 'tool-icon');
    image.src = './assets/tools/' + icon;
    image.alt = '';
    image.width = 18;
    image.height = 18;
    item.append(image);
  }
  item.append(document.createTextNode(technology));
  return item;
}

function link(label, href, className, symbol) {
  const anchor = node('a', className, label);
  anchor.href = href;
  if (symbol) {
    const arrow = node('span', 'link-arrow', symbol);
    arrow.setAttribute('aria-hidden', 'true');
    anchor.append(arrow);
  }
  return anchor;
}

function action(source, className, symbol = '↗') {
  if (!source?.label || !source.url) return null;
  const anchor = link(source.label, source.url, className, source.download ? '↓' : symbol);
  if (source === portfolio.profile.cv && anchor.origin === location.origin) {
    anchor.download = '';
    anchor.querySelector('.link-arrow').textContent = '↓';
  }
  return anchor;
}

function renderHeader() {
  const { profile, ui = {} } = portfolio;
  const home = add(link('', '#top', 'wordmark'), node('span', 'wordmark-name', profile.name));
  home.setAttribute('aria-label', ui.homeLabel ?? profile.name + ', home');
  if (ui.skipLink) document.querySelector('.skip').textContent = ui.skipLink;
  if (profile.initials) home.prepend(node('span', 'monogram', profile.initials));
  const nav = node('nav', 'main-nav');
  nav.setAttribute('aria-label', ui.navLabel ?? 'Main navigation');
  for (const item of ui.nav ?? []) nav.append(link(item.label, item.href));
  const marker = node('span', 'nav-marker');
  marker.setAttribute('aria-hidden', 'true');
  nav.append(marker);
  add(header, add(node('div', 'frame header-inner'), home, nav, action(profile.cv, 'header-cv', '↗')));
  add(footer, add(node('div', 'frame footer-inner'),
    node('span', '', ui.copyright ?? profile.name),
    ui.backToTop && link(ui.backToTop, '#top', 'footer-top', '↑')));
  footer.hidden = false;
}

function media(item, className, eager = false) {
  if (!item.image?.src) return null;
  const figure = node('figure', className);
  const image = node('img');
  image.src = item.image.src;
  image.alt = item.image.alt ?? '';
  if (item.image.width && item.image.height) {
    image.width = item.image.width;
    image.height = item.image.height;
  }
  image.loading = eager ? 'eager' : 'lazy';
  image.decoding = 'async';
  return add(figure, image, optional('figcaption', '', item.image.caption));
}

function demoVideo(item) {
  if (!item.video?.src) return null;
  const figure = node('figure', 'detail-media');
  const video = node('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'none';
  video.src = item.video.src;
  if (item.video.poster) video.poster = item.video.poster;
  video.setAttribute('aria-label', item.video.label ?? item.title + ' demo video');
  if (item.video.captions) {
    const track = node('track');
    track.kind = 'captions';
    track.src = item.video.captions;
    track.srclang = 'en';
    track.label = 'English';
    video.append(track);
  }
  return add(figure, video, optional('figcaption', '', item.video.caption));
}

// Marks the navigation link for the part of the page being read.
function updateNav() {
  navFrame = 0;
  const nav = header.querySelector('.main-nav');
  if (!nav) return;
  let current = null;
  if (currentView === 'home') {
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    for (const anchor of nav.querySelectorAll('a[href^="#"]')) {
      const target = targetFor(anchor.getAttribute('href'));
      if (target && (atEnd || target.getBoundingClientRect().top < window.innerHeight * .4)) current = anchor;
    }
  }
  for (const anchor of nav.querySelectorAll('a')) {
    if (anchor === current) anchor.setAttribute('aria-current', 'location');
    else anchor.removeAttribute('aria-current');
  }
  nav.classList.toggle('has-current', Boolean(current));
  if (current) nav.style.setProperty('--marker', current.offsetLeft + current.offsetWidth / 2 + 'px');
}

function queueNavUpdate() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNav);
}

function productCard(item, ui) {
  const actions = node('div', 'product-actions');
  const label = ui.productsAction ?? 'View project';
  const details = link(label, itemHref(item.id), 'button button-primary product-detail', '→');
  details.setAttribute('aria-label', label + ': ' + item.title);
  add(actions, details, action(item.links?.[0], 'text-link'));
  return add(node('article', 'product-card'),
    media(item, 'product-media', true),
    add(node('div', 'product-body'),
      optional('p', 'meta platform-label', item.subtitle),
      node('h3', '', item.title),
      optional('p', 'product-summary', item.summary),
      item.stack?.length && add(node('ul', 'stack-list'), ...item.stack.map(toolItem)),
      actions));
}

function publicationCard(item) {
  const label = 'Read summary';
  const details = link(label, itemHref(item.id), 'button button-secondary', '→');
  details.setAttribute('aria-label', label + ': ' + item.title);
  const actions = add(node('div', 'publication-actions'), details);
  for (const itemLink of item.links ?? []) {
    const anchor = action(itemLink, 'text-link');
    if (!anchor) continue;
    anchor.setAttribute('aria-label', itemLink.label + ': ' + item.title);
    actions.append(anchor);
  }

  return add(node('article', 'publication-card'),
    add(node('div', 'publication-copy'),
      optional('p', 'meta publication-status', item.subtitle),
      node('h3', '', item.title),
      optional('p', 'publication-authors', item.authors),
      optional('p', 'publication-summary', item.summary),
      item.stack?.length && add(node('ul', 'stack-list'), ...item.stack.map(toolItem)),
      actions),
    media(item, 'publication-media'));
}

function timelineRow(item) {
  const row = link('', itemHref(item.id), 'timeline-link');
  const arrow = node('span', 'row-arrow', '→');
  arrow.setAttribute('aria-hidden', 'true');
  add(row,
    node('span', 'meta row-date', item.period),
    add(node('div', 'row-copy'),
      add(node('h3', 'row-title', item.title), optional('span', 'row-subtitle', item.subtitle)),
      optional('p', 'row-summary', item.summary)),
    arrow);
  return add(node('li'), row);
}

function skillCard(item) {
  const title = add(node('h3'), node('span', '', item.title));
  const arrow = node('span', 'row-arrow', '→');
  arrow.setAttribute('aria-hidden', 'true');
  return add(node('li'), add(link('', itemHref(item.id), 'skill-link'),
    title,
    item.stack?.length ? add(node('ul', 'stack-list'), ...item.stack.map(toolItem)) : optional('p', '', item.summary),
    arrow));
}

function renderSection(section, aliases) {
  const { ui = {} } = portfolio;
  const element = node('section', 'home-section frame section-' + section.kind);
  element.id = section.id;
  const heading = node('h2', '', section.title);
  heading.id = 'heading-' + section.id;
  element.setAttribute('aria-labelledby', heading.id);
  for (const alias of aliases) {
    if (alias === section.id || portfolio.sections.some(candidate => candidate.id === alias)) continue;
    const target = node('span', 'anchor-marker');
    target.id = alias;
    element.append(target);
  }
  const sectionHeading = add(node('div', 'section-heading'), heading, optional('p', '', section.intro));
  if (section.kind !== 'products' && section.kind !== 'publications') sectionHeading.append(node('div', 'cat-slot'));
  element.append(sectionHeading);
  if (section.kind === 'products') {
    element.append(add(node('div', 'product-grid'), ...section.items.map(item => productCard(item, ui))));
  } else if (section.kind === 'publications') {
    element.append(add(node('div', 'publication-list'), ...section.items.map(publicationCard)));
  } else if (section.kind === 'skills') {
    element.append(add(node('ul', 'skills-list'), ...section.items.map(skillCard)));
  } else {
    const list = node('ul', 'timeline-list');
    for (const item of section.items) list.append(timelineRow(item));
    element.append(list);
  }
  return element;
}

function renderHome() {
  const { profile, sections, guide, ui = {} } = portfolio;
  const products = sections.find(section => section.kind === 'products');
  const about = sections.find(section => section.kind === 'timeline');
  // The cat sits in the gap after the first word, so the size follows the longest word.
  const [firstName, ...otherNames] = profile.name.trim().split(/\s+/);
  const lastName = otherNames.join(' ');
  const title = add(node('h1', 'hero-name'), node('span', '', firstName),
    lastName && document.createTextNode(' '), lastName && node('span', '', lastName));
  title.id = 'hero-name';
  title.tabIndex = -1;
  const hero = node('section', 'hero frame');
  hero.setAttribute('aria-labelledby', title.id);
  const guideHost = node('div', 'guide-host');
  guideHost.id = 'project-guide';
  const heroLinks = node('div', 'hero-actions');
  if (products) {
    heroLinks.append(link(ui.heroAction ?? 'Explore my work', ui.heroActionHref ?? sectionHref(products), 'button button-primary', '↓'));
  }
  add(heroLinks, action(profile.cv, 'button button-secondary'));
  const heroSlot = node('div', 'hero-cat');
  const heroStage = node('div', 'hero-stage');
  heroStage.style.setProperty('--word', Math.max(firstName.length, lastName.length, 4));
  heroStage.style.setProperty('--letters', profile.name.length);
  add(hero,
    add(heroStage, title, heroSlot),
    add(node('div', 'hero-info'),
      add(node('div', 'hero-copy'),
        add(node('p', 'hero-role'), optional('strong', '', profile.role), optional('span', '', profile.location)),
        optional('p', 'hero-intro', profile.intro),
        heroLinks),
      guideHost));
  main.append(hero);
  for (const section of sections) {
    const aliases = [section === products && 'work', section === about && 'about'].filter(Boolean);
    main.append(renderSection(section, aliases));
  }
  const contact = node('section', 'contact');
  contact.id = 'contact';
  const contactTitle = node('h2', '', ui.contactTitle ?? 'Contact');
  contactTitle.id = 'contact-title';
  contact.setAttribute('aria-labelledby', contactTitle.id);
  const contactLinks = node('div', 'contact-links');
  for (const item of profile.links ?? []) add(contactLinks, action(item, 'button button-secondary'));
  add(main, add(contact, add(node('div', 'frame contact-inner'),
    node('div', 'cat-slot contact-cat'), contactTitle, optional('p', '', ui.contactIntro), contactLinks)));
  if (mountGuide && guide && products) {
    cleanupGuide = mountGuide(guideHost, {
      guide, products: products.items, itemHref, home: heroSlot, slots: [...main.querySelectorAll('.cat-slot')]
    });
  }
  document.title = profile.title ?? profile.name;
  description.content = profile.description ?? profile.intro ?? '';
}

function backLink(text, href) {
  const anchor = link(text ?? 'Back to portfolio', href, 'back-link text-link');
  const arrow = node('span', 'link-arrow', '←');
  arrow.setAttribute('aria-hidden', 'true');
  anchor.prepend(arrow);
  anchor.dataset.routeBack = '';
  return anchor;
}

function renderDetail(record) {
  const { profile, ui = {} } = portfolio;
  const article = node('article', 'detail-page frame');
  let title;
  if (record) {
    const { item, section } = record;
    title = node('h1', '', item.title);
    const badges = node('p', 'meta detail-meta', [item.subtitle, item.period].filter(Boolean).join(' · '));
    if (section.kind === 'publications') article.classList.add('publication-detail');
    add(article,
      backLink(ui.detailBack, sectionHref(section)),
      add(node('header', 'detail-header'),
        badges, title, optional('p', 'publication-authors', item.authors), optional('p', 'detail-summary', item.summary)));
    if (section.kind === 'products') add(article, demoVideo(item) ?? media(item, 'detail-media', true));

    const prose = node('div', 'detail-prose');
    for (const block of item.blocks ?? []) {
      const content = add(node('section', 'detail-block'), optional('h2', '', block.heading));
      for (const paragraph of block.paragraphs ?? []) add(content, node('p', '', paragraph));
      if (block.bullets?.length) add(content, add(node('ul'), ...block.bullets.map(bullet => node('li', '', bullet))));
      add(content, action(block.link, 'button button-primary detail-action'));
      prose.append(content);
    }
    const sidebar = node('aside', 'detail-sidebar');
    if (item.stack?.length) {
      add(sidebar, add(node('section'),
        node('h2', '', ui.detailStack ?? 'Tech stack'),
        add(node('ul', 'stack-list'), ...item.stack.map(toolItem))));
    }
    if (item.links?.length) {
      const links = node('ul', 'detail-links');
      for (const itemLink of item.links) add(links, add(node('li'), action(itemLink, 'text-link')));
      add(sidebar, add(node('section'), node('h2', '', ui.detailLinks ?? 'Links'), links));
    }
    if (item.certificates?.length) {
      const certificates = node('ul', 'detail-certificates');
      for (const itemCertificates of item.certificates) add(certificates, add(node('li'), action(itemCertificates, 'text-link')));
      add(sidebar, add(node('section'), node('h2', '', ui.detailCertificates ?? 'Certificates'), certificates));
    }
    add(article, add(node('div', 'detail-columns'), prose.childElementCount && prose, sidebar.childElementCount && sidebar));
    if (section.items.length > 1) {
      const next = section.items[(section.items.indexOf(item) + 1) % section.items.length];
      const nextLink = link('', itemHref(next.id), 'detail-next');
      const arrow = node('span', 'row-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      add(article, add(nextLink, node('span', 'meta', ui.detailNext ?? 'Next'), node('strong', '', next.title), arrow));
    }
    description.content = item.summary ?? profile.description ?? '';
  } else {
    title = node('h1', '', ui.unavailableTitle ?? 'Page unavailable');
    const message = ui.unavailableDescription ?? 'This portfolio entry could not be found.';
    add(article, backLink(ui.detailBack, '#top'), add(node('header', 'detail-header'), title, node('p', 'detail-summary', message)));
    description.content = message;
  }
  title.tabIndex = -1;
  document.title = title.textContent + ' — ' + profile.name;
  main.append(article);
}

function routeFromHash(hash) {
  if (!hash.startsWith(detailPrefix)) return { key: 'home' };
  try {
    return { key: hash, record: records.get(decodeURIComponent(hash.slice(detailPrefix.length))) };
  } catch {
    return { key: hash };
  }
}

function snapshot(anchor) {
  if ((!anchor && ignorePosition) || !currentEntry) return;
  const focus = anchor ?? document.activeElement;
  const oldPosition = positions.get(currentEntry);
  const sameLinks = focus instanceof HTMLAnchorElement
    ? [...document.links].filter(candidate => candidate.getAttribute('href') === focus.getAttribute('href'))
    : [];
  const focusedLink = sameLinks.length ? { href: focus.getAttribute('href'), index: sameLinks.indexOf(focus) } : null;
  const position = {
    scroll: window.scrollY,
    link: focusedLink ?? oldPosition?.link
  };
  positions.set(currentEntry, position);
  if (anchor) history.replaceState({ ...history.state, portfolioPosition: position }, '');
}

function targetFor(hash) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

function activateRoute({ initial = false, restore = false, smoothTop = false } = {}) {
  const entry = history.state;
  if (entry?.portfolioEntry === currentEntry && currentView) return;
  currentEntry = entry?.portfolioEntry;
  const route = routeFromHash(location.hash);
  const changedView = currentView !== route.key;

  if (changedView) {
    cleanupGuide?.();
    cleanupGuide = undefined;
    main.replaceChildren();
    if (route.key === 'home') renderHome();
    else renderDetail(route.record);
    currentView = route.key;
    document.body.dataset.view = route.key === 'home' ? 'home' : 'detail';
  }

  ignorePosition = true;
  const renderedEntry = currentEntry;
  requestAnimationFrame(() => {
    if (renderedEntry !== currentEntry) return;
    const saved = restore && (positions.get(currentEntry) ?? entry?.portfolioPosition);
    const section = route.key === 'home' ? targetFor(location.hash) : null;
    const lastFocus = saved?.link && [...document.links]
      .filter(candidate => candidate.getAttribute('href') === saved.link.href)[saved.link.index];
    const sectionHeading = section?.closest('section')?.querySelector('h2');
    const focus = lastFocus || sectionHeading || (section === main ? main : main.querySelector('h1'));
    if (focus && (!initial || location.hash)) {
      if (focus.tabIndex < 0 && !focus.hasAttribute('tabindex')) focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }

    if (saved) window.scrollTo(0, saved.scroll);
    else if (section && section !== document.body && section !== main) section.scrollIntoView({ block: 'start', behavior: changedView || initial || reducedMotion.matches ? 'instant' : 'smooth' });
    else window.scrollTo({ top: 0, left: 0, behavior: smoothTop ? 'smooth' : 'instant' });

    requestAnimationFrame(() => {
      if (renderedEntry !== currentEntry) return;
      ignorePosition = false;
      snapshot();
      updateNav();
    });
  });
}

function createEntry(extra = {}) {
  entryNumber += 1;
  return { portfolioEntry: Date.now() + '-' + entryNumber, ...extra };
}

function syncBrowserRoute() {
  if (!records) return;
  if (!history.state?.portfolioEntry) history.replaceState(createEntry(), '');
  activateRoute({ restore: true });
}

document.addEventListener('click', event => {
  if (!portfolio || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest('a[href^="#"]');
  if (!anchor || (anchor.target && anchor.target !== '_self')) return;
  const hash = anchor.getAttribute('href');
  if (anchor.classList.contains('skip')) {
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView();
    return;
  }

  event.preventDefault();
  snapshot(anchor);
  if ('routeBack' in anchor.dataset && history.state?.fromHome) {
    history.back();
    return;
  }

  const extra = currentView === 'home' && hash.startsWith(detailPrefix) ? { fromHome: true } : {};
  if (hash === location.hash) history.replaceState(createEntry(extra), '', hash);
  else history.pushState(createEntry(extra), '', hash);
  const smoothTop = anchor.classList.contains('footer-top') && !reducedMotion.matches;
  activateRoute({ smoothTop });
});

window.addEventListener('scroll', () => {
  snapshot();
  queueNavUpdate();
}, { passive: true });
window.addEventListener('resize', queueNavUpdate);
window.addEventListener('popstate', syncBrowserRoute);
window.addEventListener('hashchange', syncBrowserRoute);

async function loadPortfolio() {
  try {
    const [response, guideModule] = await Promise.all([
      fetch('./portfolio.json', { cache: 'no-store' }),
      import('./cat.js').catch(error => {
        console.warn('The project guide could not load.', error);
        return null;
      })
    ]);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    portfolio = await response.json();
    mountGuide = guideModule?.mountGuide;
    records = new Map();
    for (const section of portfolio.sections) {
      for (const item of section.items) records.set(item.id, { item, section });
    }
    history.scrollRestoration = 'manual';
    if (!history.state?.portfolioEntry) history.replaceState(createEntry(), '');
    renderHeader();
    activateRoute({ initial: true });
  } catch (error) {
    console.error('The portfolio could not load.', error);
    main.replaceChildren(add(node('section', 'page-status frame'),
      node('h1', '', 'Portfolio unavailable'),
      node('p', '', 'The portfolio could not load.'),
      link('Reload page', location.href, 'text-link')));
  } finally {
    main.removeAttribute('aria-busy');
  }
}

loadPortfolio();

