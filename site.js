// The unenhanced pages keep all links and publications visible.
(function () {
    'use strict';
    const menu = document.getElementById('layout-menu');
    const content = document.getElementById('layout-content');
    if (!menu || !content) return;

    // Keep the mobile shortcuts in sync with MENU.
    const bar = document.createElement('div');
    bar.className = 'mobile-bar';
    const entries = document.createElement('div');
    entries.id = 'menu-entries';
    for (const file of ['index', 'publications', 'media']) {
        const link = menu.querySelector('a[href="' + file + '.html"]');
        if (!link) continue;
        bar.append(link.cloneNode(true));
        link.parentElement.classList.add('shortcut');
    }
    const more = document.createElement('button');
    more.type = 'button';
    more.setAttribute('aria-controls', entries.id);
    function expand(open) {
        more.textContent = open ? 'Close' : 'More';
        more.setAttribute('aria-expanded', String(open));
        menu.classList.toggle('expanded', open);
    }
    expand(false);
    more.addEventListener('click', () => expand(!menu.classList.contains('expanded')));
    bar.append(more);
    entries.append(...menu.children);
    menu.append(bar, entries);
    menu.classList.add('has-bar');
    document.addEventListener('click', event => {
        if (menu.classList.contains('expanded') && (!menu.contains(event.target) || event.target.closest('a'))) expand(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.classList.contains('expanded')) {
            expand(false);
            more.focus();
        }
    });
    menu.addEventListener('focusout', event => {
        if (event.relatedTarget && !menu.contains(event.relatedTarget) && menu.classList.contains('expanded')) expand(false);
    });

    if (content.querySelector('.news, .publications, .members, .media, .funding, .award-list')) {
        const up = document.createElement('a');
        up.href = '#toptitle';
        up.className = 'back-top';
        up.textContent = 'Back to top';
        content.append(up);
    }

    // Only the longer lists are folded. Each summary works without JavaScript.
    const sources = Array.from(content.querySelectorAll('.source-list'));
    if (sources.length) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sources-toggle';
        function updateButton() {
            button.textContent = sources.every(item => item.open) ? 'Collapse source lists' : 'Expand all sources';
        }
        sources.forEach(item => item.addEventListener('toggle', updateButton));
        button.addEventListener('click', () => {
            const expandAll = !sources.every(item => item.open);
            sources.forEach(item => { item.open = expandAll; });
            updateButton();
        });
        updateButton();
        content.querySelector('#interviews').append(button);
    }

    // Content remains in the source for browsers without scripting.
    const email = content.querySelector('.academic-email');
    if (email) {
        const address = email.textContent.trim().replace('(at)', '@').replace(/\(dot\)/g, '.');
        if (/^[\w.-]+@polyu\.edu\.hk$/i.test(address)) {
            const mail = document.createElement('a');
            mail.textContent = address;
            mail.href = 'mailto:' + address;
            email.replaceChildren(mail);
        }
    }
    content.querySelectorAll('.work-notes, .project-note').forEach(note => {
        if (note.textContent.trim().length < 100) return;
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        details.className = 'record-details';
        summary.textContent = note.matches('.project-note') ? 'Project assessment' : 'Publication notes';
        note.closest('li').append(details);
        details.append(summary, note);
    });

    // Preserve disclosure state for Back without writing user data to storage.
    if (window === window.top) {
        const details = Array.from(content.querySelectorAll('details'));
        const previous = history.state && history.state.openSections;
        if (details.length && Array.isArray(previous) && previous.length === details.length) {
            content.classList.add('restoring-view');
            details.forEach((item, i) => { item.open = previous[i] === true; });
            content.getBoundingClientRect();
            content.classList.remove('restoring-view');
        }
        if (details.length) document.addEventListener('click', event => {
            const a = event.target.closest('a[href]');
            if (!a || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
            if (a.target === '_blank' || a.getAttribute('href').startsWith('#')) return;
            const openSections = details.map(item => item.open);
            history.replaceState({ ...history.state, openSections }, '');
        });
    }

    // Keep printed pages complete, restoring the reader’s view afterwards.
    let folded = [];
    window.addEventListener('beforeprint', () => {
        folded = Array.from(content.querySelectorAll('details:not([open])'));
        folded.forEach(details => { details.open = true; });
    });
    window.addEventListener('afterprint', () => {
        folded.forEach(details => { details.open = false; });
        folded = [];
    });

    const list = content.querySelector('.publications');
    if (!list) return;
    const search = document.createElement('div');
    search.setAttribute('role', 'search');
    search.className = 'publication-search';
    const field = document.createElement('input');
    field.type = 'search';
    field.placeholder = 'Search by title, author, journal or year';
    field.setAttribute('aria-label', 'Search publications by title, author, journal or year');
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    search.append(field, status);
    list.before(search);

    const normalise = text => text.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'");
    const groups = [];
    for (const element of list.children) {
        if (element.matches('h2')) groups.push({ heading: element, papers: [] });
        if (element.matches('ul') && groups.length) {
            groups[groups.length - 1].papers.push({
                element, text: normalise(element.textContent)
            });
        }
    }
    function filter() {
        const words = normalise(field.value).trim().split(/\s+/);
        let count = 0;
        for (const { heading, papers } of groups) {
            const before = count;
            for (const paper of papers) {
                const match = words.every(word => paper.text.includes(word));
                paper.element.hidden = !match;
                if (match) count++;
            }
            heading.hidden = count === before;
        }
        status.textContent = count ? count + (count === 1 ? ' entry' : ' entries') : 'No matches';
    }
    function clear() {
        field.value = '';
        filter();
    }
    field.addEventListener('input', filter);
    field.addEventListener('keydown', event => {
        if (event.key === 'Escape') clear();
    });
    // Restore hidden sections before the browser follows an in-page link.
    content.querySelectorAll('#subtitle a, .back-top').forEach(link => link.addEventListener('click', clear));
    window.addEventListener('pageshow', filter);
    filter();
}());
