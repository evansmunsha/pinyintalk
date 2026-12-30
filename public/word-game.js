// The game "Match the word". It works without internet: this file, the page and the starter words are kept on the phone by sw.js.
// The words of the person are kept in this browser (at most 300) and are new again each time the game opens with internet.
// The score and the days in a row stay on this phone. Nothing is sent to the server.
(function () {
  "use strict";
  var WORDS_KEY = "pinyin-talk-game-words";
  var STATS_KEY = "pinyin-talk-game-stats";
  var ROUND = 10;
  var root = document.documentElement;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (error) { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* A private window remembers nothing. The game still works. */ }
  }

  // The same light or dark choice as the app.
  var theme = null;
  try { theme = localStorage.getItem("pinyin-talk-theme"); } catch (error) { /* then the phone decides */ }
  root.dataset.theme = theme === "dark" || theme === "light" ? theme : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  // ---------- Small helpers ----------

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function pair(py, en) {
    var box = make("span");
    box.append(make("span", "py", py), make("span", "en", en));
    return box;
  }
  function icon(good) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    [["width", 24], ["height", 24], ["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", 2.5], ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["role", "img"], ["aria-label", good ? "Right" : "Wrong"]].forEach(function (item) { svg.setAttribute(item[0], item[1]); });
    line.setAttribute("d", good ? "M20 6 9 17l-5-5" : "M18 6 6 18M6 6l12 12");
    svg.append(line);
    return svg;
  }
  function mix(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var old = copy[i];
      copy[i] = copy[j];
      copy[j] = old;
    }
    return copy;
  }

  // Colours each syllable by its tone, like everywhere in the app.
  var MARKS = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
  var SYLLABLE = /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|[nr](?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]))?/gi;
  function colour(text) {
    var box = make("p", "word");
    box.lang = "zh-Latn";
    var last = 0;
    text.replace(SYLLABLE, function (syllable, place) {
      if (place > last) box.append(text.slice(last, place));
      var tone = 0;
      syllable.normalize("NFD").split("").forEach(function (letter) { if (MARKS[letter]) tone = MARKS[letter]; });
      box.append(make("span", "t" + tone, syllable));
      last = place + syllable.length;
      return syllable;
    });
    if (last < text.length) box.append(text.slice(last));
    return box;
  }

  // ---------- The words ----------

  var starter = (window.STARTER_WORDS || []).map(function (item) { return { py: item[0], en: item[1] }; });
  function clean(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (word) {
      var fine = word && typeof word.py === "string" && typeof word.en === "string" && word.py && word.en && !seen[word.py.toLowerCase()];
      if (fine) seen[word.py.toLowerCase()] = true;
      return fine;
    }).slice(0, 300);
  }
  var mine = clean(read(WORDS_KEY));

  // Up to seven words of the person, and the starter words for the rest.
  function newRound() {
    var own = mix(mine).slice(0, 7);
    var used = own.map(function (word) { return word.py.toLowerCase(); });
    var rest = mix(starter.filter(function (word) { return used.indexOf(word.py.toLowerCase()) < 0; }));
    return mix(own.concat(rest.slice(0, ROUND - own.length)));
  }

  // ---------- The game ----------

  var place = document.getElementById("game");
  var queue = [];
  var asked = 0;
  var right = 0;
  var done = 0;
  var missed = {};

  function start() {
    queue = newRound();
    asked = queue.length;
    right = 0;
    done = 0;
    missed = {};
    show(false);
  }

  function choicesFor(word) {
    var used = [word.en.toLowerCase()];
    var others = [];
    mix(mine.concat(starter)).forEach(function (item) {
      var key = item.en.toLowerCase();
      if (others.length < 2 && used.indexOf(key) < 0 && item.py.toLowerCase() !== word.py.toLowerCase()) { used.push(key); others.push(item.en); }
    });
    return mix([word.en].concat(others));
  }

  function show(focus) {
    var word = queue[0];
    if (!word) return finish();
    place.replaceChildren();
    var top = make("div", "row");
    top.append(pair("Dì " + (done + 1) + " gè", (done + 1) + " of " + asked));
    if (missed[word.py]) top.append(pair("Zài shì yí cì", "One more time"));
    var list = make("div", "choices");
    choicesFor(word).forEach(function (meaning) {
      var button = make("button", "choice");
      button.type = "button";
      button.dataset.meaning = meaning;
      button.append(make("span", "", meaning));
      button.addEventListener("click", function () { answer(word, button, list); });
      list.append(button);
    });
    place.append(top, colour(word.py), list);
    if (focus) list.firstChild.focus();
  }

  function answer(word, chosen, list) {
    var good = chosen.dataset.meaning === word.en;
    Array.prototype.forEach.call(list.children, function (button) {
      button.disabled = true;
      if (button.dataset.meaning === word.en) { button.dataset.mark = "good"; button.append(icon(true)); }
    });
    queue.shift();
    if (good) {
      done += 1;
      if (!missed[word.py]) right += 1;
      setTimeout(function () { show(true); }, 700);
      return;
    }
    // A wrong word comes back later in the round.
    chosen.dataset.mark = "bad";
    chosen.append(icon(false));
    missed[word.py] = true;
    queue.push(word);
    var meaning = make("div", "offline");
    meaning.append(pair(word.py, "means: " + word.en));
    var next = make("button", "main");
    next.type = "button";
    next.append(pair("Xià yí gè", "Next"));
    next.addEventListener("click", function () { show(true); });
    place.append(meaning, next);
    next.focus();
  }

  // One finished round counts for today. A day without a round starts again at one.
  function dayName(back) {
    var date = new Date();
    date.setDate(date.getDate() - back);
    return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
  }
  function countDay() {
    var stats = read(STATS_KEY) || {};
    var days = typeof stats.days === "number" ? stats.days : 0;
    if (stats.last !== dayName(0)) days = stats.last === dayName(1) ? days + 1 : 1;
    write(STATS_KEY, { last: dayName(0), days: days });
    return days;
  }

  function finish() {
    var days = countDay();
    place.replaceChildren();
    var numbers = make("div", "numbers");
    [[right + " / " + asked, "Dì yī cì jiù duì", "Right the first time"], [String(days), "Liánxù jǐ tiān", days === 1 ? "Day in a row" : "Days in a row"]].forEach(function (item) {
      var box = make("div");
      box.append(make("strong", "", item[0]), pair(item[1], item[2]));
      numbers.append(box);
    });
    var again = make("button", "main");
    again.type = "button";
    again.append(pair("Zài wán yí cì", "Play again"));
    again.addEventListener("click", start);
    place.append(pair(right === asked ? "Tài hǎo le!" : "Zuò de hǎo!", right === asked ? "Perfect!" : "Well done!"), numbers, again);
    again.focus();
  }

  // ---------- With and without internet ----------

  function line() {
    document.getElementById("offline").hidden = navigator.onLine;
  }
  addEventListener("online", line);
  addEventListener("offline", line);
  line();

  start();
  // The newest words of the person, for the next round. A visitor who is not signed in gets none, and plays with the starter words.
  if (navigator.onLine) {
    fetch("/api/word-game").then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
      if (!data) return;
      var before = mine.length;
      mine = clean(data.words);
      write(WORDS_KEY, mine);
      // The first time, the round starts again with the own words, but only when nothing was answered yet.
      if (!before && mine.length && done === 0 && Object.keys(missed).length === 0) start();
    }).catch(function () { /* no internet after all */ });
  }
})();
