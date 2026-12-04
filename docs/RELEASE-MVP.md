> Current release: [5 December verification and deployment notes](FINAL-RELEASE.md). Historical statements below may be superseded.

# MVP teslim notu — 25 Kasım 2026

## Doğrulanmış durum

- Önceden geçen 55 otomatik test ve 3 Foundry testi korunuyor. İlgili iş mantığı değişmediği için tekrar çalıştırılmadı.
- Yeni CSV → portföy al/sat → SMA/benchmark entegrasyon testi geçti. Yalnızca açıkça sentetik test girdisi kullanır; tarayıcı testi değildir.
- Son bağımlılık düzeltmesinden sonra lint ve production build geçti; build TypeScript kontrolünü de tamamladı.
- Gerçek, geçici yerel PostgreSQL üzerinde Prisma migration, JSON kaydı, owner filtreleme, benzersizlik ve yeniden bağlantı kalıcılığı doğrulandı. Windows hizmeti kurulmadı; test sunucusu kapatıldı. Bulut veritabanı henüz bağlı değil.
- Solidity 0.8.39, Foundry 1.7.1 ve yerel Anvil testleri geçti. Hash, kayıt zamanı, event, yinelenen/boş hash reddi ve publisher ayrımı kontrol edildi. Gerçek Base Sepolia dağıtımı yapılmadı.
- Demo Arena'nın Bull/Bear/Judge adımları masaüstü tarayıcıda doğrulandı. Demo önceden yazılmıştır; API çağırmaz, rapor kaydetmez, onchain kanıt üretmez. Gerçek AI akışı ayrıdır.
- Son başarılı npm audit sonucu 0 açık (21 Kasım kontrolü). Bu tarihli sonuç gelecekteki açıkların bulunmadığını garanti etmez.
- Mobil kabul testi ve tarayıcı CSV/portföy akışı tamamlanamadı: tarayıcı aracı zaman aşımına uğradı. Bunlar tamamlanmış gösterilmiyor.

## En düşük maliyetli başlangıç

25 Kasım tarihinde resmi sayfalardan kontrol edilen seçenekler:

| Bileşen | Öneri | Sınır |
| --- | --- | --- |
| PostgreSQL | [Neon Free](https://neon.com/pricing) | $0; sayfada proje başına 100 CU-saat/ay ve 1 GB depolama. Kota içinde kalın. |
| Node hosting | [Render Free](https://render.com/docs/free) | Yarışma önizlemesi için; 15 dakika boşta kalınca uyur, açılması yaklaşık 1 dakika. Üretim SLA'sı değildir. |
| AI | [OpenRouter ücretsiz modeller](https://openrouter.ai/collections/free-models/) | JSON mode destekleyen güncel bir ücretsiz model seçilmeli. Model/kapasite değişebilir; mevcut uygulamayla canlı doğrulama yapılmadı. Her debate 3 çağrı tüketir. Ücretli fallback açmayın. |
| Piyasa verisi | [Twelve Data Basic](https://twelvedata.com/pricing) | $0, 8 kredi/dakika, 800/gün; plan **internal non-display** olarak listeleniyor. Halka açık fiyat gösterimi için uygun lisans/izin alınmadan bunu public terminalde etkinleştirmeyin. |

Dolayısıyla API çağrısı ve veritabanı denemeleri ücretsiz başlayabilir; **lisanslı halka açık piyasa verisinin toplam maliyetinin $0 olduğu doğrulanmış değildir**. Demo ve kullanıcı CSV akışı sağlayıcı anahtarı olmadan kullanılabilir.

## Render yayın adımları

1. Render hesabında private `xBourne16/stockpilot-ai` deposuna erişim verin; repo kökündeki `render.yaml` ile Blueprint oluşturun. Bu dosya henüz Render üzerinde uygulanmadı.
2. Neon'da PostgreSQL oluşturun. TLS içeren bağlantıyı Render secret alanında `DATABASE_URL` olarak ekleyin; migration için doğrudan bağlantı tercih edin. Gerçek bağlantıyı sohbete veya Git'e koymayın.
3. `APP_ORIGIN` değerini Render'ın verdiği tam HTTPS adresine ayarlayın. Blueprint yalnızca hosting sürecinde `STOCKPILOT_HOST=0.0.0.0` kullanır; yerelde varsayılan 127.0.0.1 kalır.
4. Build: `npm ci --include=dev && npm run build`. Start: `npm run db:migrate && npm start`. Tek instance kullanın. `/api/status` yalnızca yapılandırma göstergesidir, DB/AI health testi değildir.
5. AI ve market anahtarlarını şimdilik boş bırakın; demo/CSV arayüzü açılır. Gerçek AI için `AI_API_KEY`, `AI_BASE_URL`, üç `AI_MODEL_*` ve `MARKET_API_KEY` ekleyin. OpenRouter için base URL `https://openrouter.ai/api/v1`; seçilen model JSON mode ile ayrıca denenmelidir. Üretilen `ANALYSIS_ACCESS_TOKEN` yalnızca yetkili değerlendiriciye verilir.
6. Anahtarlar geldikten sonra `npm run check:live -- market` ve `npm run check:live -- ai` kullanın. Uygulama adresi ve erişim token'ı güvenli ortamdan okunur. `npm run check:db` yalnızca geçici şema oluşturma/silme yetkisi verilen test veritabanında çalıştırılmalı.

## Testnet ve bağımsız doğrulama

`docs/DEPLOYMENT.md` içindeki Foundry komutu hazırdır. Base Sepolia (84532), test ETH ve kullanıcının şifreli keystore hesabı gerekir. Cüzdan yetkisi verilmediği için dağıtım yapılmadı. Private key'i dosyaya, sohbete veya komut satırına yazmayın.

Gerçek dağıtımdan sonra adresi `NEXT_PUBLIC_REGISTRY_ADDRESS` içine ekleyip yeniden build alın. Raporu export edin: `npm run verify:report -- report.json REGISTRY_ADDRESS PUBLISHER_ADDRESS`. Adresler verilmezse yalnızca yerel içerik hash'i kontrol edilir. Başarılı receipt/onchain okuma olmadan doğrulanmış onchain kayıt iddiası kullanmayın.

## Kullanıcının kalan işlemleri

1. Render erişimi ve Neon bağlantısını güvenli ayar alanlarına eklemek.
2. JSON destekli AI modeli/anahtarı ve kullanım hakkı uygun piyasa verisi anahtarı sağlamak.
3. Base Sepolia test ETH bulunan cüzdan/şifreli keystore ile deploy işlemini yetkilendirmek.
4. Yayındaki mobil/masaüstü CSV → sanal işlem → backtest akışını kontrol etmek; gerçek davranışı videoya almak ve yarışma formunu kendi hesabından göndermek.

## 90 saniyelik dürüst demo senaryosu

- 0–15 sn: Terminal ve Connection settings. “Bu sürüm araştırma ve sanal işlemler içindir. Canlı sağlayıcılar henüz etkin değil.”
- 15–40 sn: Debate arena'da `DEMO · SCRIPTED`, Bull, Bear ve Judge. “Bunlar önceden yazılmış eğitim adımları; gerçek model sonucu değil.”
- 40–65 sn: Kaynağı açıklanmış, gösterme hakkı bulunan CSV'yi içe aktarın. Sanal al/sat ve Strategy lab sonucunu gösterin. Önce akışı doğrulayın; hatayı gizleyen kayıt kullanmayın.
- 65–80 sn: Foundry ve yerel hash testlerinin sonuçlarını gösterin. “Sözleşme yerelde test edildi; public testnet dağıtımı bekliyor.”
- 80–90 sn: Repo ve varsa gerçek yayın adresi. “Three Minds. One Market. Verifiable Intelligence.”

Video henüz kaydedilmedi, X paylaşımı ve yarışma başvurusu yapılmadı. `docs/COMPETITION.md` resmi kaynakları ve tarih uyuşmazlığını içerir; güvenli iç hedef 4 Aralık UTC'dir. Başvuru öncesi son kuralları kontrol edin.
