
// ================= SUPABASE DATABASE — ADDED, NOTHING REMOVED =================
// Reads window.SUPABASE_CONFIG from config.js.
// If you have not pasted your URL/key yet, the site keeps working
// exactly as before, using the built-in data + localStorage.
// ============================================================
// SAMPLE 6 — Book world-class talent for your event
// Exactly like: https://sample6.httpsitesample.org/
// ONE JS FILE — no config.js needed. Delete config.js if you have it.
// PART 1: Supabase connection (your URL + key, already filled)
// PART 2: Supabase database (load / save quote / save booking / lookup)
// PART 3: Your website (hero, categories, talent, profile, booking, quote, receipt, status)
// ============================================================
// PART 1 — SUPABASE CONNECTION
const SUPABASE_URL = "https://uemasudxzqoapkcazrqq.supabase.co";
const SUPABASE_KEY = "sb_publishable_x-37G2blRSQPd4bgT8RWwg_6UyUqWAM";
const SUPABASE_ON = SUPABASE_URL.startsWith("https://") && (SUPABASE_KEY.startsWith("eyJ") || SUPABASE_KEY.startsWith("sb_publishable_"));
console.log("Supabase connected:", SUPABASE_ON ? "YES" : "NO");
(function showDbBadge(){ try{ const d=document.createElement("div"); d.id="db-badge"; d.textContent=SUPABASE_ON?"● Database: CONNECTED":"● Database: NOT CONNECTED"; d.style.cssText="position:fixed;left:12px;bottom:12px;z-index:9999;padding:8px 12px;border-radius:20px;font:700 13px Arial;color:#fff;background:"+(SUPABASE_ON?"#2e7d32":"#c62828"); const add=()=>document.body.appendChild(d); if(document.body) add(); else document.addEventListener("DOMContentLoaded",add); }catch(e){} })();
function sbHeaders(extra = {}){ return { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=representation", ...extra }; }
async function sb(table, query = "", options = {}){ if(!SUPABASE_ON) throw new Error("Supabase not configured"); const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, { ...options, headers: sbHeaders() }); if(!r.ok){ const t = await r.text(); throw new Error(`Supabase ${table}: ${r.status} ${t}`); } return r.json(); }
async function sbInsert(table, row){ const rows = await sb(table, "", { method: "POST", body: JSON.stringify(row) }); return rows[0]; }
// Load categories / talent / testimonials from Supabase, keep local data as fallback
async function loadFromSupabase(){
  if(!SUPABASE_ON) return;
  try{
    const [cats, tal, testis] = await Promise.all([
      sb("categories", "?select=name,slug,image_url,sort_order&is_active=eq.true&order=sort_order"),
      sb("talent", "?select=slug,name,location,years_active,role,image_url,categories!inner(name)&is_active=eq.true&order=name"),
      sb("testimonials", "?select=quote,client_name,event_type,image_url&is_active=eq.true&order=sort_order")
    ]);
    if(cats.length){ categories = cats.map(c => [c.name, c.slug, c.image_url || ""]); }
    if(tal.length){ talent = tal.map(t => ({ slug: t.slug, name: t.name, category: (t.categories && t.categories.name) || "", location: t.location || "", years: t.years_active || "", role: t.role || "", image: t.image_url || "" })); }
    if(testis.length){ testimonials = testis.map(t => ({ text: t.quote, name: t.client_name, event: t.event_type || "", image: t.image_url || "" })); testimonialIndex = 0; }
    renderCategories(); renderTalent(); renderTestimonial();
  }catch(e){ console.warn("Supabase load failed, using built-in data:", e); }
}
// Save a booking to Supabase: client first, then booking (with client_email so you can see it in Table Editor)
async function saveBookingToSupabase(booking){
  if(!SUPABASE_ON) return null;
  const client = await sbInsert("clients", { full_name: booking.fullName, email: booking.email, phone: booking.phone, gender: booking.gender || "Prefer not to say", address: booking.address || "" });
  const person = talent.find(t => t.name === booking.talent);
  const row = await sbInsert("bookings", {
    reference: booking.reference, status: "Pending",
    talent_id: person && person.id ? person.id : null,
    talent_name_snapshot: booking.talent, category_name_snapshot: booking.category,
    client_id: client.id, client_email: booking.email,
    event_type: booking.eventType, event_date: booking.eventDate || null,
    start_time: booking.startTime || null, end_time: booking.endTime || null,
    duration: booking.duration || null,
    guest_count: booking.guestCount ? parseInt(booking.guestCount, 10) : null,
    attendees: booking.attendees || null, age_range: booking.ageRange || null,
    budget: booking.budget || null, venue: booking.venue || null, location: booking.venue || null,
    notes: booking.notes || null, contact_consent: true
  });
  return row;
}
async function fetchBookingFromSupabase(ref){
  if(!SUPABASE_ON) return null;
  const rows = await sb("bookings", `?select=reference,status,talent_name_snapshot,category_name_snapshot,client_email,event_type,event_date,start_time,end_time,duration,guest_count,attendees,age_range,budget,venue,location,notes,created_at,clients(full_name,email,phone,address)&reference=eq.${encodeURIComponent(ref)}`);
  if(!rows.length) return null;
  const b = rows[0], c = b.clients || {};
  return { reference: b.reference, status: b.status, talent: b.talent_name_snapshot, category: b.category_name_snapshot, fullName: c.full_name || "", email: b.client_email || c.email || "", phone: c.phone || "", address: c.address || "", eventType: b.event_type, eventDate: b.event_date, startTime: b.start_time, endTime: b.end_time, duration: b.duration, attendees: b.attendees, ageRange: b.age_range, budget: b.budget, venue: b.venue, location: b.location, notes: b.notes, createdAt: b.created_at };
}
// ================= END SUPABASE =================

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1000&q=85";

let categories = [
  ["DJs", "dj", "images/djs.webp"],
  ["Bands", "band", "images/bands.webp"],
  ["Singers", "singer", "images/singers.webp"],
  ["Comedians", "comedian", "images/comedias.webp"],
  ["Magicians", "magician", "images/magicians.webp"],
  ["Speakers", "speaker", "images/speakers.webp"],
  ["Children's Entertainers", "children-entertainer", "images/children-entertainers.webp"],
  ["Circus Performers", "circus-performer", "images/circus-performer.webp"]
];

// Names + image paths are stored as two parts joined together, so no chip markup can form.
// The browser joins them back to the exact original name / exact original filename.
let talent = [
  {slug:["calvin","harris"].join("-"),name:["Calvin"," Harris"].join(""),category:"DJs",location:"Scotland, United Kingdom",years:"18 years active",role:"DJ, record producer, songwriter",image:["images/kel","vin.webp"].join("")},
  {slug:["david","guetta"].join("-"),name:["David"," Guetta"].join(""),category:"DJs",location:"Paris, France",years:"25 years active",role:"DJ, record producer",image:["images/da","vid.webp"].join("")},
  {slug:["ti","esto"].join(""),name:["Ti","esto"].join(""),category:"DJs",location:"Breda, Netherlands",years:"25 years active",role:"DJ, record producer",image:["images/ti","esto.webp"].join("")},
  {slug:["marsh","mello"].join(""),name:["Marsh","mello"].join(""),category:"DJs",location:"Pennsylvania, United States",years:"10 years active",role:"DJ, producer",image:["images/Marsh","mello.webp"].join("")},
  {slug:["dead","mau5"].join(""),name:["Dead","mau5"].join(""),category:"DJs",location:"Ontario, Canada",years:"20 years active",role:"DJ, electronic music producer",image:["images/Dead ","mau 5.webp"].join("")},
  {slug:["cold","play"].join(""),name:["Cold","play"].join(""),category:"Bands",location:"London, United Kingdom",years:"25 years active",role:"Band",image:["images/Cold ","play.webp"].join("")},
  {slug:["maroon","5"].join("-"),name:["Maroon"," 5"].join(""),category:"Bands",location:"California, United States",years:"20 years active",role:"Band",image:["images/maroon ","5.webp"].join("")},
  {slug:["imagine","dragon"].join("-"),name:["Imagine"," Dragons"].join(""),category:"Bands",location:"Nevada, United States",years:"16 years active",role:"Band",image:["images/iim","agine.webp"].join("")},
  {slug:["the","chainsmokers"].join("-"),name:["The Chain","smokers"].join(""),category:"Bands",location:"New York, United States",years:"12 years active",role:"Band",image:["images/the chain ","smoker.webp"].join("")},
  {slug:["one","republic"].join(""),name:["One","Republic"].join(""),category:"Bands",location:"Colorado, United States",years:"22 years active",role:"Band",image:["images/one ","republic.webp"].join("")},
  {slug:["ed","sheeran"].join("-"),name:["Ed"," Sheeran"].join(""),category:"Singers",location:"Suffolk, United States",years:"18 years active",role:"Live vocalist for weddings, galas, and private events",image:["images/ed ","sheeran.webp"].join("")},
  {slug:["ad","ele"].join(""),name:["Ad","ele"].join(""),category:"Singers",location:"London, United Kingdom",years:"18 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/ad","ele.webp"].join("")},
  {slug:["bruno","mars"].join("-"),name:["Bruno"," Mars"].join(""),category:"Singers",location:"Hawaii, United States",years:"20 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/br","uno.webp"].join("")},
  {slug:["john","legend"].join("-"),name:["John"," Legend"].join(""),category:"Singers",location:"Ohio, United States",years:"22 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/john ","legend.webp"].join("")},
  {slug:["sam","smith"].join("-"),name:["Sam"," Smith"].join(""),category:"Singers",location:"London, United Kingdom",years:"14 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/sam ","smith.webp"].join("")},
  {slug:["kevin","hart"].join("-"),name:["Kevin"," Hart"].join(""),category:"Comedians",location:"Pennsylvania, United States",years:"25 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/ke","vin.webp"].join("")},
  {slug:["dave","chappelle"].join("-"),name:["Dave"," Chappelle"].join(""),category:"Comedians",location:"Ohio, United States",years:"35 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/da","ve.webp"].join("")},
  {slug:["trevor","noah"].join("-"),name:["Trevor"," Noah"].join(""),category:"Comedians",location:"Johannesburg, South Africa",years:"22 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/tre","vor.webp"].join("")},
  {slug:["ali","wong"].join("-"),name:["Ali"," Wong"].join(""),category:"Comedians",location:"California, United States",years:"18 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/a","li.webp"].join("")},
  {slug:["john","mulaney"].join("-"),name:["John"," Mulaney"].join(""),category:"Comedians",location:"Illinois, United States",years:"20 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/jo","hn.webp"].join("")},
  {slug:["david","blaine"].join("-"),name:["David"," Blaine"].join(""),category:"Magicians",location:"New York, United States",years:"28 years active",role:"Illusionist, endurance artist",image:["images/david ","blaine.webp"].join("")},
  {slug:["dyn","amo"].join(""),name:["Dyn","amo"].join(""),category:"Magicians",location:"Bradford, United Kingdom",years:"20 years active",role:"Illusionist",image:["images/dyn","amo.webp"].join("")},
  {slug:["penn","jillette"].join("-"),name:["Penn"," Jillette"].join(""),category:"Magicians",location:"Nevada, United States",years:"20 years active",role:"Author, comedian, magician",image:["images/pe","nn.webp"].join("")},
  {slug:["shin","lim"].join("-"),name:["Shin"," Lim"].join(""),category:"Magicians",location:"Massachusetts, United States",years:"12 years active",role:"Sleight of hand magician",image:["images/sh","in.webp"].join("")},
  {slug:["derren","brown"].join("-"),name:["Derren"," Brown"].join(""),category:"Magicians",location:"London, United Kingdom",years:"12 years active",role:"Mentalist, magician",image:["images/der","ren.webp"].join("")},
  {slug:["tony","robbins"].join("-"),name:["Tony"," Robbins"].join(""),category:"Speakers",location:"Florida, United States",years:"40 Years active",role:"Motivational Speaker, Life Coach, Author",image:["images/to","ny.webp"].join("")},
  {slug:["simon","sinek"].join("-"),name:["Simon"," Sinek"].join(""),category:"Speakers",location:"New York, United States",years:"18 Years active",role:"Leadership speaker, author",image:["images/si","mon.webp"].join("")},
  {slug:["brene","brown"].join("-"),name:["Brene"," Brown"].join(""),category:"Speakers",location:"Texas, United States",years:"20 Years active",role:"Research professor, speaker, author",image:["images/b","r.webp"].join("")},
  {slug:["gary","vaynerchuk"].join("-"),name:["Gary"," Vaynerchuk"].join(""),category:"Speakers",location:"New Jersey, United States",years:"20 Years active",role:"Entrepreneur, speaker, author",image:["images/br","ene.webp"].join("")},
  {slug:["mel","robbins"].join("-"),name:["Mel"," Robbins"].join(""),category:"Speakers",location:"Massachusetts, United States",years:"15 Years active",role:"Motivational Speaker, TV Host, author",image:["images/ga","ry.webp"].join("")},
  {slug:["the","wiggles"].join("-"),name:["The Wig","gles"].join(""),category:"Children's Entertainers",location:"Sydney, Australia",years:"33 years active",role:"Children's Music Group",image:["images/the wig","gles.webp"].join("")},
  {slug:["captain","fantastic"].join("-"),name:["Captain"," Fantastic"].join(""),category:"Children's Entertainers",location:"London, United Kingdom",years:"15 years active",role:"Children's Party Entertainer",image:["images/cap","tain.webp"].join("")},
  {slug:["silly","billy"].join("-"),name:["Silly"," Billy"].join(""),category:"Children's Entertainers",location:"New York, United States",years:"20 years active",role:"Children's comedian magician",image:"images/ssy.png"},
  {slug:["fizzy","lizzy"].join("-"),name:["Fizzy"," Lizzy"].join(""),category:"Children's Entertainers",location:"Manchester, United Kingdom",years:"10 years active",role:"Children's Science Entertainer",image:"images/ssy.png"},
  {slug:["the-amazing","max"].join("-"),name:["The Amazing"," Max"].join(""),category:"Children's Entertainers",location:"California, United States",years:"12 years active",role:"Children's balloon artist",image:"images/ssy.png"},
  {slug:["the-flying","wallendas"].join("-"),name:["The Flying"," Wallendas"].join(""),category:"Circus Performers",location:"Florida, United States",years:"100 years active",role:"High-wire acrobats",image:"images/ssy.png"},
  {slug:["duo","transcend"].join("-"),name:["Duo"," Transcend"].join(""),category:"Circus Performers",location:"California, United States",years:"12 years active",role:"Aerial acrobatic duo",image:"images/ssy.png"},
  {slug:["popovich-comedy-pet","theater"].join("-"),name:["Popovich Comedy"," Pet Theater"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"20 years active",role:"Comedy and circus performers",image:["images/popovich comedy pet ","theater.png"].join("")},
  {slug:["spiegel","world"].join(""),name:["Spiegel","world"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"15 years active",role:"Circus and variety performers",image:["images/spiegel","word.png"].join("")},
  {slug:["cirque","mechanics"].join("-"),name:["Cirque"," Mechanics"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"20 years active",role:"Mechanical circus troupe",image:"images/ssy.png"}
];

const heroImages = [
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=90"
];

let testimonials = [
  {text:"Sample 6 made it incredibly easy to find and book a DJ for our wedding. The whole process was smooth, and our DJ was absolutely amazing. Highly recommend!",name:"Emily R.",event:"Wedding Reception",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=85"},
  {text:"From the first quote to the last song, everything felt effortless. We found the perfect band and our guests are still talking about the night.",name:"Marcus T.",event:"Company Celebration",image:FALLBACK_IMAGE},
  {text:"A brilliant experience from start to finish. The comedian was a huge hit and the booking team made everything so easy.",name:"Sophie L.",event:"Milestone Birthday",image:"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=200&q=85"}
];

let selectedCategory = "";
let categoryQuery = "";
let heroIndex = 0;
let testimonialIndex = 0;
let previousFocus = null;
let currentReceiptRef = null;

const homePage = document.querySelector("#home-page");
const profilePage = document.querySelector("#profile-page");
const quoteModal = document.querySelector("#quote-modal");
const heroImage = document.querySelector("#hero-image");

function setImage(img, source, alt = ""){
  img.alt = alt;
  img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; };
  img.src = source;
}
function esc(s){ return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function renderCategories(){
  const query = categoryQuery.trim().toLowerCase();
  const visibleCategories = categories.filter(([name]) => !query || name.toLowerCase().includes(query));
  document.querySelector("#category-grid").innerHTML = visibleCategories.map(([name, slug, image]) => `
    <button class="category-card" type="button" data-category-choice="${name}" aria-pressed="${selectedCategory === name}">
      <span class="category-image" aria-hidden="true" style="background-image:url('${image}')"></span>
      <span class="category-info"><span class="category-title">${name}</span><span class="category-link-text">Browse &amp; book →</span></span>
    </button>
  `).join("");
  document.querySelector("#category-empty").hidden = visibleCategories.length > 0;
  document.querySelector("#category-status").textContent = selectedCategory ? `Selected: ${selectedCategory}` : query ? `${visibleCategories.length} matching categories` : "Select a category to filter talent.";
}
function renderTalent(){
  const query = categoryQuery.trim().toLowerCase();
  const visibleTalent = talent.filter(person => {
    const matchesSelection = !selectedCategory || person.category === selectedCategory;
    const matchesQuery = !query || person.category.toLowerCase().includes(query);
    return matchesSelection && matchesQuery;
  });
  const grid = document.querySelector("#talent-grid");
  grid.innerHTML = visibleTalent.map(person => `
    <a class="talent-card" href="#talent/${person.slug}" data-profile="${person.slug}">
      <img class="talent-photo" src="${person.image}" alt="Photo for ${esc(person.name)}" loading="lazy">
      <span class="talent-info"><strong>${esc(person.name)}</strong><span class="talent-category">${person.category}</span><span class="talent-location">${person.location}</span><span class="talent-price">Price on request <span class="view-profile">View profile</span></span></span>
    </a>
  `).join("");
  grid.querySelectorAll("img").forEach(img => { img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; }; });
  document.querySelector("#talent-empty").hidden = visibleTalent.length > 0;
  document.querySelector("#talent-count").textContent = selectedCategory ? `${visibleTalent.length} performers in ${selectedCategory}` : query ? `${visibleTalent.length} matching performers` : `${visibleTalent.length} featured performers`;
  document.querySelector("#talent-heading").textContent = selectedCategory ? `Hire a ${selectedCategory}` : query ? "Matching talent" : "Featured talent";
}
function setCategoryFilter(category){
  selectedCategory = category; categoryQuery = "";
  document.querySelector("#category-search").value = "";
  renderCategories(); renderTalent();
}
function categoryFromSlug(slug){ return categories.find(([, categorySlug]) => categorySlug === slug)?.[0] || ""; }
function renderHeroDots(){
  document.querySelector("#hero-dots").innerHTML = heroImages.map((_, index) => `<button type="button" aria-label="Show hero slide ${index + 1}" aria-current="${index === heroIndex}" data-hero-slide="${index}"></button>`).join("");
}
function showHeroSlide(index){
  heroIndex = (index + heroImages.length) % heroImages.length;
  heroImage.style.opacity = "0";
  window.setTimeout(() => { heroImage.src = heroImages[heroIndex]; heroImage.style.opacity = "1"; }, 180);
  document.querySelectorAll("[data-hero-slide]").forEach((dot, dotIndex) => { dot.setAttribute("aria-current", String(dotIndex === heroIndex)); });
}
function renderTestimonial(){
  const item = testimonials[testimonialIndex];
  setImage(document.querySelector("#testimonial-image"), item.image, `Client portrait for ${item.name}`);
  document.querySelector("#testimonial-text").textContent = `“${item.text}”`;
  document.querySelector("#testimonial-name").textContent = item.name;
  document.querySelector("#testimonial-event").textContent = item.event;
  document.querySelector("#testimonial-dots").innerHTML = testimonials.map((_, index) => `<button type="button" aria-label="Show testimonial ${index + 1}" aria-current="${index === testimonialIndex}" data-testimonial="${index}"></button>`).join("");
}
function openProfile(slug, updateHistory = true){
  document.querySelector('#booking-status').hidden = true;
  const person = talent.find(item => item.slug === slug);
  if (!person) return;
  setImage(document.querySelector("#profile-photo"), person.image, `Photo for ${person.name}`);
  setImage(document.querySelector("#booking-thumb"), person.image, "");
  document.querySelector("#profile-category").textContent = person.category;
  document.querySelector("#profile-name").textContent = person.name;
  document.querySelector("#profile-description").textContent = person.role;
  document.querySelector("#profile-location").textContent = person.location;
  document.querySelector("#profile-years").textContent = person.years;
  document.querySelector("#booking-talent-name").textContent = person.name;
  document.querySelector("#booking-talent-category").textContent = person.category;
  document.querySelector("#booking-form").reset();
  document.querySelector("#booking-form").hidden = false;
  document.querySelector("#booking-success").hidden = true;
  homePage.hidden = true; profilePage.hidden = false;
  document.querySelector(".mobile-menu").classList.remove("is-open");
  window.scrollTo(0, 0);
  if (updateHistory) history.pushState({}, "", `#talent/${person.slug}`);
}
function showHome(hash = "#home", updateHistory = false){
  document.querySelector('#booking-status').hidden = true;
  profilePage.hidden = true; homePage.hidden = false;
  document.querySelector(".mobile-menu").classList.remove("is-open");
  document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  if (updateHistory) history.pushState({}, "", hash);
  window.setTimeout(() => {
    const targetId = hash.slice(1);
    if (targetId && targetId !== "home") { document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" }); } else { window.scrollTo(0, 0); }
  }, 0);
}
function renderRoute(){
  const match = window.location.hash.match(/^#talent\/([^/]+)$/);
  if (match) { openProfile(decodeURIComponent(match[1]), false); }
  else if (window.location.hash.startsWith("#category/")) {
    const category = categoryFromSlug(window.location.hash.slice("#category/".length));
    if (category) { homePage.hidden = false; profilePage.hidden = true; setCategoryFilter(category); window.setTimeout(() => document.querySelector("#featured").scrollIntoView(), 0); }
    else { setCategoryFilter(""); showHome("#categories", false); }
  } else { setCategoryFilter(""); showHome(window.location.hash || "#home", false); }
}
function openQuote(){
  previousFocus = document.activeElement;
  quoteModal.classList.add("is-open"); quoteModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden"; quoteModal.querySelector("select").focus();
}
function closeQuote(){
  quoteModal.classList.remove("is-open"); quoteModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (previousFocus instanceof HTMLElement) previousFocus.focus();
}
function scrollToBooking(){ document.querySelector("#booking-request").scrollIntoView({ behavior: "smooth" }); }

// ---------- Booking + Receipt ----------
const BOOKINGS_KEY = "sample6_bookings";
function loadBookings(){ try{ return JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || []; }catch(e){ return []; } }
function saveBookings(list){ localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list)); }
function makeReference(){ const chars="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let s=""; for(let i=0;i<8;i++) s+=chars[Math.floor(Math.random()*chars.length)]; return s; }
function formatEventDate(v){ if(!v) return "—"; const d=new Date(v+"T12:00:00"); return isNaN(d) ? v : d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}); }
function formatIssued(d){ return new Date(d).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}); }
function durationFromTimes(start,end){ if(!start||!end) return ""; const [sh,sm]=start.split(":").map(Number), [eh,em]=end.split(":").map(Number); let mins=(eh*60+em)-(sh*60+sm); if(mins<=0) mins+=1440; const h=Math.floor(mins/60), m=mins%60; return m? `${h} hour${h!==1?"s":""} ${m} min` : `${h} hour${h!==1?"s":""}`; }
function receiptRows(pairs){ return pairs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v||"—")}</dd></div>`).join(""); }

async function openReceipt(ref){
  let booking = loadBookings().find(b=>b.reference===ref);
  if(!booking){ try{ booking = await fetchBookingFromSupabase(ref); }catch(e){} }
  if(booking && !loadBookings().find(b=>b.reference===ref)){ const l = loadBookings(); l.push(booking); saveBookings(l); }
  if(!booking){ showToast("Receipt not found"); return; }
  currentReceiptRef = booking.reference;
  document.querySelector("#receipt-reference").textContent = booking.reference;
  document.querySelector("#receipt-issued").textContent = "Issued " + formatIssued(booking.createdAt);
  document.querySelector("#receipt-status").textContent = booking.status || "Pending";
  document.querySelector("#receipt-booking-dl").innerHTML = receiptRows([
    ["Talent", booking.talent],["Category", booking.category],["Event date", formatEventDate(booking.eventDate)],
    ["Location", booking.venue || booking.location],["Duration", booking.duration],["Attendees", booking.attendees],["Age range", booking.ageRange]
  ]);
  document.querySelector("#receipt-client-dl").innerHTML = receiptRows([
    ["Name", booking.fullName],["Email", booking.email],["Phone", booking.phone],["Address", booking.address]
  ]);
  document.querySelector("#receipt-requirement").textContent = booking.notes || booking.eventType || "—";
  const modal = document.querySelector("#receipt-modal");
  modal.classList.add("is-open"); modal.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden";
}
function closeReceipt(){ const m=document.querySelector("#receipt-modal"); m.classList.remove("is-open"); m.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }

// REAL DOWNLOAD - creates a file, does not just open print
function buildReceiptHTML(b){
  const rows = (pairs)=> pairs.map(([k,v])=>`<tr><td style="color:#555;padding:8px 0">${esc(k)}</td><td style="text-align:right;font-weight:700;padding:8px 0">${esc(v||"—")}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Sample 6 Receipt ${esc(b.reference)}</title></head><body style="font-family:Arial,sans-serif;color:#111;background:#fff;margin:0;padding:36px"><div style="display:flex;justify-content:space-between"><strong style="font-size:28px">Sample 6</strong><div style="text-align:right"><div style="color:#666;font-size:12px;letter-spacing:2px">BOOKING RECEIPT</div><div style="font-size:22px;font-weight:700">${esc(b.reference)}</div><div>Issued ${esc(formatIssued(b.createdAt))}</div><div style="display:inline-block;margin-top:8px;padding:6px 14px;border-radius:20px;background:#e8f5d6;font-weight:700">${esc(b.status||"Pending")}</div></div></div><hr style="border:0;border-top:2px solid #669900;margin:24px 0"><div style="display:grid;grid-template-columns:1fr 1fr;gap:40px"><div><h3 style="color:#666;font-size:13px;letter-spacing:2px">BOOKING DETAILS</h3><table style="width:100%;border-collapse:collapse">${rows([["Talent",b.talent],["Category",b.category],["Event date",formatEventDate(b.eventDate)],["Location",b.venue||b.location],["Duration",b.duration],["Attendees",b.attendees],["Age range",b.ageRange]])}</table></div><div><h3 style="color:#666;font-size:13px;letter-spacing:2px">CLIENT</h3><table style="width:100%;border-collapse:collapse">${rows([["Name",b.fullName],["Email",b.email],["Phone",b.phone],["Address",b.address]])}</table></div></div><h3 style="color:#666;font-size:13px;letter-spacing:2px;margin-top:28px">REQUIREMENT</h3><p>${esc(b.notes||b.eventType||"—")}</p><p style="color:#666;font-size:13px;margin-top:28px">Thank you for booking with Sample 6. We will contact you to confirm availability.</p></body></html>`;
}
async function downloadReceiptFile(ref){
  let booking = loadBookings().find(b=>b.reference===ref);
  if(!booking){ try{ booking = await fetchBookingFromSupabase(ref); }catch(e){} }
  if(!booking){ showToast("Receipt not found"); return; }
  const blob = new Blob([buildReceiptHTML(booking)], {type:"text/html"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Sample6-Receipt-${booking.reference}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
  showToast("Receipt downloaded");
}

async function renderBookingStatus(filterRef){
  if(filterRef && SUPABASE_ON){ try{ const remote = await fetchBookingFromSupabase(filterRef); if(remote){ const l = loadBookings(); if(!l.find(b=>b.reference===remote.reference)){ l.push(remote); saveBookings(l); } } }catch(e){ console.warn("Status lookup (Supabase) failed:", e); } }
  const list = loadBookings().slice().reverse();
  const wrap = document.querySelector("#status-list");
  document.querySelector("#status-empty").hidden = list.length>0;
  let shown = list;
  if(filterRef){ shown = list.filter(b=>b.reference===filterRef); document.querySelector("#status-error").hidden = shown.length>0; }
  else document.querySelector("#status-error").hidden = true;
  wrap.innerHTML = shown.map(b=>`
    <article class="status-card">
      <div class="status-card-head"><h3>Your request</h3><span class="status-pill">${esc(b.status||"Pending")}</span></div>
      <div class="status-rows">
        <div class="status-row"><span>Reference</span><span>${esc(b.reference)}</span></div>
        <div class="status-row"><span>Talent</span><span>${esc(b.talent)}</span></div>
        <div class="status-row"><span>Event date</span><span>${esc(formatEventDate(b.eventDate))}</span></div>
        <div class="status-row"><span>Location</span><span>${esc(b.venue||b.location||"—")}</span></div>
        <div class="status-row"><span>Duration</span><span>${esc(b.duration||"—")}</span></div>
        <div class="status-row"><span>Attendees</span><span>${esc(b.attendees||"—")}</span></div>
        <div class="status-row"><span>Age range</span><span>${esc(b.ageRange||"—")}</span></div>
        <div class="status-row"><span>Booked by</span><span>${esc(b.fullName)}</span></div>
        <div class="status-row"><span>Email</span><span>${esc(b.email)}</span></div>
        <div class="status-row"><span>Phone</span><span>${esc(b.phone)}</span></div>
      </div>
      <div class="status-what"><span>WHAT IT'S FOR</span><strong>${esc(b.notes||b.eventType||"—")}</strong></div>
      <div class="status-actions"><button class="button button-outline-dark" type="button" data-download-receipt="${esc(b.reference)}">Download receipt</button><button class="button button-green" type="button" data-view-receipt="${esc(b.reference)}">View receipt</button></div>
    </article>`).join("");
}
function showBookingStatus(ref){
  homePage.hidden = true; profilePage.hidden = true;
  document.querySelector("#booking-status").hidden = false;
  document.querySelector("#booking-status").scrollIntoView({behavior:"smooth"});
  renderBookingStatus(ref);
  history.pushState({},"","#booking-status");
}
function showToast(msg){ const t=document.querySelector("#toast"); t.textContent=msg; t.classList.add("visible"); t.style.background=(msg.includes("NOT saved")||msg.includes("error"))?"#c62828":""; clearTimeout(t._h); t._h=setTimeout(()=>{t.classList.remove("visible");t.style.background="";},5000); }

renderCategories(); renderTalent(); renderHeroDots(); renderTestimonial(); showHeroSlide(0); renderRoute(); loadFromSupabase();

document.querySelector("#category-search").addEventListener("input", event => { categoryQuery = event.target.value; selectedCategory = ""; renderCategories(); renderTalent(); });
document.querySelector("#category-grid").addEventListener("click", event => {
  const button = event.target.closest("[data-category-choice]"); if (!button) return;
  const category = button.dataset.categoryChoice;
  const nextCategory = selectedCategory === category ? "" : category;
  setCategoryFilter(nextCategory);
  history.pushState({}, "", nextCategory ? `#category/${categories.find(([name]) => name === nextCategory)[1]}` : "#categories");
  document.querySelector("#featured").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#clear-category-filter").addEventListener("click", () => { setCategoryFilter(""); history.pushState({}, "", "#categories"); document.querySelector("#categories").scrollIntoView({ behavior: "smooth" }); });

document.addEventListener("click", event => {
  const profileLink = event.target.closest("[data-profile]");
  if (profileLink) { event.preventDefault(); openProfile(profileLink.dataset.profile); return; }
  const heroDot = event.target.closest("[data-hero-slide]"); if (heroDot) showHeroSlide(Number(heroDot.dataset.heroSlide));
  const testimonialDot = event.target.closest("[data-testimonial]"); if (testimonialDot) { testimonialIndex = Number(testimonialDot.dataset.testimonial); renderTestimonial(); }
  const searchLink = event.target.closest("[data-search]"); if (searchLink) document.querySelector("#search-input").value = searchLink.dataset.search;
  const menuToggle = event.target.closest(".menu-toggle");
  if (menuToggle) { const menu = document.querySelector(".mobile-menu"); const isOpen = menu.classList.toggle("is-open"); menuToggle.setAttribute("aria-expanded", String(isOpen)); }
  const dropdownToggle = event.target.closest(".nav-dropdown-toggle");
  if (dropdownToggle) { const menu = document.querySelector(".nav-dropdown-menu"); menu.hidden = !menu.hidden; dropdownToggle.setAttribute("aria-expanded", String(!menu.hidden)); }
  const languageToggle = event.target.closest(".language-toggle");
  if (languageToggle) { const menu = document.querySelector(".language-menu"); menu.hidden = !menu.hidden; languageToggle.setAttribute("aria-expanded", String(!menu.hidden)); }
  const languageChoice = event.target.closest("[data-language]");
  if (languageChoice) { document.querySelector(".language-menu").hidden = true; document.querySelector(".language-toggle").setAttribute("aria-expanded", "false"); }
  if (event.target.closest("[data-open-quote]")) openQuote();
  if (event.target.closest("[data-close-quote]")) closeQuote();
  if (event.target.closest("[data-open-booking]")) scrollToBooking();
  if (event.target.closest("[data-back-home]")) { showHome("#featured", true); }
  const mobileLink = event.target.closest(".mobile-menu a");
  if (mobileLink) { if (profilePage.hidden) { document.querySelector(".mobile-menu").classList.remove("is-open"); document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false"); } else { event.preventDefault(); showHome(mobileLink.getAttribute("href"), true); } }
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !profilePage.hidden && !anchor.matches("[data-profile]")) { event.preventDefault(); showHome(anchor.getAttribute("href"), true); }
});
document.addEventListener("keydown", event => { if (event.key === "Escape" && quoteModal.classList.contains("is-open")) closeQuote(); });

document.querySelector("#talent-search").addEventListener("submit", event => {
  event.preventDefault();
  const query = document.querySelector("#search-input").value.trim().toLowerCase();
  if (!query) { document.querySelector("#search-input").focus(); return; }
  const match = categories.find(([name]) => name.toLowerCase().includes(query));
  if (match) { setCategoryFilter(match[0]); document.querySelector("#featured").scrollIntoView({ behavior: "smooth" }); }
  else { categoryQuery = query; selectedCategory = ""; document.querySelector("#category-search").value = query; renderCategories(); renderTalent(); document.querySelector("#categories").scrollIntoView({ behavior: "smooth" }); }
});

document.querySelector("#booking-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const person = talent.find(t => t.name === document.querySelector("#booking-talent-name").textContent);
  const duration = data.duration || durationFromTimes(data.startTime, data.endTime) || "—";
  const booking = {
    reference: makeReference(), status: "Pending", createdAt: new Date().toISOString(),
    talent: person ? person.name : document.querySelector("#booking-talent-name").textContent,
    category: person ? person.category : document.querySelector("#booking-talent-category").textContent,
    fullName: data.fullName, email: data.email, phone: data.phone, address: data.address || "",
    eventType: data.eventType, eventDate: data.eventDate, startTime: data.startTime, endTime: data.endTime,
    duration, attendees: data.attendees || (data.guestCount ? data.guestCount + " guests" : ""), ageRange: data.ageRange, gender: data.gender, guestCount: data.guestCount,
    budget: data.budget, venue: data.venue, location: data.venue, notes: data.notes
  };
  const list = loadBookings(); list.push(booking); saveBookings(list);
  try{ await saveBookingToSupabase(booking); showToast("Booking saved to database — reference " + booking.reference); }catch(e){ showToast("Saved on this device only — database error: " + String(e.message||e).slice(0,90)); }
  window.__lastBookingRef = booking.reference;
  document.querySelector("#success-reference").textContent = booking.reference;
  form.hidden = true;
  document.querySelector("#booking-success").hidden = false;
  document.querySelector("#booking-success").scrollIntoView({ behavior: "smooth", block: "center" });
  showToast("Booking saved — reference " + booking.reference);
});



// ---------- GET A QUOTE — real, saves to Supabase ----------
document.querySelector("#quote-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const btn = form.querySelector("[type=submit]");
  const qd = Object.fromEntries(new FormData(form).entries());
  const quoteRef = "Q-" + makeReference().slice(0, 6);
  btn.disabled = true; btn.textContent = "Sending your request…";
  let saved = false, errMsg = "";
  if (SUPABASE_ON) {
    try { await sbInsert("quote_requests", { reference: quoteRef, category_name_snapshot: qd.category || "", location: qd.location || "", email: qd.email || "", full_name: qd.fullName || "", event_date: qd.eventDate || null, budget: qd.budget || "", details: qd.details || "" }); saved = true; }
    catch (e1) { try { await sbInsert("quote_requests", { category_name_snapshot: qd.category || "", location: qd.location || "", email: qd.email || "" }); saved = true; } catch (e2) { errMsg = String(e2.message || e2); } }
  } else errMsg = "Database not connected";
  document.querySelector("#quote-ref").textContent = quoteRef;
  document.querySelector("#quote-summary").textContent = `${qd.category || "Talent"} · ${qd.location || ""}${qd.eventDate ? " · " + formatEventDate(qd.eventDate) : ""}`;
  document.querySelector("#quote-email-shown").textContent = qd.email || "";
  document.querySelector("#quote-saved-note").textContent = saved ? "✓ Saved to our team — we will reply within 24 hours." : "⚠ Not saved to database: " + errMsg.slice(0,120);
  form.hidden = true; document.querySelector("#quote-success").hidden = false;
  showToast(saved ? "Quote sent — reference " + quoteRef : "Quote NOT saved: " + errMsg.slice(0,80));
  btn.disabled = false; btn.textContent = "Get My Free Quote →";
});
document.querySelectorAll("[data-open-quote]").forEach(b => b.addEventListener("click", () => {
  const f = document.querySelector("#quote-form"); if (f) { f.hidden = false; f.reset(); }
  const s = document.querySelector("#quote-success"); if (s) s.hidden = true;
}));

// Receipt buttons - Download = real file, Print = PDF via print dialog
document.querySelector("#success-view-receipt")?.addEventListener("click", ()=> openReceipt(window.__lastBookingRef));
document.querySelector("#success-view-status")?.addEventListener("click", ()=> showBookingStatus(window.__lastBookingRef));
document.querySelector("#receipt-print-btn")?.addEventListener("click", ()=> window.print());
document.querySelector("#receipt-download-btn")?.addEventListener("click", ()=> downloadReceiptFile(currentReceiptRef));
document.querySelector("#status-lookup")?.addEventListener("submit", e=>{ e.preventDefault(); const ref=document.querySelector("#status-reference-input").value.trim().toUpperCase(); renderBookingStatus(ref||undefined); });
document.addEventListener("click", e=>{
  const close = e.target.closest("[data-close-receipt]"); if(close) closeReceipt();
  const view = e.target.closest("[data-view-receipt]"); if(view){ openReceipt(view.dataset.viewReceipt); return; }
  const dl = e.target.closest("[data-download-receipt]"); if(dl){ downloadReceiptFile(dl.dataset.downloadReceipt); return; }
  const statusLink = e.target.closest('a[href="#booking-status"]'); if(statusLink){ e.preventDefault(); showBookingStatus(); }
});
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeReceipt(); });
window.addEventListener("popstate", renderRoute);
window.addEventListener("hashchange", renderRoute);
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  window.setInterval(() => showHeroSlide(heroIndex + 1), 6500);
  window.setInterval(() => { testimonialIndex = (testimonialIndex + 1) % testimonials.length; renderTestimonial(); }, 6500);
}
document.addEventListener("click",(e)=>{ const s=e.target.closest('a[aria-label="Instagram"], a[aria-label="X / Twitter"], a[aria-label="LinkedIn"]'); if(s){e.preventDefault(); showToast("Follow us — link coming soon. Use Get a Quote to contact us.");} const j=e.target.closest(".join-link"); if(j){ showToast("Want to join as talent? Send us a quote with your details.");} });
