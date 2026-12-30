/* Sayfa görünümleri: her biri h`` döndürür */
(function () {
  "use strict";
  const { h } = Y, V = Depo.veri, { ad, adlar, yetki, yonetici, sinif } = M;
  const dugme = (eylem, metin, veri = {}, cls = "") => h`<button type="button" class="dugme ${cls}" data-eylem="${eylem}" ${new Y.Ham(Object.entries(veri).map(([k, v]) => `data-${k}="${h`${v}`}"`).join(" "))}>${metin}</button>`;
  const ekleD = (k, metin, ek = {}) => yetki("ekle", k) ? dugme("ekle", metin, { k, ...ek }, "ana") : "";
  const duzD = (k, r) => yetki("duzenle", k, r) ? dugme("duzenle", "Düzenle", { k, id: r.id }, "ufak") : "";
  const DRM = { "Onaylandı": "iyi", "Tamamlandı": "iyi", "Kesinleşti": "iyi", "Onay Bekliyor": "bekle", "Onay bekliyor": "bekle", "Devam ediyor": "bekle", "Hazırlanıyor": "bekle", "Savunma aşamasında": "bekle", "Teslim edildi": "bekle", "İptal": "iptal" };
  const durum = d => h`<span class="durum ${DRM[d] || ""}">${d || "–"}</span>`;
  const bos = m => h`<p class="bos">${m}</p>`;
  const ust = (b, ...sag) => h`<header class="ust"><h1>${b}</h1><div class="eylemler">${sag}</div></header>`;
  const tablo = (bas, sat, yok) => sat.length ? h`<div class="tablo-kap"><table><thead><tr>${bas.map(b => h`<th scope="col">${b}</th>`)}</tr></thead><tbody>${sat.map(s => h`<tr>${s.map((c, i) => h`<td data-b="${bas[i]}">${c}</td>`)}</tr>`)}</tbody></table></div>` : bos(yok);
  const secim = (id, etiket, deger, secenek) => h`<label class="sec">${etiket}<select data-sec="${id}" id="sec-${id}">${secenek.map(([v, m]) => h`<option value="${v}" ${v === deger ? new Y.Ham("selected") : ""}>${m}</option>`)}</select></label>`;
  const kisiSec = () => secim("kisi", "Kişi", S.kisi, [["", "Tümü"], ...M.aktif().map(p => [p.id, p.ad])]);
  const araKutu = yer => h`<label class="ara">Ara<input type="search" id="ara" data-ara value="${S.ara}" placeholder="${yer}"></label>`;
  const uyar = (...x) => { const a = Y.kucuk(S.ara).trim(); return !a || a.split(/\s+/).every(p => Y.kucuk(x.join(" ")).includes(p)); };
  const yillar = l => { const y = new Set([Y.bugun().slice(0, 4), String(+Y.bugun().slice(0, 4) + 1), ...l.map(r => (r.baslangic || "").slice(0, 4)).filter(Boolean)]); return [...y].sort(); };
  const yilSec = l => secim("yil", "Yıl", S.yil, [["", "Tümü"], ...yillar(l).map(y => [y, y])]);
  const yilda = r => !S.yil || (r.baslangic.slice(0, 4) <= S.yil && r.bitis.slice(0, 4) >= S.yil);
  const olaySatir = o => h`<li><button type="button" class="olay-satir" data-eylem="olay" data-k="${o.k}" data-id="${o.id}">
    <span class="tarih">${Y.aralik(o.baslangic, o.bitis)}${o.saat ? `, ${o.saat}` : ""}</span>
    <span class="nokta ${sinif(o.tur)}"></span><span class="govde"><b>${o.baslik}</b><small>${o.tur}${o.k !== "yokluk" && o.k !== "izinler" && o.k !== "gorevlendirmeler" && o.personeller.length ? ` · ${adlar(o.personeller)}` : ""}</small></span></button></li>`;

  /* Kişi × gün çizelgesi */
  function cizelge(a, n) {
    const gun = Array.from({ length: n }, (_, i) => Y.ekle(a, i)), b = gun[n - 1], hepsi = M.olaylar(a, b);
    const kapali = g => { const w = Y.tarih(g).getDay(); return w === 0 || w === 6 || V.tatiller.some(t => !t.yarimGun && g >= t.baslangic && g <= t.bitis); };
    const turler = ["İzin", "Görevlendirme", "Denetim", "Eğitim", "Toplantı", "Etkinlik"];
    return h`<div class="cizelge-kap" tabindex="0" role="region" aria-label="Kişi ve gün çizelgesi"><table class="cizelge"><thead><tr><th scope="col">Personel</th>${gun.map(g => h`<th scope="col" class="${kapali(g) ? "kapali" : ""} ${g === Y.bugun() ? "bugun" : ""}" title="${Y.uzun(g)}"><small>${["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"][Y.tarih(g).getDay()]}</small>${+g.slice(8)}</th>`)}</tr></thead>
    <tbody>${M.aktif().filter(p => !S.kisi || S.sayfa !== "takvim" || p.id === S.kisi).map(p => h`<tr><th scope="row">${p.ad}</th>${gun.map(g => {
      const o = turler.map(t => hepsi.find(x => x.tur === t && x.personeller.includes(p.id) && g >= x.baslangic && g <= x.bitis)).find(Boolean);
      return h`<td class="${kapali(g) ? "kapali" : ""}">${o ? h`<button type="button" class="${sinif(o.tur)} ${o.bekliyor ? "bekliyor" : ""}" data-eylem="olay" data-k="${o.k}" data-id="${o.id}" title="${o.baslik}" aria-label="${p.ad}, ${Y.uzun(g)}: ${o.baslik}"></button>` : ""}</td>`;
    })}</tr>`)}</tbody></table></div>
    <ul class="aciklik">${turler.map(t => h`<li><span class="nokta ${sinif(t)}"></span>${t}</li>`)}<li><span class="nokta bekliyor t-izin"></span>Onay bekleyen</li></ul>`;
  }

  const SAYFA = {};
  SAYFA.ana = () => {
    const g = Y.bugun(), ben = S.ben.personelId;
    if (!V.personel.length) return h`${ust("Hoş geldiniz")}<section class="kutu"><h2>Henüz veri yüklenmemiş</h2><p>${yonetici() ? "Yönetim sayfasından başlangıç verisi dosyasını (baslangic-verisi.json) yükleyin. Personel, görev dağılımı, eğitim takvimi, tatiller ve tezler tek adımda gelir." : "Yönetici başlangıç verisini yüklediğinde burada görünecek."}</p>${yonetici() ? h`<a class="dugme ana" href="#yonetim">Yönetim sayfasına git</a>` : ""}</section>`;
    const bugunku = M.olaylar(g, g).filter(o => o.tur !== "Dönem");
    const yakin = M.olaylar(Y.ekle(g, 1), Y.ekle(g, 45)).filter(o => o.baslangic > g).slice(0, 8);
    const bekleyen = [...V.izinler.map(r => ["izinler", r]), ...V.gorevlendirmeler.map(r => ["gorevlendirmeler", r])].filter(([, r]) => r.durum === "Onay Bekliyor" && (yonetici() || M.kendi(r)));
    const isler = V.isler.filter(r => r.durum !== "Tamamlandı" && (!ben || (r.personeller || []).includes(ben))).sort((a, b) => (a.sonTarih || "9").localeCompare(b.sonTarih || "9")).slice(0, 6);
    const rapor = [...V.raporlama].sort((a, b) => a.ay.localeCompare(b.ay)).filter(r => r.ay >= g.slice(0, 7)).slice(0, 3);
    const duyuru = V.duyurular.filter(d => !d.sonGun || d.sonGun >= g).sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 4);
    return h`${ust(`${Y.uzun(g)}, ${Y.gunAdi(g)}`, ekleD("etkinlikler", "Takvime ekle"), yetki("ekle", "izinler") ? dugme("ekle", "İzin gir", { k: "izinler" }) : "")}
    ${duyuru.length || yonetici() ? h`<section class="duyurular"><div class="baslik"><h2>Duyurular</h2>${yonetici() ? dugme("ekle", "Duyuru ekle", { k: "duyurular" }, "ufak") : ""}</div>${duyuru.length ? duyuru.map(d => h`<article><time>${Y.uzun(d.tarih)}</time><div><h3>${d.baslik}</h3><p class="metin">${d.metin}</p></div>${duzD("duyurular", d)}</article>`) : bos("Yayında duyuru yok.")}</section>` : ""}
    <section class="kutu"><div class="baslik"><h2>Önümüzdeki iki hafta</h2><a href="#takvim">Takvimi aç</a></div>${cizelge(g, 14)}</section>
    <div class="ikili"><section class="kutu"><h2>Bugün</h2>${bugunku.length ? h`<ul class="liste">${bugunku.map(olaySatir)}</ul>` : bos("Bugün için takvim kaydı yok.")}
      <h2>Yaklaşanlar</h2>${yakin.length ? h`<ul class="liste">${yakin.map(olaySatir)}</ul>` : bos("Önümüzdeki 45 günde kayıt yok.")}</section>
    <div class="yigin">
      ${bekleyen.length || yonetici() ? h`<section class="kutu"><h2>Onay bekleyenler</h2>${bekleyen.length ? h`<ul class="liste">${bekleyen.map(([k, r]) => h`<li class="onay"><div><b>${ad(r.personelId)}</b><small>${k === "izinler" ? r.tur : `${r.tur} görev: ${r.konu}`} · ${Y.aralik(r.baslangic, r.bitis)}</small></div>${yonetici() ? h`<div class="eylemler">${dugme("onayla", "Onayla", { k, id: r.id }, "ufak ana")}${dugme("duzenle", "İncele", { k, id: r.id }, "ufak")}</div>` : durum(r.durum)}</li>`)}</ul>` : bos("Onay bekleyen kayıt yok.")}</section>` : ""}
      <section class="kutu"><div class="baslik"><h2>${ben ? "İşlerim" : "Açık işler"}</h2><a href="#isler">Tümü</a></div>${isler.length ? h`<ul class="liste">${isler.map(r => h`<li><button type="button" class="olay-satir" data-eylem="olay" data-k="isler" data-id="${r.id}"><span class="govde"><b>${r.baslik}</b><small class="${r.sonTarih && r.sonTarih < g ? "gecikti" : ""}">${r.sonTarih ? `${r.sonTarih < g ? "Gecikti" : "Son gün"}: ${Y.uzun(r.sonTarih)}` : "Son tarih yok"}${ben ? "" : ` · ${adlar(r.personeller)}`}</small></span></button></li>`)}</ul>` : bos("Açık iş yok.")}</section>
      <section class="kutu"><div class="baslik"><h2>Aylık rapor sorumlusu</h2><a href="#gorevler" data-eylem="sekme" data-s="rapor">Yıllık plan</a></div>${rapor.length ? h`<ul class="liste">${rapor.map(r => h`<li class="yatay"><span>${ayAdi(r.ay)}</span><b>${ad(r.personelId)}</b></li>`)}</ul>` : bos("Planlanmış rapor yok.")}</section>
    </div></div>`;
  };
  const ayAdi = s => `${Y.AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;

  const suz = o => o.filter(x => !S.gizli.has(x.tur) && (!S.kisi || x.personeller.includes(S.kisi) || ["Resmî tatil", "Dönem"].includes(x.tur)));
  const SERIT = 4;
  function ayGorunum(ilk) {
    const bas = Y.ekle(ilk, -((Y.tarih(ilk).getDay() + 6) % 7)), son = Y.ekle(Y.ayEkle(ilk, 1), -1), hafta = [];
    for (let p = bas; p <= son; p = Y.ekle(p, 7)) hafta.push(p);
    const hepsi = suz(M.olaylar(bas, Y.ekle(hafta.at(-1), 6)));
    return h`<div class="ay" role="group" aria-label="${ayAdi(ilk)}"><div class="gun-adlari">${[1, 2, 3, 4, 5, 6, 0].map(i => h`<span>${Y.GUNLER[i]}</span>`)}</div>
    ${hafta.map(p => {
      const s = Y.ekle(p, 6), dolu = [], fazla = Array(7).fill(0), cubuk = [];
      for (const o of hepsi.filter(o => o.baslangic <= s && o.bitis >= p)) {
        const a = Math.max(0, Y.fark(p, o.baslangic)), b = Math.min(6, Y.fark(p, o.bitis));
        let r = 0; while (dolu[r]?.some(([x, y]) => a <= y && x <= b)) r++;
        (dolu[r] ||= []).push([a, b]);
        if (r >= SERIT) { for (let i = a; i <= b; i++) fazla[i]++; continue; }
        cubuk.push(h`<button type="button" class="cubuk ${sinif(o.tur)} ${o.bekliyor ? "bekliyor" : ""} ${o.baslangic < p ? "once" : ""} ${o.bitis > s ? "sonra" : ""}" data-s="${a + 1}" data-u="${b - a + 1}" data-r="${r + 2}" data-eylem="olay" data-k="${o.k}" data-id="${o.id}" title="${o.tur}: ${o.baslik}">${o.saat && o.baslangic >= p ? h`<i>${o.saat}</i> ` : ""}${o.baslik}</button>`);
      }
      return h`<div class="hafta">${Array.from({ length: 7 }, (_, i) => {
        const g = Y.ekle(p, i), t = V.tatiller.some(x => g >= x.baslangic && g <= x.bitis);
        return h`<div class="gun ${g.slice(0, 7) !== ilk.slice(0, 7) ? "disi" : ""} ${i > 4 || t ? "kapali" : ""} ${g === Y.bugun() ? "bugun" : ""}" data-s="${i + 1}" data-eylem="gun" data-g="${g}"><button type="button" class="no" data-eylem="gun" data-g="${g}" aria-label="${Y.uzun(g)}: kayıtlar ve ekleme">${+g.slice(8)}</button>${fazla[i] ? h`<button type="button" class="fazla" data-eylem="gun" data-g="${g}">+${fazla[i]} kayıt</button>` : ""}</div>`;
      })}${cubuk}</div>`;
    })}</div>`;
  }
  SAYFA.takvim = () => {
    const ilk = S.ay + "-01", liste = S.gorunum === "liste";
    let ic;
    if (S.gorunum === "ay") ic = ayGorunum(ilk);
    else if (S.gorunum === "kisiler") ic = cizelge(ilk, Y.fark(ilk, Y.ayEkle(ilk, 1)));
    else {
      const o = suz(M.olaylar(ilk, Y.ekle(Y.ayEkle(ilk, 12), -1))), grup = new Map();
      o.forEach(x => { const a = x.baslangic < ilk ? S.ay : x.baslangic.slice(0, 7); grup.set(a, [...(grup.get(a) || []), x]); });
      ic = grup.size ? [...grup].map(([a, l]) => h`<section class="liste-ay"><h2>${ayAdi(a)}</h2><ul class="liste">${l.map(olaySatir)}</ul></section>`) : bos("Bu 12 ayda seçime uyan kayıt yok.");
    }
    return h`${ust("Takvim", ekleD("etkinlikler", "Kayıt ekle"), dugme("ics", "Outlook / telefona aktar"), dugme("yazdir", "Yazdır"))}
    <div class="arac"><div class="gezin">${dugme("ay", "‹", { n: -1 }, "ok")}<strong>${liste ? `${ayAdi(ilk)} – 12 ay` : ayAdi(ilk)}</strong>${dugme("ay", "›", { n: 1 }, "ok")}${dugme("ay", "Bugün", { n: 0 }, "ufak")}</div>
    <div class="sekmeler" role="group" aria-label="Görünüm">${[["ay", "Ay"], ["liste", "Liste"], ["kisiler", "Kişiler"]].map(([v, m]) => h`<button type="button" data-eylem="gorunum" data-v="${v}" aria-pressed="${S.gorunum === v}">${m}</button>`)}</div>${kisiSec()}</div>
    ${S.gorunum !== "kisiler" ? h`<div class="suzgec" role="group" aria-label="Gösterilen türler">${M.TURLER.map(t => h`<button type="button" class="${sinif(t)}" data-eylem="tur" data-t="${t}" aria-pressed="${!S.gizli.has(t)}">${t}</button>`)}</div>` : ""}${ic}`;
  };

  SAYFA.gorevler = () => {
    const sek = [["alanlar", "Görev alanları"], ["ulkeler", "Ülke grupları"], ["rapor", "Aylık raporlama"]];
    let ic;
    if (S.sekme === "rapor") {
      const l = [...V.raporlama].sort((a, b) => a.ay.localeCompare(b.ay));
      ic = h`<p class="not">Haftalık/Aylık Faaliyet Raporu ve Helal Alanında Güncel Gelişmeler.</p>${tablo(["Ay", "Sorumlu", "Durum", ""], l.map(r => [h`<b>${ayAdi(r.ay)}</b>`, ad(r.personelId), durum(r.durum), h`<div class="eylemler">${yonetici() || M.kendi(r) ? dugme("rapor", r.durum === "Tamamlandı" ? "Geri al" : "Tamamlandı yap", { id: r.id }, "ufak") : ""}${duzD("raporlama", r)}</div>`]), "Raporlama planı girilmemiş.")}`;
    } else {
      const gr = [...V.ulkeGruplari].sort((a, b) => a.sira - b.sira), eslesen = gr.filter(g => uyar(g.ad, g.ulkeler, adlar(g.asli), adlar(g.yedek)));
      const ulke = l => l.length ? tablo(["Grup", "Asli sorumlu", "Yedek", "Ülkeler", ""], l.map(g => [h`<b>${g.ad}</b>`, g.asli?.length ? adlar(g.asli) : h`<span class="durum iptal">Atanmamış</span>`, g.yedek?.length ? adlar(g.yedek) : "–", g.ulkeler, duzD("ulkeGruplari", g)]), "") : "";
      if (S.sekme === "ulkeler") ic = eslesen.length ? ulke(eslesen) : bos("Eşleşen ülke adı yok. Avrupa, Afrika-2 ve Amerika grupları tek tek ülke değil, bölge olarak tanımlıdır.");
      else {
        const birimler = [...new Set(M.aktif().map(p => p.birim))], kisiUy = p => S.ara && !uyar(p.ad) ? { asli: (p.asli || []).filter(x => uyar(x)), yedek: (p.yedek || []).filter(x => uyar(x)) } : p;
        const madde = l => l?.length ? h`<ul>${l.map(x => h`<li>${x}</li>`)}</ul>` : h`<span class="bos">–</span>`;
        const bol = birimler.map(b => [b, M.aktif().filter(p => p.birim === b).map(p => [p, kisiUy(p)]).filter(([p, u]) => !S.ara || uyar(p.ad) || u.asli.length || u.yedek.length)]).filter(([, l]) => l.length);
        ic = h`${bol.map(([b, l]) => h`<section class="birim"><h2>${b}</h2>${l.map(([p, u]) => {
          const gA = gr.filter(g => g.asli?.includes(p.id) && (u === p || uyar(g.ad, g.ulkeler))).map(g => g.ad), gY = gr.filter(g => g.yedek?.includes(p.id) && (u === p || uyar(g.ad, g.ulkeler))).map(g => g.ad);
          const bol2 = (e, g, m) => h`<div><h4>${e}</h4>${g.length ? h`<p class="gruplar">${g.map(x => h`<span>${x}</span>`)}</p>` : ""}${m?.length || !g.length ? madde(m) : ""}</div>`;
          return h`<article class="kisi"><div class="kim"><h3>${p.ad}</h3><small>${p.unvan}</small>${duzD("personel", p)}</div>${bol2("Asli", gA, u.asli)}${bol2("Yedek", gY, u.yedek)}</article>`;
        })}</section>`)}${S.ara && eslesen.length ? h`<section class="birim"><h2>Eşleşen ülke grupları</h2>${ulke(eslesen)}</section>` : ""}${!bol.length && !(S.ara && eslesen.length) ? bos("Eşleşen görev alanı yok.") : ""}`;
      }
    }
    const k = { alanlar: "personel", ulkeler: "ulkeGruplari", rapor: "raporlama" }[S.sekme];
    return h`${ust("Görev dağılımı", yonetici() ? ekleD(k, { personel: "Personel ekle", ulkeGruplari: "Grup ekle", raporlama: "Ay ekle" }[k]) : "", dugme("yazdir", "Yazdır"))}
    <div class="arac"><div class="sekmeler" role="group" aria-label="Bölüm">${sek.map(([v, m]) => h`<button type="button" data-eylem="sekme" data-s="${v}" aria-pressed="${S.sekme === v}">${m}</button>`)}</div>${S.sekme !== "rapor" ? araKutu("Konu, kurum veya ülke: Katar, TİKA…") : ""}</div>${ic}`;
  };

  const islerL = () => V.isler.filter(r => (!S.durum || r.durum === S.durum) && (!S.kisi || (r.personeller || []).includes(S.kisi)) && uyar(r.baslik, r.aciklama, r.notlar)).sort((a, b) => (a.durum === "Tamamlandı") - (b.durum === "Tamamlandı") || (a.sonTarih || "9").localeCompare(b.sonTarih || "9"));
  SAYFA.isler = () => h`${ust("İş takibi", ekleD("isler", "İş ekle"), dugme("csv", "Excel'e aktar"))}
    <div class="arac">${secim("durum", "Durum", S.durum, [["", "Tümü"], ...["Başlamadı", "Devam ediyor", "Tamamlandı"].map(x => [x, x])])}${kisiSec()}${araKutu("İş veya not")}</div>
    ${tablo(["İş", "Sorumlular", "Son tarih", "Durum", ""], islerL().map(r => [h`<b>${r.baslik}</b>${r.oncelik === "Yüksek" ? h` <span class="durum iptal">Yüksek öncelik</span>` : ""}${r.aciklama ? h`<small class="metin">${r.aciklama}</small>` : ""}${r.notlar ? h`<small class="metin"><b>Not:</b> ${r.notlar}</small>` : ""}`, adlar(r.personeller), h`<span class="${r.sonTarih && r.sonTarih < Y.bugun() && r.durum !== "Tamamlandı" ? "gecikti" : ""}">${Y.uzun(r.sonTarih)}</span>`, durum(r.durum), duzD("isler", r)]), V.isler.length ? "Seçime uyan iş yok." : "Henüz iş girilmemiş. Bir işi ekleyip sorumlu ve son tarih atadığınızda takvimde de görünür.")}`;

  const izinL = () => V.izinler.filter(r => yilda(r) && (!S.kisi || r.personelId === S.kisi) && (!S.durum || r.durum === S.durum)).sort((a, b) => b.baslangic.localeCompare(a.baslangic));
  SAYFA.izinler = () => {
    const yil = S.yil || Y.bugun().slice(0, 4), kul = p => V.izinler.filter(r => r.personelId === p.id && r.durum === "Onaylandı" && r.tur === "Yıllık İzin" && r.baslangic <= yil + "-12-31" && r.bitis >= yil + "-01-01").reduce((t, r) => t + Y.isGunu(r.baslangic < yil ? yil + "-01-01" : r.baslangic, r.bitis > yil + "-12-31" ? yil + "-12-31" : r.bitis, V.tatiller), 0);
    const kisiler = yonetici() ? M.aktif() : M.aktif().filter(p => p.id === S.ben.personelId);
    return h`${ust("İzinler", ekleD("izinler", yonetici() ? "İzin ekle" : "İzin talep et"), dugme("csv", "Excel'e aktar"))}
    <p class="not">${yonetici() ? "İzin türü ve açıklamasını yalnız yöneticiler ve kişinin kendisi görür; diğer personel onaylı izinde sadece tarihleri ve vekili görür." : "Burada yalnız kendi izinleriniz görünür. Onaylanan izinleriniz diğer personele tür belirtilmeden “izinli” olarak gösterilir."}</p>
    <div class="arac">${yilSec(V.izinler)}${secim("durum", "Durum", S.durum, [["", "Tümü"], ...["Planlandı", "Onay Bekliyor", "Onaylandı", "İptal"].map(x => [x, x])])}${yonetici() ? kisiSec() : ""}</div>
    ${tablo(["Personel", "Tür", "Tarih", "İş günü", "Vekâlet eden", "İşe dönüş", "Durum", ""], izinL().map(r => [h`<b>${ad(r.personelId)}</b>${r.aciklama ? h`<small class="metin">${r.aciklama}</small>` : ""}`, r.tur, Y.aralik(r.baslangic, r.bitis), Y.sayi(Y.isGunu(r.baslangic, r.bitis, V.tatiller)), ad(r.vekil), Y.uzun(Y.isBasi(r.bitis, V.tatiller)), durum(r.durum), h`<div class="eylemler">${yonetici() && r.durum === "Onay Bekliyor" ? dugme("onayla", "Onayla", { k: "izinler", id: r.id }, "ufak ana") : ""}${duzD("izinler", r)}</div>`]), V.izinler.length ? "Seçime uyan izin yok." : "Henüz izin kaydı yok.")}
    ${kisiler.length ? h`<section class="kutu dar"><h2>${yil} yılında kullanılan yıllık izin</h2><ul class="liste">${kisiler.map(p => h`<li class="yatay"><span>${p.ad}</span><b>${Y.sayi(kul(p))} iş günü</b></li>`)}</ul></section>` : ""}`;
  };

  const gorevL = () => V.gorevlendirmeler.filter(r => yilda(r) && (!S.kisi || r.personelId === S.kisi) && uyar(r.konu, r.yer, ad(r.personelId))).sort((a, b) => b.baslangic.localeCompare(a.baslangic));
  SAYFA.gorevlendirmeler = () => h`${ust("Görevlendirmeler", ekleD("gorevlendirmeler", "Görevlendirme ekle"), dugme("csv", "Excel'e aktar"))}
    <div class="arac">${yilSec(V.gorevlendirmeler)}${kisiSec()}${araKutu("Konu veya ülke")}</div>
    ${tablo(["Personel", "Tür", "Konu", "Yer", "Tarih", "Gün", "Durum", ""], gorevL().map(r => [h`<b>${ad(r.personelId)}</b>`, r.tur, h`${r.konu}${r.aciklama ? h`<small class="metin">${r.aciklama}</small>` : ""}`, r.yer || "–", Y.aralik(r.baslangic, r.bitis), Y.fark(r.baslangic, r.bitis) + 1, durum(r.durum), h`<div class="eylemler">${yonetici() && r.durum === "Onay Bekliyor" ? dugme("onayla", "Onayla", { k: "gorevlendirmeler", id: r.id }, "ufak ana") : ""}${duzD("gorevlendirmeler", r)}</div>`]), V.gorevlendirmeler.length ? "Seçime uyan görevlendirme yok." : "Henüz görevlendirme kaydı yok.")}`;

  const denL = () => V.etkinlikler.filter(r => r.tur === "Denetim" && yilda({ ...r, bitis: r.bitis || r.baslangic }) && (!S.kisi || (r.personeller || []).includes(S.kisi)) && uyar(r.baslik, r.kurulus, r.yer)).sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  SAYFA.denetimler = () => h`${ust("Denetimler", ekleD("etkinlikler", "Denetim ekle", { tur: "Denetim" }), dugme("csv", "Excel'e aktar"))}
    <div class="arac">${yilSec(V.etkinlikler)}${kisiSec()}${araKutu("Kuruluş veya yer")}</div>
    ${tablo(["Denetim", "Kuruluş", "Tarih", "Yer", "Personel", "Durum", ""], denL().map(r => [h`<b>${r.baslik}</b>${r.aciklama ? h`<small class="metin">${r.aciklama}</small>` : ""}`, r.kurulus || "–", Y.aralik(r.baslangic, r.bitis), r.yer || "–", adlar(r.personeller), durum(r.durum), duzD("etkinlikler", r)]), V.etkinlikler.some(r => r.tur === "Denetim") ? "Seçime uyan denetim yok." : "Henüz denetim girilmemiş. Eklenen denetimler takvimde ve ekip üyelerinin çizelgesinde görünür.")}`;

  const egtL = () => V.egitimler.filter(r => yilda(r) && (!S.kisi || (r.personeller || []).includes(S.kisi)) && uyar(r.ad, r.kisaAd, r.icerik, r.dil)).sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  SAYFA.egitimler = () => h`${ust("HAK Akademi eğitimleri", ekleD("egitimler", "Eğitim ekle"), dugme("csv", "Excel'e aktar"))}
    <div class="arac">${yilSec(V.egitimler)}${kisiSec()}${araKutu("Eğitim adı veya standart no")}</div>
    ${tablo(["Eğitim", "Tarih", "Dil", "Ücret", "Sorumlular", "Durum", ""], egtL().map(r => [h`<details><summary>${r.ad}</summary><small class="metin">${r.icerik}</small><small>${r.ortam}</small>${r.notlar ? h`<small class="metin">${r.notlar}</small>` : ""}</details>`, h`${Y.aralik(r.baslangic, r.bitis)}<small>${Y.fark(r.baslangic, r.bitis) + 1} gün</small>`, r.dil, r.ucret, adlar(r.personeller), durum(r.durum), duzD("egitimler", r)]), "Seçime uyan eğitim yok.")}
    <p class="not">Eğitimler, yeterli katılım olması hâlinde düzenlenir.</p>`;

  SAYFA.tezler = () => h`${ust("Tez takibi", ekleD("tezler", "Tez kaydı ekle"), dugme("csv", "Excel'e aktar"))}
    ${tablo(["Personel", "Tez konusu", "Danışman", "Konu onayı", "Teslim", "Savunma", "Durum", ""], V.tezler.map(r => [h`<b>${ad(r.personelId)}</b>`, h`${r.konu || h`<span class="bos">Girilmemiş</span>`}${r.aciklama ? h`<small class="metin">${r.aciklama}</small>` : ""}`, r.danisman || "–", Y.uzun(r.konuOnay), Y.uzun(r.teslim), Y.uzun(r.savunma), durum(r.durum), duzD("tezler", r)]), "Tez kaydı yok.")}`;

  SAYFA.personel = () => h`${ust("Personel", ekleD("personel", "Personel ekle"))}
    ${tablo(["Ad soyad", "Birim", "Bugün", "İletişim", ""], M.sirali().map(p => {
      const g = Y.bugun(), o = M.olaylar(g, g).find(x => ["İzin", "Görevlendirme", "Denetim", "Eğitim"].includes(x.tur) && !x.bekliyor && x.personeller.includes(p.id));
      return [h`<b>${p.ad}</b><small>${p.unvan}</small>`, p.birim, p.durum === "Pasif" ? durum("Pasif") : o ? h`<span class="nokta ${sinif(o.tur)}"></span> ${o.tur}, ${Y.uzun(o.bitis)} gününe dek` : "Kayıt yok", h`${p.eposta ? h`<a href="mailto:${p.eposta}">${p.eposta}</a>` : "–"}${p.telefon ? h`<small>${p.telefon}</small>` : ""}`, duzD("personel", p)];
    }), "Personel kaydı yok.")}`;

  SAYFA.yonetim = () => !yonetici() ? bos("Bu sayfa yöneticilere açıktır.") : h`${ust("Yönetim")}
    <section class="kutu"><div class="baslik"><h2>Kullanıcılar</h2>${Depo.tip === "bulut" ? dugme("uye-ekle", "Kullanıcı ekle", {}, "ana") : ""}</div>
    ${Depo.tip === "yerel" ? h`<p>Site şu an yerel modda: girilenler yalnız bu tarayıcıda durur. Personelin ortak kullanımı için README.md dosyasındaki Firebase adımlarını tamamlayıp js/ayar.js dosyasını doldurun.</p>`
      : tablo(["E-posta", "Personel", "Yetki", ""], V.uyeler.map(u => [u.eposta, ad(u.personelId), u.rol === "yonetici" ? "Yönetici" : "Personel", u.id === S.ben.uid ? "Siz" : h`<div class="eylemler">${dugme("uye-rol", u.rol === "yonetici" ? "Personel yap" : "Yönetici yap", { id: u.id }, "ufak")}${dugme("uye-sil", "Erişimi kaldır", { id: u.id }, "ufak tehlike")}</div>`]), "Kullanıcı yok.")}</section>
    <section class="kutu"><div class="baslik"><h2>Resmî tatiller</h2>${ekleD("tatiller", "Tatil ekle")}</div><p class="not">İzin günleri bu listeye göre hesaplanır. Her yıl için tatilleri ekleyin.</p>
    ${tablo(["Tatil", "Tarih", "Süre", ""], [...V.tatiller].sort((a, b) => a.baslangic.localeCompare(b.baslangic)).map(t => [t.ad, Y.aralik(t.baslangic, t.bitis), t.yarimGun ? "Yarım gün" : `${Y.fark(t.baslangic, t.bitis) + 1} gün`, duzD("tatiller", t)]), "Tatil girilmemiş.")}</section>
    <section class="kutu"><h2>Veri yükleme ve yedek</h2><p class="not">Yüklenen dosyadaki kayıtlar aynı kimlikli mevcut kayıtların üzerine yazılır; dosyada olmayan kayıtlar silinmez. Yedek dosyası kişisel veri içerir, GitHub deposuna koymayın.</p><div class="eylemler">${dugme("yukle", "Dosyadan yükle", {}, "ana")}${dugme("yedek", "Yedek indir")}</div></section>`;

  const CSV = {
    isler: () => [["İş", "Sorumlular", "Son tarih", "Öncelik", "Durum", "Açıklama", "Notlar"], islerL().map(r => [r.baslik, adlar(r.personeller), r.sonTarih, r.oncelik, r.durum, r.aciklama, r.notlar])],
    izinler: () => [["Personel", "İzin Türü", "Başlangıç", "Bitiş", "İş Günü", "Onay Durumu", "Vekâlet Eden", "İşe Dönüş", "Açıklama"], izinL().map(r => [ad(r.personelId), r.tur, r.baslangic, r.bitis, Y.sayi(Y.isGunu(r.baslangic, r.bitis, V.tatiller)), r.durum, ad(r.vekil), Y.isBasi(r.bitis, V.tatiller), r.aciklama])],
    gorevlendirmeler: () => [["Personel", "Görev Türü", "Etkinlik / Görev Konusu", "Görev Yeri / Ülke", "Başlangıç", "Bitiş", "Takvim Günü", "Onay Durumu", "Notlar"], gorevL().map(r => [ad(r.personelId), r.tur, r.konu, r.yer, r.baslangic, r.bitis, Y.fark(r.baslangic, r.bitis) + 1, r.durum, r.aciklama])],
    denetimler: () => [["Denetim", "Kuruluş", "Başlangıç", "Bitiş", "Yer", "Personel", "Durum", "Açıklama"], denL().map(r => [r.baslik, r.kurulus, r.baslangic, r.bitis, r.yer, adlar(r.personeller), r.durum, r.aciklama])],
    egitimler: () => [["Eğitim", "Başlangıç", "Bitiş", "Dil", "Ücret", "Sorumlular", "Durum", "İçerik"], egtL().map(r => [r.ad, r.baslangic, r.bitis, r.dil, r.ucret, adlar(r.personeller), r.durum, r.icerik])],
    tezler: () => [["Personel", "Tez Konusu", "Danışman", "Durum", "Konu Onay", "Teslim", "Savunma", "Açıklamalar"], V.tezler.map(r => [ad(r.personelId), r.konu, r.danisman, r.durum, r.konuOnay, r.teslim, r.savunma, r.aciklama])],
  };
  window.G = { SAYFA, CSV, dugme, durum, bos, olaySatir, suz };
})();
