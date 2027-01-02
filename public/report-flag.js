// The small flag "Report a mistake" for the two plain pages: word-game.html and offline.html. In the app it is
// components/ReportMistake.tsx and components/ReportPopup.tsx. The look and the words are the same. It sends to /api/mistake-report.
// After a change here, also change CACHE_NAME in sw.js.
(function () {
  "use strict";
  // The same choices as in lib/report-words.ts.
  var CHOICES = [
    ["Pīnyīn bú duì", "The pinyin is wrong", "The pinyin is wrong."],
    ["Yīngwén yìsi bú duì", "The English meaning is wrong", "The English meaning is wrong."],
    ["Shēngyīn bú duì", "The sound is wrong", "The sound is wrong."],
    ["Bié de wèntí", "Something else", "Something else:"]
  ];
  var OTHER = 3;

  var style = document.createElement("style");
  style.textContent =
    ".flag { position: relative; display: inline-flex; width: 20px; height: 20px; flex: none; align-items: center; justify-content: center; margin-left: 6px; border: 1px solid var(--line); border-radius: 5.6px; color: var(--muted); opacity: 0.85; vertical-align: middle; cursor: pointer; }" +
    ".flag::after { content: ''; position: absolute; inset: -12px; }" +
    ":is(a, button) .flag::after { inset: -4px; }" +
    ".flag:hover { color: var(--text); opacity: 1; }" +
    ".flag-popup { width: min(440px, calc(100vw - 24px)); max-height: calc(100vh - 32px); box-sizing: border-box; padding: 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--card); color: var(--text); }" +
    ".flag-popup::backdrop { background: rgb(0 0 0 / 55%); }" +
    ".flag-popup form { display: flex; flex-direction: column; gap: 12px; }" +
    ".flag-popup fieldset { margin: 0; padding: 0; border: 0; }" +
    ".flag-popup label { display: flex; min-height: 44px; align-items: center; gap: 10px; }" +
    ".flag-popup .flag-note { flex-direction: column; align-items: stretch; gap: 6px; }" +
    ".flag-popup input { width: 20px; height: 20px; flex: none; margin: 0; }" +
    ".flag-popup textarea { width: 100%; box-sizing: border-box; padding: 9px 12px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: inherit; font: inherit; font-size: 16px; }" +
    ".flag-popup .flag-words { padding: 10px 12px; border-radius: 8px; background: var(--raised); overflow-wrap: anywhere; }" +
    ".flag-popup .flag-py { display: block; font-size: 15px; font-weight: 600; line-height: 1.4; }" +
    ".flag-popup .flag-en { display: block; font-size: 12px; line-height: 1.45; opacity: 0.8; }" +
    ".flag-popup .flag-buttons { display: flex; gap: 8px; }" +
    ".flag-popup button { min-width: 0; min-height: 44px; flex: 1; padding: 6px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--raised); color: inherit; font: inherit; text-align: center; cursor: pointer; }";
  document.head.append(style);

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function pair(py, en) {
    var box = make("span");
    box.append(make("span", "flag-py", py), make("span", "flag-en", en));
    return box;
  }
  function picture() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    [["width", 12], ["height", 12], ["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", 2], ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["aria-hidden", "true"]].forEach(function (item) { svg.setAttribute(item[0], item[1]); });
    line.setAttribute("d", "M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528");
    svg.append(line);
    return svg;
  }

  // ---------- The popup. Nothing in it has a flag. ----------

  function openPopup(words) {
    var popup = make("dialog", "flag-popup");
    var form = make("form");
    var lines = words.split("\n");
    var quote = make("div", "flag-words");
    quote.append(pair(lines[0], lines.slice(1).join("\n")));
    var title = pair("Bàogào cuòwù", "Report a mistake");
    title.id = "flag-title";
    popup.setAttribute("aria-labelledby", "flag-title");

    var chosen = -1;
    var list = make("fieldset");
    var legend = make("legend");
    legend.append(pair("Nǎlǐ bú duì?", "What is wrong?"));
    list.append(legend);
    CHOICES.forEach(function (choice, index) {
      var row = make("label");
      var radio = make("input");
      radio.type = "radio";
      radio.name = "flag-choice";
      radio.required = true;
      radio.addEventListener("change", function () { chosen = index; note.required = index === OTHER; });
      row.append(radio, pair(choice[0], choice[1]));
      list.append(row);
    });

    var noteRow = make("label", "flag-note");
    var note = make("textarea");
    note.rows = 3;
    note.maxLength = 440;
    noteRow.append(pair("Yīnggāi zěnme xiě?", "What should it say?"), note);

    var message = make("p");
    message.setAttribute("role", "alert");
    message.hidden = true;
    function say(py, en) {
      message.replaceChildren(pair(py, en));
      message.hidden = false;
    }

    var buttons = make("div", "flag-buttons");
    var cancel = make("button");
    cancel.type = "button";
    cancel.append(pair("Qǔxiāo", "Cancel"));
    cancel.addEventListener("click", function () { popup.close(); });
    var send = make("button");
    send.type = "submit";
    send.append(pair("Tíjiāo", "Submit"));
    buttons.append(cancel, send);

    form.append(title, quote, list, noteRow, message, buttons);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (chosen < 0) return;
      if (!navigator.onLine) return say("Xiànzài méiyǒu wǎngluò", "You are offline. Please send it again when the internet is back.");
      send.disabled = true;
      fetch("/api/mistake-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exactText: words, page: location.pathname, note: (CHOICES[chosen][2] + " " + note.value.trim()).trim() })
      }).then(function (response) { return response.json(); }).then(function (result) {
        send.disabled = false;
        if (!result.ok) return say(result.error.py, result.error.en);
        list.remove();
        noteRow.remove();
        send.remove();
        say("Xièxie nǐ de fǎnkuì", "Thank you for helping us improve");
        cancel.replaceChildren(pair("Guānbì", "Close"));
        cancel.focus();
      }).catch(function () {
        send.disabled = false;
        say("Bàogào wèi néng bǎocún", "Your report could not be saved. Please try again.");
      });
    });

    popup.append(form);
    // A tap beside the popup closes it.
    popup.addEventListener("click", function (event) { if (event.target === popup) popup.close(); });
    popup.addEventListener("close", function () { popup.remove(); });
    document.body.append(popup);
    popup.showModal();
  }

  // ---------- The flag ----------

  // Puts the flag at the end of a pinyin line. "words" is what the report holds: the pinyin, and the English on the next line.
  window.addReportFlag = function (element, words) {
    var flag = make("span", "flag");
    flag.setAttribute("role", "button");
    flag.setAttribute("aria-label", "Report a mistake");
    flag.title = "Report a mistake";
    flag.tabIndex = 0;
    flag.append(picture());
    // The tap must never reach the button or link around the flag.
    function open(event) {
      event.preventDefault();
      event.stopPropagation();
      openPopup(words);
    }
    flag.addEventListener("click", open);
    flag.addEventListener("keydown", function (event) { if (event.key === "Enter" || event.key === " ") open(event); });
    element.append(flag);
    // Inside a button or link a screen reader hears one plain button. The line may be put into it a moment later.
    Promise.resolve().then(function () {
      if (!element.closest("a, button")) return;
      flag.setAttribute("aria-hidden", "true");
      flag.removeAttribute("tabindex");
    });
  };

  // The lines that are in the page from the start.
  document.querySelectorAll(".py").forEach(function (line) {
    var english = line.nextElementSibling;
    window.addReportFlag(line, line.textContent.trim() + (english ? "\n" + english.textContent.trim() : ""));
  });
})();
