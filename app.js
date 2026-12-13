// Public browser key only. Never place a Supabase service_role key in this file.
const SUPABASE_URL = "https://xetuvwgsoggqqenzxuwq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_B0dD3Ae0z2Z3NNBcIjciNg_ikwvU74K";
const configured = !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let gifts = [], activeCategory = "all", activeTab = "products";
const $ = id => document.getElementById(id);
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)}
function openModal(id){$(id).hidden=false} function closeModal(id){$(id).hidden=true}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m.id)}));
$("adminOpen").onclick=()=>{openModal("adminModal");refreshAuthUI()};
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function safeUrl(s){try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}}
function demoGifts(){return [
{id:"demo1",name:"Porcelain Dinner Set",category:"Dining & Tableware",brand:"Villeroy & Boch · Timeless white",price:"€149",image_url:"https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80",shop_url:"https://www.villeroy-boch.com",is_reserved:false},
{id:"demo2",name:"Wine Glass Set",category:"Dining & Tableware",brand:"RIEDEL · Set of 4",price:"€65",image_url:"https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=900&q=80",shop_url:"https://www.riedel.com",is_reserved:false},
{id:"demo3",name:"Cast Iron Dutch Oven",category:"Kitchen",brand:"Le Creuset · 24 cm",price:"€279",image_url:"https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",shop_url:"https://www.lecreuset.de",is_reserved:false},
{id:"demo4",name:"Chef's Knife",category:"Kitchen",brand:"ZWILLING · Kitchen essential",price:"€89",image_url:"https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=80",shop_url:"https://www.zwilling.com",is_reserved:false},
{id:"demo5",name:"Handcrafted Ceramic Vase",category:"Home & Living",brand:"Ferm Living · Natural finish",price:"€79",image_url:"https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=80",shop_url:"https://fermliving.com",is_reserved:false},
{id:"demo6",name:"Linen Throw",category:"Home & Living",brand:"Natural linen · Soft neutral tone",price:"€95",image_url:"https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80",shop_url:"https://www.hessnatur.com",is_reserved:false}
]}
async function loadGifts(){
  if(!db){gifts=demoGifts();renderGifts();return}
  const {data,error}=await db.from("gifts").select("id,name,category,brand,price,image_url,shop_url,is_reserved").eq("is_active",true).order("sort_order").order("created_at");
  if(error){$("giftGrid").innerHTML='<p class="loading">The wishlist is temporarily unavailable. Please try again later.</p>';return}
  gifts=data||[];renderGifts();
}
function renderGifts(){
 const list=gifts.filter(g=>activeCategory==="all"||g.category===activeCategory);
 $("giftGrid").innerHTML=list.length?list.map(g=>{
  const image=safeUrl(g.image_url||""); const shop=safeUrl(g.shop_url||"");
  return `<article class="gift-card"><div class="gift-photo">${image?`<img src="${esc(image)}" alt="${esc(g.name)}" loading="lazy">`:""}</div><div class="gift-details"><div class="gift-category">${esc(g.category)}</div><h3>${esc(g.name)}</h3><div class="gift-brand">${esc(g.brand||"")}</div><div class="gift-price">${esc(g.price||"")}</div><div class="gift-actions">${g.is_reserved?'<span class="reserved">Already reserved</span>':`<button class="primary reserve-btn" data-id="${esc(g.id)}">Reserve this gift</button>`}${shop?`<a class="shop-link" href="${esc(shop)}" target="_blank" rel="noopener noreferrer">View shop ↗</a>`:""}</div></div></article>`;
 }).join(""):'<p class="loading">No gifts in this category just yet.</p>';
 document.querySelectorAll(".reserve-btn").forEach(b=>b.onclick=()=>startReservation(b.dataset.id));
}
document.querySelectorAll(".filter[data-category]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filter[data-category]").forEach(x=>x.classList.toggle("active",x===b));activeCategory=b.dataset.category;renderGifts()});
function startReservation(id){const g=gifts.find(x=>String(x.id)===String(id));if(!g||g.is_reserved)return;$("reserveGiftId").value=id;$("reserveTitle").textContent=g.name;$("guestName").value="";$("reserveError").textContent="";openModal("reserveModal")}
$("reserveForm").onsubmit=async e=>{
 e.preventDefault();const id=$("reserveGiftId").value;const name=$("guestName").value.trim();
 if(!db){$("reserveError").textContent="Reservations will be enabled once the website is connected to its shared database.";return}
 const {data,error}=await db.rpc("reserve_gift",{p_gift_id:id,p_guest_name:name||null});
 if(error){$("reserveError").textContent=error.message.includes("already")?"Sorry, this gift has just been reserved by someone else.":"We couldn't save the reservation. Please try again.";return}
 closeModal("reserveModal");toast("Thank you — your reservation is confirmed.");await loadGifts();
};
async function refreshAuthUI(){
 if(!db){$("adminLogin").hidden=false;$("adminPanel").hidden=true;$("loginError").textContent="Connect the Supabase project first (see SETUP.md).";return}
 const {data:{session}}=await db.auth.getSession();$("adminLogin").hidden=!!session;$("adminPanel").hidden=!session;if(session)loadAdminGifts();
}
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginError").textContent="";const {error}=await db.auth.signInWithPassword({email:$("adminEmail").value,password:$("adminPassword").value});if(error){$("loginError").textContent="Sign-in failed. Check your email and password.";return}refreshAuthUI()};
$("logout").onclick=async()=>{await db.auth.signOut();refreshAuthUI()};
async function loadAdminGifts(){
 const {data,error}=await db.from("gifts").select("*").order("sort_order").order("created_at");if(error){$("manageGiftList").textContent=error.message;return}
 $("manageGiftList").innerHTML=(data||[]).map(g=>`<div class="manage-row"><div><strong>${esc(g.name)}</strong><small>${esc(g.category)} · ${g.is_reserved?"Reserved":"Available"}${g.is_active?"":" · Hidden"}</small></div><div><button data-edit="${esc(g.id)}">Edit</button> <button data-delete="${esc(g.id)}">Delete</button></div></div>`).join("")||"<p>No gifts added yet.</p>";
 document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editGift(data.find(g=>String(g.id)===b.dataset.edit)));
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteGift(b.dataset.delete));
}
function editGift(g){$("giftId").value=g.id;$("giftName").value=g.name;$("giftCategory").value=g.category;$("giftBrand").value=g.brand||"";$("giftPrice").value=g.price||"";$("giftImage").value=g.image_url||"";$("giftShop").value=g.shop_url||"";window.scrollTo({top:document.querySelector(".admin-modal").offsetTop,behavior:"smooth"})}
function clearGiftForm(){$("giftForm").reset();$("giftId").value="";$("giftError").textContent=""}
$("clearGift").onclick=clearGiftForm;
$("giftForm").onsubmit=async e=>{
 e.preventDefault();$("giftError").textContent="";
 const payload={name:$("giftName").value.trim(),category:$("giftCategory").value,brand:$("giftBrand").value.trim(),price:$("giftPrice").value.trim(),image_url:safeUrl($("giftImage").value),shop_url:safeUrl($("giftShop").value),is_active:true};
 const id=$("giftId").value;const result=id?await db.from("gifts").update(payload).eq("id",id):await db.from("gifts").insert(payload);
 if(result.error){$("giftError").textContent="Could not save this gift. Please check the fields and try again.";return}
 clearGiftForm();toast("Gift saved.");loadAdminGifts();loadGifts();
};
async function deleteGift(id){if(!confirm("Delete this gift from the registry?"))return;const {error}=await db.from("gifts").delete().eq("id",id);if(error){toast("Could not delete gift.");return}toast("Gift deleted.");loadAdminGifts();loadGifts()}
document.querySelectorAll("[data-tab]").forEach(button=>button.onclick=()=>{
  activeTab=button.dataset.tab;
  document.querySelectorAll("[data-tab]").forEach(tab=>tab.classList.toggle("active",tab===button));
  $("adminProducts").hidden=activeTab!=="products";
  $("adminReservations").hidden=activeTab!=="reservations";
  if(activeTab==="reservations")loadReservations();
});
async function loadReservations(){
 const {data,error}=await db.from("reservations").select("id,guest_name,created_at,gifts(name)").order("created_at",{ascending:false});
 if(error){$("reservationList").textContent="Could not load reservations.";return}
 $("reservationList").innerHTML=(data||[]).map(r=>`<div class="manage-row"><div><strong>${esc(r.gifts?.name||"Gift")}</strong><small>${r.guest_name?`Reserved by ${esc(r.guest_name)}`:"Reserved anonymously"} · ${new Date(r.created_at).toLocaleString()}</small></div><button data-release="${esc(r.id)}">Release</button></div>`).join("")||"<p>No reservations yet.</p>";
 document.querySelectorAll("[data-release]").forEach(b=>b.onclick=async()=>{const {error}=await db.rpc("release_reservation",{p_reservation_id:b.dataset.release});if(error){toast("Could not release reservation.");return}toast("Reservation released.");loadReservations();loadGifts();loadAdminGifts()});
}
if(db){db.auth.onAuthStateChange(()=>refreshAuthUI())}
loadGifts();
