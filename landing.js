/* Landing page interactions & backend API integration */
(function () {
  var T = null;
  try {
    T = localStorage.getItem("mm_token");
  } catch (x) {}

  if (T) {
    location.replace("app.html#pricing");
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

  // Sign-up form submission
  if ($("f")) {
    $("f").onsubmit = function (ev) {
      ev.preventDefault();
      $("m").textContent = "";
      api("/register", {
        method: "POST",
        body: {
          name: $("n").value,
          gender: $("g").value,
          seeking: $("sk").value,
          age: +$("a").value,
          country: "Kenya",
          city: "",
          email: $("e").value,
          phone: $("phn") ? $("phn").value.trim() : "",
          password: $("p").value,
          agree: $("ag").checked,
          ref: new URLSearchParams(location.search).get("ref")
        }
      })
        .then(function (d) {
          try {
            sessionStorage.setItem("mm_pending", d.token);
          } catch (x) {}
          location.href = "confirm.html?email=" + encodeURIComponent($("e").value);
        })
        .catch(function (err) {
          $("m").textContent = err.message;
        });
    };
  }

  window.login = function () {
    location.href = "login.html";
  };
})();
