const $ = (selector) => document.querySelector(selector);
// The standalone manifest has no Classic layout.
const integrated =
  globalThis.chrome?.runtime?.getManifest?.().chrome_url_overrides?.newtab ===
  "vista/newtab.html";
if (integrated) {
  if (localStorage.getItem("betterTab.layout") === "classic")
    location.replace("../newtab.html");
  $("#classic").hidden = false;
  $("#classic").onclick = () => {
    if (save("betterTab.layout", "classic")) location.replace("../newtab.html");
  };
}
const key = (d) =>
  "vista.day." + [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
const read = (d) => JSON.parse(localStorage.getItem(key(d)) || "[]");
let day = new Date(),
  today = key(day);
function save(k, v) {
  try {
    localStorage.setItem(k, v);
    return true;
  } catch {
    alert("Storage full. Changes could not be saved.");
    return false;
  }
}
function tick() {
  const d = new Date();
  $("time").textContent = d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  $("#date").textContent = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  $("#cal").textContent = d.getDate();
  $("#dow").textContent = d
    .toLocaleDateString("en-US", { weekday: "short" })
    .toUpperCase();
  hands.forEach(
    (hand, i) =>
      (hand.style.transform =
        "translate(-50%,-100%) rotate(" +
        [
          d.getHours() * 30 + d.getMinutes() / 2,
          d.getMinutes() * 6,
          d.getSeconds() * 6,
        ][i] +
        "deg)"),
  );
  if (!$("#mini").childElementCount || today !== key(d)) miniCalendar(d);
  if (today !== key(d)) {
    if (key(day) === today) day = d;
    today = key(d);
    render();
  }
}
function render() {
  const y = day.getFullYear(),
    m = day.getMonth();
  $("#month").textContent = day.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const grid = $("#grid");
  grid.replaceChildren();
  for (const letter of "SMTWTFS") {
    const el = document.createElement("span");
    el.textContent = letter;
    grid.append(el);
  }
  for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
    const d = new Date(y, m, n),
      btn = document.createElement("button");
    btn.textContent = n;
    btn.title = d.toDateString();
    if (n === 1) btn.style.gridColumnStart = d.getDay() + 1;
    btn.classList.toggle("selected", key(d) === key(day));
    btn.classList.toggle("current", key(d) === today);
    btn.classList.toggle("mark", read(d).length > 0);
    btn.onclick = () => {
      day = d;
      render();
    };
    grid.append(btn);
  }
  const items = read(day);
  $("#progress").textContent =
    (key(day) === today
      ? "Today"
      : day.toLocaleDateString("en-US", { month: "short", day: "numeric" })) +
    " · " +
    items.filter((t) => t.done).length +
    "/" +
    items.length;
  $("#list").replaceChildren();
  for (const item of items) {
    const row = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const remove = document.createElement("button");
    remove.setAttribute("aria-label", "Delete " + item.text);
    remove.textContent = "×";
    row.append(checkbox, document.createElement("span"), remove);
    row.children[1].textContent = item.text;
    row.firstChild.checked = item.done;
    row.firstChild.onchange = () => {
      item.done = !item.done;
      update(items);
    };
    row.lastChild.onclick = () => {
      if (
        save(
          "vista.trash",
          JSON.stringify([{ item, date: key(day) }, ...trash()].slice(0, 50)),
        )
      ) {
        update(items.filter((t) => t !== item));
        showTrash();
      }
    };
    $("#list").append(row);
  }
}
function update(items) {
  save(key(day), JSON.stringify(items));
  render();
}
$("#add").onsubmit = (e) => {
  e.preventDefault();
  const input = $("#add input");
  if (
    input.value.trim() &&
    save(
      key(day),
      JSON.stringify([{ text: input.value.trim(), done: false }, ...read(day)]),
    )
  ) {
    input.value = "";
    render();
    $("#list").scrollTop = 0;
  }
};
$("#today").onclick = () => {
  day = new Date();
  render();
};
for (const [id, step] of [
  ["#prev", -1],
  ["#next", 1],
]) {
  $(id).onclick = () => {
    day = new Date(day.getFullYear(), day.getMonth() + step, 1);
    render();
  };
}
const note = $("textarea");
note.oninput = () => {
  $("#status").textContent = save("vista.note", note.value)
    ? "Saved locally"
    : "Unsaved";
};
function sync() {
  note.value = localStorage.getItem("vista.note") || "";
  document.body.style.setProperty(
    "--tint",
    (Number(localStorage.getItem("vista.tint")) || 0) + "deg",
  );
  render();
}
$("#theme").onclick = () => {
  save(
    "vista.tint",
    String(((Number(localStorage.getItem("vista.tint")) || 0) + 90) % 360),
  );
  sync();
};
window.addEventListener("storage", (event) => {
  if (!event.key || event.key.startsWith("vista.")) {
    sync();
    showTrash();
    drawFolder();
    $("aside").hidden = localStorage.getItem("vista.widgets") === "false";
  }
});
const el = (tag, parent, text = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
};
const button = (parent, name, action) => {
  const b = el("button", parent, name);
  b.onclick = action;
  return b;
};
function miniCalendar(d) {
  const mini = $("#mini"),
    y = d.getFullYear(),
    m = d.getMonth();
  mini.replaceChildren();
  el("b", mini, d.toLocaleDateString("en-US", { month: "long" }));
  for (const c of "SMTWTFS") el("span", mini, c);
  for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
    const cell = el(n === d.getDate() ? "strong" : "div", mini, n);
    if (n === 1) cell.style.gridColumnStart = new Date(y, m, 1).getDay() + 1;
  }
}
for (let n = 1; n <= 12; n++) {
  const number = el("b", $("#face"), n);
  number.style.left = 50 + 41 * Math.sin((n * Math.PI) / 6) + "%";
  number.style.top = 50 - 41 * Math.cos((n * Math.PI) / 6) + "%";
}
const hands = [26, 37, 44].map((h) => {
  const hand = el("i", $("#face"));
  hand.style.height = h + "%";
  return hand;
});
const dock = {
  Finder: [
    "#56cbff",
    "#0777ea",
    '<path fill="#f6f9ff" d="M31 0H60V60H30Q25 43 27 32H19Q23 10 31 0"/> <path fill="none" stroke="#112344" stroke-width="2.7" stroke-linecap="round" d="M14 14v7M43 14v7M10 37Q29 53 50 36"/>',
  ],
  Launchpad: [
    "#fafafa",
    "#aaa",
    Array.from(
      { length: 9 },
      (_, i) =>
        '<rect x="' +
        (8 + (i % 3) * 16) +
        '" y="' +
        (8 + Math.floor(i / 3) * 16) +
        '" width="12" height="12" rx="3" fill="' +
        [
          "#fa3540",
          "#f90",
          "#46c65a",
          "#1d9fff",
          "#fff",
          "#ee4661",
          "#36baef",
          "#9b48ff",
          "#555",
        ][i] +
        '"/>',
    ).join(""),
  ],
  Safari: [
    "white",
    "#eee",
    '<circle cx="30" cy="30" r="26" fill="#009ffa"/><circle cx="30" cy="30" r="22" fill="none" stroke="white" stroke-width="4" stroke-dasharray="1 2"/><path d="M49 11L34 34 26 26Z" fill="#f33"/><path d="M11 49L34 34 26 26Z" fill="white"/>',
  ],
  Messages: [
    "#7cfa68",
    "#00b72c",
    '<path fill="white" d="M15 51l3-9C-2 31 11 10 30 10S60 30 44 42Q35 48 24 46Z"/>',
    "https://messages.google.com/web/",
  ],
  Mail: [
    "#126fee",
    "#57d4fa",
    '<rect fill="white" x="7" y="14" width="46" height="32" rx="5"/><path fill="none" stroke="#329af8" stroke-width="2" d="M7 15L30 34 53 15M7 45L22 28M53 45L38 28"/>',
    "https://mail.google.com/",
  ],
  Maps: [
    "#86df74",
    "#f8e861",
    '<path fill="#63bffc" d="M0 34L60 19V60H0Z"/><path stroke="white" stroke-width="8" d="M0 37L60 15M18 0L42 60"/><circle cx="30" cy="30" r="15" fill="#087bff" stroke="white" stroke-width="2"/><path fill="white" d="M30 18L39 39 30 35 21 39Z"/>',
    "https://maps.google.com/",
  ],
  Photos: [
    "white",
    "#eee",
    [
      "#ffb000",
      "#c9ce03",
      "#29c34f",
      "#00c3da",
      "#266aff",
      "#922adb",
      "#ff217c",
      "#ff5711",
    ]
      .map(
        (c, i) =>
          '<ellipse cx="30" cy="16" rx="7.5" ry="13" fill="' +
          c +
          '" opacity=".8" transform="rotate(' +
          45 * i +
          ' 30 30)"/>',
      )
      .join(""),
    "https://photos.google.com/",
  ],
  Calendar: ["white", "#eee", '<span id="dow"></span><span id="cal"></span>'],
  Notes: [
    "#ffdf54",
    "#ffb300",
    '<path fill="white" d="M0 16H60V60H0Z"/><path stroke="#ddd" d="M0 27H60M0 38H60M0 49H60"/>',
  ],
  Reminders: [
    "white",
    "#eee",
    '<path stroke="#bbb" stroke-width="1.5" d="M23 15H54M23 30H54M23 45H54"/>' +
      ["#09f", "#fa0", "#f44"]
        .map(
          (c, i) =>
            '<circle cx="13" cy="' +
            (15 + i * 15) +
            '" r="5" fill="' +
            c +
            '" stroke="white" stroke-width="2"/><circle cx="13" cy="' +
            (15 + i * 15) +
            '" r="6" fill="none" stroke="' +
            c +
            '"/>',
        )
        .join(""),
  ],
  Music: [
    "#ff697b",
    "#f2083d",
    '<path fill="white" d="M21 16L45 10V40a8 6 -20 1 1-3-5V20L24 24V45a8 6 -20 1 1-3-5Z"/>',
    "https://music.youtube.com/",
  ],
  Settings: [
    "#ddd",
    "#92939a",
    '<circle cx="30" cy="30" r="25" fill="#33343b" stroke="#eee" stroke-width="2"/><circle cx="30" cy="30" r="18" fill="none" stroke="#bbb" stroke-width="9" stroke-dasharray="3 2.65"/><path d="M30 30V11M30 30L47 40M30 30L13 40" stroke="#ccc" stroke-width="5"/><circle cx="30" cy="30" r="10" stroke="#eee" stroke-width="4" fill="#444"/>',
  ],
  Trash: [
    "transparent",
    "transparent",
    '<path d="M7 9H53L47 54Q30 61 13 54Z" fill="#f5f7ffe5"/><path stroke="#999" opacity=".5" stroke-width="3" d="M14 13L19 52M22 13L25 54M30 13V54M38 13L35 54M46 13L41 52"/><ellipse fill="#aaa" stroke="white" stroke-width="3" cx="30" cy="9" rx="22" ry="5"/>',
  ],
};
const buttons = {};
for (const [name, [a, b, art, url]] of Object.entries(dock)) {
  if (name === "Trash") el("hr", $("nav"));
  const icon = button($("nav"), "", () =>
    url ? location.assign(url) : launch(name),
  );
  buttons[name] = icon;
  icon.setAttribute("aria-label", name);
  const tile = el("span", icon);
  tile.className = "icon";
  tile.style.setProperty("--a", a);
  tile.style.setProperty("--b", b);
  if (name === "Trash") tile.style.boxShadow = "none";
  tile.innerHTML =
    name === "Calendar" ? art : '<svg viewBox="0 0 60 60">' + art + "</svg>";
}
const windows = [...document.querySelectorAll("section")];
function focusWindow(win) {
  if (win) {
    windows.splice(windows.indexOf(win), 1);
    windows.push(win);
  }
  windows.forEach((w, i) => {
    w.style.zIndex = i + 1;
    w.classList.toggle("front", w === win);
  });
  $("#active").textContent = win?.id || "Finder";
}
function position(win, x, y) {
  const area = $("main");
  win.style.left =
    Math.max(0, Math.min(x, area.clientWidth - win.offsetWidth)) + "px";
  win.style.top =
    Math.max(0, Math.min(y, area.clientHeight - win.offsetHeight)) + "px";
}
function hide(win, close = false) {
  win.hidden = true;
  if (close) buttons[win.id].classList.remove("open");
  focusWindow(windows.filter((w) => !w.hidden).at(-1));
}
for (const [index, win] of windows.entries()) {
  win.hidden = true;
  const bar = win.querySelector(".bar");
  const controls = el("div", bar);
  const zoom = () => {
    win.classList.toggle("zoom");
    if (!win.classList.contains("zoom"))
      position(win, win.offsetLeft, win.offsetTop);
  };
  for (const [symbol, title, action] of [
    ["×", "Close", () => hide(win, true)],
    ["−", "Minimize", () => hide(win)],
    ["+", "Zoom", zoom],
  ]) {
    const light = button(controls, symbol, action);
    light.title = title;
    light.setAttribute("aria-label", title);
  }
  el("span", bar, win.id);
  win.onpointerdown = () => focusWindow(win);
  bar.ondblclick = (e) => {
    if (!controls.contains(e.target)) zoom();
  };
  bar.onpointerdown = (e) => {
    if (controls.contains(e.target) || win.classList.contains("zoom")) return;
    const x = e.clientX - win.offsetLeft,
      y = e.clientY - win.offsetTop;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (event) =>
      position(win, event.clientX - x, event.clientY - y);
    bar.onlostpointercapture = () => (bar.onpointermove = null);
  };
}
window.onresize = () =>
  windows
    .filter((w) => !w.hidden)
    .forEach((w) => position(w, w.offsetLeft, w.offsetTop));
function launch(name) {
  $("#menu").hidden = true;
  $("#search").hidden = name !== "Safari";
  if (name === "Safari") {
    $("#search input").focus();
    return;
  }
  if (name === "Launchpad") {
    openFolder("Applications");
    return;
  }
  if (name === "Trash") showTrash();
  const win = document.getElementById(name);
  win.hidden = false;
  focusWindow(win);
  buttons[name].classList.add("open");
  const shift = (windows.filter((w) => !w.hidden).length - 1) * 28;
  if (!win.style.left)
    position(
      win,
      ($("main").clientWidth - win.offsetWidth) / 2 + shift,
      ($("main").clientHeight - win.offsetHeight) / 2 + shift,
    );
  else position(win, win.offsetLeft, win.offsetTop);
  win.querySelector("textarea,input")?.focus();
}
const trash = () => JSON.parse(localStorage.getItem("vista.trash") || "[]");
function showTrash() {
  const entries = trash(),
    list = $("#deleted");
  list.textContent = entries.length ? "" : "Trash is empty";
  for (const entry of entries) {
    const row = el("label", list, entry.item.text);
    button(row, "Put Back", () => {
      const items = JSON.parse(localStorage.getItem(entry.date) || "[]");
      if (save(entry.date, JSON.stringify([entry.item, ...items]))) {
        save("vista.trash", JSON.stringify(entries.filter((t) => t !== entry)));
        showTrash();
        render();
      }
    });
  }
}
let folder = "Applications";
const groups = ["Applications", "Work", "Personal"];
const shortcuts = {
  Work: [
    ["Drive", "https://drive.google.com"],
    ["Docs", "https://docs.google.com"],
  ],
  Personal: [
    ["YouTube", "https://youtube.com"],
    ["Spotify", "https://open.spotify.com"],
  ],
};
function drawFolder() {
  const links = $("#links");
  links.replaceChildren();
  $("#bookmark").hidden = folder === "Applications";
  for (const place of $("#places").children)
    place.classList.toggle("selected", place.textContent === folder);
  if (folder === "Applications") {
    for (const [name, icon] of Object.entries(buttons))
      if (!["Finder", "Launchpad"].includes(name))
        button(links, name, () => icon.click());
    return;
  }
  const storageKey = "vista.links." + folder;
  const items =
    JSON.parse(localStorage.getItem(storageKey)) || shortcuts[folder];
  items.forEach(([name, url], index) => {
    const row = el("div", links);
    row.className = "row";
    const link = el("a", row, name);
    link.href = url;
    button(row, "×", () => {
      save(storageKey, JSON.stringify(items.filter((_, i) => i !== index)));
      drawFolder();
    }).title = "Remove shortcut";
  });
  $("#bookmark").onsubmit = (e) => {
    e.preventDefault();
    const [name, url] = e.target.elements;
    if (!/^https?:$/.test(new URL(url.value).protocol)) return;
    if (save(storageKey, JSON.stringify([...items, [name.value, url.value]]))) {
      e.target.reset();
      drawFolder();
    }
  };
}
function openFolder(name) {
  folder = name;
  drawFolder();
  launch("Finder");
}
for (const name of groups) {
  button($("#places"), name, () => openFolder(name));
  if (name === "Applications") continue;
  const shortcut = button($("#folders"), "", () => openFolder(name));
  shortcut.innerHTML =
    '<svg viewBox="0 0 72 58"><path fill="#199ddd" d="M1 53V5Q1 1 6 1H26L33 7H66Q71 7 71 12V53Z"/><rect x="4" y="11" width="64" height="38" rx="3" fill="white"/><defs><linearGradient id="' +
    name +
    '" x2="0" y2="1"><stop stop-color="#97e1ff"/><stop offset="1" stop-color="#40b5f4"/></linearGradient></defs><rect x="1" y="14" width="70" height="42" rx="4" stroke="#a9e6ff" fill="url(#' +
    name +
    ')"/></svg>';
  el("span", shortcut, name);
}
drawFolder();
const showDesktop = () => windows.forEach((w) => hide(w));
const toggleWidgets = () => {
  $("aside").hidden = !$("aside").hidden;
  save("vista.widgets", String(!$("aside").hidden));
};
$("aside").hidden = localStorage.getItem("vista.widgets") === "false";
$("#widgets").onclick = toggleWidgets;
const settings = () => launch("Settings"),
  calendar = () => launch("Calendar"),
  search = () => launch("Safari");
$("#clock").onclick = $("#mini").onclick = $("#analog").onclick = calendar;
$("#plan").onclick = () => launch("Reminders");
$("#spot").onclick = search;
$("#online").onclick = $("#control").onclick = settings;
function network() {
  $("#network").textContent = navigator.onLine
    ? "Network available"
    : "Offline";
  $("#online").style.opacity = navigator.onLine ? 1 : 0.45;
}
window.ononline = window.onoffline = network;
network();
const menus = {
  apple: {
    "Desktop Settings…": settings,
    "Show Desktop": showDesktop,
    ...(integrated ? { "Switch to Classic": () => $("#classic").click() } : {}),
  },
  active: { "Open Finder": () => launch("Finder"), "Settings…": settings },
  File: {
    "New Reminder": () => launch("Reminders"),
    "Quick Note": () => launch("Notes"),
    "Open Calendar": calendar,
  },
  Edit: {
    "Edit Quick Note": () => launch("Notes"),
    "Edit Reminders": () => launch("Reminders"),
    "Manage Shortcuts": () => openFolder("Work"),
  },
  View: {
    "Show Desktop": showDesktop,
    "Toggle Widgets": toggleWidgets,
    "Change Wallpaper": () => $("#theme").click(),
  },
  Go: {
    "Search…": search,
    ...Object.fromEntries(groups.map((name) => [name, () => openFolder(name)])),
  },
  Window: {
    "Minimize All": showDesktop,
    ...Object.fromEntries(windows.map((w) => [w.id, () => launch(w.id)])),
  },
  Help: {
    "Vista Help": () =>
      alert(
        "Click Dock icons to open apps. Drag a title bar to move a window. Red closes, yellow minimizes and green zooms. Press / to search or Escape to dismiss. Work and Personal store web shortcuts in this browser.",
      ),
  },
};
const menu = $("#menu");
for (const [name, items] of Object.entries(menus)) {
  const trigger =
    document.getElementById(name) || el("button", $("#menus"), name);
  trigger.onclick = () => {
    const close = menu.dataset.name === name && !menu.hidden;
    menu.hidden = close;
    menu.dataset.name = name;
    menu.style.left =
      Math.min(innerWidth - 202, trigger.getBoundingClientRect().left) + "px";
    menu.replaceChildren();
    for (const [label, action] of Object.entries(items))
      button(menu, label, () => {
        menu.hidden = true;
        action();
      });
  };
}
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#menu,header")) menu.hidden = true;
  if (!e.target.closest("#search")) $("#search").hidden = true;
  if (e.target === document.body || e.target === document.documentElement)
    focusWindow(null);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu.hidden = $("#search").hidden = true;
  if (e.key === "/" && !e.target.closest("input,textarea")) {
    e.preventDefault();
    search();
  }
});
sync();
tick();
setInterval(tick, 1000);
