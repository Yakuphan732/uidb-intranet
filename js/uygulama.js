/* Yönlendirme, formlar, pencereler ve olaylar */
(function () {
  "use strict";
  const { h } = Y, V = Depo.veri, $ = s => document.querySelector(s);
  const MENU = [["ana", "Ana sayfa"], ["takvim", "Takvim"], ["gorevler", "Görev dağılımı"], ["isler", "İş takibi"], ["hareketler", "İzin, görev, denetim"], ["egitimler", "Eğitimler"], ["tezler", "Tez takibi"], ["personel", "Personel"], ["yonetim", "Yönetim"]];
  const koy = (el, x) => { el.innerHTML = String(x); };
  const pencere = $("#pencere");
  let girisYeni = false;
  let acik = null; // açık form: {k, id, kayit}

  function mesaj(m, hata) {
    const d = $("#mesaj"); d.textContent = m; d.className = hata ? "hata acik" : "acik";
    if (d.showPopover) { if (d.matches(":popover-open")) d.hidePopover(); d.showPopover(); } // açık pencerenin de üstünde görünsün
    clearTimeout(mesaj.z); mesaj.z = setTimeout(() => d.className = "", hata ? 8000 : 3500);
  }
  const HATA = { "permission-denied": "Bu işlem için yetkiniz yok.", "auth/invalid-credential": "E-posta veya şifre hatalı.", "auth/wrong-password": "E-posta veya şifre hatalı.", "auth/user-not-found": "E-posta veya şifre hatalı.", "auth/invalid-email": "E-posta adresi geçersiz.", "auth/too-many-requests": "Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", "auth/weak-password": "Şifre çok zayıf.", "auth/network-request-failed": "Bağlantı kurulamadı.", "auth/email-already-in-use": "Ortak hesap zaten var. Şifresi unutulduysa Firebase konsolundan silip yeniden oluşturun.", "unavailable": "Sunucuya ulaşılamıyor. İnternet bağlantınızı kontrol edin." };
  const hataMetni = e => HATA[e?.code] || `İşlem tamamlanamadı (${e?.code || e?.message || "bilinmeyen hata"}).`;
  async function dene(is, tamam) { try { await is(); if (tamam) mesaj(tamam); return true; } catch (e) { console.error(e); mesaj(hataMetni(e), true); return false; } }

  /* Ortak hesapta kişi, bu tarayıcıda seçtiği adla loglanır */
  const benKim = () => { try { return localStorage.getItem("uidb-ben") || ""; } catch { return S.benId || ""; } };
  Depo.kim = () => { const b = S.ben; if (!b) return ""; if (b.eposta === UIDB_AYAR.ortakEposta && b.eposta) return M.kisi(benKim())?.ad || ""; return M.kisi(b.personelId)?.ad || b.eposta || "Yönetici"; };

  /* ---- Çizim ---- */
  function ciz() {
    const b = S.ben;
    document.body.classList.toggle("girissiz", !b || !!b.yetkisiz);
    if (!b || b.yetkisiz) return girisCiz();
    if (!G.SAYFA[S.sayfa] || (S.sayfa === "yonetim" && !M.yonetici())) S.sayfa = "ana";
    koy($("#menu"), h`${MENU.filter(([s]) => s !== "yonetim" || M.yonetici()).map(([s, m]) => h`<a href="#${s}" ${s === S.sayfa ? new Y.Ham('aria-current="page"') : ""}>${m}</a>`)}`);
    koy($("#hesap"), Depo.tip === "yerel"
      ? h`<label>Görüntüleyen<select id="rol"><option value="">Yönetici</option>${M.aktif().map(p => h`<option value="${p.id}" ${b.rol !== "yonetici" && b.personelId === p.id ? new Y.Ham("selected") : ""}>${p.ad}</option>`)}</select></label>`
      : h`<span>${b.eposta === UIDB_AYAR.ortakEposta ? "Ortak hesap" : M.kisi(b.personelId)?.ad || b.eposta}<small>${b.rol === "yonetici" ? "Yönetici" : "Personel"}</small></span>${b.eposta === UIDB_AYAR.ortakEposta ? h`<label>Adınız (loglara yazılır)<select id="ben"><option value="">Seçin</option>${M.aktif().map(p => h`<option value="${p.id}" ${p.id === benKim() ? new Y.Ham("selected") : ""}>${p.ad}</option>`)}</select></label>` : ""}<button type="button" class="dugme ufak" data-eylem="cikis">Çıkış</button>`);
    const alt = [["ana", "Ana sayfa", "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"], ["takvim", "Takvim", "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"], ["+", "Ekle", "M12 5v14M5 12h14"], ["hareketler", "Kayıtlar", "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"], ["menu", "Menü", "M4 7h16M4 12h16M4 17h16"]];
    const menuAcik = document.body.classList.contains("menu-acik");
    if (!$("#alt")) document.body.insertAdjacentHTML("beforeend", '<nav id="alt" aria-label="Hızlı menü"></nav>'); // önbellekte eski index.html kalmışsa
    koy($("#alt"), h`${alt.map(([s, m, d]) => {
      const ic = h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${m}`, secili = s === S.sayfa || (s === "menu" && !["ana", "takvim", "hareketler"].includes(S.sayfa));
      return s === "+" ? h`<button type="button" class="arti" data-eylem="ekle-sec">${ic}</button>` : s === "menu" ? h`<button type="button" data-eylem="menu" aria-expanded="${menuAcik}" class="${secili ? "secili" : ""}">${ic}</button>` : h`<a href="#${s}" class="${secili ? "secili" : ""}" ${secili ? new Y.Ham('aria-current="page"') : ""}>${ic}</a>`;
    })}`);
    $("#yerel-not").hidden = Depo.tip !== "yerel";
    const o = document.activeElement, id = o?.id && $("#icerik").contains(o) ? o.id : null, sec = id && "selectionStart" in o ? o.selectionStart : null;
    koy($("#icerik"), G.SAYFA[S.sayfa]());
    if (S.mobil && $("#icerik .sec")) { // telefonda süzgeçler tek düğmenin arkasında
      const n = [S.kisi, S.yil, S.durum, S.islem].filter(Boolean).length + (S.sayfa === "takvim" ? S.gizli.size : 0);
      $("#icerik .arac").insertAdjacentHTML("beforeend", String(h`<button type="button" class="dugme suz" data-eylem="suz" aria-expanded="${!!S.suzAcik}">Süz${n ? ` (${n} etkin)` : ""}</button>`));
      $("#icerik").classList.toggle("suz-acik", !!S.suzAcik);
    }
    // CSP satır içi stile izin vermediği için ızgara konumu buradan verilir
    document.querySelectorAll(".hafta [data-s]").forEach(e => { e.style.gridColumn = `${e.dataset.s} / span ${e.dataset.u || 1}`; if (e.dataset.r) e.style.gridRow = e.dataset.r; });
    if (id) { const y = document.getElementById(id); y?.focus(); if (sec != null) try { y.setSelectionRange(sec, sec); } catch { } }
    document.title = `${MENU.find(m => m[0] === S.sayfa)[1]} – UİDB İntranet`;
  }
  function girisCiz() {
    const b = S.ben;
    koy($("#giris"), b?.yetkisiz
      ? h`<h1>Erişim bekleniyor</h1><p>${b.eposta} hesabı ${b.hata ? "doğrulanamadı" : "henüz yetkilendirilmemiş"}. ${b.hata ? "Bağlantınızı kontrol edip sayfayı yenileyin." : "Yöneticinizden kullanıcı eklemesini isteyin."}</p><button type="button" class="dugme" data-eylem="cikis">Çıkış yap</button>`
      : h`<p class="kurum">${UIDB_AYAR.kurum}</p><h1>${UIDB_AYAR.birim}</h1><form id="giris-form">${S.epostali ? h`<label>E-posta<input type="email" name="eposta" autocomplete="username" required></label>` : h`<input type="hidden" name="eposta" value="${UIDB_AYAR.ortakEposta}">`}<label>Şifre<input type="password" name="sifre" autocomplete="current-password" required></label><button class="dugme ana">Giriş yap</button>${S.epostali ? h`<button type="button" class="baglanti" data-eylem="sifre">Şifremi unuttum</button>` : ""}<button type="button" class="baglanti" data-eylem="giris-tur">${S.epostali ? "Ortak şifreyle gir" : "Yedek yönetici girişi"}</button></form>`);
  }

  /* ---- Pencereler ---- */
  const ac = x => { koy(pencere, x); if (!pencere.open) pencere.showModal(); };
  const kapat = () => { acik = null; pencere.close(); };
  pencere.addEventListener("close", () => { acik = null; koy(pencere, ""); });
  const baslikH = m => h`<header><h2>${m}</h2><button type="button" class="kapat" data-eylem="kapat" aria-label="Kapat">×</button></header>`;

  function alanH(a, d) {
    const v = d[a.k] ?? "", ad = a.k, z = a.z ? new Y.Ham("required") : "", S1 = c => c ? new Y.Ham("selected") : "";
    const tum = l => [...M.aktif(), ...M.sirali().filter(p => p.durum === "Pasif" && [].concat(l).includes(p.id))];
    if (a.t === "kisiler") return h`<fieldset data-alan="${ad}"><legend>${a.e}</legend><div class="secmeler">${tum(v || []).map(p => h`<label><input type="checkbox" name="${ad}" value="${p.id}" ${(v || []).includes(p.id) ? new Y.Ham("checked") : ""}>${p.ad}</label>`)}</div></fieldset>`;
    if (a.t === "onay") return h`<label class="tek" data-alan="${ad}"><input type="checkbox" name="${ad}" ${v ? new Y.Ham("checked") : ""}>${a.e}</label>`;
    let g;
    if (a.t === "kisi") g = h`<select name="${ad}" ${z}><option value="">Seçin</option>${tum(v).map(p => h`<option value="${p.id}" ${S1(p.id === v)}>${p.ad}</option>`)}</select>`;
    else if (a.s) { const s = v && !a.s.includes(v) ? [...a.s, v] : a.s; g = h`<select name="${ad}" ${z}>${s.map(x => h`<option ${S1(x === v)}>${x}</option>`)}</select>`; }
    else if (a.t === "metin" || a.t === "satirlar") g = h`<textarea name="${ad}" rows="${a.t === "satirlar" ? 6 : 3}" ${z}>${a.t === "satirlar" ? (v || []).join("\n") : v}</textarea>`;
    else g = h`<input type="${a.t || "text"}" name="${ad}" value="${v}" maxlength="500" ${z}>`;
    return h`<label class="${a.yarim ? "yarim" : ""}" data-alan="${ad}">${a.e}${g}</label>`;
  }
  function alanlar() {
    const { k, kayit, yeni } = acik, dar = !yeni && M.yalnizDurum(k, kayit);
    return M.SEMA[k].alan.filter(a => (!dar || a.atanan) && !(a.y && !M.yonetici())).map(a => a.onay && !M.yonetici() ? { ...a, s: yeni ? M.BEKLEYEN : [...M.BEKLEYEN, "İptal"] } : a);
  }
  function form(k, id, ilk = {}) {
    const eski = id && V[k].find(r => r.id === id);
    const kayit = eski ? { ...eski } : { personelId: S.ben.personelId || "", durum: "", ...(k === "gorevlendirmeler" ? { durum: "Onay Bekliyor" } : {}), ...(k === "duyurular" ? { tarih: Y.bugun() } : {}), ...ilk };
    acik = { k, id: id || Y.kimlik(), kayit, yeni: !eski };
    formCiz(eski);
  }
  function formCiz(eski) {
    const { k, kayit, kaynak, diger } = acik, s = M.SEMA[k];
    const turSec = (eski || kaynak) && M.yonetici() && M.KAYIT[k] && (k !== "etkinlikler" || kayit.tur === "Denetim");
    ac(h`<form id="form" novalidate>${baslikH(eski || kaynak ? `${s.ad}: düzenle` : `${s.ad}: yeni`)}<div class="alanlar">${turSec ? h`<label>Kayıt türü<select id="kayit-turu">${Object.entries(M.KAYIT).map(([v, m]) => h`<option value="${v}" ${v === k ? new Y.Ham("selected") : ""}>${m}</option>`)}</select></label>` : ""}${alanlar().map(a => alanH(a, kayit))}</div>${diger?.length ? h`<p class="not">Kaydederken ${M.adlar(diger)} için de ayrı birer kayıt açılır.</p>` : ""}<div id="uyarilar" aria-live="polite"></div>
      <footer>${eski && M.yetki("sil", k, eski) && !M.yalnizDurum(k, eski) ? G.dugme("sil", "Sil", {}, "tehlike") : ""}<span></span>${G.dugme("kapat", "Vazgeç")}<button class="dugme ana">Kaydet</button></footer></form>`);
    formYenile();
  }
  function turDegistir(k) {
    const ilk = acik.kaynak || { k: acik.k, id: acik.id, kayit: acik.kayit };
    const simdi = { ...acik.kayit, ...formOku(), id: acik.id };
    if (k === ilk.k) { // vazgeçildi: özgün kayda dön
      acik = { k, id: ilk.id, kayit: ilk.kayit, yeni: false }; return formCiz(ilk.kayit);
    }
    // hep özgün kayıttan çevrilir; ara geçişlerde bilgi kaybolmaz
    const { kayit, digerKisiler } = M.cevir(ilk.k, acik.kaynak ? ilk.kayit : simdi, k);
    acik = { k, id: ilk.id, kayit: { ...kayit, id: ilk.id }, yeni: true, kaynak: acik.kaynak ? ilk : { ...ilk, kayit: simdi }, diger: digerKisiler };
    formCiz(null);
  }
  function formOku() {
    const f = $("#form"), d = {};
    for (const a of alanlar()) {
      const e = f.elements[a.k];
      if (a.t === "kisiler") d[a.k] = [...f.querySelectorAll(`input[name="${a.k}"]:checked`)].map(x => x.value);
      else if (a.t === "onay") d[a.k] = e.checked;
      else if (a.t === "satirlar") d[a.k] = e.value.split("\n").map(x => x.trim()).filter(Boolean);
      else if (a.t === "number") d[a.k] = Number(e.value) || 0;
      else d[a.k] = e.value.trim();
    }
    return d;
  }
  function formYenile(degisen) {
    const f = $("#form"); if (!f || !acik) return;
    if (degisen === "baslangic" && f.elements.bitis && (!f.elements.bitis.value || f.elements.bitis.value < f.elements.baslangic.value)) f.elements.bitis.value = f.elements.baslangic.value;
    const d = { ...acik.kayit, ...formOku(), id: acik.id };
    alanlar().forEach(a => { if (a.goster) f.querySelector(`[data-alan="${a.k}"]`).hidden = !a.goster(d); });
    koy($("#uyarilar"), h`${M.uyarilar(acik.k, d).map(([t, m]) => h`<p class="${t}">${m}</p>`)}`);
  }
  async function formKaydet(f) {
    const { k, id, kayit, yeni, kaynak, diger } = acik, d = formOku(), tam = { ...kayit, ...d, id };
    const eksik = alanlar().find(a => (a.z || a.zorunluysa?.(tam)) && !(a.goster && !a.goster(tam)) && !d[a.k]);
    if (eksik) { mesaj(`“${eksik.e}” alanını doldurun.`, true); f.elements[eksik.k]?.focus?.(); return; }
    const h1 = M.uyarilar(k, tam).find(u => u[0] === "hata"); if (h1) return mesaj(h1[1], true);
    alanlar().forEach(a => { if (a.goster && !a.goster(tam)) d[a.k] = a.k === "tekrar" ? "Yok" : ""; });
    const y = { ...d, id };
    if (yeni) { if (k === "izinler" || k === "gorevlendirmeler") y.personelId = d.personelId || S.ben.personelId; if (k === "etkinlikler" || k === "isler") y.olusturan = S.ben.uid; }
    const btn = f.querySelector("footer .ana"); btn.disabled = true;
    const ok = await dene(() => kaynak ? Depo.donustur(kaynak.k, kaynak.id, k, [{ ...kayit, ...y }, ...(diger || []).map(p => ({ ...kayit, ...y, id: Y.kimlik(), personelId: p }))])
      : k === "izinler" ? Depo.izinKaydet(yeni ? y : { ...kayit, ...y }) : Depo.kaydet(k, y), "Kaydedildi.");
    btn.disabled = false; if (ok) kapat();
  }
  function detay(k, id) {
    const r = V[k].find(x => x.id === id); if (!r) return;
    const kaynak = k === "yokluk" ? { alan: [{ k: "personelId", e: "Personel", t: "kisi" }, { k: "vekil", e: "Vekâlet eden", t: "kisi" }] } : M.SEMA[k];
    const goster = a => a.t === "kisi" ? M.ad(r[a.k]) : a.t === "kisiler" ? M.adlar(r[a.k]) : a.t === "date" ? Y.uzun(r[a.k]) : r[a.k];
    const alan = kaynak.alan.filter(a => !["baslangic", "bitis", "baslik", "ad", "yarimGun"].includes(a.k) && !(a.goster && !a.goster(r)) && r[a.k] && (!Array.isArray(r[a.k]) || r[a.k].length) && r[a.k] !== "Yok");
    // yokluk kaydının asıl izin kaydı varsa (yönetici/kendisi) oradan düzenlenir
    const dk = k === "yokluk" ? "izinler" : k, dr = V[dk].find(x => x.id === id);
    ac(h`${baslikH(r.baslik || r.ad || r.konu || `${M.ad(r.personelId)}: izin`)}<dl>${r.baslangic ? h`<dt>Tarih</dt><dd>${Y.aralik(r.baslangic, r.bitis)}</dd>` : ""}${alan.map(a => h`<dt>${a.e}</dt><dd class="metin">${goster(a)}</dd>`)}</dl><footer><span></span>${G.dugme("kapat", "Kapat")}${dr && M.yetki("duzenle", dk, dr) ? G.dugme("duzenle", "Düzenle", { k: dk, id }, "ana") : ""}</footer>`);
  }
  function gunPencere(g) {
    const o = G.suz(M.olaylar(g, g));
    ac(h`${baslikH(`${Y.uzun(g)}, ${Y.gunAdi(g)}`)}${o.length ? h`<ul class="liste">${o.map(G.olaySatir)}</ul>` : G.bos("Bu günde kayıt yok.")}<footer class="sar">${["Toplantı", "Denetim", "Etkinlik"].map(t => G.dugme("ekle", `${t} ekle`, { k: "etkinlikler", tur: t, g }, t === "Toplantı" ? "ana" : ""))}${M.yetki("ekle", "izinler") ? [G.dugme("ekle", "İzin ekle", { k: "izinler", g }), G.dugme("ekle", "Görevlendirme ekle", { k: "gorevlendirmeler", g })] : ""}</footer>`);
  }

  /* ---- Eylemler ---- */
  const EYLEM = {
    kapat, olay: d => detay(d.k, d.id), gun: d => gunPencere(d.g), duzenle: d => form(d.k, d.id),
    ekle: d => form(d.k, null, { ...(d.tur ? { tur: d.tur } : {}), ...(d.g ? { baslangic: d.g, bitis: d.g } : {}), ...(d.g && d.k === "isler" ? { sonTarih: d.g } : {}) }),
    async sil() { const { k, id } = acik; if (!confirm("Bu kayıt silinsin mi? Bu işlem geri alınamaz.")) return; if (await dene(() => k === "izinler" ? Depo.izinSil(id) : Depo.sil(k, id), "Silindi.")) kapat(); },
    onayla(d) { dene(() => Depo.kaydet(d.k, { id: d.id, durum: "Onaylandı" }), "Onaylandı."); },
    rapor(d) { const r = V.raporlama.find(x => x.id === d.id); dene(() => Depo.kaydet("raporlama", { id: r.id, durum: r.durum === "Tamamlandı" ? "Bekliyor" : "Tamamlandı" }), "Güncellendi."); },
    ay(d) { S.ay = +d.n ? Y.ayEkle(S.ay + "-01", +d.n).slice(0, 7) : Y.bugun().slice(0, 7); ciz(); },
    gorunum(d) { S.gorunum = d.v; ciz(); }, kayit(d) { S.kayit = d.v; S.durum = ""; ciz(); }, "yon-sekme"(d) { S.yonSekme = d.v; S.ara = ""; ciz(); }, sekme(d) { S.sekme = d.s; S.ara = ""; if (S.sayfa === "gorevler") ciz(); },
    tur(d) { S.gizli.has(d.t) ? S.gizli.delete(d.t) : S.gizli.add(d.t); ciz(); },
    yazdir: () => print(),
    ics() { const a = S.ay + "-01"; const o = G.suz(M.olaylar(a, Y.ekle(Y.ayEkle(a, 12), -1))); if (!o.length) return mesaj("Aktarılacak kayıt yok.", true); Y.indir("uidb-takvim.ics", Y.ics(o.map(x => ({ ...x, detay: [x.personeller.length ? `Personel: ${M.adlar(x.personeller)}` : "", x.detay].filter(Boolean).join("\n") }))), "text/calendar"); mesaj(`${o.length} kayıt aktarıldı (12 ay).`); },
    csv() { const [b, s] = G.CSV[S.sayfa](); Y.indir(`uidb-${S.sayfa}-${Y.bugun()}.csv`, Y.csv(b, s), "text/csv"); },
    yedek() { Y.indir(`uidb-yedek-${Y.bugun()}.json`, JSON.stringify(Object.fromEntries(Depo.HEPSI.map(k => [k, V[k]])), null, 1), "application/json"); },
    yukle: () => $("#dosya").click(),
    menu() { const a = document.body.classList.toggle("menu-acik"); $("#alt [data-eylem=menu]")?.setAttribute("aria-expanded", a); },
    suz() { S.suzAcik = !S.suzAcik; ciz(); },
    "gun-sec"(d) { S.gun = d.g; if (d.g.slice(0, 7) !== S.ay) S.ay = d.g.slice(0, 7); ciz(); },
    "ekle-sec"(d) {
      const g = d.g || (S.sayfa === "takvim" && S.gorunum === "ay" && S.gun !== Y.bugun() ? S.gun : ""), e = g ? { g } : {};
      ac(h`${baslikH(g ? `${Y.uzun(g)}: ne ekleyeceksiniz?` : "Ne ekleyeceksiniz?")}<div class="ekle-izgara">${[["İzin", "izinler"], ["Görevlendirme", "gorevlendirmeler"], ["Denetim", "etkinlikler"], ["Toplantı", "etkinlikler"], ["Etkinlik", "etkinlikler"], ["İş", "isler"]].filter(([, k]) => M.yetki("ekle", k)).map(([m, k]) => h`<button type="button" class="${M.sinif(m)}" data-eylem="ekle" data-k="${k}" ${k === "etkinlikler" ? new Y.Ham(`data-tur="${m}"`) : ""} ${g ? new Y.Ham(`data-g="${g}"`) : ""}>${m}</button>`)}${M.yonetici() ? h`<button type="button" class="t-donem" data-eylem="ekle" data-k="duyurular">Duyuru</button>` : ""}</div>`);
    },
    cikis: () => Depo.cikis(),
    async sifre() { const e = $("#giris-form").elements.eposta; if (!e.value || !e.checkValidity()) { e.focus(); return mesaj("Önce e-posta adresinizi yazın.", true); } dene(() => Depo.sifreUnuttum(e.value), "Hesabınız varsa şifre belirleme bağlantısı e-postanıza gönderildi."); },
    "giris-tur"() { S.epostali = !S.epostali; girisCiz(); $("#giris-form input:not([type=hidden])").focus(); },
    "sifre-form"(d) { ac(h`<form id="sifre-form" data-is="${d.is}">${baslikH(d.is === "olustur" ? "Ortak şifreyi belirle" : "Ortak şifreyi değiştir")}<div class="alanlar">${d.is === "degistir" ? h`<label>Şimdiki şifre<input type="password" name="eski" autocomplete="current-password" required></label>` : ""}<label>Yeni şifre (en az 12 karakter)<input type="password" name="yeni" autocomplete="new-password" minlength="12" required></label><label>Yeni şifre, yeniden<input type="password" name="tekrar" autocomplete="new-password" required></label></div><p class="not">Site internete açık olduğu için tahmin edilmesi zor bir şifre seçin; kurum adı ve yıl gibi bilgiler kullanmayın.${d.is === "degistir" ? " Yeni şifreyi tüm personele iletmeniz gerekir." : ""}</p><footer><span></span>${G.dugme("kapat", "Vazgeç")}<button class="dugme ana">Kaydet</button></footer></form>`); },
    "uye-sil"(d) { const u = V.uyeler.find(x => x.id === d.id); if (confirm(`${u.eposta} adresinin erişimi kaldırılsın mı?`)) dene(() => Depo.sil("uyeler", u.id), "Erişim kaldırıldı."); },
  };
  document.addEventListener("click", e => {
    if (e.target === pencere) { if (!$("#form")) kapat(); return; }
    const b = e.target.closest("[data-eylem]"); if (b) EYLEM[b.dataset.eylem]?.(b.dataset);
    if (e.target.closest("#menu a")) document.body.classList.remove("menu-acik");
    if (e.target.closest("#alt a, #alt .arti")) document.body.classList.remove("menu-acik");
  });
  matchMedia("(max-width:760px)").addEventListener("change", e => { S.mobil = e.matches; document.body.classList.remove("menu-acik"); if (S.ben && !S.ben.yetkisiz) ciz(); });
  document.addEventListener("input", e => {
    if (e.target.matches("[data-ara]")) { S.ara = e.target.value; ciz(); }
    else if (e.target.id !== "kayit-turu" && e.target.closest("#form")) formYenile(e.target.name);
  });
  document.addEventListener("change", async e => {
    const t = e.target;
    if (t.dataset.sec) { S[t.dataset.sec] = t.value; ciz(); }
    if (t.id === "kayit-turu") return turDegistir(t.value);
    if (t.id === "ben") { S.benId = t.value; try { localStorage.setItem("uidb-ben", t.value); } catch { } }
    if (t.id === "rol") { S.ben = t.value ? { uid: "yerel-" + t.value, rol: "personel", personelId: t.value } : { uid: "yerel", rol: "yonetici", personelId: "" }; S.kisi = S.durum = ""; yerelSuz(); ciz(); }
    if (t.id === "dosya" && t.files[0]) {
      let p; try { p = JSON.parse(await t.files[0].text()); } catch { p = null; }
      t.value = "";
      const n = p && typeof p === "object" ? Depo.HEPSI.reduce((a, k) => a + (Array.isArray(p[k]) ? p[k].length : 0), 0) : 0;
      if (!n) return mesaj("Bu dosyada yüklenecek kayıt bulunamadı.", true);
      if (confirm(`${n} kayıt yüklenecek; aynı kimlikli kayıtların üzerine yazılır. Devam edilsin mi?`)) dene(() => Depo.yukle(p), `${n} kayıt yüklendi.`);
    }
  });
  document.addEventListener("submit", e => {
    e.preventDefault(); const f = e.target;
    if (f.id === "form") formKaydet(f);
    if (f.id === "giris-form") { girisYeni = true; dene(() => Depo.giris(f.elements.eposta.value.trim(), f.elements.sifre.value)).then(ok => { if (!ok) girisYeni = false; }); }
    if (f.id === "sifre-form") {
      const { eski, yeni, tekrar } = f.elements, b = f.querySelector("footer .ana");
      if (yeni.value.length < 12) return mesaj("Şifre en az 12 karakter olmalı.", true);
      if (yeni.value !== tekrar.value) return mesaj("İki şifre aynı değil.", true);
      b.disabled = true;
      dene(() => f.dataset.is === "olustur" ? Depo.ortakOlustur(yeni.value) : Depo.sifreDegistir(eski.value, yeni.value), "Ortak şifre kaydedildi.").then(ok => { b.disabled = false; if (ok) kapat(); });
    }
  });

  /* Yerel modda personel görünümü: buluttaki okuma kuralını taklit eder */
  let tumIzin = null;
  function yerelSuz() {
    if (Depo.tip !== "yerel") return;
    if (!tumIzin) { tumIzin = Object.getOwnPropertyDescriptor(V, "izinler").value; Object.defineProperty(V, "izinler", { get: () => M.yonetici() || Depo.icYazim ? tumIzin : tumIzin.filter(M.kendi), set: x => { tumIzin = x; }, enumerable: true }); }
  }
  function yonlendir() { const e = location.hash.slice(1) || "ana", s = ["izinler", "gorevlendirmeler", "denetimler"].includes(e) ? "hareketler" : e; if (G.SAYFA[s]) { if (s !== S.sayfa) Object.assign(S, { ara: "", durum: "", kisi: "", yil: "", kayit: "", islem: "", suzAcik: false }); S.sayfa = s; } ciz(); scrollTo(0, 0); }
  addEventListener("hashchange", () => S.ben && !S.ben.yetkisiz && yonlendir());

  Depo.basla(ben => { S.ben = ben; if (ben && !ben.yetkisiz) { yerelSuz(); yonlendir(); if (girisYeni) { girisYeni = false; Depo.girisLogu(); } } else ciz(); }, () => { if (S.ben && !S.ben.yetkisiz) ciz(); }, (k, e) => { console.error(k, e); mesaj(`${k}: ${hataMetni(e)}`, true); });
})();
