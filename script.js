"use strict";
/* ===== 1. SETTINGS (easy to tweak) ===== */
const COLORS = ["#222222","#e63946","#f77f00","#fcbf49","#2a9d8f","#1d7ae0","#7b2cbf","#f48fb1"];
const SIZES = [4, 10, 20];
const MAX_SKIPS = 2;
const TURNS_PER_PLAYER = 4;
const CHEERS = ["Great teamwork!", "You nailed it!", "Brilliant guessing!", "What a team!"];

/* ===== 2. WORD LISTS: category -> comma separated words ===== */
const WORDS = {
  little: {
    Animals: "cat,dog,fish,bird,cow,pig,duck,frog,bee,snake,horse,sheep",
    Food: "apple,banana,pizza,cake,egg,cookie,carrot,milk",
    Things: "ball,car,house,sun,moon,tree,flower,hat,shoe,star,bed,book",
    Silly: "monster,robot,rainbow,dinosaur,pirate,snowman,balloon,bubble"
  },
  family: {
    Animals: "elephant,giraffe,penguin,octopus,butterfly,kangaroo,turtle,shark",
    Food: "spaghetti,hamburger,popcorn,pancake,watermelon,sandwich,ice cream,pineapple",
    Places: "beach,castle,school,airport,farm,zoo,library,volcano",
    Actions: "swimming,sleeping,dancing,cooking,jumping,reading,fishing,painting",
    Objects: "umbrella,bicycle,guitar,telescope,backpack,clock,kite,ladder",
    Silly: "flying pig,sneezing,super hero,alien,mermaid,dragon,wizard,ghost"
  },
  big: {
    Animals: "chameleon,flamingo,hedgehog,jellyfish,platypus,scorpion",
    Food: "sushi,burrito,croissant,fondue,smoothie,lasagna",
    Places: "lighthouse,pyramid,skyscraper,campsite,igloo,windmill",
    Actions: "juggling,skateboarding,hiccuping,babysitting,snoring,sneaking",
    Objects: "compass,trampoline,hourglass,vacuum cleaner,wheelbarrow,microscope",
    Ideas: "time travel,traffic jam,birthday party,rainy day,bad hair day,surprise",
    Silly: "sleepwalking,pillow fight,detective,vampire,karaoke,treasure map"
  }
};

/* ===== 3. STATE AND HELPERS ===== */
const $ = id => document.getElementById(id);
const S = {};
let muted = true, audio;

function beep(freq, dur = 0.15) {
  if (muted) return;
  audio = audio || new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; g.gain.value = 0.08;
  o.connect(g); g.connect(audio.destination);
  o.start(); o.stop(audio.currentTime + dur);
}
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
}

/* ===== 4. SETUP ===== */
function buildNames() {
  const n = Math.min(8, Math.max(2, +$("count").value || 2));
  $("names").innerHTML = "";
  for (let i = 0; i < n; i++) {
    const inp = document.createElement("input");
    inp.placeholder = "Player " + (i + 1);
    inp.maxLength = 14;
    $("names").append(inp);
  }
}
$("count").onchange = buildNames;
buildNames();

$("mute").onclick = () => {
  muted = !muted;
  $("mute").textContent = "Sound: " + (muted ? "off" : "on");
  beep(660);
};

$("start").onclick = () => {
  S.players = [...$("names").children].map((e, i) => e.value.trim() || "Player " + (i + 1));
  S.mode = $("mode").value;
  S.time = +$("time").value;
  S.goal = Math.max(3, +$("goal").value || 10);
  S.turn = 0; S.done = 0; S.skips = MAX_SKIPS;
  S.used = new Set(); S.gallery = [];
  S.maxTurns = S.players.length * TURNS_PER_PLAYER;
  nextTurn();
};

/* ===== 5. TURN FLOW ===== */
function pickWord() {
  const pool = [];
  for (const [cat, list] of Object.entries(WORDS[S.mode]))
    list.split(",").forEach(w => { if (!S.used.has(w)) pool.push([cat, w]); });
  if (!pool.length) { S.used.clear(); return pickWord(); }
  const [cat, word] = pool[Math.floor(Math.random() * pool.length)];
  S.used.add(word); S.cat = cat; S.word = word; S.hint = 0;
}

function nextTurn() {
  if (S.done >= S.goal || S.turn >= S.maxTurns) return finish();
  S.drawer = S.players[S.turn % S.players.length];
  pickWord();
  showPass();
}
function showPass() {
  $("passName").textContent = S.drawer + ", you're drawing!";
  $("wordBox").hidden = true;
  $("reveal").hidden = false;
  show("pass");
}
$("reveal").onclick = () => {
  $("cat").textContent = "Category: " + S.cat;
  $("word").textContent = S.word;
  $("wordBox").hidden = false;
  $("reveal").hidden = true;
};
$("go").onclick = startRound;

function startRound() {
  S.left = S.time; S.live = true; undoStack = [];
  clearCanvas();
  $("hintText").textContent = "";
  $("who").textContent = S.drawer + " is drawing";
  updateHud();
  show("play");
  clearInterval(S.t);
  S.t = setInterval(() => {
    S.left--;
    if (S.left <= 10 && S.left > 0) beep(660, 0.05);
    updateHud();
    if (S.left <= 0) endRound(false);
  }, 1000);
}
function updateHud() {
  $("clock").textContent = S.left;
  $("clock").classList.toggle("low", S.left <= 10);
  $("bar").style.width = (S.done / S.goal * 100) + "%";
  $("prog").textContent = S.done + " / " + S.goal + " words";
  $("skip").textContent = "Skip (" + S.skips + ")";
  $("skip").disabled = S.skips < 1;
}
function endRound(ok) {
  clearInterval(S.t); S.live = false; S.turn++;
  if (ok) {
    S.done++; beep(880, 0.3);
    S.gallery.push({ who: S.drawer, word: S.word, img: $("cv").toDataURL("image/png") });
  }
  const won = S.done >= S.goal;
  $("toast").textContent = ok ? CHEERS[Math.floor(Math.random() * CHEERS.length)]
                              : "Time's up! It was “" + S.word + "”. Next turn!";
  $("toast").classList.add("show");
  updateHud();
  if (ok && won) confetti();
  setTimeout(() => { $("toast").classList.remove("show"); nextTurn(); }, won && ok ? 2500 : 1800);
}
$("got").onclick = () => { if (S.live) endRound(true); };
$("skip").onclick = () => {
  if (!S.live || S.skips < 1) return;
  S.skips--; clearInterval(S.t); S.live = false;
  pickWord(); showPass();
};
$("hint").onclick = () => {
  if (!S.live) return;
  S.hint = Math.min(3, S.hint + 1);
  const blanks = [...S.word].map((c, i) =>
    c === " " ? "/" : (S.hint >= 3 && i === 0 ? c.toUpperCase() : "_")).join(" ");
  $("hintText").textContent = S.hint === 1 ? "Category: " + S.cat : "Category: " + S.cat + "   " + blanks;
};

/* ===== 6. DRAWING CANVAS ===== */
const cv = $("cv"), ctx = cv.getContext("2d");
cv.width = 900; cv.height = 600; // internal size; CSS scales it, so resize/rotation keeps the drawing
let drawing = false, last, color = COLORS[0], size = SIZES[1], eraser = false, undoStack = [];

function clearCanvas() { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); }
function pos(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height];
}
function stroke(a, b) {
  ctx.strokeStyle = eraser ? "#fff" : color;
  ctx.lineWidth = eraser ? size * 2 : size;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}
function snap() {
  undoStack.push(ctx.getImageData(0, 0, cv.width, cv.height));
  if (undoStack.length > 20) undoStack.shift();
}
cv.addEventListener("pointerdown", e => {
  if (!S.live) return;
  cv.setPointerCapture(e.pointerId);
  snap(); drawing = true; last = pos(e); stroke(last, last);
});
cv.addEventListener("pointermove", e => {
  if (!drawing) return;
  const p = pos(e); stroke(last, p); last = p;
});
["pointerup", "pointercancel"].forEach(t => cv.addEventListener(t, () => drawing = false));

$("undo").onclick = () => { const s = undoStack.pop(); if (s) ctx.putImageData(s, 0, 0); };
$("clear").onclick = () => { snap(); clearCanvas(); };
$("eraser").onclick = () => { eraser = !eraser; $("eraser").style.borderColor = eraser ? "var(--sun)" : ""; };

COLORS.forEach((c, i) => {
  const b = document.createElement("button");
  b.className = "sw" + (i === 0 ? " on" : "");
  b.style.background = c; b.ariaLabel = "Color " + (i + 1);
  b.onclick = () => {
    color = c; eraser = false; $("eraser").style.borderColor = "";
    document.querySelectorAll(".sw").forEach(x => x.classList.toggle("on", x === b));
  };
  $("colors").append(b);
});
SIZES.forEach((s, i) => {
  const b = document.createElement("button");
  b.className = "sz" + (i === 1 ? " on" : "");
  b.ariaLabel = "Brush size " + (i + 1);
  b.innerHTML = `<i style="width:${s + 4}px;height:${s + 4}px"></i>`;
  b.onclick = () => {
    size = s;
    document.querySelectorAll(".sz").forEach(x => x.classList.toggle("on", x === b));
  };
  $("sizes").append(b);
});

/* ===== 7. FINISH, CONFETTI ===== */
function confetti() {
  for (let i = 0; i < 70; i++) {
    const d = document.createElement("div");
    d.className = "confetti";
    d.style.left = Math.random() * 100 + "vw";
    d.style.background = COLORS[i % COLORS.length];
    d.style.animationDuration = 2 + Math.random() * 2 + "s";
    document.body.append(d);
    setTimeout(() => d.remove(), 4500);
  }
}
function finish() {
  const won = S.done >= S.goal;
  $("endTitle").textContent = won ? "You did it together!" : "Great effort, team!";
  $("endStats").textContent = S.done + " of " + S.goal + " words guessed in " + S.turn + " turns.";
  $("gallery").innerHTML = S.gallery.map((g, i) =>
    `<a href="${g.img}" download="doodle-${i + 1}-${g.word.replace(/ /g, "-")}.png">` +
    `<img src="${g.img}" alt="${g.word}"><br>${g.word} by ${g.who} (save)</a>`).join("");
  show("end");
}
$("again").onclick = () => show("setup");
