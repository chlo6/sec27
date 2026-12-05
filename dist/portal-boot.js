window.addEventListener("error", (event) => {
  console.error(`CivicShift boot error at ${event.filename}:${event.lineno}:${event.colno} - ${event.message}`);
  window.setTimeout(() => {
    const app = document.querySelector("#app");
    if (app && !app.querySelector(".app-shell") && !app.querySelector(".sign-in-card")) {
      app.innerHTML = `
        <main class="workspace" style="max-width:760px;margin:80px auto">
          <section class="card">
            
            <h1>CivicShift couldn’t load.</h1>
            <p>Your saved data is still in this browser.</p>
            <button class="button button-primary" type="button" onclick="location.reload()">Reload</button>
          </section>
        </main>`;
    }
  }, 150);
});
