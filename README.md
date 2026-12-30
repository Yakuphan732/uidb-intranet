# UİDB İntranet

Birim içi görev dağılımı, izin, görevlendirme, denetim, eğitim, tez ve takvim takibi. Sunucu gerektirmez: sayfalar GitHub Pages'te, ortak veriler Firebase'de (Firestore) durur.

**Bu depoya personel verisi koymayın.** Ücretsiz GitHub Pages depoyu ve siteyi herkese açık yayımlar. Depoda yalnız program kodu vardır; kişi, izin ve görev bilgileri giriş yapan yetkili kullanıcılara Firebase'den gelir. `.gitignore` JSON, Excel ve Word dosyalarını bu yüzden dışarıda bırakır.

## Kurulum (bir kez)

### 1. Firebase projesi
1. <https://console.firebase.google.com> adresinde yeni proje açın.
2. **Authentication → Sign-in method**: *Email/Password* yöntemini açın.
3. **Firestore Database → Create database**: *production mode* ile oluşturun. Konum için Avrupa bölgesi (örneğin `europe-west3`) seçin; konum sonradan değişmez.
4. **Firestore → Rules**: içeriği tamamen silip `firestore.rules` dosyasının içeriğini yapıştırın, **Publish** deyin. Bu adım atlanırsa site çalışmaz veya veriler korumasız kalır.

### 2. İlk yönetici
1. **Authentication → Users → Add user**: kendi e-postanızı ve güçlü bir şifre girin. Oluşan **User UID** değerini kopyalayın.
2. **Firestore → Data → Start collection**: koleksiyon adı `uyeler`, belge kimliği (Document ID) kopyaladığınız UID. Alanlar (hepsi *string*):
   - `eposta`: e-posta adresiniz
   - `rol`: `yonetici`
   - `personelId`: ad-soyad kimliğiniz, küçük harf, Türkçe karaktersiz, tireli (örneğin `ad-soyad`)

### 3. Siteyi bağlama
1. **Proje ayarları → Genel → Uygulamalarınız → Web (</>)** ile uygulama ekleyin.
2. Verilen `apiKey`, `authDomain`, `projectId`, `appId` değerlerini `js/ayar.js` dosyasına yazıp depoya gönderin. Bu `apiKey` gizli şifre değildir; verileri Firestore kuralları korur.

### 4. GitHub Pages
1. Depoda **Settings → Pages → Deploy from a branch → main / (root) → Save**.
2. Site adresini **Firebase → Authentication → Settings → Authorized domains** listesine ekleyin (`kullaniciadi.github.io`).

### 5. Veri ve kullanıcılar
1. Siteye girin, **Yönetim → Dosyadan yükle** ile `baslangic-verisi.json` dosyasını yükleyin (yalnız bir kez; yeniden yüklemek aynı kayıtlardaki değişiklikleri ezer).
2. **Yönetim → Ortak şifreyi belirle** ile tüm personelin kullanacağı şifreyi oluşturun. Başka projede kullanıyorsanız önce `js/ayar.js` içindeki `ortakEposta` alan adını kendi projenizinkiyle değiştirin.

## Giriş ve yetki
Tüm personel tek ortak şifreyle girer; bu hesap yöneticidir, her kaydı görür ve değiştirir. Değişiklikler **Yönetim → Loglar** altında tutulur; kişi, sol menüde seçtiği adla görünür (doğrulanmaz). Loglar siteden silinemez, gerekirse Firebase konsolundan `loglar` koleksiyonu temizlenir. İlk kurulumdaki e-postalı hesap yedektir (giriş ekranı → *Yedek yönetici girişi*).

## Bakım
- `js/` veya `css/` içinde değişiklik yaptıysanız yayından önce `./surum.sh` çalıştırın; yoksa telefonlar bir süre eski dosyayı kullanabilir.
- Her yılın resmî tatillerini **Yönetim** sayfasına ekleyin; izin günü hesabı bu listeyi kullanır.
- Ayda bir **Yedek indir** ile yedek alın ve kurum içi güvenli bir yerde tutun.
- Bir personel ayrıldığında ortak şifreyi **Yönetim → Şifreyi değiştir** ile değiştirin.
- Ortak şifre unutulursa: Firebase → Authentication → Users listesinden `ortak@…` hesabını silin, yedek hesapla girip şifreyi yeniden belirleyin.

## Dosyalar
`js/ayar.js` ayarlar · `js/sema.js` form alanları ve seçenekler · `js/sayfalar.js` sayfalar · `js/uygulama.js` etkileşim · `js/depo.js` veri katmanı · `css/stil.css` görünüm · `firestore.rules` erişim kuralları · `vendor/` Firebase JS SDK 13.5.1 (Apache-2.0) · `fonts/` IBM Plex Sans (OFL)
