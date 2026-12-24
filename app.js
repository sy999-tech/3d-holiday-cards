(function () {
  'use strict';

  var STORAGE_KEY_FROM = 'xmas_card_maker_from';
  var STORAGE_KEY_DATE = 'xmas_card_maker_date';

  var currentCard = window.CardCodec.decodeFromLocation();
  var makerMode = window.CardCodec.isMakerMode();
  var hasOpenedCardOnce = false;
  var hasInteractedEnvelope = false;
  var typingTimer = null;
  var isTyping = false;
  var toastTimer = null;

  var elCanvas = document.getElementById('tree-canvas');
  var elEnvelopeStage = document.getElementById('envelope-stage');
  var elEnvelopeRecipient = document.getElementById('envelope-recipient');
  var elOpenEnvelopeBtn = document.getElementById('open-envelope-btn');

  var elHudTop = document.getElementById('tree-hud-top');
  var elHudBottom = document.getElementById('tree-hud-bottom');
  var elHudCrestTo = document.getElementById('hud-crest-to');
  var elStarTip = document.getElementById('star-tip');
  var elOpenCardBtn = document.getElementById('open-card-btn');
  var elAudioBtn = document.getElementById('audio-toggle-btn');
  var elAudioIconOn = document.getElementById('audio-icon-on');
  var elAudioIconOff = document.getElementById('audio-icon-off');

  var elCardModal = document.getElementById('card-modal');
  var elCardBackdrop = document.getElementById('card-backdrop');
  var elCardBodyTap = document.getElementById('card-body-tap');
  var elCardRecipient = document.getElementById('card-recipient');
  var elCardMessage = document.getElementById('card-message');
  var elCardTypingHint = document.getElementById('card-typing-hint');
  var elCardSender = document.getElementById('card-sender');
  var elCardDate = document.getElementById('card-date');
  var elCloseCardBtn = document.getElementById('close-card-btn');
  var elToast = document.getElementById('toast');

  function showToast(msg, durationMs) {
    if (!elToast) return;
    elToast.textContent = msg;
    elToast.classList.remove('is-hidden');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      elToast.classList.add('is-hidden');
    }, durationMs || 2200);
  }

  function applyCardContent(card) {
    currentCard = window.CardCodec.sanitizeCard(card);
    elEnvelopeRecipient.textContent = currentCard.t;
    elHudCrestTo.textContent = 'To · ' + currentCard.t;
    elCardRecipient.textContent = currentCard.t;
    elCardSender.textContent = currentCard.f;
    elCardDate.textContent = currentCard.d;
    document.title = 'Merry Christmas · 送给 ' + currentCard.t;
  }

  function updateAudioButtonUI(muted) {
    if (muted) {
      elAudioIconOn.classList.add('is-hidden');
      elAudioIconOff.classList.remove('is-hidden');
      elAudioBtn.setAttribute('aria-label', '取消静音');
    } else {
      elAudioIconOn.classList.remove('is-hidden');
      elAudioIconOff.classList.add('is-hidden');
      elAudioBtn.setAttribute('aria-label', '静音背景音乐');
    }
  }

  function stopTypewriter() {
    if (typingTimer) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
    }
    isTyping = false;
    elCardMessage.classList.remove('is-typing');
    elCardTypingHint.classList.add('is-hidden');
  }

  function completeTypewriter() {
    stopTypewriter();
    elCardMessage.textContent = currentCard.m;
  }

  function startTypewriter(text) {
    stopTypewriter();
    elCardMessage.textContent = '';
    elCardMessage.classList.add('is-typing');
    elCardTypingHint.classList.remove('is-hidden');
    isTyping = true;

    var chars = Array.from(text);
    var idx = 0;

    function step() {
      if (!isTyping) return;
      if (idx >= chars.length) {
        stopTypewriter();
        return;
      }
      var ch = chars[idx++];
      elCardMessage.textContent += ch;
      var delay = 52;
      if (ch === '\n') delay = 220;
      else if (ch === '，' || ch === '、' || ch === '；') delay = 150;
      else if (ch === '。' || ch === '！' || ch === '？' || ch === '～') delay = 240;
      typingTimer = window.setTimeout(step, delay);
    }

    typingTimer = window.setTimeout(step, 280);
  }

  function openEnvelope() {
    if (hasInteractedEnvelope) return;
    hasInteractedEnvelope = true;

    window.FestiveAudio.unlock();
    window.FestiveAudio.playEnvelopeOpen();
    window.FestiveAudio.startBGM(currentCard.s);
    updateAudioButtonUI(window.FestiveAudio.isMuted());

    elEnvelopeStage.classList.add('is-opening');
    window.setTimeout(function () {
      elEnvelopeStage.classList.add('is-hidden');
    }, 920);

    elHudTop.classList.remove('is-hidden');
    elHudBottom.classList.remove('is-hidden');
    window.requestAnimationFrame(function () {
      elHudTop.classList.add('is-visible');
      elHudBottom.classList.add('is-visible');
    });

    window.ChristmasScene.assemble();
    window.ChristmasScene.setInteractionEnabled(true);
  }

  function openCardModal() {
    if (elCardModal.classList.contains('is-open')) return;
    window.FestiveAudio.playCardOpen();
    window.ChristmasScene.setInteractionEnabled(false);

    elStarTip.classList.remove('is-visible');
    elStarTip.classList.add('is-hidden');

    elCardModal.classList.remove('is-hidden');
    window.requestAnimationFrame(function () {
      elCardModal.classList.add('is-open');
    });

    if (!hasOpenedCardOnce) {
      hasOpenedCardOnce = true;
      startTypewriter(currentCard.m);
    } else {
      completeTypewriter();
    }
  }

  function closeCardModal() {
    if (isTyping) {
      completeTypewriter();
    }
    elCardModal.classList.remove('is-open');
    window.setTimeout(function () {
      elCardModal.classList.add('is-hidden');
      if (hasInteractedEnvelope) {
        window.ChristmasScene.setInteractionEnabled(true);
      }
    }, 360);
  }

  function replayFullExperience(newCardData) {
    stopTypewriter();
    hasOpenedCardOnce = false;
    hasInteractedEnvelope = false;
    applyCardContent(newCardData);
    window.FestiveAudio.setSong(currentCard.s);

    elCardModal.classList.remove('is-open');
    elCardModal.classList.add('is-hidden');
    elHudTop.classList.remove('is-visible');
    elHudBottom.classList.remove('is-visible');
    elHudTop.classList.add('is-hidden');
    elHudBottom.classList.add('is-hidden');
    elStarTip.classList.remove('is-visible');
    elStarTip.classList.add('is-hidden');

    window.ChristmasScene.setInteractionEnabled(false);
    window.ChristmasScene.resetToScattered();

    elEnvelopeStage.classList.remove('is-hidden', 'is-opening');
  }

  function initEvents() {
    elOpenEnvelopeBtn.addEventListener('click', openEnvelope);
    var elEnvelopeHint = document.querySelector('.envelope-hint');
    if (elEnvelopeHint) {
      elEnvelopeHint.addEventListener('click', openEnvelope);
    }
    elOpenCardBtn.addEventListener('click', openCardModal);
    elCloseCardBtn.addEventListener('click', closeCardModal);
    elCardBackdrop.addEventListener('click', closeCardModal);

    elCardBodyTap.addEventListener('click', function () {
      if (isTyping) completeTypewriter();
    });

    elAudioBtn.addEventListener('click', function () {
      var muted = window.FestiveAudio.toggleMute();
      updateAudioButtonUI(muted);
    });
  }

  function initScene() {
    window.ChristmasScene.init(elCanvas, {
      onAssembled: function () {
        window.FestiveAudio.playStarIgnite();
        if (!hasOpenedCardOnce && !elCardModal.classList.contains('is-open')) {
          elStarTip.classList.remove('is-hidden');
          window.requestAnimationFrame(function () {
            elStarTip.classList.add('is-visible');
          });
        }
      },
      onTopStarTap: function () {
        openCardModal();
      },
      onFirework: function () {
        window.FestiveAudio.playFirework();
      }
    });
  }

  // Hidden Creator Studio (?make=1 or #make only)
  function mountMakerStudio() {
    var savedFrom = '';
    var savedDate = '';
    try {
      savedFrom = window.localStorage.getItem(STORAGE_KEY_FROM) || '';
      savedDate = window.localStorage.getItem(STORAGE_KEY_DATE) || '';
    } catch (err) {}

    var initialTo = currentCard.t === window.CardCodec.DEFAULT_CARD.t ? '' : currentCard.t;
    var initialFrom = savedFrom || currentCard.f;
    var initialDate = savedDate || currentCard.d;
    var selectedSong = currentCard.s;

    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'maker-toggle-pill';
    toggleBtn.textContent = '收起制作台';

    var drawer = document.createElement('aside');
    drawer.className = 'maker-drawer';
    drawer.setAttribute('aria-label', '圣诞贺卡制作台');

    var activeCategory = 'friend';
    var categoryTabsHtml = (window.CardCodec.TEMPLATE_CATEGORIES || []).map(function (cat) {
      var cls = cat.id === activeCategory ? 'maker-cat-tab is-active' : 'maker-cat-tab';
      return '<button type="button" class="' + cls + '" data-cat="' + cat.id + '">' + cat.name + '</button>';
    }).join('');

    var songButtonsHtml = window.CardCodec.SONGS.map(function (song) {
      var activeClass = song.id === selectedSong ? ' is-active' : '';
      return '<button type="button" class="maker-song-btn' + activeClass + '" data-song="' + song.id + '">' +
        '♪ ' + song.shortLabel + '<br><span style="opacity:0.7;font-size:10px">' + song.label + '</span></button>';
    }).join('');

    drawer.innerHTML = [
      '<h3 class="maker-title">✦ 专属贺卡制作台</h3>',
      '<p class="maker-subtitle">仅在你打开 ?make=1 时可见。好友点开生成的加密链接只看到纯粹的私人贺卡。</p>',
      '<div class="maker-field">',
      '  <label class="maker-label" for="mk-to">To · 收件人称呼</label>',
      '  <input id="mk-to" class="maker-input" type="text" placeholder="例如：林夏 / 阿杰" />',
      '</div>',
      '<div class="maker-field">',
      '  <label class="maker-label">祝福语预设模板（先选对象分类，再点模板可自由修改）</label>',
      '  <div class="maker-cat-tabs">' + categoryTabsHtml + '</div>',
      '  <div id="mk-tpl-chips" class="maker-chips"></div>',
      '  <textarea id="mk-msg" class="maker-textarea" placeholder="写下想对朋友说的圣诞祝福（支持换行）"></textarea>',
      '</div>',
      '<div class="maker-row">',
      '  <div class="maker-field">',
      '    <label class="maker-label" for="mk-from">From · 你的署名</label>',
      '    <input id="mk-from" class="maker-input" type="text" placeholder="例如：郭思语 / 思语" />',
      '  </div>',
      '  <div class="maker-field">',
      '    <label class="maker-label" for="mk-date">日期</label>',
      '    <input id="mk-date" class="maker-input" type="text" placeholder="2026 · 圣诞快乐" />',
      '  </div>',
      '</div>',
      '<div class="maker-field">',
      '  <label class="maker-label">八音盒旋律（点击可试听切换）</label>',
      '  <div class="maker-song-group">' + songButtonsHtml + '</div>',
      '</div>',
      '<div class="maker-field">',
      '  <label class="maker-label" for="mk-base">部署网址前缀（自动识别，也可手动改）</label>',
      '  <input id="mk-base" class="maker-input" type="url" placeholder="https://your-site.pages.dev/" />',
      '</div>',
      '<div class="maker-actions">',
      '  <button id="mk-copy" type="button" class="maker-btn-primary">生成并复制暖心话术 + 短链</button>',
      '  <button id="mk-preview" type="button" class="maker-btn-secondary">实时预览完整三步流程</button>',
      '</div>',
      '<div id="mk-output-wrap" class="maker-output-wrap is-hidden">',
      '  <input id="mk-output" class="maker-output-input" type="text" readonly />',
      '  <button id="mk-copy-now" type="button" class="maker-copy-now-btn">复制话术</button>',
      '</div>'
    ].join('');

    document.getElementById('app').appendChild(toggleBtn);
    document.getElementById('app').appendChild(drawer);

    var inTo = drawer.querySelector('#mk-to');
    var inMsg = drawer.querySelector('#mk-msg');
    var inFrom = drawer.querySelector('#mk-from');
    var inDate = drawer.querySelector('#mk-date');
    var inBase = drawer.querySelector('#mk-base');
    var outWrap = drawer.querySelector('#mk-output-wrap');
    var outBox = drawer.querySelector('#mk-output');
    var btnCopyNow = drawer.querySelector('#mk-copy-now');
    var btnCopy = drawer.querySelector('#mk-copy');
    var btnPreview = drawer.querySelector('#mk-preview');
    var lastGeneratedUrl = '';

    inTo.value = initialTo;
    inMsg.value = currentCard.m;
    inFrom.value = initialFrom;
    inDate.value = initialDate;
    inBase.value = window.CardCodec.getDefaultBaseUrl();

    function readFormCard() {
      return {
        t: inTo.value.trim() || window.CardCodec.DEFAULT_CARD.t,
        m: inMsg.value.trim() || window.CardCodec.DEFAULT_CARD.m,
        f: inFrom.value.trim() || window.CardCodec.DEFAULT_CARD.f,
        d: inDate.value.trim() || window.CardCodec.DEFAULT_CARD.d,
        s: selectedSong
      };
    }

    function persistDefaults() {
      try {
        window.localStorage.setItem(STORAGE_KEY_FROM, inFrom.value.trim());
        window.localStorage.setItem(STORAGE_KEY_DATE, inDate.value.trim());
      } catch (err) {}
    }

    function syncLiveText() {
      applyCardContent(readFormCard());
    }

    inTo.addEventListener('input', syncLiveText);
    inMsg.addEventListener('input', syncLiveText);
    inFrom.addEventListener('input', function () {
      persistDefaults();
      syncLiveText();
    });
    inDate.addEventListener('input', function () {
      persistDefaults();
      syncLiveText();
    });

    var chipsContainer = drawer.querySelector('#mk-tpl-chips');
    var activeTemplateId = '';

    function renderCategoryChips(catId) {
      activeCategory = catId;
      drawer.querySelectorAll('.maker-cat-tab').forEach(function (tab) {
        tab.classList.toggle('is-active', tab.getAttribute('data-cat') === catId);
      });
      var list = window.CardCodec.TEMPLATES.filter(function (t) {
        return t.category === catId;
      });
      chipsContainer.innerHTML = list.map(function (tpl) {
        var cls = tpl.id === activeTemplateId ? 'maker-chip is-active' : 'maker-chip';
        return '<button type="button" class="' + cls + '" data-tpl="' + tpl.id + '">' + tpl.name + '</button>';
      }).join('');

      chipsContainer.querySelectorAll('.maker-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var id = chip.getAttribute('data-tpl');
          var found = window.CardCodec.TEMPLATES.find(function (t) { return t.id === id; });
          if (!found) return;
          activeTemplateId = id;
          chipsContainer.querySelectorAll('.maker-chip').forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          inMsg.value = found.message;
          syncLiveText();
        });
      });
    }

    drawer.querySelectorAll('.maker-cat-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        renderCategoryChips(tab.getAttribute('data-cat'));
      });
    });

    renderCategoryChips(activeCategory);

    drawer.querySelectorAll('.maker-song-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedSong = Number(btn.getAttribute('data-song')) === 1 ? 1 : 0;
        drawer.querySelectorAll('.maker-song-btn').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        syncLiveText();
        window.FestiveAudio.unlock();
        window.FestiveAudio.startBGM(selectedSong);
        updateAudioButtonUI(window.FestiveAudio.isMuted());
      });
    });

    var isOpen = true;
    function setDrawerOpen(nextOpen) {
      isOpen = nextOpen;
      drawer.classList.toggle('is-hidden', !isOpen);
      toggleBtn.textContent = isOpen ? '收起制作台' : '制作贺卡 · Studio';
    }

    toggleBtn.addEventListener('click', function () {
      setDrawerOpen(!isOpen);
    });

    function syncCopyText(text) {
      // Synchronous fallback for Safari / iOS / WeChat inside a direct tap handler
      try {
        outBox.value = text;
        outBox.focus();
        outBox.select();
        outBox.setSelectionRange(0, text.length);
        if (document.execCommand('copy')) return true;
      } catch (err) {}
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err2) {}
      document.body.removeChild(ta);
      return ok;
    }

    function copyTextSynchronously(text, toastMsg) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () {
          showToast(toastMsg || '已复制好友专属短链接 ✓');
        }).catch(function () {
          if (syncCopyText(text)) {
            showToast(toastMsg || '已复制好友专属短链接 ✓');
          } else {
            showToast('请点选上方短链接全选复制');
          }
        });
      } else if (syncCopyText(text)) {
        showToast(toastMsg || '已复制好友专属短链接 ✓');
      } else {
        showToast('请点选上方短链接全选复制');
      }
    }

    function buildWarmShareText(cardData, urlStr) {
      var prefix = cardData.t && cardData.t !== window.CardCodec.DEFAULT_CARD.t
        ? cardData.t + '，圣诞快乐呀 🎄 '
        : '圣诞快乐呀 🎄 ';
      return prefix + '我给你做了一棵会发光的 3D 圣诞树和小贺卡，点开看看~ ' + urlStr;
    }

    btnCopyNow.addEventListener('click', function () {
      if (!lastGeneratedUrl) return;
      copyTextSynchronously(lastGeneratedUrl, '已复制暖心话术 + 短链 ✓ 直接粘贴发微信即可');
    });

    outBox.addEventListener('click', function () {
      outBox.select();
      try { outBox.setSelectionRange(0, outBox.value.length); } catch (err) {}
    });

    btnCopy.addEventListener('click', function () {
      persistDefaults();
      var data = readFormCard();
      syncLiveText();

      btnCopy.disabled = true;
      btnCopy.textContent = '正在生成专属短链...';

      var canUseShortApi = window.location.protocol === 'http:' || window.location.protocol === 'https:';
      var resolveSharePromise = (canUseShortApi
        ? fetch('/api/cards', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              t: data.t,
              m: data.m,
              f: data.f,
              d: data.d,
              s: data.s,
              theme: 'xmas'
            })
          }).then(function (res) {
            if (!res.ok) throw new Error('API error');
            return res.json();
          }).then(function (json) {
            if (!json || !json.id) throw new Error('missing id');
            var base = (inBase.value && inBase.value.trim()) || window.CardCodec.getDefaultBaseUrl();
            var originClean = base.replace(/\/+$/, '');
            try {
              var u = new URL(base);
              originClean = u.origin;
            } catch (err) {}
            return buildWarmShareText(data, originClean + '/c/' + json.id);
          })
        : Promise.reject(new Error('local'))
      ).catch(function () {
        return buildWarmShareText(data, window.CardCodec.buildShareUrl(inBase.value, data));
      });

      var copiedViaClipboardItem = false;
      if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof window.ClipboardItem === 'function') {
        try {
          var blobPromise = resolveSharePromise.then(function (shareText) {
            return new Blob([shareText], { type: 'text/plain' });
          });
          var item = new window.ClipboardItem({ 'text/plain': blobPromise });
          navigator.clipboard.write([item]).then(function () {
            copiedViaClipboardItem = true;
            showToast('已复制暖心话术 + 短链 ✓ 直接发微信即可');
          }).catch(function () {});
        } catch (err) {}
      }

      resolveSharePromise.then(function (shareText) {
        lastGeneratedUrl = shareText;
        outBox.value = shareText;
        outWrap.classList.remove('is-hidden');
        if (!copiedViaClipboardItem) {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(shareText).then(function () {
              showToast('已复制暖心话术 + 短链 ✓ 直接发微信即可');
            }).catch(function () {
              if (syncCopyText(shareText)) {
                showToast('已复制暖心话术 + 短链 ✓ 直接发微信即可');
              } else {
                showToast('已生成！请点右侧「复制话术」');
              }
            });
          } else if (syncCopyText(shareText)) {
            showToast('已复制暖心话术 + 短链 ✓ 直接发微信即可');
          } else {
            showToast('已生成！请点右侧「复制话术」');
          }
        }
      }).finally(function () {
        btnCopy.disabled = false;
        btnCopy.textContent = '生成并复制暖心话术 + 短链';
      });
    });

    btnPreview.addEventListener('click', function () {
      persistDefaults();
      var data = readFormCard();
      setDrawerOpen(false);
      replayFullExperience(data);
    });

    syncLiveText();
  }

  function boot() {
    applyCardContent(currentCard);
    initEvents();
    initScene();
    if (makerMode) {
      mountMakerStudio();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
