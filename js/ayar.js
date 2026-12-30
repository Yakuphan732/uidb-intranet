/* ------------------------------------------------------------------
   UİDB İntranet – kurulum ayarları
   Firebase konsolu > Proje ayarları > Genel > Uygulamalarınız > Web
   bölümündeki değerleri aşağıya yapıştırın (bkz. README.md).
   apiKey gizli bir şifre değildir; verileri firestore.rules korur.
   Alanlar boş kaldığı sürece site "yerel mod"da çalışır: veriler
   yalnızca açık olan tarayıcıda saklanır, kimseyle paylaşılmaz.
------------------------------------------------------------------- */
window.UIDB_AYAR = {
  kurum: "Helal Akreditasyon Kurumu",
  birim: "Uluslararası İlişkiler Dairesi Başkanlığı",
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: ""
  }
};
