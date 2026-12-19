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
    hourCycle: "h23",
  });
  $("#date").textContent = d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  $("#cal").textContent = d.getDate();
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
    row.lastChild.onclick = () => update(items.filter((t) => t !== item));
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
for (const [id, target] of [
  ["#tasks", "#add input"],
  ["#notes", "textarea"],
  ["#cal", "#today"],
]) {
  $(id).onclick = () => {
    $(target).scrollIntoView({ block: "center" });
    $(target).focus();
  };
}
window.addEventListener("storage", (event) => {
  if (!event.key || event.key.startsWith("vista.")) sync();
});
sync();
tick();
setInterval(tick, 1000);
