/* Landing page interactions, 2-photo upload, WhatsApp/Email signup & live dashboard redirect */
(function () {
  var T = null;
  try {
    T = localStorage.getItem("mm_token");
  } catch (x) {}

  if (T) {
    location.replace("app.html#browse");
    return;
  }

  function $(id) {
    return document.getElementById(id);
  }

  function api(path, opt) {
    opt = opt || {};
    opt.headers = Object.assign(
      { "Content-Type": "application/json" },
      T ? { Authorization: "Bearer " + T } : {},
      opt.headers || {}
    );
    if (opt.body && typeof opt.body !== "string") {
      opt.body = JSON.stringify(opt.body);
    }
    return fetch("/api" + path, opt).then(function (r) {
      return r.text().then(function (txt) {
        var d = {};
        try {
          d = JSON.parse(txt);
        } catch (_) {
          d = { error: txt || "Server returned an unexpected response." };
        }
        if (!r.ok) {
          throw Object.assign(new Error(d.error || "Error"), { status: r.status });
        }
        return d;
      });
    });
  }

  // Keep "Looking for" synced with "I am a"
  if ($("g") && $("sk")) {
    $("g").onchange = function () {
      $("sk").value = this.value === "Man" ? "Woman" : "Man";
    };
  }

  // Toggle between Email signup and WhatsApp number signup
  var signupMode = "email";
  var modeWrap = $("regMode");
  if (modeWrap) {
    var modeBtns = modeWrap.querySelectorAll("button");
    modeBtns.forEach(function (btn) {
      btn.onclick = function () {
        signupMode = btn.dataset.mode || "email";
        modeBtns.forEach(function (b) {
          b.classList.toggle("on", b === btn);
        });
        if ($("emailWrap") && $("e")) {
          var isWa = signupMode === "whatsapp";
          $("emailWrap").style.display = isWa ? "none" : "";
          $("e").required = !isWa;
        }
      };
    });
  }

  // Compress & preview 2 uploaded signup photos
  var photos = [null, null];
  function shrinkImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 800 / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function bindPhoto(inputId, slotId, textId, index) {
    var inp = $(inputId);
    if (!inp) return;
    inp.onchange = function () {
      var file = this.files && this.files[0];
      if (!file) return;
      shrinkImage(file, function (dataUrl) {
        photos[index] = dataUrl;
        var slot = $(slotId);
        if (slot) {
          slot.style.backgroundImage = "url(" + dataUrl + ")";
          slot.classList.add("has");
        }
        if ($(textId)) $(textId).textContent = "✓ Photo " + (index + 1) + " ready";
      });
    };
  }

  bindPhoto("photo1", "ps1", "pt1", 0);
  bindPhoto("photo2", "ps2", "pt2", 1);

  // Sign-up form submission with live processing state
  if ($("f")) {
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      var msg = $("m");
      var btn = $("sb");
      msg.className = "msg";
      msg.textContent = "";

      if (!photos[0] || !photos[1]) {
        msg.className = "msg err";
        msg.textContent = "Please upload 2 profile pictures before continuing.";
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.textContent = "Creating account & uploading photos…";
      }
      msg.textContent = "Processing your profile…";

      api("/register", {
        method: "POST",
        body: {
          signupMode: signupMode,
          name: $("n").value,
          gender: $("g").value,
          seeking: $("sk").value,
          age: +$("a").value,
          country: "Kenya",
          city: "",
          email: $("e").value,
          phone: $("phn") ? $("phn").value.trim() : "",
          password: $("p").value,
          photos: photos,
          agree: $("ag").checked,
          ref: new URLSearchParams(location.search).get("ref")
        }
      })
        .then(function (d) {
          if (d.user && d.user.email_ok) {
            try {
              localStorage.setItem("mm_token", d.token);
            } catch (x) {}
            msg.textContent = "Welcome, " + d.user.name + "! Taking you to live singles…";
            location.href = "app.html#browse";
          } else {
            try {
              sessionStorage.setItem("mm_pending", d.token);
            } catch (x) {}
            location.href = "confirm.html?email=" + encodeURIComponent($("e").value);
          }
        })
        .catch(function (err) {
          if (btn) {
            btn.disabled = false;
            btn.textContent = "Start dating";
          }
          msg.className = "msg err";
          msg.textContent = err.message;
        });
    };
  }

  window.login = function () {
    location.href = "login.html";
  };
})();
