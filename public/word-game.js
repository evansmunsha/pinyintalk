// The game "Match the word". It works without internet: this file, the page and the 500 words are kept on the phone by sw.js.
// The words of the person are kept in this browser (at most 300) and are new again each time the game opens with internet.
// The open levels and the days in a row stay on this phone. Nothing is sent to the server.
(function () {
  "use strict";
  var WORDS_KEY = "pinyin-talk-game-words";
  var STATS_KEY = "pinyin-talk-game-stats";
  var LEVEL_KEY = "pinyin-talk-game-level";
  var ROUND = 10;
  var OWN = 3;
  var CHOICES = 4;
  // So many right the first time open the next level.
  var TO_OPEN = 8;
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
  // The small flag at the end of the pinyin (public/report-flag.js). Without that file the game still works.
  function flag(element, words) {
    if (window.addReportFlag) window.addReportFlag(element, words);
    return element;
  }
  function pair(py, en) {
    var box = make("span");
    box.append(flag(make("span", "py", py), py + "\n" + en), make("span", "en", en));
    return box;
  }
  function drawing(path, size) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    [["width", size], ["height", size], ["viewBox", "0 0 24 24"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", 2.5], ["stroke-linecap", "round"], ["stroke-linejoin", "round"], ["aria-hidden", "true"]].forEach(function (item) { svg.setAttribute(item[0], item[1]); });
    line.setAttribute("d", path);
    svg.append(line);
    return svg;
  }
  function icon(good) {
    var svg = drawing(good ? "M20 6 9 17l-5-5" : "M18 6 6 18M6 6l12 12", 24);
    svg.removeAttribute("aria-hidden");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", good ? "Right" : "Wrong");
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

  // Five levels of about 100 words (public/word-game-words.js).
  var levels = (window.GAME_WORDS || []).map(function (words) { return words.map(function (item) { return { py: item[0], en: item[1] }; }); });
  function clean(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (word) {
      var fine = word && typeof word.py === "string" && typeof word.en === "string" && word.py && word.en && !seen[word.py.toLowerCase()];
      if (fine) seen[word.py.toLowerCase()] = true;
      return fine;
    }).slice(0, 300);
  }
  var mine = clean(read(WORDS_KEY));

  // The levels that are open stay on this phone. Level 1 is always open.
  var saved = read(LEVEL_KEY) || {};
  function levelNumber(value, most) {
    return typeof value === "number" && value >= 1 ? Math.min(Math.floor(value), most) : 1;
  }
  var open = levelNumber(saved.open, levels.length);
  var level = levelNumber(saved.level, open);
  function keepLevel() {
    write(LEVEL_KEY, { open: open, level: level });
  }

  // "to answer" and "answer" are the same meaning here, and "no, not" holds two meanings.
  function meaningsOf(text) {
    return text.toLowerCase().replace(/\([^)]*\)/g, "").split(/[,;/]/).map(function (part) { return part.trim().replace(/^(to|a|an|the) /, "").replace(/[.!?]+$/, ""); }).filter(Boolean);
  }
  function sameWord(one, two) {
    if (one.py.toLowerCase() === two.py.toLowerCase()) return true;
    var others = meaningsOf(two.en);
    return meaningsOf(one.en).some(function (part) { return others.indexOf(part) >= 0; });
  }

  // Three of the ten words are the person's own, when they have at least three. The rest are from the level.
  function newRound() {
    var own = mine.length >= OWN ? mix(mine).slice(0, OWN) : [];
    var rest = mix(levels[level - 1].filter(function (word) { return !own.some(function (item) { return sameWord(item, word); }); }));
    return mix(own.concat(rest.slice(0, ROUND - own.length)));
  }

  // ---------- The game ----------

  var place = document.getElementById("game");
  var queue = [];
  var asked = 0;
  var right = 0;
  var done = 0;
  var missed = [];

  function start() {
    queue = newRound();
    asked = queue.length;
    right = 0;
    done = 0;
    missed = [];
    show(false);
  }
  function play(number) {
    level = number;
    keepLevel();
    start();
    place.querySelector(".choice").focus();
  }

  // The wrong answers are from the same level. No two answers mean the same.
  function choicesFor(word) {
    var used = [word];
    mix(levels[level - 1]).forEach(function (item) {
      if (used.length < CHOICES && !used.some(function (other) { return sameWord(other, item); })) used.push(item);
    });
    return mix(used.map(function (item) { return item.en; }));
  }

  // The five levels. A closed level shows a lock and cannot be tapped.
  function levelList() {
    var box = make("div", "levels");
    box.append(pair("Xuǎn yí gè jíbié", "Choose a level"));
    var list = make("div", "level-list");
    levels.forEach(function (words, index) {
      var number = index + 1;
      var closed = number > open;
      var button = make("button", "level");
      button.type = "button";
      button.disabled = closed;
      button.setAttribute("aria-label", "Level " + number + (closed ? ", locked" : ""));
      if (number === level) button.setAttribute("aria-current", "true");
      button.append(make("span", "", String(number)));
      if (closed) button.append(drawing("M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z", 16));
      button.addEventListener("click", function () { play(number); });
      list.append(button);
    });
    box.append(list);
    return box;
  }

  function show(focus) {
    var word = queue[0];
    if (!word) return finish();
    var again = missed.indexOf(word) >= 0;
    place.replaceChildren();
    var top = make("div", "row");
    top.append(pair("Dì " + level + " jí", "Level " + level + " of " + levels.length), pair("Dì " + (done + 1) + " gè", (done + 1) + " of " + asked));
    var bar = make("div", "bar");
    bar.setAttribute("aria-hidden", "true");
    var filled = make("span");
    filled.style.width = (done / asked) * 100 + "%";
    bar.append(filled);
    var list = make("div", "choices");
    choicesFor(word).forEach(function (meaning) {
      var button = make("button", "choice");
      button.type = "button";
      button.dataset.meaning = meaning;
      button.append(make("span", "", meaning));
      button.addEventListener("click", function () { answer(word, button, list); });
      list.append(button);
    });
    place.append(top, bar);
    if (again) place.append(pair("Zài shì yí cì", "One more time"));
    // The report holds only the pinyin here, so the popup does not show the answer.
    place.append(flag(colour(word.py), word.py), list);
    // Another level can be chosen before the first answer, and after the round.
    if (done === 0 && !missed.length) place.append(levelList());
    if (focus) list.firstChild.focus();
  }

  function answer(word, chosen, list) {
    var good = chosen.dataset.meaning === word.en;
    var chooser = place.querySelector(".levels");
    if (chooser) chooser.remove();
    Array.prototype.forEach.call(list.children, function (button) {
      button.disabled = true;
      if (button.dataset.meaning === word.en) { button.dataset.mark = "good"; button.append(icon(true)); }
    });
    queue.shift();
    if (good) {
      done += 1;
      if (missed.indexOf(word) < 0) right += 1;
      setTimeout(function () { show(true); }, 700);
      return;
    }
    // A wrong word comes back later in the round.
    chosen.dataset.mark = "bad";
    chosen.append(icon(false));
    if (missed.indexOf(word) < 0) missed.push(word);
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
    var opened = right >= TO_OPEN && level === open && open < levels.length;
    if (opened) open += 1;
    keepLevel();
    place.replaceChildren();
    place.append(pair(right === asked ? "Tài hǎo le!" : "Zuò de hǎo!", right === asked ? "Perfect!" : "Well done!"));
    var numbers = make("div", "numbers");
    [[right + " / " + asked, "Dì yī cì jiù duì", "Right the first time"], [String(days), "Liánxù jǐ tiān", days === 1 ? "Day in a row" : "Days in a row"]].forEach(function (item) {
      var box = make("div");
      box.append(make("strong", "", item[0]), pair(item[1], item[2]));
      numbers.append(box);
    });
    place.append(numbers);

    if (opened || (level === open && open < levels.length)) {
      var news = make("div", "offline");
      news.append(opened ? pair("Dì " + open + " jí dǎkāi le!", "Level " + open + " is open!") : pair("Dì yī cì jiù duì " + TO_OPEN + " gè, dǎkāi xià yì jí", "Get " + TO_OPEN + " right the first time to open level " + (open + 1) + "."));
      place.append(news);
    }
    if (missed.length) {
      var box = make("div", "missed");
      box.append(pair("Zài kàn yí cì", "Look at these words again"));
      var words = make("ul");
      missed.forEach(function (word) {
        var item = make("li");
        item.append(flag(colour(word.py), word.py + "\n" + word.en), make("span", "", word.en));
        words.append(item);
      });
      box.append(words);
      place.append(box);
    }

    var again = make("button", "main");
    again.type = "button";
    again.append(pair("Zài wán yí cì", "Play again"));
    again.addEventListener("click", function () { play(level); });
    place.append(again);
    var first = again;
    if (level < open) {
      var next = make("button", "main");
      next.type = "button";
      next.append(pair("Xià yì jí", "Next level"));
      next.addEventListener("click", function () { play(level + 1); });
      place.append(next);
      if (opened) first = next;
    }
    place.append(levelList());
    first.focus();
  }

  // ---------- With and without internet ----------

  function line() {
    document.getElementById("offline").hidden = navigator.onLine;
  }
  addEventListener("online", line);
  addEventListener("offline", line);
  line();

  start();
  // The newest words of the person, for the next round. A visitor who is not signed in gets none, and plays with the words of the level.
  if (navigator.onLine) {
    fetch("/api/word-game").then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
      if (!data) return;
      var before = mine.length;
      mine = clean(data.words);
      write(WORDS_KEY, mine);
      // The first time, the round starts again with the own words, but only when nothing was answered yet.
      if (before < OWN && mine.length >= OWN && done === 0 && !missed.length) start();
    }).catch(function () { /* no internet after all */ });
  }
})();
