/**
 * Plugin Swagger UI — School Manager
 * - Guide rapide sous la description
 * - Enregistrement automatique du JWT après POST /auth/login
 */
(function () {
  'use strict';

  var BANNER_ID = 'sm-swagger-banner';
  var TOAST_ID = 'sm-swagger-toast';
  var AUTH_SCHEME = 'JWT-auth';

  function showToast(message, type) {
    var toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = TOAST_ID;
      document.body.appendChild(toast);
    }
    toast.className = 'sm-toast sm-toast--' + (type || 'success');
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(function () {
      toast.style.display = 'none';
    }, 6000);
  }

  function authorizeWithToken(token) {
    if (!window.ui || !token) return;

    var authPayload = {};
    authPayload[AUTH_SCHEME] = {
      name: AUTH_SCHEME,
      schema: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        in: 'header',
      },
      value: token,
    };
    window.ui.authActions.authorize(authPayload);

    showToast('Token JWT enregistré — vous pouvez tester les routes protégées.');
  }

  function injectBanner() {
    if (document.getElementById(BANNER_ID)) return;

    var info = document.querySelector('.swagger-ui .information-container');
    if (!info) return;

    var banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.className = 'sm-quickstart';
    banner.innerHTML =
      '<h3>Guide rapide — Tester la connexion</h3>' +
      '<ol>' +
      '<li>Ouvrir <strong>POST /api/auth/login</strong> → <em>Try it out</em></li>' +
      '<li>Choisir l\'exemple <strong>Administrateur (démo)</strong></li>' +
      '<li>Cliquer sur <strong>Execute</strong> — le token est appliqué automatiquement</li>' +
      '<li>Valider avec <strong>GET /api/auth/profile</strong></li>' +
      '</ol>' +
      '<p class="sm-quickstart__hint">Compte démo : <code>admin@school.com</code> / <code>Admin1234!</code> — lancer <code>npx prisma db seed</code> si besoin.</p>';

    info.parentNode.insertBefore(banner, info.nextSibling);
  }

  function extractTokenFromResponse(res) {
    try {
      var data = res.data;
      if (typeof data === 'string') {
        data = JSON.parse(data);
      }
      if (data && data.access_token) {
        return data.access_token;
      }
      if (res.text) {
        var parsed = JSON.parse(res.text);
        return parsed.access_token || null;
      }
    } catch (e) {
      /* ignore parse errors */
    }
    return null;
  }

  function isLoginRequest(url) {
    if (!url) return false;
    return String(url).indexOf('/auth/login') !== -1;
  }

  function patchFetch() {
    if (!window.ui) return false;

    var system = window.ui.getSystem();
    if (!system || !system.fn || system.fn._smPatched) return false;

    var originalFetch = system.fn.fetch;
    system.fn.fetch = function (req) {
      return originalFetch(req).then(function (res) {
        var url = res.url || (req && req.url) || '';
        if (isLoginRequest(url) && res.status >= 200 && res.status < 300) {
          var token = extractTokenFromResponse(res);
          if (token) {
            authorizeWithToken(token);
          }
        }
        return res;
      });
    };

    system.fn._smPatched = true;
    return true;
  }

  function init() {
    injectBanner();
    patchFetch();
  }

  var attempts = 0;
  var timer = setInterval(function () {
    attempts += 1;
    if (window.ui) {
      clearInterval(timer);
      init();
    }
    if (attempts > 80) {
      clearInterval(timer);
    }
  }, 150);
})();
