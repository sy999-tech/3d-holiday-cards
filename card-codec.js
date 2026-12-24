(function (global) {
  'use strict';

  var VERSION_PREFIX = 'v1.';
  var XOR_KEY = [0x58, 0x4d, 0x41, 0x53, 0x32, 0x36]; // "XMAS26"

  var SONGS = [
    { id: 0, label: 'We Wish You a Merry Christmas', shortLabel: '欢快圣诞颂' },
    { id: 1, label: 'Silent Night · 平安夜', shortLabel: '静谧平安夜' }
  ];

  var DEFAULT_CARD = {
    t: '亲爱的朋友',
    m: '灯火点亮冬夜，\n星尘落满松枝。\n\n愿你在这个温暖的圣诞夜，\n烦恼都被雪花轻轻覆盖，\n新的一年奔赴所爱，\n岁岁常欢愉，万事皆胜意。',
    f: '郭思语',
    d: '2026 · 圣诞快乐',
    s: 0
  };

  var TEMPLATE_CATEGORIES = [
    { id: 'family', name: '给亲人' },
    { id: 'friend', name: '给朋友' },
    { id: 'classmate', name: '给同学' },
    { id: 'teacher', name: '给老师' },
    { id: 'general', name: '通用经典' }
  ];

  var TEMPLATES = [
    {
      id: 'family_warm',
      category: 'family',
      name: '暖心家书',
      message: '冬夜渐深，灯火可亲。\n\n谢谢你们一直以来的牵挂与守护，\n无论走多远，想到家里心里就踏实温暖。\n天冷记得添衣保暖，\n愿你们身体健康、笑口常开，\n圣诞快乐，岁岁平安！'
    },
    {
      id: 'family_joy',
      category: 'family',
      name: '家人欢聚',
      message: '雪落人间，星光满树。\n\n把这棵会发光的小圣诞树送给最亲爱的家人，\n愿往后每一个冬天都有热茶与欢笑相伴，\n事事顺心，平安喜乐，\n我们一直温暖相守。'
    },
    {
      id: 'warm',
      category: 'friend',
      name: '挚友温情',
      message: '灯火点亮冬夜，\n星尘落满松枝。\n\n谢谢你这一年的陪伴与照亮，\n愿你圣诞平安喜乐，\n新岁顺遂温柔，\n我们一直常聚、常开心。'
    },
    {
      id: 'miss',
      category: 'friend',
      name: '久违问候',
      message: '好久不见，最近过得好吗？\n\n冬天冷得很快，\n但想到远方的朋友，心里就暖了起来。\n愿这棵小小的星光圣诞树，\n把我的祝福和好运一并寄给你，\n圣诞快乐，期待下次见面。'
    },
    {
      id: 'playful',
      category: 'friend',
      name: '轻松俏皮',
      message: '叮咚！您的专属圣诞星光已送达～\n\n今年的圣诞老人比较忙，\n我替他先派了一棵会发光的小树给你。\n祝你吃好喝好、早睡不秃头，\n钱包鼓鼓，快乐加倍！'
    },
    {
      id: 'classmate_study',
      category: 'classmate',
      name: '并肩同行',
      message: '圣诞快乐呀，并肩前行的同窗！\n\n这一年一起赶路、一起熬夜、一起大笑，\n是很珍贵的冬日记忆。\n愿你期末/学业顺顺利利，好运常伴，\n新的一年闪闪发光，所愿皆成真！'
    },
    {
      id: 'classmate_old',
      category: 'classmate',
      name: '老同学问候',
      message: '圣诞快乐，老同学！\n\n虽然大家各自奔赴不同的城市与生活，\n但偶尔想起当年一起上学的时光，还是觉得特别温暖。\n愿你冬日安好、前程似锦，\n有空一定再聚！'
    },
    {
      id: 'teacher_thanks',
      category: 'teacher',
      name: '感恩师恩',
      message: '老师您好，祝您圣诞快乐！\n\n衷心感谢您这一年来的悉心教导与温暖指引，\n让我在成长的路上收获良多。\n寒冬渐深，愿您注意保暖、保重身体，\n祝您工作顺心、万事胜意、桃李芬芳！'
    },
    {
      id: 'teacher_gentle',
      category: 'teacher',
      name: '冬日敬贺',
      message: '敬爱的老师：\n\n岁末冬寒，星光璀璨。\n借这棵小小的星光圣诞树，向您道一声节日问候，\n感谢您一直以来的关心与包容。\n祝您圣诞安康，阖家幸福，新岁顺遂！'
    },
    {
      id: 'eve',
      category: 'general',
      name: '平安夜祝福',
      message: '平安夜的钟声轻轻敲响，\n漫天雪花与金光都为你而落。\n\n愿所有奔赴都有回响，\n所有期待都如期而至。\n祝你今夜好梦，\n岁岁平安，年年欢喜。'
    },
    {
      id: 'general_star',
      category: 'general',
      name: '星光通用',
      message: 'Merry Christmas！\n\n为你点亮一棵冬夜里的星光圣诞树，\n愿温暖与好运如期而至，\n新的一年顺遂安康，心想事成。'
    }
  ];

  function bytesToBase64Url(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  function base64UrlToBytes(b64url) {
    var b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    var binary = atob(b64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function xorBytes(bytes) {
    var out = new Uint8Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ XOR_KEY[i % XOR_KEY.length];
    }
    return out;
  }

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var encoded = unescape(encodeURIComponent(str));
    var out = new Uint8Array(encoded.length);
    for (var i = 0; i < encoded.length; i++) {
      out[i] = encoded.charCodeAt(i);
    }
    return out;
  }

  function utf8Decode(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    var binary = '';
    for (var i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return decodeURIComponent(escape(binary));
  }

  function sanitizeCard(input) {
    var src = input && typeof input === 'object' ? input : {};
    var songNum = Number(src.s);
    if (songNum !== 0 && songNum !== 1) {
      songNum = DEFAULT_CARD.s;
    }
    var to = typeof src.t === 'string' && src.t.trim() ? src.t.trim() : DEFAULT_CARD.t;
    var msg = typeof src.m === 'string' && src.m.trim() ? src.m.replace(/\r\n/g, '\n').trim() : DEFAULT_CARD.m;
    var from = typeof src.f === 'string' && src.f.trim() ? src.f.trim() : DEFAULT_CARD.f;
    var date = typeof src.d === 'string' && src.d.trim() ? src.d.trim() : DEFAULT_CARD.d;
    return { t: to, m: msg, f: from, d: date, s: songNum };
  }

  function encode(data) {
    var clean = sanitizeCard(data);
    var json = JSON.stringify(clean);
    var bytes = utf8Encode(json);
    var obfuscated = xorBytes(bytes);
    return VERSION_PREFIX + bytesToBase64Url(obfuscated);
  }

  function decode(token) {
    if (!token || typeof token !== 'string') {
      return sanitizeCard(DEFAULT_CARD);
    }
    try {
      var trimmed = token.trim();
      if (trimmed.indexOf(VERSION_PREFIX) !== 0) {
        return sanitizeCard(DEFAULT_CARD);
      }
      var payload = trimmed.slice(VERSION_PREFIX.length);
      var bytes = base64UrlToBytes(payload);
      var restored = xorBytes(bytes);
      var json = utf8Decode(restored);
      var parsed = JSON.parse(json);
      return sanitizeCard(parsed);
    } catch (err) {
      return sanitizeCard(DEFAULT_CARD);
    }
  }

  function getTokenFromLocation() {
    try {
      var params = new URLSearchParams(window.location.search);
      var qToken = params.get('g');
      if (qToken) return qToken;
    } catch (err) {
      // ignore
    }
    var hash = window.location.hash || '';
    var match = hash.match(/(?:^#|&)g=([^&]+)/);
    if (match && match[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch (err2) {
        return match[1];
      }
    }
    return '';
  }

  function decodeFromLocation() {
    if (global.__SHORT_CARD__ && typeof global.__SHORT_CARD__ === 'object') {
      return sanitizeCard(global.__SHORT_CARD__);
    }
    var token = getTokenFromLocation();
    return decode(token);
  }

  function isMakerMode() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('make') === '1') return true;
    } catch (err) {
      // ignore
    }
    return window.location.hash === '#make';
  }

  function getDefaultBaseUrl() {
    try {
      var u = new URL(window.location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch (err) {
      return window.location.href.split('?')[0].split('#')[0];
    }
  }

  function buildShareUrl(baseUrl, data) {
    var rawBase = (baseUrl && String(baseUrl).trim()) || getDefaultBaseUrl();
    var token = encode(data);
    try {
      var u = new URL(rawBase);
      u.searchParams.delete('make');
      u.searchParams.set('g', token);
      if (u.hash === '#make') {
        u.hash = '';
      }
      return u.toString();
    } catch (err) {
      var cleanBase = rawBase.split('?')[0].split('#')[0];
      return cleanBase + '?g=' + encodeURIComponent(token);
    }
  }

  global.CardCodec = {
    VERSION_PREFIX: VERSION_PREFIX,
    DEFAULT_CARD: DEFAULT_CARD,
    TEMPLATE_CATEGORIES: TEMPLATE_CATEGORIES,
    TEMPLATES: TEMPLATES,
    SONGS: SONGS,
    encode: encode,
    decode: decode,
    sanitizeCard: sanitizeCard,
    decodeFromLocation: decodeFromLocation,
    isMakerMode: isMakerMode,
    getDefaultBaseUrl: getDefaultBaseUrl,
    buildShareUrl: buildShareUrl
  };
})(window);
