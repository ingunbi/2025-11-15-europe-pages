(() => {
  'use strict';
  const journal = window.TRAVEL_JOURNAL;
  if (!journal || !Array.isArray(journal.days) || !journal.days.length) return;
  const days = journal.days;
  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const shortDate = (value) => value.slice(5).replace('-', '.');
  const dateLabel = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date(`${value}T12:00:00`));
  const allPhotos = [];
  const photoIndices = new Map();
  days.forEach((day) => (day.photos || []).forEach((photo) => { photoIndices.set(photo.src, allPhotos.length); allPhotos.push({ ...photo, date: day.date, place: day.place }); }));
  const image = (photo) => `<img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.alt)}" width="${Number(photo.width)}" height="${Number(photo.height)}" loading="lazy" decoding="async">`;
  const stagePhoto = (photo) => `<figure class="stage-photo"><button type="button" data-photo-index="${photoIndices.get(photo.src)}" aria-label="${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}</button><figcaption><span>STILL ${String(photoIndices.get(photo.src) + 1).padStart(2, '0')}</span><span>${escapeHTML(photo.caption)}</span></figcaption></figure>`;
  const rail = document.querySelector('#date-reel');
  const stage = document.querySelector('#cinema-stage');
  const requestedDate = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  let selectedIndex = Math.max(0, days.findIndex((day) => day.date === requestedDate));
  rail.innerHTML = days.map((day, index) => `<button type="button" class="reel-date" id="reel-${day.date}" role="tab" aria-controls="cinema-stage" aria-selected="${index === selectedIndex}" tabindex="${index === selectedIndex ? '0' : '-1'}" data-day-index="${index}" aria-label="${escapeHTML(dateLabel(day.date))} · ${escapeHTML(day.title)}"><span>CHAPTER ${String(index + 1).padStart(2, '0')}</span><time datetime="${day.date}">${shortDate(day.date)}</time></button>`).join('');
  function renderStage() {
    const day = days[selectedIndex];
    const photos = day.photos || [];
    const story = `<div class="stage-copy">${(day.paragraphs || []).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join('')}</div>`;
    const scenes = day.scenes || [];
    const sceneNotes = scenes.length || day.note ? `<details class="scene-notes"><summary>이 장면의 메모${scenes.length ? ` · ${scenes.length}` : ''}</summary>${scenes.length ? `<div class="scene-list">${scenes.map((scene) => `<section><h3>${escapeHTML(scene.title)}</h3><p>${escapeHTML(scene.text)}</p></section>`).join('')}</div>` : ''}${day.note ? `<p class="record-note">${escapeHTML(day.note)}</p>` : ''}</details>` : '';
    stage.setAttribute('aria-labelledby', `reel-${day.date}`);
    stage.innerHTML = `<header class="stage-heading"><div><p class="stage-kicker"><span>CHAPTER ${String(selectedIndex + 1).padStart(2, '0')} / ${String(days.length).padStart(2, '0')}</span><time datetime="${day.date}">${escapeHTML(dateLabel(day.date))}</time></p><h2 id="stage-current-title" tabindex="-1">${escapeHTML(day.title)}</h2><p class="stage-place">${escapeHTML(day.place)}</p></div><p class="stage-lead">${escapeHTML(day.lead)}</p></header>${photos.length ? `<div class="stage-layout">${stagePhoto(photos[0])}${story}</div>${photos.length > 1 ? `<div class="supporting-stills${photos.length === 2 ? ' one-still' : ''}">${photos.slice(1).map(stagePhoto).join('')}</div>` : ''}` : `<div class="stage-empty">${story}<p class="empty-line">이 날짜에 연결된 개인 사진은 없습니다. 남아 있는 귀국 일정으로 아홉 날의 여정을 마무리합니다.</p></div>`}${sceneNotes}<nav class="stage-pagination" aria-label="이전 다음 날짜"><button type="button" data-day-step="-1"${selectedIndex === 0 ? ' disabled' : ''}><span aria-hidden="true">←</span><span>이전 장면<small>${selectedIndex ? shortDate(days[selectedIndex - 1].date) : '여행의 첫날'}</small></span></button><span>${String(selectedIndex + 1).padStart(2, '0')} / ${String(days.length).padStart(2, '0')}</span><button type="button" data-day-step="1"${selectedIndex === days.length - 1 ? ' disabled' : ''}><span>다음 장면<small>${selectedIndex < days.length - 1 ? shortDate(days[selectedIndex + 1].date) : '여행의 마지막 날'}</small></span><span aria-hidden="true">→</span></button></nav>`;
  }
  function updateRail() {
    const buttons = [...rail.querySelectorAll('button')];
    buttons.forEach((button, index) => { button.setAttribute('aria-selected', String(index === selectedIndex)); button.tabIndex = index === selectedIndex ? 0 : -1; });
    const active = buttons[selectedIndex];
    const viewport = document.querySelector('.sequence-rail');
    if (!active || !viewport) return;
    const bounds = active.getBoundingClientRect();
    const viewBounds = viewport.getBoundingClientRect();
    if (bounds.left < viewBounds.left + 12) viewport.scrollLeft -= viewBounds.left + 12 - bounds.left;
    else if (bounds.right > viewBounds.right - 12) viewport.scrollLeft += bounds.right - viewBounds.right + 12;
  }
  function selectDay(index, { history = true, scroll = false, focus = false } = {}) {
    if (!Number.isInteger(index) || index < 0 || index >= days.length) return;
    const changed = selectedIndex !== index;
    selectedIndex = index;
    if (changed || !stage.firstElementChild) renderStage();
    updateRail();
    if (history && location.hash !== `#day/${days[selectedIndex].date}`) window.history.pushState(null, '', `#day/${days[selectedIndex].date}`);
    if (scroll) document.querySelector('#stage-section').scrollIntoView({ behavior: 'auto', block: 'start' });
    if (focus) document.querySelector('#stage-current-title')?.focus({ preventScroll: true });
  }
  rail.addEventListener('click', (event) => { const button = event.target.closest('[data-day-index]'); if (button) selectDay(Number(button.dataset.dayIndex), { scroll: true }); });
  rail.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-day-index]');
    if (!button || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? days.length - 1 : (selectedIndex + (event.key === 'ArrowLeft' ? -1 : 1) + days.length) % days.length;
    selectDay(index, { scroll: true });
    rail.querySelector(`[data-day-index="${index}"]`).focus({ preventScroll: true });
  });
  stage.addEventListener('click', (event) => { const button = event.target.closest('[data-day-step]'); if (button) selectDay(selectedIndex + Number(button.dataset.dayStep), { scroll: true, focus: true }); });
  function followHash() { const match = location.hash.match(/^#day\/(\d{4}-\d{2}-\d{2})$/); if (!match) return; const index = days.findIndex((day) => day.date === match[1]); if (index >= 0) selectDay(index, { history: false, scroll: true }); }
  window.addEventListener('hashchange', followHash);
  window.addEventListener('popstate', followHash);
  renderStage();
  requestAnimationFrame(() => { updateRail(); if (requestedDate) followHash(); });

  const dateFilter = document.querySelector('#stills-date');
  const photograms = document.querySelector('#photograms');
  let albumIndices = allPhotos.map((_, index) => index);
  dateFilter.innerHTML = `<option value="all">모든 날짜</option>${days.map((day) => `<option value="${day.date}">${shortDate(day.date)} · ${(day.photos || []).length}장</option>`).join('')}`;
  function renderPhotograms() {
    albumIndices = allPhotos.map((photo, index) => ({ photo, index })).filter(({ photo }) => dateFilter.value === 'all' || photo.date === dateFilter.value).map(({ index }) => index);
    photograms.innerHTML = albumIndices.length ? albumIndices.map((index) => { const photo = allPhotos[index]; return `<li><button type="button" data-photo-index="${index}" aria-label="${escapeHTML(dateLabel(photo.date))} · ${escapeHTML(photo.alt)} — 크게 보기">${image(photo)}<span class="photogram-meta"><span>${String(index + 1).padStart(2, '0')}</span><time datetime="${photo.date}">${shortDate(photo.date)}</time></span></button></li>`; }).join('') : '<li class="photogram-empty">이 날짜에 연결된 개인 사진은 없습니다.<br>날짜별 여행기에서 남아 있는 귀국 일정을 볼 수 있어요.</li>';
    document.querySelector('#stills-count').textContent = `${String(albumIndices.length).padStart(2, '0')} STILLS`;
  }
  dateFilter.addEventListener('change', renderPhotograms);
  renderPhotograms();
  const dialog = document.querySelector('#photo-dialog');
  let viewerIndices = [];
  let viewerPosition = 0;
  let opener;
  function renderPhoto() {
    const photo = allPhotos[viewerIndices[viewerPosition]];
    document.querySelector('#viewer-image').src = photo.src;
    document.querySelector('#viewer-image').alt = photo.alt;
    document.querySelector('#viewer-caption').textContent = `${dateLabel(photo.date)} · ${photo.place} · ${photo.caption}`;
    document.querySelector('#viewer-counter').textContent = `${String(viewerPosition + 1).padStart(2, '0')} / ${String(viewerIndices.length).padStart(2, '0')}`;
    document.querySelector('#photo-prev').disabled = viewerIndices.length < 2;
    document.querySelector('#photo-next').disabled = viewerIndices.length < 2;
  }
  function openPhoto(index, trigger) {
    if (!allPhotos[index]) return;
    viewerIndices = trigger.closest('#cinema-stage') ? allPhotos.map((photo, photoIndex) => ({ photo, photoIndex })).filter(({ photo }) => photo.date === days[selectedIndex].date).map(({ photoIndex }) => photoIndex) : [...albumIndices];
    viewerPosition = viewerIndices.indexOf(index);
    if (viewerPosition < 0) return;
    opener = trigger;
    renderPhoto();
    dialog.showModal();
    document.body.classList.add('photo-open');
    document.querySelector('#photo-close').focus();
  }
  function stepPhoto(step) { if (!viewerIndices.length) return; viewerPosition = (viewerPosition + step + viewerIndices.length) % viewerIndices.length; renderPhoto(); }
  document.addEventListener('click', (event) => { const trigger = event.target.closest('[data-photo-index]'); if (trigger) openPhoto(Number(trigger.dataset.photoIndex), trigger); });
  document.querySelector('#photo-prev').addEventListener('click', () => stepPhoto(-1));
  document.querySelector('#photo-next').addEventListener('click', () => stepPhoto(1));
  document.querySelector('#photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.body.classList.remove('photo-open'); opener?.focus({ preventScroll: true }); });
  dialog.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); stepPhoto(event.key === 'ArrowLeft' ? -1 : 1); } });
  dialog.addEventListener('click', (event) => { if (event.target !== dialog) return; const rect = dialog.querySelector('figure').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); });
  document.querySelector('#copy-link').addEventListener('click', async () => { const status = document.querySelector('#copy-status'); try { await navigator.clipboard.writeText(location.href); status.textContent = '페이지 링크를 복사했습니다.'; } catch { status.textContent = '주소창의 링크를 복사해 주세요.'; } });
})();
