function switchTab(tabName) {
  var sections = document.getElementsByClassName("tab-section");
  for (var i = 0; i < sections.length; i++) sections[i].style.display = "none";
  var buttons = document.getElementsByClassName("tab-btn");
  for (var i = 0; i < buttons.length; i++) buttons[i].classList.remove("active");
  document.getElementById("tab-" + tabName).style.display = "block";
  document.getElementById("btn-" + tabName).classList.add("active");
}

var COUNT_HOST = ["api", "counterapi", "dev"].join(".");
var COUNT_URL = "https://" + COUNT_HOST + "/v1/manifestbestie-hub/sessions";

function bumpCounter() {
  fetch(COUNT_URL + "/up")
    .then(function(r) { return r.json(); })
    .then(function(d) {
      var el = document.getElementById("sub-count");
      if (el && (d.count || d.value)) el.innerText = d.count || d.value;
    }).catch(function() {});
}

// WEB AUDIO SUBLIMINAL & BINAURAL ENGINE
var ctx = null, rainNode = null, rainGain = null, osc1 = null, osc2 = null, toneGain = null;
var isPlaying = false, speechLoop = null, sleepTimeout = null;

function updateAudioLevels() {
  if (!ctx) return;
  var rVol = parseFloat(document.getElementById("rain-vol").value);
  var tVol = parseFloat(document.getElementById("tone-vol").value);
  var baseFreq = parseFloat(document.getElementById("freq-select").value);
  var binFreq = parseFloat(document.getElementById("binaural-select").value);
  if (rainGain) rainGain.gain.value = rVol;
  if (toneGain) toneGain.gain.value = tVol;
  if (osc1) osc1.frequency.value = baseFreq;
  if (osc2) osc2.frequency.value = baseFreq + binFreq;
}

function buildFourLayers(rawLines) {
  var mode = document.getElementById("stack-mode").value;
  if (mode === "raw") return rawLines;
  var stacked = [];
  for (var i = 0; i < rawLines.length; i++) {
    var line = rawLines[i].trim();
    if (!line) continue;
    stacked.push(line);
    var core = line.replace(/^I am\s+/i, "").replace(/^I have\s+/i, "").replace(/\.$/, "");
    stacked.push("You are " + core + ".");
    stacked.push("Why am I so " + core + " right now?");
    stacked.push("I allow myself to effortlessly embody " + core + ".");
  }
  return stacked;
}

function startSubliminal() {
  stopSubliminal();
  bumpCounter();
  var rawText = document.getElementById("aff-input").value.trim();
  if (!rawText) {
    loadPreset("glow");
    rawText = document.getElementById("aff-input").value.trim();
  }
  var lines = buildFourLayers(rawText.split("\n"));

  ctx = new (window.AudioContext || window.webkitAudioContext)();
  var bufSize = 2 * ctx.sampleRate;
  var noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  var out = noiseBuf.getChannelData(0);
  var last = 0.0;
  for (var i = 0; i < bufSize; i++) {
    var w = Math.random() * 2 - 1;
    out[i] = (last + 0.025 * w) / 1.025;
    last = out[i];
    out[i] *= 2.8;
  }
  rainNode = ctx.createBufferSource();
  rainNode.buffer = noiseBuf;
  rainNode.loop = true;
  rainGain = ctx.createGain();
  rainGain.gain.value = parseFloat(document.getElementById("rain-vol").value);
  rainNode.connect(rainGain);
  rainGain.connect(ctx.destination);
  rainNode.start(0);

  var baseFreq = parseFloat(document.getElementById("freq-select").value);
  var binFreq = parseFloat(document.getElementById("binaural-select").value);
  toneGain = ctx.createGain();
  toneGain.gain.value = parseFloat(document.getElementById("tone-vol").value);
  toneGain.connect(ctx.destination);

  osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.value = baseFreq;
  osc1.connect(toneGain);
  osc1.start();

  if (binFreq > 0) {
    osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = baseFreq + binFreq;
    osc2.connect(toneGain);
    osc2.start();
  }

  isPlaying = true;
  var idx = 0;
  function speakNext() {
    if (!isPlaying || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var utter = new SpeechSynthesisUtterance(lines[idx % lines.length]);
    utter.volume = parseFloat(document.getElementById("voice-vol").value);
    utter.rate = (idx % 2 === 0) ? 1.0 : 1.25;
    utter.onend = function() {
      idx++;
      if (isPlaying) speechLoop = setTimeout(speakNext, 250);
    };
    window.speechSynthesis.speak(utter);
  }
  speakNext();

  var mins = parseInt(document.getElementById("sleep-timer").value, 10);
  if (mins > 0) {
    sleepTimeout = setTimeout(stopSubliminal, mins * 60 * 1000);
  }

  var st = document.getElementById("sub-status");
  st.style.display = "block";
  st.innerText = "Playing " + lines.length + " layered affirmations over " + baseFreq + "Hz" + (binFreq > 0 ? " + " + binFreq + "Hz Binaural Beat" : "") + " & Rain.";
}

function stopSubliminal() {
  isPlaying = false;
  clearTimeout(speechLoop);
  clearTimeout(sleepTimeout);
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  if (rainNode) { try { rainNode.stop(); } catch (e) {} }
  if (osc1) { try { osc1.stop(); } catch (e) {} }
  if (osc2) { try { osc2.stop(); } catch (e) {} }
  if (ctx) { try { ctx.close(); } catch (e) {} }
  ctx = null;
  var st = document.getElementById("sub-status");
  if (st) st.style.display = "none";
}

function startFlush() {
  document.getElementById("freq-select").value = "432";
  document.getElementById("binaural-select").value = "6";
  document.getElementById("stack-mode").value = "raw";
  document.getElementById("aff-input").value = "My mind is completely clear, grounded, and refreshed.\nAll playlist overwhelm and mental clutter dissolves immediately.\nI absorb only what serves my highest good effortlessly.";
  startSubliminal();
}

function loadPreset(type) {
  var presets = {
    booster: "My subconscious mind absorbs affirmations at light speed.\nEvery single desire manifests into my physical reality rapidly.\nI am completely free of resistance and doubt.",
    glow: "I am stepping into my dream body and facial harmony effortlessly.\nEvery cell in my body radiates magnetic beauty and symmetry.\nPeople constantly notice my undeniable glow-up.",
    mtf: "My body aligns effortlessly with soft, radiant feminine harmony.\nEvery feature, curve, and proportion reflects my true feminine self.\nI am comfortable, magnetic, and deeply at home in my body.",
    unisex: "I embody effortless, magnetic androgynous beauty and sharp harmony.\nMy features and aura are balanced, striking, and uniquely mine.\nI command every room with calm, unmistakable presence.",
    luck: "Everything always works out in my favor in unexpected ways.\nI retain everything I study effortlessly and ace every exam.\nInsane luck, abundance, and blessings chase me daily."
  };
  document.getElementById("aff-input").value = presets[type] || presets.glow;
}
// ROBOTIC TAPPER & 21-DAY STREAK
var reps = 0;
function tapAffirm() {
  reps++;
  document.getElementById("tap-count").innerText = reps + " / 100";
  if (reps === 100) alert("100 robotic reps complete! Now detach and let the universe handle the rest.");
}
function resetTap() {
  reps = 0;
  document.getElementById("tap-count").innerText = "0 / 100";
}
function logStreak() {
  var s = parseInt(localStorage.getItem("mb_streak") || "0", 10) + 1;
  localStorage.setItem("mb_streak", s);
  document.getElementById("streak-num").innerText = s;
}

// NEVILLE REVISION
function sealRevision() {
  var revised = document.getElementById("rev-new").value.trim();
  if (!revised) return;
  document.getElementById("rev-old").value = "";
  var out = document.getElementById("rev-output");
  out.style.display = "block";
  out.innerText = "Old memory dissolved. Sealed Reality:\n\"" + revised + "\"\n\nLoop this feeling right before sleep tonight.";
}

// GEOMETRIC SIGIL GENERATOR & WATER CHARGER
function drawSigil() {
  bumpCounter();
  var text = document.getElementById("sigil-text").value.toUpperCase().replace(/[^A-Z]/g, "");
  if (!text) text = "IAMALIGNEDANDMAGNETIC";
  var unique = "";
  for (var i = 0; i < text.length; i++) {
    if ("AEIOU".indexOf(text[i]) === -1 && unique.indexOf(text[i]) === -1) unique += text[i];
  }
  if (unique.length < 3) unique = "MNFSB";

  var canvas = document.getElementById("sigil-canvas");
  var c = canvas.getContext("2d");
  c.clearRect(0, 0, 220, 220);

  c.strokeStyle = "#5c7c66";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(110, 110, 92, 0, Math.PI * 2);
  c.stroke();

  c.beginPath();
  for (var j = 0; j < unique.length; j++) {
    var code = unique.charCodeAt(j) - 65;
    var angle = (code / 26) * Math.PI * 2 - Math.PI / 2;
    var r = 35 + (code % 4) * 14;
    var x = 110 + Math.cos(angle) * r;
    var y = 110 + Math.sin(angle) * r;
    if (j === 0) {
      c.moveTo(x, y);
      c.fillStyle = "#5c7c66";
      c.fillRect(x - 3, y - 3, 6, 6);
    } else {
      c.lineTo(x, y);
    }
  }
  c.stroke();
}

function chargeWater() {
  drawSigil();
  var canvas = document.getElementById("sigil-canvas");
  var box = document.getElementById("charge-status");
  canvas.classList.add("charging-active");
  box.style.display = "block";
  var sec = 60;
  box.innerText = "Place your glass of water, tea, or skincare next to the glowing sigil... Charging: " + sec + "s";
  var iv = setInterval(function() {
    sec--;
    if (sec > 0) {
      box.innerText = "Charging with your intention... " + sec + "s remaining";
    } else {
      clearInterval(iv);
      canvas.classList.remove("charging-active");
      box.innerText = "Charged! Drink your water or apply your skincare knowing your intention is locked in.";
    }
  }, 1000);
}

function downloadSigil() {
  var link = document.createElement("a");
  link.download = "ManifestBestie-Sigil.png";
  link.href = document.getElementById("sigil-canvas").toDataURL();
  link.click();
}

// DIGITAL ALTAR, WISH JAR & 369 JOURNAL
var altarItems = ["🕯️", "🌿", "🦢"];
function addAltarItem(sym) {
  altarItems.push(sym);
  document.getElementById("altar-stage").innerText = altarItems.join(" ");
}
function clearAltar() {
  altarItems = [];
  document.getElementById("altar-stage").innerText = "✨";
}

var wishes = JSON.parse(localStorage.getItem("mb_wishes") || "[]");
function renderWishes() {
  var list = document.getElementById("wish-list");
  if (!list) return;
  list.innerHTML = "";
  for (var i = 0; i < wishes.length; i++) {
    list.innerHTML += "<div class='wish-item'><span>🌿 " + wishes[i] + "</span><button class='btn sec' style='padding:4px 10px; margin:0;' onclick='removeWish(" + i + ")'>Release</button></div>";
  }
}
function addWish() {
  var inp = document.getElementById("wish-input");
  if (!inp.value.trim()) return;
  wishes.push(inp.value.trim());
  localStorage.setItem("mb_wishes", JSON.stringify(wishes));
  inp.value = "";
  renderWishes();
  bumpCounter();
}
function removeWish(idx) {
  wishes.splice(idx, 1);
  localStorage.setItem("mb_wishes", JSON.stringify(wishes));
  renderWishes();
}
function burnLeaf() {
  var inp = document.getElementById("wish-input");
  var text = inp.value.trim() || (wishes.length ? wishes.pop() : "My highest intentions");
  localStorage.setItem("mb_wishes", JSON.stringify(wishes));
  inp.value = "";
  renderWishes();
  var box = document.getElementById("burn-msg");
  box.style.display = "block";
  box.innerText = "🔥 Virtual Bay Leaf Burned: \"" + text + "\" has dissolved into smoke. Let go and trust it is already yours.";
}

function save369() {
  localStorage.setItem("mb_369", document.getElementById("journal-369").value);
}

// COSMIC MOON PHASE, PLANETARY RULER & DIVINATION
function loadCosmicTiming() {
  var days = [
    "Sunday (Ruled by the Sun): Best for confidence, radiance & main-character energy.",
    "Monday (Ruled by the Moon): Best for beauty, intuition, emotional peace & lunar/feminine alignment.",
    "Tuesday (Ruled by Mars): Best for courage, breaking blockages & fast momentum.",
    "Wednesday (Ruled by Mercury): Best for exams, intellect, communication & academic success.",
    "Thursday (Ruled by Jupiter): Best for massive luck, expansion, abundance & big opportunities.",
    "Friday (Ruled by Venus): Best for glow-ups, self-love, aesthetics, magnetism & glamour magic.",
    "Saturday (Ruled by Saturn): Best for protection, shielding & banishing negativity."
  ];
  var now = new Date();
  var lp = 2551443;
  var newMoon = new Date(1970, 0, 7, 20, 35, 0);
  var phase = ((now.getTime() - newMoon.getTime()) / 1000) % lp;
  var age = Math.floor(phase / (24 * 3600));
  var moonName = age < 2 ? "🌑 New Moon (Set bold new intentions)" : age < 13 ? "🌒 Waxing Moon (Attract, grow & manifest)" : age < 16 ? "🌕 Full Moon (Peak power & moon water)" : "🌘 Waning Moon (Flush, banish & detach)";
  var el = document.getElementById("cosmic-display");
  if (el) el.innerHTML = "<strong>" + moonName + "</strong><br>" + days[now.getDay()];
}

function pullOracle() {
  var cards = [
    ["🌟 The Star (1717)", "Wishes granted, glow-up alignment, and visible signs showing up faster than expected."],
    ["👑 The Empress (333)", "Peak magnetic beauty, effortless abundance, and stepping fully into your dream self."],
    ["🎡 Wheel of Fortune (888)", "Sudden lucky twists, favorable exam/life outcomes, and destiny shifting in your favor."],
    ["✨ The Magician (1111)", "You already hold every tool needed—your thoughts and words are crystallizing rapidly."],
    ["☀️ The Sun (444)", "Radiant confidence, clarity, and undeniable success—zero doubt allowed today."]
  ];
  var pick = cards[Math.floor(Math.random() * cards.length)];
  document.getElementById("oracle-output").innerHTML = "<div style='font-size:26px; margin-bottom:6px;'>" + pick[0] + "</div><p style='font-size:14px; color:var(--muted);'>" + pick[1] + "</p>";
}

function swingPendulum() {
  var ans = [
    ["🔮 YES — Clear Alignment", "The energy leans strongly toward yes. Act as if it is already done."],
    ["🌿 YES — Soon & Effortlessly", "Detachment is your final key—stop checking the 3D and let it arrive."],
    ["🌙 REFRAME & GROUND", "Take a breath, run a 432Hz flush, and affirm from your end-state instead of worry."]
  ];
  var pick = ans[Math.floor(Math.random() * ans.length)];
  document.getElementById("oracle-output").innerHTML = "<div style='font-size:24px; margin-bottom:6px;'>" + pick[0] + "</div><p style='font-size:14px; color:var(--muted);'>" + pick[1] + "</p>";
}

function pullBibliomancy() {
  var lines = [
    "\"Assume the feeling of your wish fulfilled, and your world must conform to it.\"",
    "\"What you seek is already seeking you—stop chasing and start receiving.\"",
    "\"An entire universe rearranges itself for someone who refuses to entertain doubt.\""
  ];
  var line = lines[Math.floor(Math.random() * lines.length)];
  document.getElementById("oracle-output").innerHTML = "<div style='font-size:22px; margin-bottom:6px;'>📖 Oracle Line</div><p style='font-size:15px; font-style:italic; color:var(--sage-dark);'>" + line + "</p>";
}

function filterHerbs() {
  var q = document.getElementById("herb-search").value.toLowerCase();
  var items = document.getElementsByClassName("herb-item");
  for (var i = 0; i < items.length; i++) {
    items[i].style.display = items[i].innerText.toLowerCase().indexOf(q) !== -1 ? "block" : "none";
  }
}

// UNFILTERED AI BESTIE
async function askBestie() {
  var style = document.getElementById("bestie-style").value;
  var msg = document.getElementById("bestie-input").value.trim();
  if (!msg) return;
  bumpCounter();
  var out = document.getElementById("bestie-output");
  out.style.display = "block";
  out.innerText = "Channeling your script & affirmations...";
  try {
    var res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: msg, style: style })
    });
    var data = await res.json();
    out.innerText = data.reply;
  } catch (e) {
    out.innerText = "Network hiccup—try again in a second!";
  }
}

window.onload = function() {
  var j = localStorage.getItem("mb_369");
  if (j) document.getElementById("journal-369").value = j;
  var s = localStorage.getItem("mb_streak");
  if (s) document.getElementById("streak-num").innerText = s;
  renderWishes();
  loadCosmicTiming();
  drawSigil();
  fetch(COUNT_URL).then(function(r) { return r.json(); }).then(function(d) {
    var el = document.getElementById("sub-count");
    if (el && (d.count || d.value)) el.innerText = d.count || d.value;
  }).catch(function() {});
};
