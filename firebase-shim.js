// Connects the card to Firebase (Firestore + anonymous sign-in) in place of Claude's built-in storage.
(function () {
  var CFG = window.CARD_FIREBASE_CONFIG;
  var NAME_KEY = "canopi.card.name";

  function wrapErr(e) {
    var code = (e && e.code ? String(e.code) : "error").replace(/^firestore\//, "").replace(/-/g, "_");
    var err = new Error((e && e.message) || code);
    err.code = code;
    return err;
  }

  var ready = new Promise(function (resolve) {
    try {
      if (!CFG || !window.firebase) return resolve(null);
      firebase.initializeApp(CFG);
      var auth = firebase.auth();
      var fs = firebase.firestore();
      try { fs.settings({ experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true, merge: true }); } catch (e) {}
      // Keep unsent notes on the device, so a note is not lost if the page is closed right after signing; it is sent on the next visit.
      try { fs.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
      var done = false;
      function finish(uid) { if (done) return; done = true; resolve({ auth: auth, fs: fs, uid: uid || null }); }
      // Some phones and in-app browsers (WhatsApp, Outlook, private mode) can't keep a sign-in; fall back to this tab only.
      var persist = auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
        .catch(function () { return auth.setPersistence(firebase.auth.Auth.Persistence.SESSION); })
        .catch(function () { return auth.setPersistence(firebase.auth.Auth.Persistence.NONE); })
        .catch(function () {});
      auth.onAuthStateChanged(function (u) { if (u) finish(u.uid); });
      function attempt(n) {
        persist.then(function () { return auth.signInAnonymously(); })
          .then(function (cred) { if (cred && cred.user) finish(cred.user.uid); })
          .catch(function () { if (n < 3) setTimeout(function () { attempt(n + 1); }, 1500 * n); else finish(null); });
      }
      attempt(1);
      setTimeout(function () { finish(auth.currentUser ? auth.currentUser.uid : null); }, 45000);
    } catch (e) { resolve(null); }
  });

  // If an earlier visit saved a note only on this device, upload it now that we are connected.
  ready.then(function (ctx) {
    if (!ctx || !ctx.uid) return;
    var local = null;
    try { local = JSON.parse(localStorage.getItem("popupcard.mine.v1") || "null"); } catch (e) {}
    var name = "";
    try { name = localStorage.getItem(NAME_KEY) || ""; } catch (e) {}
    if (name) ctx.fs.doc("people/" + ctx.uid).set({ name: name, at: Date.now() }).catch(function () {});
    if (!Array.isArray(local) || !local.length) return;
    var ref = ctx.fs.doc("notes/" + ctx.uid);
    ref.get().then(function (d) {
      var saved = d.exists && Array.isArray(d.data().items) ? d.data().items : [];
      if (saved.length >= local.length) { try { localStorage.removeItem("popupcard.mine.v1"); } catch (e) {} return; }
      return ref.set(clean({ v: 1, items: local.slice(0, 6), at: Date.now() })).then(function () {
        try { localStorage.removeItem("popupcard.mine.v1"); } catch (e) {}
        setTimeout(function () { location.reload(); }, 300);
      });
    }).catch(function () {});
  });

  // Phone drawings can carry empty values that Firestore refuses; drop them before saving.
  function clean(v) {
    try { return JSON.parse(JSON.stringify(v, function (k, x) { return (typeof x === "number" && !isFinite(x)) ? 0 : x; })); } catch (e) { return v; }
  }

  function docRef(fs, path) {
    var r = fs.doc(path);
    return {
      get: function () { return r.get().catch(function (e) { throw wrapErr(e); }); },
      set: function (v) { return r.set(clean(v)).catch(function (e) { throw wrapErr(e); }); },
      delete: function () { return r.delete().catch(function (e) { throw wrapErr(e); }); }
    };
  }

  function makeDb(ctx) {
    return {
      collection: function (name) {
        var c = ctx.fs.collection(name);
        return {
          onSnapshot: function (next, error) {
            return c.onSnapshot(next, function (e) { error && error(wrapErr(e)); });
          }
        };
      },
      doc: function (path) { return docRef(ctx.fs, path); }
    };
  }

  var lockedP = null;
  function isLocked(ctx) {
    if (!lockedP) lockedP = ctx.fs.doc("card/config").get().then(function (d) { return !!(d.exists && d.data().locked); }).catch(function () { return false; });
    return lockedP;
  }

  var adminP = null;
  function isAdmin(ctx) {
    if (!ctx.uid) return Promise.resolve(false);
    if (!adminP) adminP = ctx.fs.doc("admins/" + ctx.uid).get().then(function (d) { return !!d.exists; }).catch(function () { return false; });
    return adminP;
  }
  // Customer view: once the card is locked, everyone except the admin sees a read only card.
  function applyMode(ctx) {
    Promise.all([isLocked(ctx), isAdmin(ctx)]).then(function (r) {
      document.documentElement.classList.toggle("cp-locked", r[0] && !r[1]);
    });
  }

  function makeUser(ctx) {
    applyMode(ctx);
    return {
      id: function () { return Promise.resolve(ctx.uid); },
      me: function () { return Promise.resolve({ id: ctx.uid, name: localStorage.getItem(NAME_KEY) || "" }); },
      isOwner: function () { return Promise.resolve(false); },
      canEdit: function () { return isAdmin(ctx); },
      can: function (what) {
        if (what !== "data.write") return Promise.resolve(false);
        if (!ctx.uid) return Promise.resolve(false);
        return Promise.all([isLocked(ctx), isAdmin(ctx)]).then(function (r) { return !r[0] || r[1]; });
      },
      profiles: function (ids) {
        var out = {};
        return Promise.all((ids || []).map(function (id) {
          return ctx.fs.doc("people/" + id).get().then(function (d) {
            out[id] = { id: id, name: d.exists ? String(d.data().name || "") : "" };
          }).catch(function () { out[id] = { id: id, name: "" }; });
        })).then(function () { return out; });
      }
    };
  }

  window.claude = {
    use: function (name) {
      return ready.then(function (ctx) {
        if (!ctx) return null;
        if (name === "db") return makeDb(ctx);
        if (name === "user") return makeUser(ctx);
        return null;
      });
    }
  };

  // Ask for a name the first time someone signs, so the card can show who left each note.
  function saveName(n) {
    try { localStorage.setItem(NAME_KEY, n); } catch (e) {}
    ready.then(function (ctx) {
      if (ctx && ctx.uid) ctx.fs.doc("people/" + ctx.uid).set({ name: n, at: Date.now() }).catch(function () {});
    });
  }
  function askName(after) {
    var wrap = document.getElementById("namebox");
    var input = document.getElementById("namebox-in");
    wrap.hidden = false;
    setTimeout(function () { input.focus(); }, 50);
    function go(e) {
      e && e.preventDefault();
      var v = (input.value || "").trim().slice(0, 50);
      if (!v) { input.focus(); return; }
      saveName(v);
      wrap.hidden = true;
      document.getElementById("namebox-f").removeEventListener("submit", go);
      after();
    }
    document.getElementById("namebox-f").addEventListener("submit", go);
  }
  var passing = false;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#b-sign");
    if (!b || passing) return;
    var have = "";
    try { have = localStorage.getItem(NAME_KEY) || ""; } catch (x) {}
    if (have) { saveName(have); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    askName(function () { passing = true; b.click(); passing = false; });
  }, true);
})();
