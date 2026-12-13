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
      var app = firebase.initializeApp(CFG);
      var auth = firebase.auth();
      var fs = firebase.firestore();
      var done = false;
      auth.onAuthStateChanged(function (u) {
        if (u && !done) { done = true; resolve({ auth: auth, fs: fs, uid: u.uid }); }
      });
      auth.signInAnonymously().catch(function () { if (!done) { done = true; resolve({ auth: auth, fs: fs, uid: null }); } });
      setTimeout(function () { if (!done) { done = true; resolve({ auth: auth, fs: fs, uid: null }); } }, 12000);
    } catch (e) { resolve(null); }
  });

  function docRef(fs, path) {
    var r = fs.doc(path);
    return {
      get: function () { return r.get().catch(function (e) { throw wrapErr(e); }); },
      set: function (v) { return r.set(v).catch(function (e) { throw wrapErr(e); }); },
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

  function makeUser(ctx) {
    return {
      id: function () { return Promise.resolve(ctx.uid); },
      me: function () { return Promise.resolve({ id: ctx.uid, name: localStorage.getItem(NAME_KEY) || "" }); },
      isOwner: function () { return Promise.resolve(false); },
      canEdit: function () { return Promise.resolve(false); },
      can: function (what) {
        if (what !== "data.write") return Promise.resolve(false);
        if (!ctx.uid) return Promise.resolve(false);
        return isLocked(ctx).then(function (l) { return !l; });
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
