# Orders Service API — Entegrasyon Kılavuzu

* **Versiyon:** 1.0.0
* **Son Güncelleme:** 2026-01-15
* **API Versiyonu:** v1
* **Durum:** Aktif
* **İlgili Dokümanlar:** `openapi.yaml` | `Orders.postman_collection.json`

---

## 1. Genel Bakış

Orders Service API, partner sistemlerin senkron olarak sipariş oluşturmasını ve asenkron işlenme durumunu sorgulamasını sağlar. Tüm istekler OAuth 2.0 Bearer Token gerektirir ve `Idempotency-Key` Header'ı ile güvenli Retry mekanizmasını destekler.

**Temel Özellikler:**

* `Idempotency-Key` ile deterministik tekilleştirme sunan senkron sipariş oluşturma (`201 Created`)
* `orderId` üzerinden Polling veya imzalı Webhook Callback'leri ile asenkron süreç takibi
* `traceId` korelasyonlu standart RFC 9457 (`application/problem+json`) hata Response'ları

### 1.1 Endpoint Özeti

| Metot | Path | Mod | Açıklama |
|-------|------|-----|----------|
| `POST` | `/v1/orders` | Sync | `Idempotency-Key` tekilleştirmesi ile yeni sipariş oluşturma |
| `GET` | `/v1/orders/{orderId}` | Sync | `orderId` ile sipariş işlenme durumunu sorgulama |

---

## 2. Ortamlar & Base URL'ler

| Ortam | API Base URL | Auth Base URL | Ağ & Erişim Kuralları |
|-------|--------------|---------------|-----------------------|
| **Sandbox** | https://api-sandbox.example.com/orders | https://auth-sandbox.example.com | Kayıtlı Sandbox kimlik bilgileriyle erişilebilir; yalnızca sentetik test verisi kullanılır |
| **UAT / Canlı Dışı** | https://api-uat.example.com/orders | https://auth-uat.example.com | IP Whitelist zorunludur; TLS 1.2+ gerekir |

> **Not:** Canlı ortam URL'leri, kimlik bilgileri, sertifikalar ve dahili ağ detayları bu kılavuzda yer almaz; canlıya geçiş (Go-Live) onayında güvenli kanaldan ayrıca iletilir.

---

## 3. Kimlik Doğrulama & Yetkilendirme

Tüm API Endpoint'leri `Authorization` Header'ında geçerli bir Bearer Token gerektirir. Her istek öncesinde yeniden Token almayınız; Token'ı geçerlilik süresi dolana kadar Cache'te saklayınız.

### 3.1 Token Alma

```text
POST /oauth/token
Content-Type: application/json
```

**Request:**

```json
{
  "grantType": "client_credentials",
  "clientId": "<CLIENT_ID>",
  "clientSecret": "<CLIENT_SECRET>",
  "scope": "orders:write orders:read"
}
```

**Response (200 OK):**

```json
{
  "accessToken": "<ACCESS_TOKEN>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "scope": "orders:write orders:read"
}
```

| Alan | Tip | Açıklama |
|------|-----|----------|
| `accessToken` | string | `Authorization` Header'ında gönderilecek Bearer Token |
| `tokenType` | string | Token şeması (`Bearer`) |
| `expiresIn` | integer | Token geçerlilik süresi (saniye, varsayılan: `3600`) |
| `scope` | string | Boşlukla ayrılmış yetki kapsamları |

### 3.2 Token Kullanımı & Yaşam Döngüsü

* Tüm isteklerde `Authorization: Bearer <ACCESS_TOKEN>` Header'ını gönderiniz.
* `expiresIn` süresinin dolmasına `60` saniyeden az kaldığında proaktif olarak yeni Token alınız.
* `401 Unauthorized` alındığında Cache'teki Token'ı temizleyiniz, bir kez yeni Token alıp isteği tekrarlayınız. Ardı ardına `401` alınırsa kimlik kilitlenmesini önlemek için döngüyü durdurup Alert üretiniz.

---

## 4. Endpoint Referansı

### 4.1 Sipariş Oluşturma

```text
POST /v1/orders
Content-Type: application/json
Authorization: Bearer <ACCESS_TOKEN>
Idempotency-Key: <UUID>
```

#### Request Header'ları

| Header | Tip | Zorunlu | Kural | Açıklama |
|--------|-----|---------|-------|----------|
| `Authorization` | string | **Evet** | `Bearer <ACCESS_TOKEN>` | `orders:write` yetkisine sahip geçerli OAuth 2.0 Bearer Token |
| `Content-Type` | string | **Evet** | `application/json` | Payload içerik tipi |
| `Idempotency-Key` | string (UUID) | **Evet** | UUID v4, en fazla 64 karakter | Her mantıksal sipariş oluşturma girişimi için benzersiz anahtar |

#### Request Gövdesi

| Alan | Tip | Zorunlu | Kural / Format | Açıklama |
|------|-----|---------|----------------|----------|
| `externalOrderId` | string | **Evet** | 3–64 karakter; harf, rakam, alt çizgi veya tire (aşağıdaki regex) | Çağıran sistemdeki benzersiz sipariş referansı |
| `currency` | string | **Evet** | Büyük harf ISO-4217 (`USD`, `EUR`, `TRY`) | Sipariş para birimi kodu |
| `amount` | number | **Evet** | Pozitif ondalıklı sayı `> 0.00`, en fazla 2 basamak | Toplam sipariş tutarı |
| `customer` | object | **Evet** | Boş olmayan nesne | Müşteri iletişim bilgileri |
| `customer.email` | string | **Evet** | Geçerli RFC 5322 e-posta adresi | Bilgilendirme e-posta adresi |
| `customer.phone` | string | Hayır | E.164 formatı (+ ardından 8–15 rakam; aşağıdaki regex) | Opsiyonel SMS iletişim numarası |
| `scheduledAt` | string | Hayır | ISO-8601 UTC (`yyyy-MM-ddTHH:mm:ssZ`) | İleri tarihli çalışma zamanı; gönderilmezse hemen işlenir |

#### Format Desenleri

```text
externalOrderId : ^[A-Za-z0-9_-]+$
customer.phone  : ^\+[1-9]\d{7,14}$
```

#### Validasyon Örnekleri

| Alan | Geçerli Örnek | Geçersiz Örnek | Neden |
|------|---------------|----------------|-------|
| `externalOrderId` | `EXT-2026-0001` | `EXT 2026` | Boşluk karakteri kullanılamaz |
| `currency` | `TRY` | `try` | Büyük harf ISO-4217 kodu olmalıdır |
| `customer.phone` | `+15550100199` | `5550100199` | Başında `+` ülke kodu eksiktir |

**Örnek Request:**

```json
{
  "externalOrderId": "EXT-2026-0001",
  "currency": "TRY",
  "amount": 149.90,
  "customer": {
    "email": "developer@example.com",
    "phone": "+15550100199"
  },
  "scheduledAt": "2026-01-20T12:00:00Z"
}
```

**Örnek Başarılı Response (201 Created):**

```json
{
  "orderId": "ord_01J8Z9K2M3N4P5Q6R7S8T9",
  "externalOrderId": "EXT-2026-0001",
  "status": "ACCEPTED",
  "createdAt": "2026-01-15T10:15:30Z",
  "traceId": "9f8e7d6c5b4a32109f8e7d6c5b4a3210"
}
```

#### Response Şeması

| Alan | Tip | Nullable | Açıklama |
|------|-----|----------|----------|
| `orderId` | string | Hayır | Sunucu tarafından üretilen benzersiz sipariş ID'si |
| `externalOrderId` | string | Hayır | İstekten gelen tüketici referansı |
| `status` | string | Hayır | Sipariş yaşam döngüsü durumu (`ACCEPTED`, `PROCESSING`, `COMPLETED`, `FAILED`) |
| `createdAt` | string | Hayır | ISO-8601 UTC oluşturma zamanı |
| `traceId` | string | Hayır | Loglama ve destek takibi için korelasyon ID'si |

---

### 4.2 Sipariş Durumu Sorgulama

```text
GET /v1/orders/{orderId}
Authorization: Bearer <ACCESS_TOKEN>
```

#### Path Parametreleri

| Parametre | Tip | Zorunlu | Kural | Açıklama |
|-----------|-----|---------|-------|----------|
| `orderId` | string | **Evet** | Boş olmayan `ord_*` tanımlayıcısı | `POST /v1/orders` Response'undan dönen sipariş ID'si |

**Örnek Başarılı Response (200 OK):**

```json
{
  "orderId": "ord_01J8Z9K2M3N4P5Q6R7S8T9",
  "externalOrderId": "EXT-2026-0001",
  "status": "COMPLETED",
  "updatedAt": "2026-01-15T10:16:02Z",
  "traceId": "1a2b3c4d5e6f708192a3b4c5d6e7f809"
}
```

---

## 5. Operasyonel & Dayanıklılık Kuralları

* **Idempotency:** `POST /v1/orders` Endpoint'i Response'ları `Idempotency-Key` bazında `24` saat Cache'ler. Aynı anahtar ve aynı Payload ile gelen Retry isteklerinde ilk `201` Response'u `X-Idempotent-Replay: true` Header'ı ile döner. Aynı anahtar farklı Payload ile gönderilirse `409 Conflict` döner.
* **Timeout Ayarları:** İstemci tarafında Connect Timeout `5s`, Read Timeout `15s` olarak yapılandırılmalıdır.
* **Retry Politikası:** Yalnızca bağlantı Timeout'ları ile `429`, `502`, `503` ve `504` durumlarında Jitter içeren Exponential Backoff (ör. `1s`, `2s`, `4s`, en fazla `3` deneme) uygulayınız. `400`, `401`, `403`, `404` ve `422` hatalarını otomatik olarak tekrar denemeyiniz.
* **Asenkron Polling:** `ACCEPTED` durumu sonrası `2s` bekleyip `30s` üst sınırına kadar artan aralıklarla `GET /v1/orders/{orderId}` Endpoint'ini sorgulayınız (`COMPLETED` veya `FAILED` olana dek).
* **Rate Limiting:** Varsayılan Sandbox kotası istemci başına dakikada `60` istektir. `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` Header'larını izleyiniz ve `429` durumunda `Retry-After` değerine uyunuz.
* **Payload Limitleri:** Maksimum Request gövdesi `1 MB` ile sınırlıdır (aşılırsa `413 Payload Too Large` döner).
* **İleriye Dönük Uyumluluk:** Response'lardaki tanınmayan yeni alanları yok sayınız ve yeni enum değerlerini güvenli biçimde işleyiniz.
* **PII Maskeleme:** `customer.email`, `customer.phone` ve `Authorization` Header bilgilerini Log kayıtlarına yazmadan önce maskeleyiniz.

---

## 6. Hata Yönetimi & Hata Kataloğu

Hata Response'ları **RFC 9457** (`application/problem+json`) standardına uyar. Her hata kaydında `traceId` değerini HTTP Status Code ile birlikte loglayınız.

**Örnek Hata Response'u (400 Bad Request):**

```json
{
  "type": "https://errors.example.com/orders/validation-failed",
  "title": "Request validation failed",
  "status": 400,
  "detail": "Field 'currency' must be a valid uppercase ISO-4217 code.",
  "instance": "/v1/orders",
  "errorCode": "ORD_VALIDATION_ERROR",
  "traceId": "7c6b5a4938271605f4e3d2c1b0a9f8e7"
}
```

### 6.1 HTTP Status Code Matrisi

| HTTP Status | Anlamı | Tekrar Denenebilir mi | Tüketici Aksiyonu |
|-------------|--------|-----------------------|-------------------|
| `400 Bad Request` | Geçersiz JSON veya şema validasyon hatası | Hayır | Request Payload'ını düzeltip yeniden gönderiniz |
| `401 Unauthorized` | Eksik, geçersiz veya süresi dolmuş Bearer Token | Re-auth sonrası 1 kez | Yeni Token alıp isteği bir kez tekrarlayınız |
| `403 Forbidden` | Yetersiz Scope veya Whitelist dışı IP | Hayır | Yetki Scope'larını ve ortam IP tanımını kontrol ediniz |
| `404 Not Found` | Sipariş kaydı bulunamadı | Hayır | `orderId` değerini ve hedef ortamı doğrulayınız |
| `409 Conflict` | `Idempotency-Key` farklı bir Payload ile tekrar kullanıldı | Hayır | Yeni siparişler için yeni bir `Idempotency-Key` üretiniz |
| `413 Payload Too Large` | Request gövdesi `1 MB` sınırını aştı | Hayır | Payload boyutunu küçültünüz |
| `429 Too Many Requests` | Rate Limiting kotası aşıldı | Evet | `Retry-After` saniyesi kadar bekleyip tekrar deneyiniz |
| `500 Internal Server Error` | Sunucu taraflı beklenmeyen hata | Koşullu | Idempotent istekleri Backoff ile deneyiniz; `traceId` ile destek açınız |
| `503 Service Unavailable` | Geçici servis kesintisi | Evet | Exponential Backoff + Jitter ile tekrar deneyiniz |

### 6.2 İş Kuralı Hata Kodları

| Hata Kodu | HTTP Status | Örnek Mesaj | Oluşma Koşulu | Çözüm Aksiyonu |
|-----------|-------------|-------------|---------------|----------------|
| `ORD_VALIDATION_ERROR` | `400` | `Field 'currency' must be a valid uppercase ISO-4217 code.` | Eksik zorunlu alan veya format hatası | Bölüm 4.1 şemasına göre düzeltiniz |
| `ORD_DUPLICATE_EXTERNAL_ID` | `409` | `externalOrderId already exists.` | Yeni bir `Idempotency-Key` ile aynı `externalOrderId` gönderilmesi | Mevcut siparişi sorgulayınız veya benzersiz referans üretiniz |
| `ORD_IDEMPOTENCY_MISMATCH` | `409` | `Idempotency-Key reused with different payload.` | Aynı `Idempotency-Key`, farklı Request gövdesi | Farklı işlemler için yeni UUID kullanınız |
| `ORD_RATE_LIMIT_EXCEEDED` | `429` | `Client quota exceeded.` | İstek kotasının aşılması | `Retry-After` Header'ına uyunuz |

---

## 7. Uçtan Uca Örnek Akış (cURL)

Aşağıdaki adımları çalıştırmadan önce canlı dışı ortam değişkenlerini bir kez tanımlayınız:

```bash
export AUTH_URL="https://auth-sandbox.example.com"
export BASE_URL="https://api-sandbox.example.com/orders"
export ACCESS_TOKEN="<ACCESS_TOKEN>"
```

### Adım 1 — Access Token Alma

```bash
curl -sS -X POST "${AUTH_URL}/oauth/token" \
  -H "Content-Type: application/json" \
  -d '{
    "grantType": "client_credentials",
    "clientId": "<CLIENT_ID>",
    "clientSecret": "<CLIENT_SECRET>",
    "scope": "orders:write orders:read"
  }'
```

### Adım 2 — Sipariş Oluşturma

```bash
curl -sS -X POST "${BASE_URL}/v1/orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -H "Idempotency-Key: 11111111-2222-4333-8444-555555555555" \
  -d '{
    "externalOrderId": "EXT-2026-0001",
    "currency": "TRY",
    "amount": 149.90,
    "customer": {
      "email": "developer@example.com",
      "phone": "+15550100199"
    }
  }'
```

### Adım 3 — Sipariş Durumu Sorgulama

```bash
curl -sS -X GET "${BASE_URL}/v1/orders/ord_01J8Z9K2M3N4P5Q6R7S8T9" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}"
```

---

## 8. Entegrasyon Kontrol Listesi & Canlıya Geçiş

* [ ] Sandbox ve UAT kimlik bilgilerini (`clientId`, `clientSecret`) güvenli Vault üzerinden temin ediniz
* [ ] UAT ortamı için çıkış IP adreslerinin Whitelist'e eklendiğini doğrulayınız
* [ ] Token Cache mekanizmasını ve tek seferlik `401` yenileme akışını implement ediniz
* [ ] Mantıksal sipariş başına deterministik `Idempotency-Key` üretip Retry çağrılarında koruyunuz
* [ ] UAT ortamında `4xx` / `429` / `5xx` senaryolarını, Timeout'ları ve PII Log maskelemeyi doğrulayınız
* [ ] Canlı ortam bağlantı bilgilerini güvenli geçiş kanalından teslim almadan önce Sandbox ve UAT onaylarını tamamlayınız

---

## 9. Versiyonlama, Uyumluluk & Değişiklik Geçmişi

* **Versiyonlama Politikası:** Geriye dönük uyumsuz (Breaking) değişiklikler URL Path versiyonunu artırır (`/v1` → `/v2`). Kullanımdan kaldırılan versiyonlar için `Deprecation` ve `Sunset` Header'ları ile önceden duyuru yapılır.
* **Geriye Dönük Uyumlu Değişiklikler:** Opsiyonel yeni Request alanları, yeni Response alanları ve yeni enum değerleri geriye dönük uyumlu kabul edilir.

| Doküman Versiyonu | Tarih | API Versiyonu | Değişiklik Tipi | Özet |
|-------------------|-------|---------------|-----------------|------|
| `1.0.0` | `2026-01-15` | `v1` | `Eklendi` | Sipariş oluşturma, durum sorgulama ve RFC 9457 hata kataloğunu içeren ilk kılavuz |

---

## 10. Destek & İletişim

Kimlik bilgisi talepleri, Whitelist güncellemeleri veya hata incelemeleri için **API Destek Ekibi** (`api-support@example.com`) ile iletişime geçiniz ve aşağıdaki bilgileri paylaşınız:

* Hedef ortam (`Sandbox` veya `UAT`)
* Response Payload'daki `traceId` değeri ve UTC zaman damgası
* Maskelenmiş Request Payload'ı ve HTTP Status Code bilgisi
