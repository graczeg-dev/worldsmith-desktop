const el = (s) => document.querySelector(s);
function render(s) {
  el("#title").textContent = s.admin
    ? "Admin · Unlimited Pro"
    : s.complimentary
      ? "Complimentary Pro"
      : s.days
        ? s.days + " days of Pro left"
        : s.expired
          ? "Your trial has ended"
          : s.signed
            ? "Reconnect to verify access"
            : "Welcome to Lumnos";
  el("#intro").textContent =
    (s.signed
      ? "This Mac · " + s.device + ". "
      : "Sign in, then approve this Mac in your browser. ") +
    "Lite stays free. Your existing games stay on this Mac.";
  el("#browser").textContent = s.signed
    ? "Manage account ↗"
    : "Sign in with your browser ↗";
  el("details").hidden = s.signed;
  el("#skip").hidden = !s.lite || s.signed;
  el("#refresh").hidden = el("#logout").hidden = !s.signed;
  el("#message").textContent = s.info;
  el("#updates").textContent = s.update;
  el("#install").hidden = !s.downloaded;
  el("#check").hidden = s.downloaded;
}
for (const b of document.querySelectorAll("button:not(#exchange)"))
  b.onclick = async () => render(await account.run(b.id));
el("#skip").onclick = () => window.close();
el("form").onsubmit = async (e) => {
  e.preventDefault();
  const f = el("input");
  const value = f.value.trim();
  f.value = "";
  render(await account.run("exchange", value));
};
account.listen(render);
account.run("state").then(render);
