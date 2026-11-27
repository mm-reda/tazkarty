const events = [
  {id:1,cat:"حفلات",title:"حفلة الليل الشرقي",city:"القاهرة",venue:"دار الأوبرا المصرية",date:"2026-12-18T20:00",price:450,c:"#0F8B8D"},
  {id:2,cat:"مباريات",title:"ديربي القاهرة",city:"القاهرة",venue:"ستاد القاهرة الدولي",date:"2026-12-20T19:00",price:200,c:"#B83227"},
  {id:3,cat:"مسرح",title:"مسرحية الحلم الأخير",city:"القاهرة",venue:"المسرح القومي",date:"2026-12-22T21:00",price:300,c:"#6B4FA0"},
  {id:4,cat:"حفلات",title:"ليالي البحر المتوسط",city:"الإسكندرية",venue:"مكتبة الإسكندرية",date:"2026-12-26T20:30",price:600,c:"#1F6FB2"},
  {id:5,cat:"سينما",title:"عرض فيلم الافتتاح",city:"القاهرة",venue:"سينما زاوية",date:"2026-12-28T18:00",price:150,c:"#3D5A3D"},
  {id:6,cat:"مباريات",title:"كأس الإسكندرية",city:"الإسكندرية",venue:"ستاد برج العرب",date:"2027-01-03T18:00",price:180,c:"#8A5A00"}
];
const cats = ["الكل","حفلات","مباريات","مسرح","سينما"];
const ROWS = ["أ","ب","ج","د","هـ","و"], COLS = 8, MAX = 6;
let activeCat = "الكل", current = null, picked = new Set();
let bookings = [];
try { bookings = JSON.parse(localStorage.getItem("tazkarty") || "[]"); } catch(e) {}

const $ = s => document.querySelector(s);
const fmtN = n => n.toLocaleString("ar-EG");
const fmtD = d => new Date(d).toLocaleString("ar-EG",{weekday:"long",day:"numeric",month:"long",hour:"numeric",minute:"2-digit"});

/* ---------- Filters + grid ---------- */
function renderFilters(){
  $("#filters").innerHTML = cats.map(c =>
    `<button class="chip" aria-pressed="${c===activeCat}" data-c="${c}">${c}</button>`).join("");
}
$("#filters").addEventListener("click", e => {
  const b = e.target.closest("[data-c]"); if(!b) return;
  activeCat = b.dataset.c; renderFilters(); renderGrid();
});
$("#q").addEventListener("input", renderGrid);

function renderGrid(){
  const q = $("#q").value.trim();
  const list = events.filter(ev =>
    (activeCat==="الكل" || ev.cat===activeCat) &&
    (!q || (ev.title+ev.city+ev.venue).includes(q)));
  $("#grid").innerHTML = list.length ? list.map(ev => `
    <article class="ticket" style="--c:${ev.c}">
      <div class="top"><span class="cat">${ev.cat}</span><h3>${ev.title}</h3></div>
      <div class="body">
        <span><b>المكان:</b> ${ev.venue}، ${ev.city}</span>
        <span><b>الموعد:</b> ${fmtD(ev.date)}</span>
      </div>
      <div class="stub">
        <span class="price">${fmtN(ev.price)} <small>جنيه / تذكرة</small></span>
        <button class="btn" data-book="${ev.id}">احجز</button>
      </div>
    </article>`).join("")
    : `<p class="empty">مفيش فعاليات مطابقة. جرّب كلمة بحث تانية أو تصنيف مختلف.</p>`;
}
$("#grid").addEventListener("click", e => {
  const b = e.target.closest("[data-book]"); if(b) openBooking(+b.dataset.book);
});

/* ---------- Booking dialog ---------- */
const taken = (ev, r, c) => (ev.id*7 + r*13 + c*5) % 5 === 0;

function openBooking(id){
  current = events.find(e => e.id===id); picked.clear();
  $("#dtitle").textContent = current.title;
  $("#dmeta").textContent = current.venue + " · " + fmtD(current.date);
  drawBooking(); $("#dlg").showModal();
}

function drawBooking(){
  const seatsHtml = ROWS.map((rl,r) => `<div class="srow"><span class="l">${rl}</span>` +
    Array.from({length:COLS},(_,c) => {
      const key = r+"-"+c, t = taken(current,r,c);
      return `<button class="seat ${t?"taken":""} ${picked.has(key)?"sel":""}" data-k="${key}" ${t?"disabled":""} aria-label="صف ${rl} مقعد ${c+1}${t?" محجوز":""}">${c+1}</button>`;
    }).join("") + `</div>`).join("");

  $("#dbody").innerHTML = `
    <div><div class="stage">المسرح</div></div>
    <div class="seats">${seatsHtml}</div>
    <div class="legend"><span><i style="background:#CFE9E9"></i>متاح</span><span><i style="background:var(--teal)"></i>اخترته</span><span><i style="background:var(--line)"></i>محجوز</span></div>
    <div class="field"><label for="nm">الاسم بالكامل</label><input id="nm" autocomplete="name"><div class="err" id="e1"></div></div>
    <div class="field"><label for="ph">رقم الموبايل</label><input id="ph" inputmode="numeric" placeholder="01012345678" autocomplete="tel"><div class="err" id="e2"></div></div>
    <div class="sum"><span id="cnt"></span><strong id="tot"></strong></div>
    <button class="btn" id="confirm">تأكيد الحجز</button>`;
  updateSum();
}

function updateSum(){
  const n = picked.size;
  $("#cnt").textContent = n ? `${fmtN(n)} مقعد مختار` : "اختار مقعد واحد على الأقل";
  $("#tot").textContent = fmtN(n*current.price) + " جنيه";
}

$("#dbody").addEventListener("click", e => {
  const s = e.target.closest(".seat");
  if(s && !s.disabled){
    const k = s.dataset.k;
    if(picked.has(k)) picked.delete(k);
    else if(picked.size < MAX) picked.add(k);
    else { $("#cnt").textContent = `أقصى عدد ${fmtN(MAX)} مقاعد في الحجز الواحد`; return; }
    s.classList.toggle("sel"); updateSum(); return;
  }
  if(e.target.id === "confirm") confirmBooking();
});

function confirmBooking(){
  const nm = $("#nm").value.trim(), ph = $("#ph").value.trim();
  let ok = true;
  $("#e1").textContent = nm.length < 3 ? (ok=false, "اكتب اسمك بالكامل.") : "";
  $("#e2").textContent = /^01[0125]\d{8}$/.test(ph) ? "" : (ok=false, "اكتب رقم موبايل مصري صحيح من 11 رقم.");
  if(!picked.size){ $("#cnt").textContent = "اختار مقعد واحد على الأقل."; ok = false; }
  if(!ok) return;

  const seats = [...picked].map(k => { const [r,c] = k.split("-"); return ROWS[r]+fmtN(+c+1); });
  const code = "TZ" + Math.random().toString(36).slice(2,8).toUpperCase();
  const b = {code, title:current.title, date:current.date, venue:current.venue, seats, total:picked.size*current.price, name:nm};
  bookings.unshift(b);
  try { localStorage.setItem("tazkarty", JSON.stringify(bookings)); } catch(e) {}
  renderMine();

  $("#dbody").innerHTML = `
    <div class="done">
      <h3 style="font-family:var(--display);font-size:1.5rem">تم الحجز بنجاح</h3>
      <div class="stubbox">
        <p>كود الحجز</p><p class="code" style="font-size:1.8rem">${code}</p>
        <p>${b.title}</p><p>المقاعد: ${seats.join("، ")}</p>
        <p>الإجمالي: ${fmtN(b.total)} جنيه</p>
      </div>
      <p style="color:var(--muted)">اعرض الكود ده عند بوابة الدخول.</p>
      <button class="btn" onclick="$('#dlg').close()">تمام</button>
    </div>`;
}
$("#close").addEventListener("click", () => $("#dlg").close());
$("#dlg").addEventListener("click", e => { if(e.target.id==="dlg") e.target.close(); });

/* ---------- My bookings ---------- */
function renderMine(){
  $("#mine-list").innerHTML = bookings.length ? bookings.map(b => `
    <div class="row">
      <div><strong>${b.title}</strong><br><small>${fmtD(b.date)} · ${b.venue}</small></div>
      <div style="text-align:end"><span class="code">${b.code}</span><br><small>${b.seats.join("، ")} · ${fmtN(b.total)} جنيه</small></div>
    </div>`).join("")
    : `<p style="color:var(--muted)">لسه مفيش حجوزات. اختار فعالية من فوق وابدأ.</p>`;
}

renderFilters(); renderGrid(); renderMine();