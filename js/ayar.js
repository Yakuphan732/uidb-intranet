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
  /* Herkesin kullandığı tek hesap. Gerçek bir posta kutusu değildir;
     giriş ekranında yalnız şifre sorulur. Şifreyi bu dosyaya YAZMAYIN. */
  ortakEposta: "ortak@intra-c8db0.firebaseapp.com",
  firebase: {
    apiKey: "AIzaSyCCJRBTdPXT6jtR2MIQF__lHq1Ah6zIJPM",
    authDomain: "intra-c8db0.firebaseapp.com",
    projectId: "intra-c8db0",
    appId: "1:234388255097:web:5cb2f522c9f4a7031ebfa8"
  }
};
