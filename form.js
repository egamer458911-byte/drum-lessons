// Web3Forms access key. It is safe to publish: it only lets this form send
// to the inbox it was registered with, and does not reveal that address.
const ACCESS_KEY = "6f3347bf-7489-41f4-ac2f-a30a706a358a";

const form = document.getElementById("lesson-form");
const statusLine = document.getElementById("status");
const button = form.querySelector("button");

function say(text, bad = false) {
  statusLine.textContent = text;
  statusLine.className = bad ? "bad" : "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const required = [...form.querySelectorAll("[required]")];
  required.forEach((el) => { el.value = el.value.trim(); });
  const invalid = required.filter((el) => !el.checkValidity());
  required.forEach((el) => el.setAttribute("aria-invalid", invalid.includes(el)));
  if (invalid.length) {
    say(invalid[0].id === "email" && invalid[0].value
      ? "That email address doesn't look right. Please check it."
      : "Please fill in your name, email and message.", true);
    invalid[0].focus();
    return;
  }
  if (!ACCESS_KEY) {
    say("This form isn't connected yet, so your message was not sent.", true);
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  data.access_key = ACCESS_KEY;
  data.subject = `Drum lesson request from ${data.name}`;
  button.disabled = true;
  say("Sending…");
  try {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message);
    form.reset();
    say("Message sent. Brayden will get back to you by email.");
  } catch {
    say("Your message didn't send. Please try again in a few minutes.", true);
  } finally {
    button.disabled = false;
  }
});
