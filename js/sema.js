/* Form şemaları, yetkiler ve ortak hesaplar */
(function () {
  "use strict";
  const { h } = Y, V = Depo.veri;
  const S = window.S = { ben: null, sayfa: "ana", ay: Y.bugun().slice(0, 7), mobil: matchMedia("(max-width:760px)").matches, gun: Y.bugun(), gorunum: "ay", gizli: new Set(), kisi: "", ara: "", sekme: "alanlar", yil: "", durum: "", kayit: "", yonSekme: "genel", islem: "" };

  const yonetici = () => S.ben?.rol === "yonetici";
  const kisi = id => V.personel.find(p => p.id === id);
  const ad = id => kisi(id)?.ad || (id ? "(silinmiş kişi)" : "–");
  const adlar = l => (l || []).map(ad).join(", ") || "–";
  const sirali = () => [...V.personel].sort((a, b) => (a.sira || 99) - (b.sira || 99));
  const aktif = () => sirali().filter(p => p.durum !== "Pasif");

  /* İzin durumu elle girilmez: son günü geçen izin kendiliğinden "Geçti" olur. */
  const izinDurum = r => r.bitis < Y.bugun() ? "Geçti" : "Planlandı";
  const GOREV_DURUM = ["Planlandı", "Onay Bekliyor", "Onaylandı", "Tamamlandı", "İptal"];
  const BEKLEYEN = ["Planlandı", "Onay Bekliyor"];
  const denetim = d => d.tur === "Denetim";
  const TARIH = [{ k: "baslangic", e: "Başlangıç", t: "date", z: 1, yarim: 1 }, { k: "bitis", e: "Bitiş", t: "date", z: 1, yarim: 1 }];

  /* t: tür, z: zorunlu, s: seçenekler, y: yalnız yönetici, goster: koşul */
  const SEMA = {
    etkinlikler: { ad: "Takvim kaydı", alan: [
      { k: "tur", e: "Tür", s: ["Toplantı", "Denetim", "Etkinlik", "Dönem"], z: 1 },
      { k: "baslik", e: "Başlık", z: 1 },
      { k: "kurulus", e: "Denetlenen kuruluş", goster: denetim },
      { k: "durum", e: "Denetim durumu", s: ["Planlandı", "Kesinleşti", "Tamamlandı", "İptal"], goster: denetim },
      ...TARIH, { k: "saat", e: "Saat", t: "time", yarim: 1 }, { k: "yer", e: "Yer", yarim: 1 },
      { k: "personeller", e: "Katılacak personel", t: "kisiler" },
      { k: "tekrar", e: "Tekrar", s: ["Yok", "Haftalık", "İki haftada bir", "Aylık"], yarim: 1, goster: d => ["Toplantı", "Etkinlik"].includes(d.tur) },
      { k: "tekrarBitis", e: "Tekrarın son günü", t: "date", yarim: 1, zorunluysa: d => d.tekrar && d.tekrar !== "Yok", goster: d => ["Toplantı", "Etkinlik"].includes(d.tur) && d.tekrar && d.tekrar !== "Yok" },
      { k: "aciklama", e: "Açıklama", t: "metin" }] },
    izinler: { ad: "İzin", alan: [
      { k: "personelId", e: "Personel", t: "kisi", z: 1, y: 1 },
      { k: "tur", e: "İzin türü", s: ["Yıllık İzin", "Mazeret İzni", "Sağlık İzni", "Denetim", "Diğer"], z: 1 },
      ...TARIH, { k: "vekil", e: "Vekâlet eden", t: "kisi" },
      { k: "aciklama", e: "Açıklama", t: "metin" }] },
    gorevlendirmeler: { ad: "Görevlendirme", alan: [
      { k: "personelId", e: "Personel", t: "kisi", z: 1, y: 1 },
      { k: "tur", e: "Görev türü", s: ["Yurt İçi", "Yurt Dışı", "Çevrim İçi", "Diğer"], z: 1 },
      { k: "konu", e: "Etkinlik / görev konusu", z: 1 }, { k: "yer", e: "Görev yeri / ülke" }, ...TARIH,
      { k: "durum", e: "Onay durumu", s: GOREV_DURUM, z: 1, onay: 1 },
      { k: "aciklama", e: "Notlar", t: "metin" }] },
    isler: { ad: "İş", alan: [
      { k: "baslik", e: "İş", z: 1 }, { k: "personeller", e: "Sorumlular", t: "kisiler" },
      { k: "sonTarih", e: "Son tarih", t: "date", yarim: 1 }, { k: "oncelik", e: "Öncelik", s: ["Normal", "Yüksek", "Düşük"], yarim: 1 },
      { k: "durum", e: "Durum", s: ["Başlamadı", "Devam ediyor", "Tamamlandı"], z: 1, atanan: 1 },
      { k: "aciklama", e: "Açıklama", t: "metin" }, { k: "notlar", e: "İlerleme notları", t: "metin", atanan: 1 }] },
    egitimler: { ad: "Eğitim", alan: [
      { k: "ad", e: "Eğitim adı", z: 1 }, { k: "kisaAd", e: "Kısa ad (takvimde görünür)" }, ...TARIH,
      { k: "personeller", e: "Eğitim sorumluları", t: "kisiler" },
      { k: "dil", e: "Dil", s: ["Türkçe", "İngilizce"], yarim: 1 }, { k: "ucret", e: "Ücret", yarim: 1 },
      { k: "ortam", e: "Ortam" }, { k: "durum", e: "Durum", s: ["Planlandı", "Kesinleşti", "Tamamlandı", "İptal"] },
      { k: "icerik", e: "İçerik", t: "metin" }, { k: "notlar", e: "Açıklama", t: "metin" }] },
    personel: { ad: "Personel", alan: [
      { k: "ad", e: "Adı soyadı", z: 1 }, { k: "unvan", e: "Unvan" },
      { k: "birim", e: "Birim", s: ["Uluslararası İlişkiler Dairesi Başkanlığı", "Uluslararası İş Birliği ve Projeler", "Eğitim ve Kurumsal İlişkiler"], z: 1 },
      { k: "durum", e: "Durum", s: ["Aktif", "Pasif"], z: 1, yarim: 1 }, { k: "sira", e: "Sıra", t: "number", yarim: 1 },
      { k: "eposta", e: "E-posta", t: "email", yarim: 1 }, { k: "telefon", e: "Dahili / telefon", yarim: 1 },
      { k: "asli", e: "Asli görev alanları (her satıra bir tane)", t: "satirlar" }, { k: "yedek", e: "Yedek görev alanları (her satıra bir tane)", t: "satirlar" }] },
    ulkeGruplari: { ad: "Ülke grubu", alan: [
      { k: "ad", e: "Grup adı", z: 1 }, { k: "ulkeler", e: "Ülkeler", t: "metin" },
      { k: "asli", e: "Asli sorumlular", t: "kisiler" }, { k: "yedek", e: "Yedek sorumlular", t: "kisiler" }, { k: "sira", e: "Sıra", t: "number", yarim: 1 }] },
    raporlama: { ad: "Aylık rapor görevi", alan: [
      { k: "ay", e: "Ay", t: "month", z: 1 }, { k: "personelId", e: "Sorumlu", t: "kisi", z: 1 }, { k: "durum", e: "Durum", s: ["Bekliyor", "Tamamlandı"], z: 1 }] },
    tezler: { ad: "Tez kaydı", alan: [
      { k: "personelId", e: "Personel", t: "kisi", z: 1 }, { k: "konu", e: "Tez konusu / başlığı", t: "metin" }, { k: "danisman", e: "Tez danışmanı" },
      { k: "durum", e: "Tez durumu", s: ["Konu belirlenmedi", "Onay bekliyor", "Hazırlanıyor", "Teslim edildi", "Savunma aşamasında", "Tamamlandı"], z: 1 },
      { k: "konuOnay", e: "Konu onay tarihi", t: "date", yarim: 1 }, { k: "teslim", e: "Teslim tarihi", t: "date", yarim: 1 }, { k: "savunma", e: "Savunma tarihi", t: "date", yarim: 1 },
      { k: "aciklama", e: "Açıklamalar", t: "metin" }] },
    tatiller: { ad: "Resmî tatil", alan: [{ k: "ad", e: "Tatil", z: 1 }, ...TARIH, { k: "yarimGun", e: "Yarım gün (arife)", t: "onay" }] },
    duyurular: { ad: "Duyuru", alan: [{ k: "baslik", e: "Başlık", z: 1 }, { k: "metin", e: "Metin", t: "metin", z: 1 }, { k: "tarih", e: "Tarih", t: "date", z: 1, yarim: 1 }, { k: "sonGun", e: "Son gösterim günü (isteğe bağlı)", t: "date", yarim: 1 }] },
  };

  const kendi = r => !!S.ben?.personelId && r.personelId === S.ben.personelId;
  const ekleyen = r => r.olusturan === S.ben?.uid && !!r.olusturan;
  /* firestore.rules ile aynı mantık: düğmeler yalnız işe yarayacaksa görünür */
  function yetki(is, k, r) {
    if (yonetici()) return true;
    if (k === "izinler") return is === "ekle" ? !!S.ben?.personelId : kendi(r);
    if (k === "gorevlendirmeler") return is === "ekle" ? !!S.ben?.personelId : kendi(r) && BEKLEYEN.includes(r.durum);
    if (k === "etkinlikler" || k === "isler") return is === "ekle" || ekleyen(r) || (k === "isler" && is === "duzenle" && atanan(r));
    return false;
  }
  const atanan = r => !!S.ben?.personelId && (r.personeller || []).includes(S.ben.personelId);
  const yalnizDurum = (k, r) => k === "isler" && r && !yonetici() && !ekleyen(r);

  /* ---- Takvim ---- */
  const TURLER = ["Toplantı", "Denetim", "Eğitim", "Görevlendirme", "İzin", "Etkinlik", "İş", "Resmî tatil", "Dönem"];
  const sinif = t => "t-" + { "Toplantı": "toplanti", "Denetim": "denetim", "Eğitim": "egitim", "Görevlendirme": "gorev", "İzin": "izin", "Etkinlik": "etkinlik", "İş": "is", "Resmî tatil": "tatil", "Dönem": "donem" }[t];
  function tekrarlar(e, a, b) {
    if (!e.tekrar || e.tekrar === "Yok" || !e.tekrarBitis) return [[e.baslangic, e.bitis || e.baslangic]];
    const uz = Y.fark(e.baslangic, e.bitis || e.baslangic), o = [];
    for (let i = 0; i < 600; i++) {
      const g = e.tekrar === "Aylık" ? Y.ayEkle(e.baslangic, i) : Y.ekle(e.baslangic, i * (e.tekrar === "Haftalık" ? 7 : 14));
      if (g > e.tekrarBitis || g > b) break;
      if (Y.ekle(g, uz) >= a) o.push([g, Y.ekle(g, uz)]);
    }
    return o;
  }
  /* Herkese açık yokluk kayıtları + (eski onay düzeninden kalma) yokluk kaydı olmayan izinler */
  const yokluklar = () => { const var_ = new Set(V.yokluk.map(y => y.id)); return [...V.yokluk, ...V.izinler.filter(r => !var_.has(r.id)).map(r => ({ id: r.id, personelId: r.personelId, baslangic: r.baslangic, bitis: r.bitis, vekil: r.vekil, tur: r.tur === "Denetim" ? "Denetim" : "" }))]; };
  function olaylar(a, b) {
    const o = [], koy = (tur, baslik, r, k, ek = {}) => {
      const b1 = ek.baslangic || r.baslangic, b2 = ek.bitis || r.bitis || b1;
      if (b1 && b1 <= b && b2 >= a) o.push({ anahtar: `${k}-${r.id}-${b1}`, tur, baslik, yer: r.yer, saat: r.saat, personeller: r.personeller || (r.personelId ? [r.personelId] : []), detay: r.aciklama || "", k, id: r.id, ...ek, baslangic: b1, bitis: b2 });
    };
    V.tatiller.forEach(r => koy("Resmî tatil", r.ad + (r.yarimGun ? " (yarım gün)" : ""), r, "tatiller"));
    V.etkinlikler.filter(r => r.durum !== "İptal" || r.tur !== "Denetim").forEach(r => tekrarlar(r, a, b).forEach(([x, y]) => koy(r.tur, r.kurulus && r.tur === "Denetim" ? `${r.baslik} – ${r.kurulus}` : r.baslik, r, "etkinlikler", { baslangic: x, bitis: y })));
    V.egitimler.filter(r => r.durum !== "İptal").forEach(r => koy("Eğitim", r.kisaAd || r.ad, r, "egitimler", { detay: r.icerik || "", yer: r.ortam }));
    V.gorevlendirmeler.filter(r => r.durum !== "İptal").forEach(r => koy("Görevlendirme", `${ad(r.personelId)}: ${r.konu}`, r, "gorevlendirmeler", { bekliyor: BEKLEYEN.includes(r.durum) }));
    yokluklar().forEach(r => koy(r.tur === "Denetim" ? "Denetim" : "İzin", r.tur === "Denetim" ? `${ad(r.personelId)}: denetim` : `${ad(r.personelId)} izinli`, r, "yokluk", { detay: "" }));
    V.isler.filter(r => r.sonTarih && r.durum !== "Tamamlandı").forEach(r => koy("İş", `Son gün: ${r.baslik}`, r, "isler", { baslangic: r.sonTarih, bitis: r.sonTarih }));
    return o.sort((x, y) => x.baslangic.localeCompare(y.baslangic) || (x.saat || "").localeCompare(y.saat || "") || Y.fark(y.baslangic, y.bitis) - Y.fark(x.baslangic, x.bitis));
  }
  /* Kişinin aynı tarihlerdeki diğer kayıtları */
  const cakisma = (pid, a, b, haric) => !pid || !a || !b || a > b ? [] : olaylar(a, b).filter(o => o.personeller.includes(pid) && o.id !== haric && o.tur !== "İş");

  function uyarilar(k, d) {
    const u = [], a = d.baslangic, b = d.bitis;
    if (a && b && b < a) return [["hata", "Bitiş tarihi başlangıçtan önce olamaz."]];
    if (!a || !b) return u;
    if (k === "izinler") {
      const n = Y.isGunu(a, b, V.tatiller);
      u.push(["bilgi", `${Y.sayi(n)} iş günü. İşe dönüş: ${Y.uzun(Y.isBasi(b, V.tatiller))}, ${Y.gunAdi(Y.isBasi(b, V.tatiller))}.`]);
      for (const y of new Set([a.slice(0, 4), b.slice(0, 4)])) if (!V.tatiller.some(t => t.baslangic.startsWith(y))) u.push(["uyari", `${y} resmî tatilleri girilmemiş; iş günü sayısından yalnız hafta sonları düşüldü.`]);
      const birim = kisi(d.personelId)?.birim;
      const ayni = [...new Set(yokluklar().filter(y => y.tur !== "Denetim" && y.id !== d.id && y.personelId !== d.personelId && kisi(y.personelId)?.birim === birim && Y.kesisir(a, b, y.baslangic, y.bitis)).map(y => ad(y.personelId)))];
      if (ayni.length) u.push(["uyari", `Aynı birimden izinli: ${ayni.join(", ")}.`]);
      cakisma(d.vekil, a, b, d.id).forEach(o => u.push(["uyari", `Vekil ${ad(d.vekil)} müsait değil: ${o.baslik} (${Y.aralik(o.baslangic, o.bitis)}).`]));
      if (d.vekil && d.vekil === d.personelId) u.push(["hata", "Kişi kendisine vekâlet edemez."]);
    }
    if (k === "gorevlendirmeler") u.push(["bilgi", `${Y.fark(a, b) + 1} takvim günü.`]);
    if (k !== "tatiller" && !(k === "etkinlikler" && d.tur === "Dönem"))
      for (const p of d.personelId ? [d.personelId] : d.personeller || []) cakisma(p, a, b, d.id).forEach(o => u.push(["uyari", `${ad(p)} için aynı tarihte: ${o.baslik} (${Y.aralik(o.baslangic, o.bitis)}).`]));
    return u;
  }

  /* İzin / görevlendirme / denetim arasında dönüştürme; yeni türde alanı olmayan bilgi açıklamaya yazılır */
  const KAYIT = { izinler: "İzin", gorevlendirmeler: "Görevlendirme", etkinlikler: "Denetim" };
  function cevir(eskiK, r, k) {
    const kisiler = eskiK === "etkinlikler" ? r.personeller || [] : [r.personelId].filter(Boolean);
    const konu = eskiK === "etkinlikler" ? [r.baslik, r.kurulus].filter(Boolean).join(" – ") : r.konu || "";
    const d = eskiK === "izinler" ? (izinDurum(r) === "Geçti" ? "Tamamlandı" : "Planlandı") : r.durum || "Planlandı";
    const ek = [
      k === "izinler" && konu, k === "izinler" && r.yer,
      eskiK === "gorevlendirmeler" && r.tur === "Yurt Dışı" && "Yurt dışı görev",
      eskiK === "izinler" && r.vekil && `Vekâlet eden: ${ad(r.vekil)}`,
      eskiK === "etkinlikler" && r.saat && `Saat: ${r.saat}`, r.aciklama].filter(Boolean);
    const y = { baslangic: r.baslangic, bitis: r.bitis || r.baslangic, aciklama: ek.join("\n") };
    if (k === "izinler") Object.assign(y, { personelId: kisiler[0] || "", tur: "Yıllık İzin", vekil: "" });
    if (k === "gorevlendirmeler") Object.assign(y, { personelId: kisiler[0] || "", tur: "Yurt İçi", konu, yer: r.yer || "", durum: d === "Kesinleşti" ? "Onaylandı" : d });
    if (k === "etkinlikler") Object.assign(y, { tur: "Denetim", baslik: konu || "Denetim", kurulus: "", yer: r.yer || "", saat: "", personeller: kisiler, tekrar: "Yok", tekrarBitis: "", durum: { "Onaylandı": "Kesinleşti", "Onay Bekliyor": "Planlandı" }[d] || d });
    return { kayit: y, digerKisiler: k === "etkinlikler" ? [] : kisiler.slice(1) };
  }

  /* ---- Loglar: değerler o anki okunur hâliyle saklanır ---- */
  const logTuru = (k, r) => k === "etkinlikler" ? r.tur || "Takvim kaydı" : k === "uyeler" ? "Hesap" : SEMA[k]?.ad || k;
  const logOzet = (k, r) => [r.baslik || r.konu || (k !== "personel" && r.personelId ? "" : r.ad) || r.ad || r.ay || r.eposta, r.personelId && ad(r.personelId), r.baslangic && Y.aralik(r.baslangic, r.bitis)].filter(Boolean).join(", ").slice(0, 300);
  function logFark(k, eski, yeni) {
    const deger = (a, r) => { const v = r?.[a.k]; if (v == null || v === "" || (Array.isArray(v) && !v.length)) return ""; return String(a.t === "kisi" ? ad(v) : a.t === "kisiler" ? adlar(v) : a.t === "date" ? Y.uzun(v) : a.t === "satirlar" ? v.join("; ") : a.t === "onay" ? (v ? "Evet" : "Hayır") : v).slice(0, 500); };
    return (SEMA[k]?.alan || []).map(a => ({ alan: a.e.replace(/ \(.*\)$/, ""), eski: deger(a, eski), yeni: deger(a, yeni) })).filter(x => x.eski !== x.yeni);
  }

  window.M = { logTuru, logOzet, logFark, KAYIT, cevir, SEMA, TURLER, BEKLEYEN, sinif, yonetici, kisi, ad, adlar, sirali, aktif, yetki, atanan, yalnizDurum, olaylar, uyarilar, kendi, izinDurum, yokluklar };
})();
