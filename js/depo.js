/* Veri katmanı: Firebase (ortak) veya tarayıcı belleği (yerel mod).
   Yetkiler Firebase'de firestore.rules ile sunucuda uygulanır;
   buradaki yerel mod yalnızca deneme ve önizleme içindir. */
(function () {
  "use strict";
  const ORTAK = ["personel", "duyurular", "etkinlikler", "egitimler", "yokluk", "gorevlendirmeler", "isler", "raporlama", "ulkeGruplari", "tezler", "tatiller"];
  const HEPSI = [...ORTAK, "izinler"];
  const A = window.UIDB_AYAR.firebase;
  const veri = Object.fromEntries([...HEPSI, "uyeler", "loglar"].map(k => [k, []]));

  /* İzinlerin türü/açıklaması gizli kalır; herkes yalnız "yokluk" kaydını görür.
     Denetim kişisel bilgi olmadığından tür olarak yalnız o yazılır. */
  const yoklukKaydi = i => ({ personelId: i.personelId, baslangic: i.baslangic, bitis: i.bitis, vekil: i.vekil || "", tur: i.tur === "Denetim" ? "Denetim" : "" });

  function yerel() {
    const ANAHTAR = "uidb-intranet-v1";
    let bildir = () => { };
    const oku = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)); } catch { return null; } };
    const sakla = () => {
      try { localStorage.setItem(ANAHTAR, JSON.stringify(Object.fromEntries([...HEPSI, "loglar"].map(k => [k, veri[k]])))); } catch { /* bellek kapalıysa oturum boyunca çalışır */ }
    };
    const koy = (k, id, d) => { const i = veri[k].findIndex(x => x.id === id); const y = { ...(i < 0 ? {} : veri[k][i]), ...d, id }; i < 0 ? veri[k].push(y) : veri[k][i] = y; };
    const at = (k, id) => { veri[k] = veri[k].filter(x => x.id !== id); };
    return {
      tip: "yerel",
      basla(cb, degisti) {
        bildir = degisti;
        const v = oku() || structuredClone(window.BASLANGIC_VERISI || {});
        [...HEPSI, "loglar"].forEach(k => veri[k] = v[k] || []);
        window.addEventListener("storage", e => { if (e.key === ANAHTAR) { const n = oku(); if (n) { [...HEPSI, "loglar"].forEach(k => veri[k] = n[k] || []); bildir(); } } });
        cb({ uid: "yerel", rol: "yonetici", personelId: "" });
      },
      async yaz(islemler) {
        Depo.icYazim = true; // personel görünümünde de tüm izinler üzerinden yaz
        try { for (const [t, k, id, d] of islemler) t === "sil" ? at(k, id) : koy(k, id, d); sakla(); } finally { Depo.icYazim = false; }
        bildir();
      },
      async logYaz(l) { veri.loglar = [...l.map(x => ({ ...x, id: Y.kimlik(), zaman: Date.now() })), ...veri.loglar].slice(0, 500); sakla(); bildir(); },
      logDinle() { },
      async cikis() { },
    };
  }

  function bulut() {
    firebase.initializeApp(A);
    const auth = firebase.auth(), db = firebase.firestore();
    auth.languageCode = "tr";
    let kapat = [], logAcik = false, degisti_ = () => { };
    const dinle = (k, sorgu, degisti, hata) => new Promise(coz => {
      kapat.push(sorgu.onSnapshot(s => { veri[k] = s.docs.map(d => ({ ...d.data(), id: d.id })); coz(); degisti(); }, e => { coz(); hata(k, e); }));
    });
    return {
      tip: "bulut",
      basla(cb, degisti, hata) {
        degisti_ = degisti;
        auth.onAuthStateChanged(async u => {
          kapat.forEach(f => f()); kapat = []; logAcik = false; Depo.logHata = "";
          Object.keys(veri).forEach(k => veri[k] = []);
          if (!u) return cb(null);
          try {
            const uye = await db.collection("uyeler").doc(u.uid).get();
            if (!uye.exists) return cb({ uid: u.uid, eposta: u.email, yetkisiz: true });
            const ben = { ...uye.data(), uid: u.uid, eposta: u.email }, yon = ben.rol === "yonetici";
            const sessiz = { hazir: false }, d = () => sessiz.hazir && degisti();
            await Promise.all([
              ...ORTAK.map(k => dinle(k, db.collection(k), d, hata)),
              dinle("izinler", yon ? db.collection("izinler") : db.collection("izinler").where("personelId", "==", ben.personelId || "-"), d, hata),
              ...(yon ? [dinle("uyeler", db.collection("uyeler"), d, hata)] : []),
            ]);
            if (auth.currentUser?.uid !== u.uid) return;
            sessiz.hazir = true; cb(ben);
          } catch (e) { hata("uyeler", e); cb({ uid: u.uid, eposta: u.email, yetkisiz: true, hata: true }); }
        });
      },
      async yaz(islemler) {
        for (let i = 0; i < islemler.length; i += 400) {
          const b = db.batch();
          for (const [t, k, id, d] of islemler.slice(i, i + 400)) {
            const r = db.collection(k).doc(id);
            if (t === "sil") b.delete(r); else { const { id: _, ...x } = d; b.set(r, x, { merge: true }); }
          }
          await b.commit();
        }
      },
      /* Loglar yalnız eklenebilir; sonradan değiştirilemez ve silinemez (firestore.rules). */
      async logYaz(l) {
        const u = auth.currentUser; if (!u) return;
        const b = db.batch();
        l.forEach(x => b.set(db.collection("loglar").doc(), { ...x, hesap: u.email || "", uid: u.uid, zaman: firebase.firestore.FieldValue.serverTimestamp() }));
        await b.commit();
      },
      /* Son 300 kayıt, yalnız Loglar açıldığında okunur. */
      logDinle() {
        if (logAcik) return; logAcik = true;
        kapat.push(db.collection("loglar").orderBy("zaman", "desc").limit(300).onSnapshot(s => {
          veri.loglar = s.docs.map(d => { const x = d.data({ serverTimestamps: "estimate" }); return { ...x, id: d.id, zaman: x.zaman?.toMillis?.() || 0 }; });
          Depo.logHata = ""; degisti_();
        }, e => { Depo.logHata = e.code || "hata"; degisti_(); }));
      },
      giris: (e, p) => auth.signInWithEmailAndPassword(e, p),
      sifreUnuttum: e => auth.sendPasswordResetEmail(e),
      cikis: () => auth.signOut(),
      /* İkinci bir Firebase örneği kullanılır; böylece açık oturum kapanmaz. */
      async ortakOlustur(sifre) {
        const eposta = window.UIDB_AYAR.ortakEposta, ikinci = firebase.initializeApp(A, "ortak-" + Date.now());
        try {
          await ikinci.auth().setPersistence("none");
          const { user } = await ikinci.auth().createUserWithEmailAndPassword(eposta, sifre);
          const b = db.batch(); // hesap silinip yeniden açıldıysa eski üyelik kaydı kalkar
          veri.uyeler.filter(u => u.eposta === eposta && u.id !== user.uid).forEach(u => b.delete(db.collection("uyeler").doc(u.id)));
          b.set(db.collection("uyeler").doc(user.uid), { eposta, rol: "yonetici", personelId: "" });
          await b.commit();
        } finally { await ikinci.delete(); }
      },
      async sifreDegistir(eski, yeni) {
        const u = auth.currentUser;
        await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, eski));
        await u.updatePassword(yeni);
      },
    };
  }

  const m = A.apiKey && A.projectId ? bulut() : yerel();
  /* Log yazılamazsa asıl işlem etkilenmez. */
  const logla = l => l.length ? m.logYaz(l.map(x => ({ kim: Depo.kim(), degisen: [], ...x }))).catch(e => console.warn("Log yazılamadı", e.code || e)) : null;
  function farklar(islemler) {
    const l = [];
    for (const [t, k, id, d] of islemler) {
      if (k === "yokluk") continue; // izin kaydının özeti
      const eski = veri[k].find(x => x.id === id), yeni = t === "sil" ? null : { ...eski, ...d };
      if (!eski && !yeni) continue;
      const degisen = M.logFark(k, eski, yeni);
      if (eski && yeni && !degisen.length) continue;
      l.push({ islem: !eski ? "Eklendi" : !yeni ? "Silindi" : "Düzenlendi", kayitTuru: M.logTuru(k, yeni || eski), kayit: M.logOzet(k, yeni || eski), degisen });
    }
    return l;
  }
  async function yaz(islemler, ozel) { const l = ozel || farklar(islemler); await m.yaz(islemler); logla(l); }
  const sarmala = (f, islem, kayit) => f && (async (...a) => { const r = await f(...a); logla([{ islem, kayitTuru: "Hesap", kayit }]); return r; });

  window.Depo = {
    veri, HEPSI, ...m, yaz, logHata: "",
    kim: () => "",
    ortakOlustur: sarmala(m.ortakOlustur, "Eklendi", "Ortak hesap ve şifre"),
    sifreDegistir: sarmala(m.sifreDegistir, "Düzenlendi", "Ortak şifre"),
    girisLogu: () => logla([{ islem: "Giriş", kayitTuru: "Hesap", kayit: "Siteye giriş" }]),
    kaydet: (k, kayit) => yaz([["yaz", k, kayit.id, kayit]]),
    sil: (k, id) => yaz([["sil", k, id]]),
    /* İzin + herkese açık yokluk kaydı tek işlemde yazılır. */
    izinKaydet: kayit => yaz([["yaz", "izinler", kayit.id, kayit], ["yaz", "yokluk", kayit.id, yoklukKaydi(kayit)]]),
    /* Kayıt türü değişince yenisi yazılır, eskisi silinir (tek işlem: ya hepsi ya hiçbiri). */
    donustur(eskiK, eskiId, yeniK, kayitlar) {
      const sil = [["sil", eskiK, eskiId], ...(eskiK === "izinler" ? [["sil", "yokluk", eskiId]] : [])];
      const eski = veri[eskiK].find(x => x.id === eskiId), l = kayitlar.map(r => ({ islem: "Tür değişti", kayitTuru: M.logTuru(yeniK, r), kayit: M.logOzet(yeniK, r), degisen: [{ alan: "Kayıt türü", eski: M.KAYIT[eskiK], yeni: M.KAYIT[yeniK] }, ...M.logFark(eskiK, eski, null)] }));
      return yaz([...sil, ...kayitlar.flatMap(r => [["yaz", yeniK, r.id, r], ...(yeniK === "izinler" ? [["yaz", "yokluk", r.id, yoklukKaydi(r)]] : [])])], l);
    },
    izinSil: id => yaz([["sil", "izinler", id], ["sil", "yokluk", id]]),
    yukle(paket) {
      const o = [];
      for (const k of HEPSI) for (const r of paket[k] || []) if (r && r.id) o.push(["yaz", k, String(r.id), r]);
      return yaz(o, [{ islem: "Veri yüklendi", kayitTuru: "Dosya", kayit: `${o.length} kayıt` }]).then(() => o.length);
    },
  };
})();
