/* Static-host compatibility shim (for InfinityFree / static hosting without Node.js) */
(function () {
  var origFetch = window.fetch;
  if (!origFetch) return;

  var STORE_KEY = "lbi_static_db_v1";

  function normalizeWaPhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (/^0[17]\d{8}$/.test(d)) return "254" + d.slice(1);
    return d;
  }

  function safeUser(u) {
    if (!u) return u;
    var copy = Object.assign({}, u);
    delete copy.phone;
    delete copy.whatsappPhone;
    delete copy.password;
    return copy;
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    var seed = {
      nextId: 101,
      users: [
        { id: 9001, name: "Beatrice W.", age: 44, gender: "Woman", seeking: "Man", country: "Kenya", city: "Karen, Nairobi", email: "vip9001@lovebridge.local", password: "", bio: "Established businesswoman in Nairobi looking for a respectful, ambitious companion for travel, fine dining, and generous support.", interests: ["Fine Dining", "Safari Travel", "Mentorship", "Wine"], verified: true, email_ok: true, online: true, isSugarMummy: true, vipTier: "Platinum Patron", allowanceNote: "Travel & lifestyle support", ref_code: "VIP9001", photos: [], createdAt: new Date().toISOString() },
        { id: 9002, name: "Lady Victoria M.", age: 48, gender: "Woman", seeking: "Man", country: "Kenya", city: "Nyali, Mombasa", email: "vip9002@lovebridge.local", password: "", bio: "Coastal real estate investor seeking calm, loyal company for beachfront weekends and long-term mutual pampering.", interests: ["Yachting", "Real Estate", "Wellness", "Art"], verified: true, email_ok: true, online: true, isSugarMummy: true, vipTier: "Executive VIP", allowanceNote: "Monthly allowance & coastal getaways", ref_code: "VIP9002", photos: [], createdAt: new Date().toISOString() },
        { id: 9003, name: "Dr. Evelyn A.", age: 41, gender: "Woman", seeking: "Man", country: "Ghana", city: "East Legon, Accra", email: "vip9003@lovebridge.local", password: "", bio: "Medical director splitting time between Accra and Nairobi. Looking for an attentive younger partner who values discretion.", interests: ["International Travel", "Fashion", "Business"], verified: true, email_ok: true, online: false, isSugarMummy: true, vipTier: "Diamond VIP", allowanceNote: "Business & lifestyle backing", ref_code: "VIP9003", photos: [], createdAt: new Date().toISOString() },
        { id: 9004, name: "Sophia K.", age: 46, gender: "Woman", seeking: "Man", country: "Uganda", city: "Kololo, Kampala", email: "vip9004@lovebridge.local", password: "", bio: "Hospitality founder seeking genuine warmth, good conversation, and stylish evenings out.", interests: ["Golf", "Luxury Hotels", "Music"], verified: true, email_ok: true, online: true, isSugarMummy: true, vipTier: "Gold Patron", allowanceNote: "Weekly dates & gifts", ref_code: "VIP9004", photos: [], createdAt: new Date().toISOString() }
      ],
      likes: [],
      messages: [],
      payments: [],
      confessions: [
        { id: 1, userId: 100, authorName: "Amina & Brian", partnerName: "Brian K.", title: "Met in Nairobi, now celebrating 6 months", story: "We matched right here on LoveBridge International, met for coffee in Westlands, and verified our connection with a certificate.", metDate: "2026-06-14", proofNote: "Verified couple certificate issued by LoveBridge International.", createdAt: new Date().toISOString() }
      ],
      certificates: [
        { id: 1, code: "LBI-CERT-2026-001", memberOne: "Amina N.", memberTwo: "Brian K.", title: "Official Certificate of Connection", note: "Awarded in recognition of a genuine, verified connection formed on LoveBridge International.", issuedDate: "2026-11-20", issuedAt: new Date().toISOString() }
      ]
    };
    saveStore(seed);
    return seed;
  }

  function saveStore(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function jsonRes(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { "Content-Type": "application/json" }
    });
  }

  function getUid(init) {
    var h = (init && init.headers) || {};
    var auth = h.Authorization || h.authorization || "";
    var tok = auth.replace(/^Bearer\s+/i, "");
    if (tok.indexOf("static_") === 0) return Number(tok.slice(7));
    return null;
  }

  function handleStatic(path, init) {
    var method = ((init && init.method) || "GET").toUpperCase();
    var body = {};
    if (init && init.body && typeof init.body === "string") {
      try { body = JSON.parse(init.body); } catch (_) {}
    }
    var st = loadStore();
    var p = path.split("?")[0];
    var qs = new URLSearchParams(path.indexOf("?") >= 0 ? path.slice(path.indexOf("?") + 1) : "");
    var uid = getUid(init);
    var me = uid ? st.users.find(function (u) { return u.id === uid; }) : null;

    if (p === "/api/public") {
      return jsonRes({ brand: "LoveBridge International", payName: (window.CFG && CFG.payName) || "LoveBridge International" });
    }
    if (p === "/api/public-members") {
      var pg = qs.get("gender") || "", pc = qs.get("country") || "";
      return jsonRes(
        st.users.filter(function (u) { return !u.banned && !u.isSugarMummy; })
          .map(safeUser)
          .filter(function (u) { return (!pg || u.gender === pg) && (!pc || u.country === pc); })
      );
    }
    if (p === "/api/register" && method === "POST") {
      var isWaMode = body.signupMode === "whatsapp";
      if (!body.name || !body.password || (!isWaMode && !body.email)) return jsonRes({ error: "Name, email/WhatsApp and password are required." }, 400);
      var rawPhone = String(body.phone || "").trim();
      var waPhone = normalizeWaPhone(rawPhone);
      if (waPhone.length < 9) return jsonRes({ error: "Please enter a valid phone / WhatsApp number." }, 400);
      var em = body.email ? String(body.email).trim().toLowerCase() : ("wa_" + waPhone + "@whatsapp.lovebridge.local");
      if (st.users.some(function (u) { return u.email === em; })) return jsonRes({ error: "An account with that email already exists." }, 409);
      if (isWaMode && st.users.some(function (u) { return (u.whatsappPhone || normalizeWaPhone(u.phone)) === waPhone; })) {
        return jsonRes({ error: "An account with that WhatsApp number already exists." }, 409);
      }
      var newId = st.nextId++;
      var previews = Array.isArray(body.photos) ? body.photos.slice(0, 2) : [];
      var user = {
        id: newId, name: body.name, age: Number(body.age) || 25, gender: body.gender || "Woman",
        seeking: body.seeking || "Man", country: body.country || "Kenya", city: body.city || "",
        email: em, phone: rawPhone, whatsappPhone: waPhone, password: body.password, bio: String(body.bio || "").trim().slice(0, 400), interests: [],
        photos: previews.map(function (_, i) { return newId * 10 + i; }),
        photoPreviews: previews,
        verified: false, email_ok: true, online: true, ref_code: "LBI" + newId,
        createdAt: new Date().toISOString()
      };
      st.users.push(user);
      saveStore(st);
      return jsonRes({ token: "static_" + user.id, user: safeUser(user) }, 201);
    }
    if (p === "/api/login" && method === "POST") {
      var rawId = String(body.identifier || body.email || "").trim();
      var lem = rawId.toLowerCase();
      var lph = normalizeWaPhone(rawId);
      var found = st.users.find(function (u) {
        return (u.email === lem || (lph.length >= 9 && (u.whatsappPhone || normalizeWaPhone(u.phone)) === lph)) && u.password === body.password;
      });
      if (!found) return jsonRes({ error: "Invalid login details." }, 401);
      found.online = true;
      saveStore(st);
      return jsonRes({ token: "static_" + found.id, user: safeUser(found) });
    }
    if (p === "/api/resend-confirmation" && method === "POST") return jsonRes({ ok: true });
    if (p === "/api/forgot" && method === "POST") return jsonRes({ ok: true });

    if (p.indexOf("/api/admin/") === 0) {
      if (p === "/api/admin/stats") {
        var paid = st.payments.filter(function (x) { return x.status === "paid"; });
        return jsonRes({ users: st.users.length, storage: "local-browser", paid: { c: paid.length, t: paid.reduce(function (s, x) { return s + Number(x.amount || 0); }, 0) } });
      }
      if (p === "/api/admin/members") {
        return jsonRes(st.users.filter(function (u) { return !u.isSugarMummy; }).slice().reverse().map(function (u) {
          return Object.assign({}, u, {
            whatsappPhone: u.whatsappPhone || normalizeWaPhone(u.phone || ""),
            premium: Boolean(u.premium_until && Date.parse(u.premium_until) > Date.now())
          });
        }));
      }
      if (p.indexOf("/api/admin/member/") === 0) {
        var parts = p.split("/");
        var targetUid = Number(parts[4]);
        var mu = st.users.find(function (u) { return u.id === targetUid; });
        if (!mu) return jsonRes({ error: "Member not found." }, 404);
        if (parts[5] === "grant" && method === "POST") {
          var d = Number(body.days || 0);
          mu.premium_until = d <= 0 ? null : new Date(Date.now() + d * 86400000).toISOString();
          saveStore(st);
          return jsonRes({ ok: true });
        }
        if (method === "PUT") {
          Object.assign(mu, body);
          if (body.phone !== undefined) mu.whatsappPhone = normalizeWaPhone(body.phone);
          saveStore(st);
          return jsonRes({ ok: true });
        }
        if (method === "DELETE") {
          st.users = st.users.filter(function (u) { return u.id !== targetUid; });
          saveStore(st);
          return jsonRes({ ok: true });
        }
      }
      if (p === "/api/admin/payments") return jsonRes(st.payments.slice().reverse());
      if (p.indexOf("/api/admin/payment/") === 0 && method === "POST") {
        var chkId = p.split("/")[4];
        var payRec = st.payments.find(function (x) { return x.checkout === chkId; });
        if (payRec) {
          payRec.status = "paid";
          payRec.receipt = "ADMIN-APPROVED";
          var pu = st.users.find(function (u) { return u.id === payRec.uid; });
          if (pu) pu.premium_until = new Date(Date.now() + (payRec.plan === "premium" ? 90 : 30) * 86400000).toISOString();
          saveStore(st);
        }
        return jsonRes({ ok: true });
      }
      if (p === "/api/admin/connections") {
        return jsonRes({ members: st.users, matches: [], confessions: st.confessions, certificates: st.certificates });
      }
      if (p === "/api/admin/certificates" && method === "POST") {
        var seq = String(st.certificates.length + 1).padStart(3, "0");
        var cert = {
          id: Date.now(), code: "LBI-CERT-" + new Date().getFullYear() + "-" + seq,
          memberOne: body.memberOne, memberTwo: body.memberTwo,
          memberOneId: body.memberOneId ? Number(body.memberOneId) : null,
          memberTwoId: body.memberTwoId ? Number(body.memberTwoId) : null,
          title: body.title || "Official Certificate of Connection",
          note: body.note || "Awarded in recognition of a genuine connection on LoveBridge International.",
          issuedDate: body.issuedDate || new Date().toISOString().slice(0, 10)
        };
        st.certificates.unshift(cert);
        saveStore(st);
        return jsonRes(cert, 201);
      }
      if (p.indexOf("/api/admin/certificates/") === 0 && method === "DELETE") {
        var cid = Number(p.split("/").pop());
        st.certificates = st.certificates.filter(function (c) { return c.id !== cid; });
        saveStore(st);
        return jsonRes({ ok: true });
      }
      return jsonRes([]);
    }

    if (!me) return jsonRes({ error: "Please log in" }, 401);

    if (p === "/api/me" && method === "GET") return jsonRes(safeUser(me));
    if (p === "/api/me" && method === "PUT") { Object.assign(me, body); saveStore(st); return jsonRes(safeUser(me)); }
    if (p === "/api/dashboard") {
      return jsonRes({
        user: safeUser(me),
        likes: st.likes.filter(function (l) { return l.to === me.id; }).length,
        matches: 0,
        msgs: st.messages.filter(function (m) { return m.fromu === me.id || m.tou === me.id; }).length,
        strength: 50,
        todo: ["photo", "bio"],
        payments: st.payments.filter(function (x) { return x.uid === me.id; }),
        warnings: [],
        certificates: st.certificates.filter(function (c) { return c.memberOneId === me.id || c.memberTwoId === me.id; }),
        boost: false
      });
    }
    if (p === "/api/live-members") {
      var g = qs.get("gender") || "", c = qs.get("country") || "", o = qs.get("online") === "1";
      var members = st.users.map(function (u) { return Object.assign({}, safeUser(u), { isMe: u.id === me.id, score: 86 }); })
        .filter(function (u) { return (!g || u.gender === g) && (!c || u.country === c) && (!o || u.online); });
      return jsonRes({ onlineCount: st.users.filter(function (u) { return u.online; }).length, totalJoined: st.users.length, members: members });
    }
    if (p === "/api/browse") {
      return jsonRes(st.users.filter(function (u) { return u.id !== me.id; }).map(function (u) { return Object.assign({}, safeUser(u), { score: 85 }); }));
    }
    if (p === "/api/sugarmummies") {
      var sc = qs.get("country") || "", so = qs.get("online") === "1";
      return jsonRes(st.users.filter(function (u) { return u.isSugarMummy && (!sc || u.country === sc) && (!so || u.online); }).map(safeUser));
    }
    if (p === "/api/confessions" && method === "GET") return jsonRes(st.confessions);
    if (p === "/api/confessions" && method === "POST") {
      var entry = { id: Date.now(), userId: me.id, authorName: me.name, partnerName: body.partnerName || "", title: body.title, story: body.story, metDate: body.metDate || "", proofNote: body.proofNote || "", createdAt: new Date().toISOString() };
      st.confessions.unshift(entry);
      saveStore(st);
      return jsonRes(entry, 201);
    }
    if (p === "/api/certificates") {
      return jsonRes(st.certificates.filter(function (c) { return c.memberOneId === me.id || c.memberTwoId === me.id; }));
    }
    if (p.indexOf("/api/like/") === 0 && method === "POST") {
      var tid = Number(p.split("/").pop());
      st.likes.push({ from: me.id, to: tid, ts: new Date().toISOString() });
      saveStore(st);
      return jsonRes({ ok: true, match: false });
    }
    if (p === "/api/inbox") return jsonRes([]);
    if (p.indexOf("/api/unlock-whatsapp/") === 0) {
      var uidTarget = Number(p.split("/").pop());
      var isPremU = Boolean(me.premium_until && Date.parse(me.premium_until) > Date.now());
      if (!isPremU) return jsonRes({ error: "Upgrade to Plus or Premium to unlock WhatsApp numbers." }, 402);
      var likedU = st.likes.some(function (l) { return l.from === me.id && l.to === uidTarget; });
      if (!likedU) return jsonRes({ error: "Like this profile first to unlock their WhatsApp number." }, 400);
      var tgt = st.users.find(function (u) { return u.id === uidTarget; });
      var tWa = tgt ? (tgt.whatsappPhone || normalizeWaPhone(tgt.phone || "")) : "";
      if (!tWa) return jsonRes({ error: "This member has not added a WhatsApp number yet." }, 404);
      return jsonRes({ name: tgt.name, phone: tgt.phone || ("+" + tWa), whatsappPhone: tWa, waUrl: "https://wa.me/" + tWa });
    }
    if (p.indexOf("/api/messages/") === 0) {
      var oid = Number(p.split("/").pop());
      var dayAgo = Date.now() - 86400000;
      var sentToday = st.messages.filter(function (m) { return m.fromu === me.id && Date.parse(m.ts) >= dayAgo; }).length;
      var isPrem = Boolean(me.premium_until && Date.parse(me.premium_until) > Date.now());
      if (method === "POST") {
        if (!isPrem && sentToday >= 3) {
          return jsonRes({ error: "You have reached your 3 free messages. Upgrade to Plus or Premium to continue messaging." }, 402);
        }
        st.messages.push({ id: Date.now(), fromu: me.id, tou: oid, body: body.body, ts: new Date().toISOString() });
        saveStore(st);
        var nextCount = sentToday + 1;
        return jsonRes({ ok: true, premium: isPrem, remaining: isPrem ? null : Math.max(0, 3 - nextCount), limitReached: !isPrem && nextCount >= 3 });
      }
      var msgList = st.messages.filter(function (m) { return (m.fromu === me.id && m.tou === oid) || (m.fromu === oid && m.tou === me.id); });
      var likedM = st.likes.some(function (l) { return l.from === me.id && l.to === oid; });
      var tgtM = st.users.find(function (u) { return u.id === oid; });
      var tWaM = tgtM ? (tgtM.whatsappPhone || normalizeWaPhone(tgtM.phone || "")) : "";
      return jsonRes({
        messages: msgList,
        premium: isPrem,
        remaining: isPrem ? null : Math.max(0, 3 - sentToday),
        liked: likedM,
        unlockedWhatsapp: (isPrem && likedM && tWaM) ? { phone: tgtM.phone || ("+" + tWaM), whatsappPhone: tWaM, waUrl: "https://wa.me/" + tWaM } : null
      });
    }
    if (p === "/api/pay/mpesa" && method === "POST") {
      var chk = "CHK_" + Date.now();
      st.payments.push({ checkout: chk, uid: me.id, plan: body.plan, phone: body.phone, amount: body.plan === "plus" ? 999 : 2499, status: "pending", ts: new Date().toISOString() });
      saveStore(st);
      return jsonRes({ checkout: chk, message: "Till payment prompt recorded. Complete on your phone or contact WhatsApp support." });
    }
    if (p.indexOf("/api/pay/status/") === 0) return jsonRes({ status: "pending", user: me });
    return jsonRes({ ok: true });
  }

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.indexOf("/api/") === 0) {
      var base = (window.CFG && CFG.apiBase) ? CFG.apiBase.replace(/\/+$/, "") : "";
      if (base) {
        return origFetch.call(window, base + url, init);
      }
      return origFetch.call(window, input, init).then(function (res) {
        var ct = res.headers.get("content-type") || "";
        if (ct.indexOf("application/json") !== -1) return res;
        return handleStatic(url, init);
      }).catch(function () {
        return handleStatic(url, init);
      });
    }
    return origFetch.call(window, input, init);
  };
})();
