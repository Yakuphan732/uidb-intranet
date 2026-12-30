/* Tarih, metin ve HTML yardımcıları */
(function () {
  "use strict";
  const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

  const kacis = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* h`...` içindeki her değer kaçışlanır; yalnız başka bir h`` sonucu ham kalır. */
  class Ham { constructor(s) { this.s = s; } toString() { return this.s; } }
  const parca = v => v instanceof Ham ? v.s : Array.isArray(v) ? v.map(parca).join("") : v === false || v == null ? "" : kacis(v);
  const h = (m, ...d) => new Ham(m.reduce((a, s, i) => a + s + (i < d.length ? parca(d[i]) : ""), ""));

  const iki = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
  const tarih = s => { const [y, m, g] = s.split("-").map(Number); return new Date(y, m - 1, g); };
  const bugun = () => iso(new Date());
  const ekle = (s, n) => { const d = tarih(s); d.setDate(d.getDate() + n); return iso(d); };
  const ayEkle = (s, n) => { // ayın son gününü aşan günler son güne çekilir
    const [y, m, g] = s.split("-").map(Number), son = new Date(y, m - 1 + n + 1, 0).getDate();
    return iso(new Date(y, m - 1 + n, Math.min(g, son)));
  };
  const fark = (a, b) => Math.round((Date.UTC(...b.split("-").map((x, i) => x - (i === 1))) - Date.UTC(...a.split("-").map((x, i) => x - (i === 1)))) / 864e5);
  const gunAdi = s => GUNLER[tarih(s).getDay()];
  const uzun = s => { if (!s) return "–"; const d = tarih(s); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`; };
  const aralik = (a, b) => {
    if (!a) return "–";
    if (!b || a === b) return uzun(a);
    const x = tarih(a), y = tarih(b);
    if (x.getFullYear() !== y.getFullYear()) return `${uzun(a)} – ${uzun(b)}`;
    if (x.getMonth() !== y.getMonth()) return `${x.getDate()} ${AYLAR[x.getMonth()]} – ${uzun(b)}`;
    return `${x.getDate()}–${uzun(b)}`;
  };
  const kesisir = (a1, b1, a2, b2) => a1 <= (b2 || a2) && a2 <= (b1 || a1);

  /* Hafta sonları ve resmî tatiller düşülür; arife günleri yarım sayılır. */
  function isGunu(a, b, tatiller) {
    let n = 0;
    for (let g = a; g <= b; g = ekle(g, 1)) {
      const w = tarih(g).getDay();
      if (w === 0 || w === 6) continue;
      const t = tatiller.filter(x => g >= x.baslangic && g <= x.bitis);
      n += t.some(x => !x.yarimGun) ? 0 : t.length ? 0.5 : 1;
    }
    return n;
  }
  const isBasi = (b, tatiller) => { let g = ekle(b, 1); while (isGunu(g, g, tatiller) === 0) g = ekle(g, 1); return g; };
  const sayi = n => String(n).replace(".", ",");

  const kucuk = s => String(s ?? "").toLocaleLowerCase("tr");
  const kimlik = () => { const a = crypto.getRandomValues(new Uint8Array(12)); return Array.from(a, x => x.toString(36).padStart(2, "0")).join("").slice(0, 20); };

  function indir(ad, icerik, tip) {
    const u = URL.createObjectURL(new Blob([icerik], { type: tip }));
    const a = Object.assign(document.createElement("a"), { href: u, download: ad });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  /* Excel (TR) için noktalı virgül + BOM; formül enjeksiyonuna karşı ' öneki */
  function csv(basliklar, satirlar) {
    const huc = v => { let s = String(v ?? ""); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    return "\ufeff" + [basliklar, ...satirlar].map(r => r.map(huc).join(";")).join("\r\n");
  }
  function ics(olaylar) {
    const k = s => String(s ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
    const katla = s => { // RFC 5545: satır en çok 75 bayt
      const o = []; let c = "", n = 0;
      for (const ch of s) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(c); c = " "; n = 1; } c += ch; n += b; }
      return o.concat(c).join("\r\n");
    };
    const damga = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const r = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UIDB Intranet//TR", "CALSCALE:GREGORIAN"];
    for (const o of olaylar) {
      r.push("BEGIN:VEVENT", `UID:${k(o.anahtar)}@uidb-intranet`, `DTSTAMP:${damga}`);
      if (o.saat && o.baslangic === o.bitis) {
        const [sa, dk] = o.saat.split(":").map(Number), d = tarih(o.baslangic); d.setHours(sa + 1, dk);
        r.push(`DTSTART:${o.baslangic.replace(/-/g, "")}T${iki(sa)}${iki(dk)}00`, `DTEND:${iso(d).replace(/-/g, "")}T${iki(d.getHours())}${iki(d.getMinutes())}00`);
      } else r.push(`DTSTART;VALUE=DATE:${o.baslangic.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${ekle(o.bitis, 1).replace(/-/g, "")}`);
      r.push(`SUMMARY:${k(o.baslik)}`, `CATEGORIES:${k(o.tur)}`);
      if (o.yer) r.push(`LOCATION:${k(o.yer)}`);
      if (o.detay) r.push(`DESCRIPTION:${k(o.detay)}`);
      r.push("END:VEVENT");
    }
    return r.concat("END:VCALENDAR", "").map(katla).join("\r\n");
  }
  window.Y = { AYLAR, GUNLER, h, Ham, iso, tarih, bugun, ekle, ayEkle, fark, gunAdi, uzun, aralik, kesisir, isGunu, isBasi, sayi, kucuk, kimlik, indir, csv, ics };
})();
