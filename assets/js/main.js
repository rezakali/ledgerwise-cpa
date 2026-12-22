/* Ledgerwise CPA — concept site by Ember Codes. No libraries, no tracking. */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  root.classList.remove("no-js"); root.classList.add("js");
  function q(s, c) { return (c || d).querySelector(s); }
  function qa(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function usd(n, cents) { var v = Math.abs(n); return (n < 0 ? "−" : "") + "$" + v.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); }
  function data(id) { var el = d.getElementById(id); return el ? JSON.parse(el.textContent) : null; }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var today = new Date(); today.setHours(0, 0, 0, 0);
  function parse(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function daysTo(s) { return Math.round((parse(s) - today) / 864e5); }
  function leftText(n) { return n < 0 ? "Passed" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : n + " days left"; }

  var y = q("#year"); if (y) y.textContent = new Date().getFullYear();

  /* toast */
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = d.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); d.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove("on"); }, 2600);
  }

  /* menu */
  var mb = q(".menu-btn"), nav = q("#nav");
  if (mb && nav) {
    mb.addEventListener("click", function () { var o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); mb.focus(); } });
  }

  /* reveal */
  var rv = qa(".rv");
  if ("IntersectionObserver" in window && rv.length) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* count-up figures */
  var figs = qa("[data-count]");
  if ("IntersectionObserver" in window && figs.length) {
    var fo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; fo.unobserve(e.target);
        var el = e.target, end = +el.getAttribute("data-count"), pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "", t0 = null;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1100), v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = pre + v.toLocaleString("en-US") + suf; if (k < 1) requestAnimationFrame(step); }
        requestAnimationFrame(step);
      });
    }, { threshold: .6 });
    figs.forEach(function (el) { fo.observe(el); });
  }

  /* .ics files */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function icsDate(dt, allDay) { return dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()) + (allDay ? "" : "T" + pad(dt.getHours()) + pad(dt.getMinutes()) + "00"); }
  function ics(title, desc, start, mins, file) {
    var allDay = !mins, end = new Date(start.getTime() + (allDay ? 864e5 : mins * 6e4));
    var body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ledgerwise CPA concept//EN", "BEGIN:VEVENT", "UID:" + Date.now() + "@ledgerwisecpa.com", "DTSTAMP:" + icsDate(new Date()) ,
      (allDay ? "DTSTART;VALUE=DATE:" : "DTSTART:") + icsDate(start, allDay), (allDay ? "DTEND;VALUE=DATE:" : "DTEND:") + icsDate(end, allDay),
      "SUMMARY:" + title, "DESCRIPTION:" + desc, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var a = d.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" })); a.download = file || "ledgerwise.ics";
    d.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* deadlines: top bar, calendar pages, full list */
  var DL = data("deadlines-data") || [];
  var upcoming = DL.filter(function (x) { return daysTo(x.date) >= 0; });
  var nextDl = upcoming[0];
  var bar = q("[data-next-deadline]");
  if (bar && nextDl) {
    var nd = parse(nextDl.date), n = daysTo(nextDl.date);
    bar.innerHTML = '<span class="l">Next tax deadline: </span><span class="s">Next: </span><b>' + "" + MONTHS[nd.getMonth()] + " " + nd.getDate() + "</b> · " + nextDl.short + " · <b>" + leftText(n).toLowerCase() + "</b>";
  }
  var cal = q("[data-cal]");
  if (cal) {
    var shown = 0;
    qa(".cal-page", cal).forEach(function (p) {
      var n = daysTo(p.getAttribute("data-date"));
      if (n < 0 || shown >= 4) { p.hidden = true; return; }
      if (shown === 0) { p.classList.add("next"); var b = d.createElement("span"); b.className = "badge"; b.textContent = "NEXT UP"; p.appendChild(b); }
      q(".left", p).textContent = leftText(n); shown++;
    });
  }
  var dlist = q("[data-deadlines]");
  if (dlist) {
    var marked = false;
    qa("li", dlist).forEach(function (li) {
      var s = li.getAttribute("data-date"), n = daysTo(s);
      q(".left", li).textContent = leftText(n);
      if (n < 0) li.classList.add("past");
      else if (!marked) { li.classList.add("next"); marked = true; }
      q(".ics", li).addEventListener("click", function () { ics(li.getAttribute("data-title"), "Reminder from the Ledgerwise CPA concept site. Check IRS.gov for any changes.", parse(s), 0, "deadline-" + s + ".ics"); toast("Calendar file downloaded"); });
    });
  }

  /* services: folder tabs */
  var tabs = qa('[role="tab"]');
  if (tabs.length) {
    var select = function (t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; d.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); history.replaceState(null, "", "#" + t.getAttribute("data-key")); });
      t.addEventListener("keydown", function (e) {
        var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (e.key === "Home") { e.preventDefault(); select(tabs[0], true); }
        else if (e.key === "End") { e.preventDefault(); select(tabs[tabs.length - 1], true); }
        else if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
      });
    });
    var h = location.hash.slice(1), start = tabs.filter(function (t) { return t.getAttribute("data-key") === h; })[0];
    if (start) select(start);
  }

  /* bookkeeping monthly / annual */
  var bill = qa(".bill button");
  bill.forEach(function (b) {
    b.addEventListener("click", function () {
      var yr = b.getAttribute("data-bill") === "year";
      bill.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      qa("[data-month]").forEach(function (el) { var m = +el.getAttribute("data-month"); el.textContent = usd(yr ? Math.round(m * 0.9) : m); });
      qa(".plan .per").forEach(function (el) { el.textContent = yr ? "a month, billed yearly (save 10%)" : "a month, billed monthly"; });
    });
  });

  /* pricing: quote builder */
  var qf = q("#quote");
  if (qf) {
    var lines = q("#q-lines"), totEl = q("#q-total"), last = {};
    var draw = function () {
      var rows = [], total = 0;
      qa("[data-item]", qf).forEach(function (el) {
        var name = el.getAttribute("data-item"), price = +el.getAttribute("data-price"), free = +(el.getAttribute("data-free") || 0), count;
        if (el.type === "checkbox") count = el.checked ? 1 : 0;
        else if (el.tagName === "OUTPUT") count = Math.max(0, +el.value - free);
        else count = 1;
        if (!count) return;
        var amt = price * count; total += amt;
        rows.push({ k: name, label: name + (count > 1 ? " × " + count : ""), amt: amt });
      });
      lines.innerHTML = rows.map(function (r) { return '<li data-k="' + r.k + '"' + (last[r.k] !== r.amt ? ' class="new"' : "") + "><span>" + r.label + "</span><span>" + usd(r.amt, true) + "</span></li>"; }).join("");
      last = {}; rows.forEach(function (r) { last[r.k] = r.amt; });
      totEl.textContent = usd(total, true);
      var go = q("#q-book"); if (go) go.href = "book.html?type=dropoff&quote=" + total;
    };
    qa(".stepper", qf).forEach(function (s) {
      var out = q("output", s), min = +(s.getAttribute("data-min") || 0), max = +(s.getAttribute("data-max") || 20);
      qa("button", s).forEach(function (b) {
        b.addEventListener("click", function () { out.value = Math.min(max, Math.max(min, +out.value + +b.getAttribute("data-step"))); out.textContent = out.value; draw(); });
      });
    });
    qf.addEventListener("change", draw);
    draw(); last = {}; qa("li", lines).forEach(function (li) { li.classList.remove("new"); });
    draw();
  }

  /* tax tools: 2026 bracket estimator */
  var est = q("#estimator");
  if (est) {
    var TAX = data("tax-data");
    var COLORS = ["#CFE4D8", "#9CCAB2", "#5FA889", "#0B6B4C", "#F3DD55", "#E39A55", "#A8352A"];
    var num = function (name) { var v = (est.elements[name].value || "").replace(/[^0-9.]/g, ""); return v ? +v : 0; };
    var calc = function () {
      var st = est.elements.status.value, b = TAX.brackets[st], sd = TAX.standard[st];
      var income = num("income"), pre = num("pretax"), withheld = num("withheld"), item = num("itemized");
      var useItem = est.elements.ded.value === "item";
      q("#itemized-wrap").hidden = !useItem;
      var ded = useItem ? item : sd, agi = Math.max(0, income - pre), taxable = Math.max(0, agi - ded);
      var tax = 0, lo = 0, marg = b[0][1], parts = [];
      for (var i = 0; i < b.length; i++) {
        var hi = b[i][0] === null ? Infinity : b[i][0], slice = Math.max(0, Math.min(taxable, hi) - lo);
        if (slice > 0) { tax += slice * b[i][1]; marg = b[i][1]; }
        parts.push(slice); lo = hi;
      }
      tax = Math.round(tax);
      var bal = withheld - tax;
      q("#o-ded-label").textContent = useItem ? "Itemized deductions" : "Standard deduction";
      q("#o-agi").textContent = usd(agi); q("#o-ded").textContent = "−" + usd(ded); q("#o-taxable").textContent = usd(taxable);
      q("#o-tax").textContent = usd(tax); q("#o-marg").textContent = Math.round(marg * 100) + "%";
      q("#o-eff").textContent = (income ? (tax / income * 100).toFixed(1) : "0.0") + "%";
      var big = q("#o-bal"), lab = q("#o-bal-label");
      big.textContent = usd(Math.abs(bal)); big.className = "big-fig " + (bal >= 0 ? "pos" : "neg");
      lab.textContent = bal >= 0 ? "Estimated refund" : "Estimated amount you'd owe";
      var segs = qa(".brk-bar i"), keys = qa(".brk-key li");
      segs.forEach(function (s, k) { s.style.flexBasis = taxable ? (parts[k] / taxable * 100) + "%" : "0"; s.style.background = COLORS[k]; s.title = Math.round(b[k][1] * 100) + "%: " + usd(parts[k]); });
      keys.forEach(function (li, k) { li.style.setProperty("--c", COLORS[k]); li.hidden = !parts[k]; });
      q("#o-bar-text").textContent = taxable ? "Your taxable income spans " + parts.filter(Boolean).length + " bracket" + (parts.filter(Boolean).length > 1 ? "s" : "") + ". Only the dollars inside each band are taxed at that band's rate." : "Enter your income to see your brackets.";
    };
    est.addEventListener("input", calc); est.addEventListener("change", calc);
    est.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
    qa(".money input", est).forEach(function (inp) {
      inp.addEventListener("blur", function () { var v = inp.value.replace(/[^0-9.]/g, ""); inp.value = v ? Math.round(+v).toLocaleString("en-US") : ""; });
    });
    calc();
  }

  /* checklist */
  var ck = q("#checklist");
  if (ck) {
    var KEY = "lw-checklist", saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
    var picks = saved.picks || ["w2", "id"], ticks = saved.ticks || [];
    var store = function () { try { localStorage.setItem(KEY, JSON.stringify({ picks: picks, ticks: ticks })); } catch (e) { /* private mode */ } };
    var render = function () {
      qa(".chips button").forEach(function (b) { b.setAttribute("aria-pressed", picks.indexOf(b.getAttribute("data-k")) > -1); });
      var all = 0, done = 0;
      qa(".ck-sec", ck).forEach(function (sec) {
        var on = sec.getAttribute("data-k") === "always" || picks.indexOf(sec.getAttribute("data-k")) > -1;
        sec.hidden = !on;
        if (!on) return;
        qa("input", sec).forEach(function (i) { all++; i.checked = ticks.indexOf(i.id) > -1; if (i.checked) done++; });
      });
      q("#ck-count").textContent = done + " of " + all + " gathered";
      q(".prog-bar i").style.width = all ? (done / all * 100) + "%" : "0";
    };
    qa(".chips button").forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-k"), i = picks.indexOf(k); if (i > -1) picks.splice(i, 1); else picks.push(k); store(); render(); });
    });
    ck.addEventListener("change", function (e) {
      if (e.target.type !== "checkbox") return;
      var i = ticks.indexOf(e.target.id); if (e.target.checked && i < 0) ticks.push(e.target.id); if (!e.target.checked && i > -1) ticks.splice(i, 1);
      store(); render();
    });
    q("#ck-print").addEventListener("click", function () { window.print(); });
    q("#ck-reset").addEventListener("click", function () { ticks = []; store(); render(); toast("Ticks cleared"); });
    render();
  }

  /* booking */
  var bk = q("#booking");
  if (bk) {
    var TYPES = data("types-data"), params = new URLSearchParams(location.search);
    var pre = params.get("type"); if (pre && bk.elements.type) { qa('input[name="type"]', bk).forEach(function (r) { r.checked = r.value === pre; }); }
    var quote = params.get("quote");
    if (quote && +quote > 0) { var qn = q("#quote-note"); qn.hidden = false; q("b", qn).textContent = usd(+quote, true); bk.elements.msg.value = "Quote from the pricing page: " + usd(+quote, true) + "."; }
    var daysEl = q(".days"), slotsEl = q(".slots"), chosen = { day: null, time: null };
    var inSeason = function (dt) { var m = dt.getMonth(), dd = dt.getDate(); return (m === 0 && dd >= 15) || m === 1 || m === 2 || (m === 3 && dd <= 15); };
    var CLOSED = ["1-1", "7-4", "12-24", "12-25", "12-31"], list = [], cur = new Date(today);
    while (list.length < 14) { cur.setDate(cur.getDate() + 1); var wd = cur.getDay(), md = (cur.getMonth() + 1) + "-" + cur.getDate(); if (CLOSED.indexOf(md) > -1) continue; if ((wd > 0 && wd < 6) || (wd === 6 && inSeason(cur))) list.push(new Date(cur)); }
    daysEl.innerHTML = list.map(function (dt, i) { return '<button type="button" aria-pressed="false" data-i="' + i + '" aria-label="' + DAYS[dt.getDay()] + ", " + MONTHS[dt.getMonth()] + " " + dt.getDate() + '"><span>' + DAYS[dt.getDay()] + "</span><b>" + dt.getDate() + "</b><span>" + MONTHS[dt.getMonth()] + "</span></button>"; }).join("");
    var hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
    var drawSlots = function () {
      if (!chosen.day) { slotsEl.innerHTML = '<p class="fine" style="grid-column:1/-1;margin:0">Choose a day to see open times (Mountain Time).</p>'; return; }
      var t = TYPES[bk.elements.type.value], sat = chosen.day.getDay() === 6, out = [];
      for (var m = 9 * 60; m + t.mins <= (sat ? 13 * 60 : 17 * 60); m += 30) {
        if (m >= 12 * 60 && m < 13 * 60 && !sat) continue;
        var label = ((Math.floor(m / 60) + 11) % 12 + 1) + ":" + pad(m % 60) + (m < 720 ? " am" : " pm");
        var taken = hash(chosen.day.toDateString() + "@" + m) % 10 < 3;
        out.push('<button type="button" aria-pressed="' + (chosen.time === m) + '" data-m="' + m + '"' + (taken ? " disabled" : "") + ' aria-label="' + label + (taken ? ", booked" : "") + '">' + label + "</button>");
      }
      slotsEl.innerHTML = out.join("");
    };
    var summary = function () {
      var t = TYPES[bk.elements.type.value];
      q("#s-type").textContent = t.name; q("#s-len").textContent = t.mins + " minutes"; q("#s-fee").textContent = t.fee;
      q("#s-how").textContent = bk.elements.format.value;
      q("#s-when").textContent = chosen.day && chosen.time !== null ? DAYS[chosen.day.getDay()] + ", " + MONTHS[chosen.day.getMonth()] + " " + chosen.day.getDate() + " at " + q('.slots button[data-m="' + chosen.time + '"]').textContent : "Not chosen yet";
    };
    daysEl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      qa("button", daysEl).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      chosen.day = list[+b.getAttribute("data-i")]; chosen.time = null; drawSlots(); summary();
    });
    slotsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || b.disabled) return;
      qa("button", slotsEl).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      chosen.time = +b.getAttribute("data-m"); q("#when-err").textContent = ""; summary();
    });
    bk.addEventListener("change", function (e) { if (e.target.name === "type") { chosen.time = null; drawSlots(); } summary(); });
    bk.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      if (!chosen.day || chosen.time === null) { q("#when-err").textContent = "Please choose a day and a time."; ok = false; }
      qa("[required]", bk).forEach(function (f) {
        var err = q("#" + f.name + "-err"), bad = !f.value.trim() || (f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value)) || (f.type === "tel" && f.value.replace(/\D/g, "").length < 10);
        f.setAttribute("aria-invalid", bad); if (err) err.textContent = bad ? (f.type === "email" ? "Enter a valid email address." : f.type === "tel" ? "Enter a 10-digit phone number." : "This field is required.") : "";
        if (bad) ok = false;
      });
      if (!ok) { var first = q('[aria-invalid="true"]', bk); if (first) first.focus(); else q(".days button").focus(); return; }
      var t = TYPES[bk.elements.type.value], start = new Date(chosen.day); start.setHours(Math.floor(chosen.time / 60), chosen.time % 60);
      var ref = "LW-" + (1000 + hash(start.toISOString() + bk.elements.email.value) % 9000);
      var box = q("#booked");
      q("#b-ref", box).textContent = ref; q("#b-when", box).textContent = q("#s-when").textContent; q("#b-email", box).textContent = bk.elements.email.value;
      bk.hidden = true; box.hidden = false; box.focus(); window.scrollTo({ top: box.getBoundingClientRect().top + scrollY - 120 });
      q("#b-ics", box).onclick = function () { ics(t.name + " with Ledgerwise CPA", "Booking " + ref + " (" + bk.elements.format.value + "). Concept site: this booking is not real.", start, t.mins, "ledgerwise-" + ref + ".ics"); };
    });
    drawSlots(); summary();
  }

  /* newsletter-style forms */
  qa("form[data-simple]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var i = q("input", f);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value)) { i.setAttribute("aria-invalid", "true"); toast("Please enter a valid email address"); i.focus(); return; }
      i.removeAttribute("aria-invalid"); f.reset(); toast("Thanks! This is a concept site, so nothing was sent.");
    });
  });
})();
