if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
// Safari may ignore the viewport scale limits. Preserve single-finger vertical scrolling.
for (const event of [
  "gesturestart",
  "gesturechange",
  "touchstart",
  "touchmove",
]) {
  document.addEventListener(
    event,
    (e) => {
      if (e.cancelable && (event.startsWith("gesture") || e.touches.length > 1))
        e.preventDefault();
    },
    { passive: false },
  );
}
const foodIcons = [
  [/orange juice|संतरे का जूस|santra juice/i, "🍊🧃"],
  [/biry?ani|biriyani|बिरयानी/i, "🍛"],
  [/juice|जूस|smoothie/i, "🧃"],
  [/chicken|चिकन/i, "🍗"],
  [/banana|kela|केला|केले/i, "🍌"],
  [/pineapple/i, "🍍"],
  [/apple|सेब/i, "🍎"],
  [/orange|संतरा/i, "🍊"],
  [/mango|आम/i, "🥭"],
  [/grape/i, "🍇"],
  [/watermelon/i, "🍉"],
  [/strawberr/i, "🍓"],
  [/avocado/i, "🥑"],
  [/salad/i, "🥗"],
  [/oats?|porridge|दलिया|curd|yogurt|दही/i, "🥣"],
  [/roti|paratha|naan|chapati|रोटी|पराठा/i, "🫓"],
  [/dal\b|lentil|दाल|curry|rajma|chole/i, "🍲"],
  [/rice|चावल|pulao/i, "🍚"],
  [/paneer|cheese|पनीर/i, "🧀"],
  [/egg|anda|अंड/i, "🥚"],
  [/milk|दूध|lassi/i, "🥛"],
  [/tea\b|chai|coffee|चाय/i, "☕"],
  [/water|पानी/i, "💧"],
  [/bread|toast/i, "🍞"],
  [/sandwich/i, "🥪"],
  [/pizza/i, "🍕"],
  [/burger/i, "🍔"],
  [/pasta/i, "🍝"],
  [/noodle|maggi/i, "🍜"],
  [/fish|salmon/i, "🐟"],
  [/meat|mutton/i, "🥩"],
  [/almond|nut|peanut/i, "🥜"],
  [/potato/i, "🥔"],
  [/tomato/i, "🍅"],
  [/carrot/i, "🥕"],
  [/corn/i, "🌽"],
  [/chocolate/i, "🍫"],
  [/cake/i, "🍰"],
  [/ice cream/i, "🍨"],
  [/soup/i, "🥣"],
  [/honey/i, "🍯"],
  [/dosa|pancake/i, "🥞"],
];
function foodIcon(name) {
  return foodIcons.find(([pattern]) => pattern.test(name))?.[1] || "🍽️";
}
const $ = (s) => document.querySelector(s),
  main = $("main"),
  view = $("section"),
  nav = $("nav"),
  out = $("output");
const esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  icon = (n) => '<i style="--icon:url(/' + n + '.png)"></i>',
  btn = (a, t, c = "") =>
    '<button type="button" class="' +
    c +
    '" data-a="' +
    a +
    '">' +
    t +
    "</button>",
  row = (a, b, c = "") => '<div class="row ' + c + '">' + a + b + "</div>",
  title = (s) => "<h3>" + s + "</h3>",
  card = (s) => '<div class="card">' + s + "</div>",
  line = (a, i, t, d = "") =>
    btn(
      a,
      icon(i) +
        '<span class="grow">' +
        t +
        "<small>" +
        d +
        "</small></span>" +
        icon("chevron-right"),
      "line",
    ),
  field = (n, t, v = "", type = "number", extra = "") =>
    "<label>" +
    t +
    '<input name="' +
    n +
    '" type="' +
    type +
    '" value="' +
    esc(v) +
    '" ' +
    (type === "number" ? 'min="0" step="any" ' : "") +
    extra +
    "></label>",
  submit = (t) => '<button class="primary">' + t + "</button>",
  form = (s, t = "Save changes") => "<form>" + s + submit(t) + "</form>",
  grid = (s, c = "") => '<div class="grid ' + c + '">' + s + "</div>";
const day = (d = new Date()) =>
    new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
  now = () => new Date().toTimeString().slice(0, 5),
  shift = (s, n) => {
    let d = new Date(s + "T12:00");
    d.setDate(d.getDate() + n);
    return day(d);
  },
  num = (n) => (+n || 0).toLocaleString("en-US", { maximumFractionDigits: 1 }),
  cap = (s) => s[0].toUpperCase() + s.slice(1);
const units = {
    kcal: "kcal",
    protein: "g",
    carbs: "g",
    fat: "g",
    fiber: "g",
    sugar: "g",
    sodium: "mg",
    calcium: "mg",
    iron: "mg",
  },
  keys = Object.keys(units),
  types = ["Breakfast", "Lunch", "Dinner", "Snacks"],
  pages = {
    Home: "house",
    Meals: "utensils",
    Progress: "chart-no-axes-column-increasing",
    Goals: "target",
    Settings: "settings",
  };
let data,
  rev,
  oauth,
  geminiStatus,
  page,
  googleId,
  date = day(),
  period = "Day",
  selected,
  toastTimer,
  audio,
  photo;
function toast(s) {
  out.textContent = s;
  out.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (out.hidden = true), 4200);
}
function sound(freq = 630) {
  if (data?.prefs?.sound === false) return;
  try {
    audio ??= new AudioContext();
    let o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.065, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.13);
  } catch {}
}
async function api(a, b = {}) {
  let r = await fetch("/api/" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  let j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
}
function openAccount(j) {
  googleId = j.google || googleId;
  oauth = j.oauth;
  geminiStatus = undefined;
  rev = j.rev;
  date = day();
  selected = null;
  period = "Day";
  data = j.data && {
    goals: {
      kcal: 2000,
      protein: 130,
      carbs: 250,
      fat: 67,
      water: 2.5,
      steps: 10000,
    },
    meals: [],
    weights: [],
    activity: {},
    prefs: { sound: true, notifications: true },
    ...j.data,
  };
  go(data ? "Home" : "Login");
}
async function save(patch, dest = page, msg = "Saved") {
  const updated = { ...data, ...patch };
  let r = await api("save", { data: updated, rev });
  rev = r.rev;
  data = updated;
  sound(950);
  go(dest);
  toast(msg);
}
function auth(sign) {
  const input = (n, t, i, type = "password") =>
    "<label>" +
    icon(i) +
    '<input placeholder="' +
    t +
    '" name="' +
    n +
    '" type="' +
    type +
    '" ' +
    (type === "password"
      ? 'minlength="8" autocomplete="' +
        (sign ? "new" : "current") +
        '-password"'
      : "") +
    (n === "name" ? "" : " required") +
    ">" +
    (type === "password" ? btn("eye", icon("eye")) : "") +
    "</label>";
  return (
    '<img class="hero" alt="CalorieTrack" src="' +
    (sign ? "signup" : "login") +
    '.png"><form>' +
    (sign ? input("name", "Full Name", "user", "text") : "") +
    input("email", "Email", "mail", "email") +
    input("password", "Password", "lock-keyhole") +
    (sign
      ? input("confirm", "Confirm Password", "lock-keyhole") +
        "<p>By creating an account you agree to our " +
        btn("privacy", "Terms & Privacy") +
        "</p>"
      : '<div style="text-align:right">' +
        btn("forgot", "Forgot password?") +
        "</div>") +
    submit(sign ? "Create account" : "Login") +
    "</form>" +
    (sign
      ? '<div class="sep">Already have an account? ' +
        btn("Login", "Login") +
        "</div>"
      : btn("Signup", "Create account", "outline") +
        '<div class="sep">Or login with</div><div id="googleButton" class="row">' +
        btn(
          "google",
          '<img src="google.png" alt="Google"> Continue with Google',
          "row card",
        ) +
        "</div>")
  );
}
const total = (list, k) => list.reduce((s, m) => s + (+m[k] || 0), 0),
  on = (d) =>
    data.meals
      .filter((m) => m.date === d)
      .sort((a, b) => a.time.localeCompare(b.time)),
  pct = (v, g) => Math.round((v / g) * 100),
  bar = (p) =>
    '<div class="track"><div style="width:' +
    Math.min(100, p) +
    '%"></div></div>',
  avatar = () =>
    btn(
      "Profile",
      data.photo
        ? '<img src="' + esc(data.photo) + '">'
        : esc(data.name[0]?.toUpperCase()),
      "avatar",
    );
function meals(list) {
  return card(
    list
      .map((m) =>
        btn(
          "edit/" + m.id,
          '<img alt="" src="' +
            types.indexOf(m.type) +
            '.png"><span class="grow">' +
            m.type +
            "<small>" +
            m.time +
            " · " +
            (m.items?.length
              ? m.items
                  .map(
                    (item) =>
                      foodIcon(item.name) +
                      " " +
                      esc(item.quantity) +
                      " " +
                      esc(item.name),
                  )
                  .join(" · ")
              : foodIcon(m.food) + " " + esc(m.food)) +
            "</small></span><strong>" +
            num(m.kcal) +
            " kcal</strong>" +
            icon("chevron-right"),
          "line",
        ),
      )
      .join("") ||
      '<div class="center space"><p>No meals logged for this day.</p>' +
        btn("Add", "+ Log a meal", "chip space") +
        "</div>",
  );
}
function home() {
  let list = on(day()),
    g = data.goals,
    v = total(list, "kcal"),
    a = data.activity[day()] || {},
    h = new Date().getHours();
  return (
    '<div class="row">' +
    avatar() +
    '<div class="grow"><h2>Good ' +
    (h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening") +
    ", " +
    esc(data.name.split(" ")[0]) +
    " 👋</h2><p>Stay consistent with your goals!</p></div>" +
    btn("Search", icon("search"), "tile") +
    btn("Alerts", icon("bell"), "tile") +
    "</div>" +
    '<div class="row card summary"><img src="bowl.png" alt=""><div class="ring" style="--p:' +
    Math.min(100, pct(v, g.kcal)) +
    '%"><div>' +
    icon("flame") +
    "<strong>" +
    num(v) +
    "</strong><small>/ " +
    num(g.kcal) +
    " kcal</small></div></div><aside><small>Consumed</small>" +
    num(v) +
    " kcal<small>Goal</small>" +
    num(g.kcal) +
    " kcal<small>" +
    (v > g.kcal ? "Over goal" : "Remaining") +
    "</small><strong>" +
    num(Math.abs(g.kcal - v)) +
    " kcal</strong></aside></div>" +
    grid(
      ["protein", "carbs", "fat"]
        .map((k, i) => {
          let n = total(list, k),
            p = pct(n, g[k]);
          return btn(
            "Goals",
            row(
              icon(["biceps-flexed", "wheat", "avocado"][i]) + cap(k),
              "<strong>" + p + "%</strong>",
            ) +
              "<small>" +
              num(n) +
              " g / " +
              num(g[k]) +
              " g</small>" +
              bar(p),
            "card " + (i === 1 ? "orange" : ""),
          );
        })
        .join(""),
      "three",
    ) +
    '<div style="height:10px"></div>' +
    grid(
      ["water", "steps"]
        .map((k, i) =>
          btn(
            "Activity",
            row(
              icon(i ? "footprints" : "droplet") +
                (i ? "Steps" : "Water Intake"),
              "+",
            ) +
              "<small>" +
              num(a[k]) +
              " / " +
              num(g[k]) +
              (i ? "" : " L") +
              "</small>" +
              bar(pct(a[k] || 0, g[k])),
            "card " + (i ? "" : "blue"),
          ),
        )
        .join(""),
    ) +
    row(
      "<h2>Today’s Meals</h2>",
      btn("Add", icon("plus") + " Add meal", "chip"),
      "space",
    ) +
    meals(list)
  );
}
function nutrition(list) {
  return grid(
    keys
      .map((k) =>
        card(
          "<small>" +
            cap(k) +
            "</small><strong>" +
            num(total(list, k)) +
            " " +
            units[k] +
            "</strong>",
        ),
      )
      .join(""),
    "three",
  );
}
const dateInput = (v) =>
  field(
    "date",
    "Date",
    v,
    "date",
    'required max="' + day() + '" min="1000-01-01"',
  );
function history() {
  let start = date,
    end = date;
  if (period === "Week") {
    start = shift(date, -((new Date(date + "T12:00").getDay() + 6) % 7));
    end = shift(start, 6);
  }
  if (period === "Month") {
    start = date.slice(0, 7) + "-01";
    let d = new Date(start + "T12:00");
    d.setMonth(d.getMonth() + 1);
    end = shift(day(d), -1);
  }
  if (period === "Year") {
    start = date.slice(0, 4) + "-01-01";
    end = date.slice(0, 4) + "-12-31";
  }
  let list = data.meals.filter((m) => m.date >= start && m.date <= end),
    days = [...new Set(list.map((m) => m.date))].sort().reverse();
  let buckets =
      period === "Year"
        ? Array.from(
            { length: 12 },
            (_, i) => start.slice(0, 5) + String(i + 1).padStart(2, "0"),
          )
        : Array.from(
            {
              length:
                Math.round((Date.parse(end) - Date.parse(start)) / 86400000) +
                1,
            },
            (_, i) => shift(start, i),
          ),
    vals = buckets.map((s) =>
      total(
        list.filter((m) => m.date.startsWith(s)),
        "kcal",
      ),
    );
  return (
    '<div class="tabs">' +
    ["Day", "Week", "Month", "Year"]
      .map((x) => btn("period/" + x, x, x === period ? "active" : ""))
      .join("") +
    "</div>" +
    row(
      btn("prev", "‹ Previous"),
      " " + btn("today", "Today") + btn("next", "Next ›"),
    ) +
    dateInput(date) +
    (period === "Day"
      ? ""
      : card(
          "<strong>" +
            start +
            " – " +
            end +
            "</strong><small>Calories by " +
            (period === "Year" ? "month" : "day") +
            '</small><div class="chart">' +
            vals
              .map(
                (v, i) =>
                  '<button data-a="bucket/' +
                  buckets[i] +
                  '" title="' +
                  buckets[i] +
                  " · " +
                  num(v) +
                  ' kcal" style="height:' +
                  (v / Math.max(1, ...vals)) * 100 +
                  '%"></button>',
              )
              .join("") +
            "</div>",
        )) +
    title("Total nutrition · " + list.length + " meals") +
    nutrition(list) +
    btn("Add", "+ Add meal", "primary") +
    (days
      .map(
        (d) =>
          title(d + " · " + num(total(on(d), "kcal")) + " kcal") + meals(on(d)),
      )
      .join("") || meals([]))
  );
}
let mealItems = [];
function breakdown() {
  if (!mealItems.length) return "";
  return (
    row(
      "<h3>Foods · " + mealItems.length + "</h3>",
      '<strong id="sumKcal">' +
        num(total(mealItems, "kcal")) +
        " kcal</strong>",
    ) +
    mealItems
      .map(
        (item, i) =>
          '<article class="foodCard card">' +
          row(
            '<div class="grow"><strong>' +
              foodIcon(item.name) +
              " " +
              esc(item.name) +
              "</strong><small>" +
              esc(item.quantity) +
              "</small></div>",
            "<strong data-cal>" + num(item.kcal) + " kcal</strong>",
          ) +
          '<div class="macros">' +
          ["protein", "carbs", "fat"]
            .map(
              (k) =>
                "<span>" +
                cap(k) +
                ' <b data-macro="' +
                k +
                '">' +
                num(item[k]) +
                "g</b></span>",
            )
            .join("") +
          "</div>" +
          "<details><summary>All nutrients & edit</summary>" +
          grid(
            keys
              .map(
                (k) =>
                  "<label>" +
                  cap(k) +
                  " (" +
                  units[k] +
                  ')<input type="number" min="0" required step="any" data-index="' +
                  i +
                  '" data-key="' +
                  k +
                  '" value="' +
                  item[k] +
                  '"></label>',
              )
              .join(""),
          ) +
          "</details></article>",
      )
      .join("")
  );
}
function refreshTotals(f) {
  $("#manual").hidden = !!mealItems.length;
  for (const k of keys) {
    const input = f.elements[k];
    input.readOnly = mealItems.length > 0;
    input.value = mealItems.length ? +total(mealItems, k).toFixed(2) : "";
  }
  if (mealItems.length)
    $("#sumKcal").textContent = num(total(mealItems, "kcal")) + " kcal";
}
function editor() {
  mealItems = structuredClone(selected?.items || []);
  let m = selected || {},
    type =
      m.type ||
      types[
        new Date().getHours() < 11 ? 0 : new Date().getHours() < 16 ? 1 : 2
      ];
  return (
    form(
      grid(
        dateInput(m.date || date) +
          field("time", "Time", m.time || now(), "time", "required"),
        "mealDate",
      ) +
        '<select name="type">' +
        types
          .map(
            (t) =>
              "<option " +
              (type === t ? "selected" : "") +
              ">" +
              t +
              "</option>",
          )
          .join("") +
        '</select><label>What did you eat?<textarea rows="3" name="food" required maxlength="800" placeholder="2 roti, 1 bowl dal and a cup of curd">' +
        esc(m.food) +
        "</textarea></label>" +
        '<div class="row voice">' +
        btn("voice", icon("mic") + " Voice typing", "chip") +
        '<button type="button" hidden data-a="cancelVoice">Cancel</button></div><small>Tap to record up to 60 seconds. Stop to transcribe with Google Gemini and automatically estimate each food using your saved Gemini API key.</small>' +
        btn("estimate", "Calculate each food", "outline") +
        '<p>Your meal description is sent to Google Gemini using your own saved API key. Review portions and edit nutrients before saving.</p><div id="foods">' +
        breakdown() +
        '</div><details id="manual" ' +
        (mealItems.length ? "hidden" : selected ? "open" : "") +
        '><summary>Enter nutrition manually</summary><p id="portions" class="space">' +
        esc(m.portions) +
        "</p>" +
        grid(
          keys
            .map((k, i) =>
              field(
                k,
                cap(k) + (i ? " (" + units[k] + ")" : ""),
                m[k] ?? "",
                "number",
                mealItems.length ? "readonly" : i < 4 ? "required" : "",
              ),
            )
            .join(""),
        ) +
        "</details>",
      "Save meal",
    ) + (selected ? btn("delete", "Delete meal", "outline danger") : "")
  );
}
function settings() {
  return (
    title("Account & Profile") +
    card(
      line("Profile", "user", "Profile", "Photo, name and weight history") +
        line("Goals", "target", "Daily goals") +
        line("Security", "lock-keyhole", "Security", "Change password"),
    ) +
    title("AI & Gemini") +
    card(
      line(
        "Gemini API",
        "lock-keyhole",
        "Gemini API",
        "Your own API key for calorie estimates & voice typing",
      ),
    ) +
    title("Notifications & Reminders") +
    card(
      Object.entries({
        notifications: ["bell", "Notifications", "In-app updates"],
        dark: ["moon", "Dark Mode"],
        sound: ["volume-2", "Button sounds"],
        reminders: ["calendar", "Reminders", "While CalorieTrack is open"],
        water: ["droplet", "Water Reminder", "Every hour"],
        meal: ["utensils", "Meal Logging Reminder", "At 9 am, 1 pm and 8 pm"],
      })
        .map(
          ([k, [i, t, d]]) =>
            '<label class="line">' +
            icon(i) +
            '<span class="grow">' +
            t +
            "<small>" +
            (d || "") +
            '</small></span><input type="checkbox" name="' +
            k +
            '" ' +
            (data.prefs[k] ? "checked" : "") +
            "></label>",
        )
        .join(""),
    ) +
    title("Health & Data") +
    card(
      line("Activity", "heart-pulse", "Water & steps") +
        line("Weight", "scale", "Weight log") +
        line(
          "export",
          "download",
          "Export health data",
          "Download JSON for manual transfer",
        ) +
        line("privacy", "shield", "Privacy") +
        line(
          "Sync",
          "heart-pulse",
          "Sync fitness data",
          "Import a CSV of daily steps and water",
        ) +
        line("logout", "log-out", "Log out"),
    )
  );
}
function geminiSettings() {
  const status = geminiStatus;
  return (
    card(
      "<h3>Your Gemini connection</h3><p>Calorie estimates and voice typing use only your own Gemini API key.</p>" +
        (!status
          ? "<p>Loading connection…</p>"
          : status.configured
            ? "<p><strong>Validated successfully</strong><br>Last checked: " +
              esc(new Date(status.validated).toLocaleString()) +
              "</p>" +
              '<label>Saved API key<input id="savedGeminiKey" type="password" readonly autocomplete="off" value="' +
              esc(status.masked) +
              '"></label>' +
              btn("gemini-reveal", "Show saved key", "outline") +
              btn("gemini-check", "Recheck saved key", "outline") +
              btn("gemini-delete", "Remove saved key", "outline danger")
            : "<p>No API key saved yet.</p>") +
        "<p><small>Model: " +
        esc(status?.model || "gemini-3.5-flash-lite") +
        "</small></p>",
    ) +
    card(
      form(
        field(
          "geminiKey",
          status?.configured ? "Replace API key" : "Gemini API key",
          "",
          "password",
          'required maxlength="512" autocomplete="off" spellcheck="false" autocapitalize="none"',
        ) +
          '<p id="geminiFeedback" role="status" aria-live="polite">The key is saved only after a successful test request.</p>',
        "Validate & save key",
      ),
    ) +
    card(
      "<h3>How to get a Gemini API key</h3><ol>" +
        '<li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio → API keys</a> and sign in with your Google account.</li>' +
        "<li>Create or select a project, accept the terms, then create and copy an API key.</li>" +
        "<li>Check that the project has free-tier access. Paste the key above and select Validate & save key.</li></ol>" +
        "<p>Free-tier availability and rate limits depend on Google, your project and region. Keep your project on the free tier to avoid paid usage. This app cannot change or verify your Google billing plan.</p>" +
        '<p><a href="https://ai.google.dev/gemini-api/docs/pricing" target="_blank" rel="noopener noreferrer">Free-tier pricing & limits</a> · <a href="https://ai.google.dev/gemini-api/docs/api-key" target="_blank" rel="noopener noreferrer">API key setup help</a></p>' +
        "<p><small>Your key is encrypted on this server and isolated to your account. Meal text and voice recordings are sent to Google for processing. Google may use free-tier content to improve its products.</small></p>",
    )
  );
}
function weights() {
  return (
    title("Weight history") +
    card(
      data.weights
        .map((w) =>
          row(
            "<span>" +
              w.date +
              " · " +
              w.time +
              "</span><strong>" +
              num(w.kg) +
              " kg</strong>",
            btn("remove/" + w.id, icon("trash-2"), "danger"),
            "line",
          ),
        )
        .join("") || "<p>No weight entries yet.</p>",
    )
  );
}
function profile() {
  let w = data.weights[0]?.kg,
    t = data.goals.target;
  return (
    row(
      avatar() +
        '<div class="grow"><h2>' +
        esc(data.name) +
        "</h2><p>CalorieTrack Member</p></div>",
      btn("Edit", icon("pencil") + " Edit profile", "chip"),
    ) +
    title("Personal goal") +
    card(
      row(
        "<strong>" +
          (t && w
            ? (t > w ? "Gain " : t < w ? "Lose " : "Maintain ") +
              num(t === w ? w : Math.abs(t - w)) +
              " kg"
            : "Set your weight goal") +
          "</strong>",
        btn("Goals", "Edit goals", "chip"),
      ),
    ) +
    '<div class="space">' +
    grid(
      [
        ["Current weight", w, "kg"],
        ["Target weight", t, "kg"],
        ["Height", data.height, "cm"],
        ["Age", data.age, "years"],
        ["Daily calories", data.goals.kcal, "kcal"],
        ["Active days", new Set(data.meals.map((m) => m.date)).size, "days"],
      ]
        .map(([k, v, u]) =>
          card(
            "<small>" +
              k +
              "</small><strong>" +
              (v ? num(v) + " " + u : "—") +
              "</strong>",
          ),
        )
        .join(""),
      "three",
    ) +
    "</div>" +
    btn("Weight", "+ Log weight", "primary") +
    weights()
  );
}
function content() {
  const a = data.activity[day()] || {},
    w = data.weights[0];
  switch (page) {
    case "Home":
      return home();
    case "Add":
      return editor();
    case "Meals":
    case "Progress":
      return (
        (page === "Progress"
          ? card(
              line(
                "Weight",
                "scale",
                "Weight history",
                w ? num(w.kg) + " kg" : "Log your first weight",
              ),
            )
          : "") + history()
      );
    case "Settings":
      return settings();
    case "Gemini API":
      return geminiSettings();
    case "Profile":
      return profile();
    case "Edit":
      photo = data.photo;
      return form(
        '<div id="preview">' +
          avatar() +
          "</div>" +
          field("photo", "Profile photo", "", "file", 'accept="image/*"') +
          field(
            "name",
            "Full name",
            data.name,
            "text",
            'required maxlength="60"',
          ) +
          grid(
            field("height", "Height (cm)", data.height) +
              field("age", "Age", data.age),
          ),
      );
    case "Goals":
      return form(
        grid(
          ["kcal", "protein", "carbs", "fat", "water", "steps", "target"]
            .map((k, i) =>
              field(
                k,
                [
                  "Calories (kcal)",
                  "Protein (g)",
                  "Carbs (g)",
                  "Fat (g)",
                  "Water (L)",
                  "Steps",
                  "Target weight (kg)",
                ][i],
                data.goals[k],
                "number",
                i < 6 ? "required" : "",
              ),
            )
            .join(""),
        ) +
          btn(
            "Weight",
            "Current weight · " + (w ? num(w.kg) + " kg" : "Log weight"),
            "chip",
          ),
        "Save goals",
      );
    case "Weight":
      return (
        form(
          field("kg", "Weight (kg)", "", "number", "required") +
            dateInput(day()),
          "Log weight",
        ) + weights()
      );
    case "Sync":
      return card(
        "<p>Import daily totals from a fitness export with these columns. Matching dates will be replaced.</p><pre>date,steps,water_l<br>2026-01-15,6500,1.5</pre>" +
          field("csv", "Choose CSV", "", "file", 'accept=".csv"'),
      );
    case "Activity":
      return form(
        field("water", "Water today (L)", a.water || 0) +
          btn("glass", "+ 250 ml", "chip") +
          field("steps", "Steps today", a.steps || 0),
      );
    case "Security":
      return oauth
        ? "<p>Manage your password through your Google account.</p>"
        : form(
            ["current", "password", "confirm"]
              .map((k, i) =>
                field(
                  k,
                  ["Current password", "New password", "Confirm password"][i],
                  "",
                  "password",
                  'required minlength="8"',
                ),
              )
              .join(""),
            "Change password",
          ) +
            card(
              "<p>Enter your current password above to generate a single-use recovery code. A new code or password change invalidates the old code.</p>" +
                btn("recovery", "Generate recovery code", "outline") +
                '<strong id="code" style="overflow-wrap:anywhere"></strong>',
            );
    case "Search":
      return (
        field("search", "Search all meals", "", "search") +
        '<div id="matches">' +
        meals(data.meals) +
        "</div>"
      );
    case "Alerts":
      return card(
        line(
          "Settings",
          "bell",
          "Notification settings",
          data.prefs.notifications ? "On" : "Off",
        ) +
          line(
            "Goals",
            "target",
            num(total(on(day()), "kcal")) +
              " of " +
              num(data.goals.kcal) +
              " kcal today",
          ) +
          line("Activity", "droplet", num(a.water) + " L of water today"),
      );
  }
}
function go(p) {
  cancelVoice?.();
  page = p;
  out.hidden = true;
  main.classList.toggle("dark", !!data?.prefs.dark);
  view.className = data ? "" : "auth";
  view.innerHTML = data
    ? '<img class="logo" src="logo.png" alt="CalorieTrack">' +
      (p === "Home"
        ? ""
        : '<div class="row"><button class="tile" data-a="back" aria-label="Back">' +
          icon("arrow-left") +
          "</button><h2>" +
          ({
            Add: selected ? "Edit meal" : "Add meal",
            Edit: "Edit profile",
            Weight: "Weight log",
          }[p] || p) +
          '</h2><div style="width:39px"></div></div><br>') +
      content()
    : p === "Reset"
      ? "<br><br><h2>Reset password</h2><p>Use the code you saved in Settings → Security.</p>" +
        form(
          field("email", "Email", "", "email", "required") +
            field("code", "Recovery code", "", "text", "required") +
            field(
              "password",
              "New password",
              "",
              "password",
              'required minlength="8"',
            ) +
            field("confirm", "Confirm password", "", "password", "required"),
          "Reset password",
        ) +
        btn("Login", "Back to login")
      : auth(p === "Signup");
  nav.innerHTML = data
    ? Object.entries(pages)
        .map(([k, i]) => btn(k, icon(i) + k, p === k ? "active" : ""))
        .join("")
    : "";
  view.scrollTop = 0;
  if (p === "Login" && googleId) {
    const init = () => {
      if (!$("#googleButton")) return;
      google.accounts.id.initialize({
        client_id: googleId,
        callback: (r) =>
          api("google", { credential: r.credential })
            .then(openAccount)
            .catch((e) => toast(e.message)),
      });
      $("#googleButton").innerHTML = "";
      google.accounts.id.renderButton($("#googleButton"), {
        size: "large",
        text: "continue_with",
      });
    };
    if (window.google?.accounts?.id) init();
    else {
      let s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = init;
      document.head.append(s);
    }
  }
}
document.onclick = async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (!stopVoice) sound();
  if (!b.dataset.a) return;
  let [a, id] = b.dataset.a.split("/");
  try {
    switch (a) {
      case "Gemini API":
        go(a);
        geminiStatus = await api("gemini-status");
        if (page === "Gemini API") go(page);
        break;
      case "gemini-reveal": {
        const input = $("#savedGeminiKey");
        if (input.type === "text") {
          input.type = "password";
          input.value = geminiStatus.masked;
          b.textContent = "Show saved key";
        } else {
          b.disabled = true;
          try {
            const result = await api("gemini-reveal");
            if (input.isConnected) {
              input.type = "text";
              input.value = result.key;
              b.textContent = "Hide saved key";
            }
          } finally {
            b.disabled = false;
          }
        }
        break;
      }
      case "gemini-check":
      case "gemini-delete":
        b.disabled = true;
        try {
          geminiStatus = await api(a);
          if (page === "Gemini API") go(page);
          toast(
            a === "gemini-delete"
              ? "API key removed"
              : "Gemini key validated successfully",
          );
        } finally {
          b.disabled = false;
        }
        break;
      case "eye": {
        let i = b.previousElementSibling;
        i.type = i.type === "password" ? "text" : "password";
        break;
      }
      case "forgot":
        go("Reset");
        break;
      case "recovery": {
        let r = await api("recovery", { current: $("[name=current]").value });
        $("#code").textContent = r.code;
        break;
      }
      case "privacy":
        alert(
          "For personal tracking only. Nutrition estimates can vary. Your account and logs are stored on this local server. AI estimates and voice typing send meal text and recordings to Google Gemini using your own saved API key. Google may use free-tier content to improve its products.",
        );
        break;
      case "google":
        toast(
          googleId
            ? "Google sign-in is loading"
            : "Google sign-in needs a Google client ID on this server.",
        );
        break;
      case "logout":
        await api("logout");
        openAccount(await api("state"));
        break;
      case "back":
        go(
          {
            Edit: "Profile",
            Security: "Settings",
            "Gemini API": "Settings",
            Weight: "Profile",
            Add: "Meals",
            Profile: "Settings",
          }[page] || "Home",
        );
        break;
      case "Add":
        selected = null;
        if (page === "Home") date = day();
        go(a);
        break;
      case "edit":
        selected = data.meals.find((m) => m.id === id);
        go("Add");
        break;
      case "delete":
        if (confirm("Delete this meal?"))
          await save(
            { meals: data.meals.filter((m) => m.id !== selected.id) },
            "Meals",
            "Meal deleted",
          );
        break;
      case "remove":
        if (confirm("Remove this weight entry?"))
          await save({ weights: data.weights.filter((m) => m.id !== id) });
        break;
      case "glass":
        $("input[name=water]").value = +$("input[name=water]").value + 0.25;
        break;
      case "voice":
        return dictate(b);
      case "cancelVoice":
        return cancelVoice?.();
      case "estimate": {
        let f = b.form,
          food = f.food.value.trim();
        if (!food) return toast("Describe your meal first");
        f.querySelector("[data-a=voice]").disabled = true;
        b.disabled = true;
        b.textContent = "Estimating…";
        f.querySelector(".primary").disabled = true;
        try {
          let v = await api("estimate", { food });
          if (!b.isConnected || food !== f.food.value.trim()) return;
          mealItems = v.items;
          $("#foods").innerHTML = breakdown();
          refreshTotals(f);
          $("#portions").textContent = "";
          $("#foods").scrollIntoView({ behavior: "smooth", block: "start" });
          sound(980);
        } finally {
          b.disabled = false;
          b.form.querySelector("[data-a=voice]").disabled = false;
          b.textContent = "Calculate each food";
          f.querySelector(".primary").disabled = false;
        }
        break;
      }
      case "period":
        period = id;
        go(page);
        break;
      case "bucket":
        period = id.length === 7 ? "Month" : "Day";
        date = id.length === 7 ? id + "-01" : id;
        if (date > day()) date = day();
        go(page);
        break;
      case "today":
        date = day();
        period = "Day";
        go(page);
        break;
      case "prev":
      case "next": {
        let n = a === "prev" ? -1 : 1,
          d = new Date(date + "T12:00");
        if (period === "Month") {
          d.setDate(1);
          d.setMonth(d.getMonth() + n);
          date = day(d);
        } else if (period === "Year") {
          date = d.getFullYear() + n + "-01-01";
        } else date = shift(date, n * (period === "Week" ? 7 : 1));
        if (date > day()) date = day();
        go(page);
        break;
      }
      case "export": {
        let link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
          }),
        );
        link.download = "CalorieTrack-" + day() + ".json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        break;
      }
      default:
        if (a === "Progress") period = "Week";
        if (a === "Meals") period = "Day";
        go(a);
    }
  } catch (err) {
    toast(err.message);
  }
};
document.oninput = (e) => {
  const t = e.target;
  if (t.name === "food" && mealItems.length) {
    mealItems = [];
    $("#foods").innerHTML = "";
    refreshTotals(t.form);
  }
  if (t.dataset.key) {
    const item = mealItems[t.dataset.index],
      k = t.dataset.key;
    item[k] = +t.value;
    const card = t.closest("article");
    card.querySelector("[data-cal]").textContent = num(item.kcal) + " kcal";
    const macro = card.querySelector('[data-macro="' + k + '"]');
    if (macro) macro.textContent = num(item[k]) + "g";
    refreshTotals(t.form);
  }

  if (e.target.name === "search")
    $("#matches").innerHTML = meals(
      data.meals.filter((m) =>
        (m.food + m.type + m.date)
          .toLowerCase()
          .includes(e.target.value.toLowerCase()),
      ),
    );
};
document.onchange = async (e) => {
  let t = e.target;
  try {
    if (t.type === "checkbox") {
      sound();
      let scroll = view.scrollTop;
      await save({ prefs: { ...data.prefs, [t.name]: t.checked } });
      view.scrollTop = scroll;
    }
    if (
      t.name === "date" &&
      ["Meals", "Progress"].includes(page) &&
      t.value &&
      t.validity.valid
    ) {
      date = t.value;
      go(page);
    }
    if (t.name === "csv" && t.files.length) {
      let [head, ...rows] = (await t.files[0].text()).trim().split(/\r?\n/);
      if (head.trim() !== "date,steps,water_l" || !rows.length)
        throw Error("Check CSV headers and rows");
      let activity = { ...data.activity };
      for (let r of rows) {
        let [d, n, l] = r.split(",");
        if (
          !/^\d{4}-\d\d-\d\d$/.test(d) ||
          day(new Date(d + "T12:00")) !== d ||
          d > day() ||
          !/^\d+$/.test(n) ||
          !/^\d+(\.\d+)?$/.test(l)
        )
          throw Error("Invalid row " + r);
        activity[d] = { steps: +n, water: +l };
      }
      if (
        confirm("Import " + rows.length + " days and replace matching totals?")
      )
        await save({ activity }, "Home");
    }
    if (t.name === "photo" && t.files.length) {
      let img = await createImageBitmap(t.files[0]),
        c = document.createElement("canvas"),
        s = Math.min(img.width, img.height);
      c.width = c.height = 320;
      c.getContext("2d").drawImage(
        img,
        (img.width - s) / 2,
        (img.height - s) / 2,
        s,
        s,
        0,
        0,
        320,
        320,
      );
      photo = c.toDataURL("image/jpeg", 0.85);
      $("#preview").innerHTML = '<img class="avatar" src="' + photo + '">';
    }
  } catch (err) {
    toast(err.message);
  }
};
document.addEventListener(
  "invalid",
  (e) => {
    const group = e.target.closest("details");
    if (group) group.open = true;
  },
  true,
);
document.onsubmit = async (e) => {
  e.preventDefault();
  let f = e.target,
    b = f.querySelector(".primary"),
    v = Object.fromEntries(new FormData(f));
  if (b.disabled) return;
  b.disabled = true;
  try {
    if (v.confirm !== undefined && v.confirm !== v.password)
      throw Error("Passwords do not match");
    if (v.name !== undefined) v.name = v.name.trim();
    switch (page) {
      case "Gemini API": {
        const feedback = $("#geminiFeedback");
        feedback.textContent = "Validating with Gemini…";
        b.textContent = "Validating…";
        try {
          geminiStatus = await api("gemini-save", { key: v.geminiKey });
          if (page === "Gemini API") {
            go(page);
            toast("Gemini key validated and saved");
          }
        } catch (err) {
          feedback.textContent = err.message;
        } finally {
          b.textContent = "Validate & save key";
        }
        break;
      }
      case "Reset":
        await api("reset", v);
        go("Login");
        toast("Password reset. Sign in again.");
        break;
      case "Signup":
      case "Login":
        openAccount(await api(page.toLowerCase(), v));
        break;
      case "Security":
        await api("password", v);
        go("Settings");
        toast("Password changed");
        break;
      case "Edit":
        if (!v.name) throw Error("Enter a name");
        await save({ ...v, photo }, "Profile");
        break;
      case "Activity":
        await save(
          {
            activity: {
              ...data.activity,
              [day()]: { water: +v.water, steps: +v.steps },
            },
          },
          "Home",
        );
        break;
      case "Goals":
        for (let k in v) {
          if (!v[k] && k === "target") continue;
          if (+v[k] <= 0) throw Error("Goals must be positive");
          v[k] = +v[k];
        }
        await save({ goals: v }, "Home");
        break;
      case "Weight":
        if (+v.kg <= 0) throw Error("Enter a positive weight");
        await save({
          weights: [
            { ...v, time: now(), id: crypto.randomUUID() },
            ...data.weights,
          ].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
        });
        break;
      case "Add":
        if (!v.food.trim()) throw Error("Enter your meal");
        keys.forEach(
          (k) =>
            (v[k] = mealItems.length ? +total(mealItems, k).toFixed(2) : +v[k]),
        );
        date = v.date;
        period = "Day";
        await save(
          {
            meals: [
              {
                ...v,
                items: mealItems,
                id: selected?.id || crypto.randomUUID(),
                portions: $("#portions").textContent,
              },
              ...data.meals.filter((m) => m.id !== selected?.id),
            ],
          },
          date === day() ? "Home" : "Meals",
          data.prefs.notifications
            ? "Meal saved · " + num(v.kcal) + " kcal"
            : "Saved",
        );
        break;
    }
  } catch (err) {
    toast(err.message);
  } finally {
    b.disabled = false;
  }
};
let last = "";
setInterval(() => {
  if (!data) return;
  let p = data.prefs,
    t = now();
  if (!p.notifications || !p.reminders || t === last) return;
  last = t;
  let msg = [];
  if (p.water && t.endsWith(":00")) msg.push("Time for water");
  if (p.meal && ["09:00", "13:00", "20:00"].includes(t))
    msg.push("Log your meal");
  if (msg.length) {
    toast(msg.join(" · "));
    sound();
  }
}, 15000);
api("state")
  .then(openAccount)
  .catch((e) => toast(e.message));
