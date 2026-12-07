(function () {
  const form = document.getElementById("login-form");
  const errBox = document.getElementById("err-box");
  const btn = document.getElementById("submit-btn");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errBox.style.display = "none";
    btn.disabled = true;

    fetch("/api/login", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: document.getElementById("username").value,
        password: document.getElementById("password").value,
      }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok && data && data.ok, data: data, status: res.status };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          errBox.textContent =
            (result.data && result.data.error) ||
            (result.status === 429 ? "יותר מדי ניסיונות — נסו שוב בעוד כמה דקות" : "שם משתמש או סיסמה שגויים");
          errBox.style.display = "block";
          btn.disabled = false;
          return;
        }
        window.location.href = "/";
      })
      .catch(function () {
        errBox.textContent = "שגיאת רשת — נסו שוב";
        errBox.style.display = "block";
        btn.disabled = false;
      });
  });
})();
