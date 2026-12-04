# Yarışma sürümü — 5 Aralık 2026

## Mevcut canlı ürün ve doğrulama

- [Canlı demo](https://stockpilot-ai-ewc9.onrender.com/). 4 Aralık kontrolünde Twelve Data, AI, PostgreSQL ve registry yapılandırılmıştı. AAPL endpoint'i 3 Aralık tarihli 260 gerçek gözlem; token endpoint'i 478 kayıt döndürdü.
- [Registry](https://sepolia.basescan.org/address/0x1D7D912BD093432dfB32F171a03dCD26645fA10F), Base Sepolia 84532. Sözleşme değiştirilmedi ve yeniden deploy edilmedi.
- [Deployment](https://base-sepolia.blockscout.com/tx/0xe38bb6c9a23045c25d821693c3603af746280cf1d90a4b7346faa4f84aa4e9fc) ve [rapor kaydı](https://sepolia.basescan.org/tx/0xcf97720df00e45291e104763183b676d8cd57e123381d44e3e4712da612fef61) receipt'leri RPC üzerinde success olarak doğrulandı. Registry runtime bytecode mevcut. registeredAt sonucu: 2026-12-04T13:46:41Z.
- Bu kayıt, hash'in zincirde bulunduğunu kanıtlar; orijinal rapor JSON'u verilmediğinden o raporun içeriği ayrıca doğrulanmış değildir.
- Canlı tarayıcıda fiyat/grafik, 1 AAPL sanal al/sat, başlangıç nakdine dönüş, SMA/benchmark sonuçları, boş oturum Proof History ve cüzdan bulunamadı hata akışı doğrulandı. 390×844 mobil Strategy Lab incelendi. Tarayıcıda gerçek cüzdan imzası yeniden denenmedi.

## Bu sürümdeki değişiklikler

- Açılışta AAPL otomatik yüklenir. Başarılı Twelve Data yanıtları PostgreSQL'de saklanır. Sağlayıcı hatasında en fazla 7 gün önce alınmış, son seansı en fazla 14 gün eski olan doğrulanmış snapshot gösterilir. Asıl veri ve alınma tarihi korunur; CACHED HISTORY etiketi görünür. Önceden gerçek kayıt yoksa fiyat üretilmez. Önbellek AI analizinde kullanılamaz.
- PUBLIC_DEMO_ENABLED=true ile ziyaretçi erişim token'ı girmeden gerçek analizi deneyebilir. Yalnızca AAPL/MSFT/NVDA; UTC gününde oturum başına 2, tüm ziyaretçiler toplam 6 deneme. PostgreSQL atomik sayaçları restart ve instance değişiminde korunur. Başarısız sağlayıcı çağrıları da kotadan düşer. Oturum çerezi sıfırlanabilir, fakat ortak günlük kota aşılamaz. Bu sınırlı bir jüri demosudur, sınırsız genel hizmet değildir.
- Coinbase token kaynak bağlantısı, Base mainnet ayrımı, NAV tarih/eskime etiketi eklendi. NAV alış/satış fiyatı değildir; eksik fiyat uydurulmaz. Geleneksel hisse grafiği token fiyatı gibi gösterilmez.
- Mevcut üç ajan görünümünde tez, argüman/kanıt ve risk başlıkları ayrıştırıldı. Scripted demo gerçek AI çıktısından ayrı kalır.

## Render'da zorunlu adımlar

Mevcut OpenRouter/Twelve Data/DATABASE_URL/registry değerlerini koruyun; yeni anahtar gerekmez.

1. Start Command: `npm run db:migrate && npm start`. Yeni migration yalnızca MarketSnapshot ve DemoUsage tablolarını ekler; Analysis kayıtlarına dokunmaz.
2. Environment: `PUBLIC_DEMO_ENABLED=true`. APP_ORIGIN mevcut tam HTTPS demo adresi olmalıdır. Mevcut ANALYSIS_ACCESS_TOKEN korunur.
3. Otomatik deploy kapalıysa Manual Deploy → Deploy latest commit. Blueprint dosyasının varlığı mevcut serviste ayarların otomatik değiştiği anlamına gelmez.
4. `/api/status` yanıtında release=2026-12-05 ve publicDemo=true görülmeli. Ardından ziyaretçi oturumunda bir gerçek debate, export ve kayıt akışını kontrol edin. Kodun GitHub'a gönderilmiş olması yayınlandığını kanıtlamaz.

Bu oturumda Render yönetim anahtarı/deploy hook sağlanmadı. Yeni sürümün canlı doğrulama durumu teslim mesajında ayrıca belirtilir.

## Yarışma gereklilikleri

4 Aralık tarihinde [resmî sayfa](https://www.base.org/stocksmaxxing) son başvuruyu **12 Aralık 2026 23:59 UTC** olarak yayımlıyordu (Türkiye: 13 Aralık 02:59). Önceki 5 Aralık notları geçersizdir. [Kurallar](https://www.base.org/stocksmaxxing/rules): Base ile anlamlı entegrasyon, özgün/izinli çalışma, 18+ ve uygunluk şartları, X üzerinde @buildonbase etiketli demo video ve resmî form gerekir. Testnet kabul edilir; token çıkarma veya gerçek para işlemi zorunlu değildir. Otomatik başvurular kabul edilmez; başvuruyu sahibi yapmalı. Agentic Stock Finance araştırma ajanlarını kapsar. Uygunluk/ödül garantisi verilmez.

Piyasa verisinin kamuya gösterim hakkı sağlayıcı sözleşmesine bağlıdır; API anahtarının çalışması lisansı doğrulamaz. Kullanıcı bunu kontrol etmeli.

## Son yerel kontroller
5 Aralık: 60 otomatik test, lint ve production build başarılı. PostgreSQL migration ve eşzamanlı ziyaretçi kota testleri önceki çalışma bölümünde başarılıydı. Değişmeyen Solidity sözleşmesinin 3 Foundry testi yeniden çalıştırılmadı. Gizli dosya taraması başarılı.
