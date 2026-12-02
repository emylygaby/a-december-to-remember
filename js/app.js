(() => {
  "use strict";

  // Every enhancement is independent; the pages and native checkboxes work without JS.
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cover = document.getElementById("livro");
  document.getElementById("open-diary").addEventListener("click", () => {
    if (!motionPreference.matches) {
      cover.classList.add("is-opening");
      window.setTimeout(() => cover.classList.remove("is-opening"), 500);
    }
    // Native fragment navigation remains responsible for scrolling and browser history.
  });

  const menu = document.querySelector(".mobile-menu");
  const menuSummary = menu.querySelector("summary");
  const desktopLayout = window.matchMedia("(min-width: 900px)");
  desktopLayout.addEventListener("change", event => {
    if (event.matches) {
      const focusWasInside = menu.contains(document.activeElement);
      menu.open = false;
      if (focusWasInside) document.querySelector(".wordmark").focus({ preventScroll: true });
    }
  });
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    menu.open = false;
  }));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menuSummary.focus();
    }
  });
  document.addEventListener("pointerdown", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  const letterButton = document.getElementById("letter-toggle");
  const letter = document.getElementById("letter-content");
  letter.hidden = true;
  letterButton.hidden = false;
  letterButton.setAttribute("aria-expanded", "false");
  letterButton.addEventListener("click", () => {
    const opening = letter.hidden;
    letter.hidden = !opening;
    letterButton.setAttribute("aria-expanded", String(opening));
    letterButton.textContent = opening ? "Fechar a carta" : "Abrir a carta";
  });

  const countdownMessage = document.getElementById("countdown-message");
  const countdownNumber = document.getElementById("countdown-number");
  function updateCountdown() {
    if (!globalThis.DecemberCalendar) return;
    const state = DecemberCalendar.getState();
    if (countdownMessage.textContent !== state.message) countdownMessage.textContent = state.message;
    countdownNumber.textContent = state.phase === "before" ? String(state.days) : "♡";
    countdownNumber.classList.toggle("is-symbol", state.phase !== "before");
  }
  updateCountdown();
  // Recheck calendar rollover without a visible clock, including after suspension.
  window.setInterval(updateCountdown, 30000);
  window.addEventListener("focus", updateCountdown);
  window.addEventListener("pageshow", updateCountdown);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") updateCountdown();
  });

  const resetDialog = document.getElementById("reset-dialog");
  const resetDescription = document.getElementById("reset-description");
  let pendingReset = null;
  resetDialog.addEventListener("close", () => {
    if (resetDialog.returnValue === "confirm" && pendingReset) pendingReset();
    pendingReset = null;
  });
  function confirmReset(name, onConfirm) {
    const question = name === "packing"
      ? "Quer limpar as marcações da mala?"
      : "Quer limpar as marcações dos nossos pequenos momentos?";
    if (typeof resetDialog.showModal === "function") {
      pendingReset = onConfirm;
      resetDescription.textContent = question;
      resetDialog.returnValue = "cancel";
      resetDialog.showModal();
    } else if (window.confirm(question)) {
      onConfirm();
    }
  }

  document.querySelectorAll("[data-checklist]").forEach(list => {
    const inputs = [...list.querySelectorAll('input[type="checkbox"]')];
    const allowedIds = new Set(inputs.map(input => input.value));
    const key = list.dataset.storageKey;
    const note = list.querySelector("[data-storage-note]");
    const status = list.querySelector("[data-list-status]");
    const reset = list.querySelector("[data-reset]");
    let checkedIds = new Set();
    let persistent = true;

    function updateNote() {
      note.textContent = persistent
        ? "As marcações ficam só neste navegador."
        : "As marcações ficam nesta página até recarregar.";
    }
    function restore() {
      try {
        const raw = window.localStorage.getItem(key);
        const parsed = raw === null ? [] : JSON.parse(raw);
        // Only known string IDs are accepted; never inject saved HTML.
        checkedIds = new Set(Array.isArray(parsed)
          ? parsed.filter(id => typeof id === "string" && allowedIds.has(id)) : []);
      } catch {
        // Malformed JSON is ignored. A denied storage getter is caught as well.
        checkedIds = new Set();
      }
      inputs.forEach(input => { input.checked = checkedIds.has(input.value); });
    }
    function persist() {
      try {
        window.localStorage.setItem(key, JSON.stringify([...checkedIds]));
        persistent = true;
      } catch {
        // The Set and native inputs keep working when storage is denied or full.
        persistent = false;
      }
      updateNote();
    }
    restore();
    // Verify write availability without creating unrelated keys or storing extra data.
    persist();
    note.hidden = false;
    reset.hidden = false;
    inputs.forEach(input => input.addEventListener("change", () => {
      if (input.checked) checkedIds.add(input.value);
      else checkedIds.delete(input.value);
      persist();
    }));
    reset.addEventListener("click", () => confirmReset(list.dataset.checklist, () => {
      checkedIds.clear();
      inputs.forEach(input => { input.checked = false; });
      persist();
      status.textContent = "As marcações desta lista foram limpas.";
    }));
    window.addEventListener("storage", event => {
      if (persistent && (event.key === key || event.key === null)) restore();
    });
  });

  if (typeof URL.createObjectURL === "function" && typeof URL.revokeObjectURL === "function") {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const maxSize = 10 * 1024 * 1024;
    const activeUrls = new Set();
    function release(url) {
      if (url) {
        URL.revokeObjectURL(url);
        activeUrls.delete(url);
      }
    }
    document.querySelectorAll("[data-memory]").forEach(memory => {
      const input = memory.querySelector('input[type="file"]');
      const image = memory.querySelector("[data-preview]");
      const placeholder = memory.querySelector("[data-placeholder]");
      const remove = memory.querySelector(".remove-photo");
      const pickerText = memory.querySelector("[data-picker-text]");
      const status = memory.querySelector(".photo-status");
      let currentUrl = null;
      let revision = 0;
      memory.querySelector(".memory-controls").hidden = false;

      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        input.value = "";
        if (!file) return;
        const thisRevision = ++revision;
        if (!allowedTypes.has(file.type)) {
          status.textContent = "Escolha uma imagem JPEG, PNG ou WebP.";
          return;
        }
        if (file.size > maxSize || file.size === 0) {
          status.textContent = "Escolha uma foto de até 10 MB, com conteúdo válido.";
          return;
        }
        let candidateUrl;
        try {
          candidateUrl = URL.createObjectURL(file);
          activeUrls.add(candidateUrl);
          const probe = new Image();
          await new Promise((resolve, reject) => {
            probe.onload = resolve;
            probe.onerror = reject;
            probe.src = candidateUrl;
          });
          if (revision !== thisRevision) {
            release(candidateUrl);
            return;
          }
          const previousUrl = currentUrl;
          currentUrl = candidateUrl;
          image.src = currentUrl;
          image.hidden = false;
          placeholder.hidden = true;
          remove.hidden = false;
          pickerText.textContent = "Trocar foto";
          status.textContent = "Foto escolhida para esta sessão.";
          release(previousUrl);
        } catch {
          release(candidateUrl);
          if (revision === thisRevision) status.textContent = "Não foi possível abrir esta imagem. Que tal outra foto?";
        }
      });
      remove.addEventListener("click", () => {
        revision += 1;
        image.hidden = true;
        image.removeAttribute("src");
        placeholder.hidden = false;
        remove.hidden = true;
        pickerText.textContent = "Escolher foto";
        release(currentUrl);
        currentUrl = null;
        status.textContent = "Foto removida desta página.";
        input.focus();
      });
    });
    window.addEventListener("pagehide", event => {
      // Preserve an intact page in the browser's back/forward cache.
      if (!event.persisted) [...activeUrls].forEach(release);
    });
  }

  if ("IntersectionObserver" in window) {
    const links = [...document.querySelectorAll(".desktop-nav a")];
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      const current = links.find(link => visible.has(link.hash.slice(1)));
      links.forEach(link => {
        if (link === current) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-80px 0px -45% 0px", threshold: 0 });
    links.forEach(link => observer.observe(document.getElementById(link.hash.slice(1))));
  }
})();
