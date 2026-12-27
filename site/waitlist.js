"use strict";

const waitlistForm = document.getElementById("setspeed-kit-form");
if (waitlistForm?.dataset.waitlistOpen === "true") {
  const fields = waitlistForm.querySelector("fieldset");
  const email = fields.querySelector("input");
  const button = fields.querySelector("button");
  const buttonLabel = button.querySelector("span");
  const errors = waitlistForm.querySelector('[data-element="errors"]');
  const status = document.getElementById("waitlist-status");
  const fallback = document.getElementById("waitlist-fallback");
  let pending = false;
  let accepted = false;
  let timer;

  function announce(state, message) {
    status.dataset.state = state;
    status.textContent = message;
  }

  function finish() {
    clearTimeout(timer);
    pending = false;
    fields.removeAttribute("aria-busy");
    button.removeAttribute("aria-disabled");
    buttonLabel.textContent = "Join the waitlist";
  }

  function reject(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  new MutationObserver(() => {
    if (!pending) return;
    const receipt = waitlistForm.querySelector(".formkit-alert-success");
    if (receipt?.textContent.trim()) {
      accepted = true;
      finish();
      email.value = "";
      fields.disabled = true;
      fields.hidden = true;
      fallback.hidden = true;
      announce("accepted", "Check your inbox for a confirmation email from SetSpeed.");
      status.focus();
    } else if (errors.textContent.trim()) {
      finish();
      announce("error", "We couldn’t confirm your signup. Check your inbox or try again in a moment.");
    }
  }).observe(waitlistForm, { childList: true, subtree: true, characterData: true });

  email.addEventListener("invalid", () => {
    announce("error", "Enter a valid email address to join the waitlist.");
  });
  email.addEventListener("input", () => {
    if (!pending && !accepted && status.dataset.state === "error") announce("ready", "");
  });
  waitlistForm.addEventListener("submit", (event) => {
    if (fields.disabled || pending || accepted) {
      reject(event);
      return;
    }
    if (!navigator.onLine) {
      reject(event);
      announce("error", "You’re offline. Reconnect, then try again.");
      return;
    }

    errors.replaceChildren();
    pending = true;
    fields.setAttribute("aria-busy", "true");
    button.setAttribute("aria-disabled", "true");
    buttonLabel.textContent = "Joining…";
    announce("pending", "Sending your signup request…");
    timer = setTimeout(() => {
      // The request may still have reached Kit. Keep this page from sending it twice.
      buttonLabel.textContent = "Check your inbox";
      fields.removeAttribute("aria-busy");
      announce("error", "We couldn’t confirm your signup. Check your inbox before trying the form on Kit.");
    }, 15000);
  }, true);

  const kitScript = document.createElement("script");
  kitScript.src = "https://f.convertkit.com/ckjs/ck.5.js";
  const loadTimer = setTimeout(() => {
    if (fields.disabled) announce("error", "The signup service couldn’t load. You can open the form on Kit instead.");
  }, 10000);
  kitScript.addEventListener("load", () => {
    clearTimeout(loadTimer);
    // Kit registers first. If its script didn't attach, stop the native POST and offer the hosted form.
    waitlistForm.addEventListener("submit", (event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      finish();
      announce("error", "The signup service couldn’t load. You can open the form on Kit instead.");
    });
    fields.disabled = false;
    fields.hidden = false;
    fallback.textContent = "Use the Kit form";
    waitlistForm.dataset.formReady = "";
    announce("ready", "");
  });
  kitScript.addEventListener("error", () => {
    clearTimeout(loadTimer);
    announce("error", "The signup service couldn’t load. You can open the form on Kit instead.");
  });
  document.head.append(kitScript);
}
