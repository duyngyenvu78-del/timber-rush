# Đưa game lên CH Play / App Store

Repo **không** cài sẵn gói Capacitor. Làm theo thứ tự dưới đây trên máy Ubuntu (iOS cần macOS).

## 0. Trước khi làm
- Đổi `appId` trong `capacitor.config.ts` thành package công ty cấp (`com.congty.tengame`). Sau lần tải lên Play đầu tiên thì không đổi được nữa.
- Node ≥ 22. Capacitor **8** chạy với Node 22; bản 9 đòi Node 24, nên ghim `@^8` như dưới.
- JDK 21 và Android Studio (kèm Android SDK):

```bash
sudo apt update && sudo apt install -y openjdk-21-jdk
sudo snap install android-studio --classic   # mở một lần để tải SDK
echo 'export ANDROID_HOME=$HOME/Android/Sdk' >> ~/.bashrc && source ~/.bashrc
```

## 1. Cài Capacitor (Android)
```bash
cd ~/timber-rush
npm install @capacitor/core@^8 @capacitor/android@^8 @capacitor/app@^8 @capacitor/screen-orientation@^8 @capacitor/status-bar@^8 @capacitor/splash-screen@^8
npm install -D @capacitor/cli@^8
npm run build
npx cap add android
npx cap sync android
```
`src/platform/native.ts` tự dùng các plugin này qua `window.Capacitor` (khóa dọc, ẩn status bar, ẩn splash, nút Back). Không phải sửa code.

## 2. Khóa màn dọc
Trong `android/app/src/main/AndroidManifest.xml`, thêm vào thẻ `<activity>` của `MainActivity`:

```xml
android:screenOrientation="portrait"
```

Thêm AdMob App ID (lấy trong AdMob console) bên trong `<application>`:

```xml
<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID"
           android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
```

## 3. Gắn SDK quảng cáo và thanh toán
Game chỉ đi qua `src/monetization/hooks.ts`. Viết 2 adapter rồi gọi một lần lúc khởi động (trong `src/main.tsx`):

```ts
plugStore({ ads: adMobProvider, billing: playBillingProvider })
```

- `AdProvider.showRewarded(placement)` → `true` **chỉ khi** SDK báo người chơi đã nhận thưởng.
- `BillingProvider.purchase(sku)` → `true` **chỉ khi** store xác nhận; phải `acknowledge` (gói vĩnh viễn) hoặc `consume` (`amber_*`, `zone_*`, `monthly_vip`, `golden_key_pack`), nếu không Google tự hoàn tiền sau 3 ngày. Nên kiểm chứng hóa đơn ở máy chủ.
- `BillingProvider.restore()` → danh sách SKU vĩnh viễn tài khoản đang sở hữu.
- Khi có SDK thật, lấy giá bản địa hóa từ store thay cho giá gợi ý trong `priceLabel`.

**Khi chưa gắn SDK**, bản native ẩn toàn bộ nút quảng cáo và gói mua bằng tiền (không phát đồ miễn phí). Muốn thử luồng mô phỏng trên máy thật: `VITE_STORE_SANDBOX=1 npm run build && npx cap sync android`. **Không bao giờ tải bản sandbox lên store.**

### SKU (tạo trong Play Console → Monetize → Products)
| SKU | Loại | Giá gợi ý | Nội dung |
|---|---|---|---|
| `first_purchase` | một lần (non-consumable) | 25.000đ / $0.99 | Pháo Lửa Nung + 300 Hổ Phách + 1 Rương Hoàng Gia |
| `no_ads_vip` | một lần | 119.000đ / $4.99 | Thưởng QC tức thì, ×2 tốc, +40 Hổ Phách/ngày, rương nhanh hơn 15%, làm mới Chợ rẻ hơn 20%, khung vàng TopBar |
| `timber_pass` | một lần (một mùa duy nhất) | 199.000đ / $9.99 | 20 mốc Hoàng Gia (mốc 5, 15: Chìa Khóa Vàng; 10: vệt Bụi Sao; 20: Pháo Vàng), +15% điểm Vé, +1 làm mới Chợ |
| `monthly_vip` | tiêu hao (mua lại bằng tay, **không** phải subscription) | 79.000đ / $3.49 | 30 ngày: +300 Hổ Phách + 2 Chìa ngay; +60 Hổ Phách + 250 Bánh Răng/ngày; treo máy 24h (+20%); tự mở rương kế; ×3 tốc; mượn Sóc Hoàng Đế |
| `golden_key_pack` | tiêu hao | 39.000đ / $1.49 | 3 Chìa Khóa Vàng (hoặc đổi 180 Hổ Phách trong game) |
| `starter_bundle_2` | một lần (chỉ hiện sau `first_purchase`) | 49.000đ / $1.99 | 450 Hổ Phách + 2 Chìa + 1 Rương Hoàng Gia |
| `skin_bundle_brass` | một lần | 69.000đ / $2.99 | Pháo Đồng Cổ + Nón Đồng Cổ + Khổng Lồ Giáp Đồng |
| `skin_bundle_wind` | một lần | 89.000đ / $3.99 | Pháo Thủy Tinh + Cánh Hoa Gió + Sóc Pháp Sư Lá Thu |
| `skin_bundle_royal` | một lần | 149.000đ / $6.49 | Bụi Sao + Sóc Hoàng Đế + Khổng Lồ Hoàng Kim + 2 Chìa |
| `skin_bundle_pilot` | một lần | 99.000đ / $4.49 | Sóc Phi Công Kính Đồng + Pháo Cánh Quạt Gỗ Thông + Vệt Mây Trắng Gió + Lính Mũ Phi Công |
| `skin_bundle_pirate` | một lần | 119.000đ / $4.99 | Sóc Thuyền Trưởng Hải Tặc + Đại Bác Boong Tàu + Lính Khăn Hải Tặc + Khổng Lồ Càng Tàu Đồng Đen |
| `skin_bundle_baker` | một lần | 89.000đ / $3.99 | Sóc Đầu Bếp Hạt Dẻ + Pháo Nồi Mật Ong Vàng + Vệt Giọt Mật Hổ Phách |
| `amber_80` | tiêu hao (consumable) | 25.000đ / $0.99 | 80 Hổ Phách (lần đầu ×2, tính riêng từng mức) |
| `amber_200` | tiêu hao | 49.000đ / $1.99 | 200 Hổ Phách (lần đầu ×2) |
| `amber_550` | tiêu hao | 119.000đ / $4.99 | 550 Hổ Phách (lần đầu ×2) |
| `amber_1300` | tiêu hao | 249.000đ / $11.99 | 1.300 Hổ Phách (lần đầu ×2) |
| `zone_1` | tiêu hao (game chỉ bán một lần) | 49.000đ / $1.99 | Gói Vượt Khu 1: 1 Rương Hoàng Gia + 200 Hổ Phách + 500 Bánh Răng |
| `zone_2` | tiêu hao | 69.000đ / $2.99 | 1 Rương Hoàng Gia + 300 Hổ Phách + 1.000 Bánh Răng |
| `zone_3` | tiêu hao | 99.000đ / $3.99 | 1 Rương Hoàng Gia + 450 Hổ Phách + 1.800 Bánh Răng |
| `zone_4` | tiêu hao | 129.000đ / $4.99 | 1 Rương Hoàng Gia + 600 Hổ Phách + 2.500 Bánh Răng |
| `zone_5` | tiêu hao | 199.000đ / $7.99 | 1 Rương Hoàng Gia + 900 Hổ Phách + 4.000 Bánh Răng |

Giá gói skin cố định theo SKU. Người đã có một phần của gói được hoàn Hổ Phách đúng bằng giá món đó; đã có đủ thì nút mua ẩn đi.

- `monthly_vip`, `golden_key_pack` phải `consume` sau khi giao hàng. Hạn thẻ tháng lưu ở máy (`monthlyVipExpiresAt`), `restore()` không trả lại; nếu cần giữ khi cài lại thì phải lưu ở máy chủ.
- `starter_bundle_2` và `skin_bundle_*` khôi phục được qua `restore()`.
- Bản web: phiếu xác nhận mua ghi rõ *"Bản thử nghiệm nội bộ — chưa trừ tiền thật"*.

Gói Vượt Khu hiện 24 giờ kể từ lúc thắng boss khu. Rương mua bằng Hổ Phách là vật phẩm ngẫu nhiên mua được bằng tiền: Google Play và App Store bắt buộc công bố tỷ lệ (đã có ở `Cửa Hàng → Tỷ lệ rương` và trên từng phiếu xác nhận), và một số nước (Bỉ, Hà Lan) hạn chế loại này.

### Ad Placement (AdMob → Rewarded)
Trong `PLACEMENTS` đang là **ID thử nghiệm công khai của Google** (Android `ca-app-pub-3940256099942544/5224354917`, iOS `ca-app-pub-3940256099942544/1712485313`). Tạo ad unit riêng và thay hết trước khi phát hành.

| Placement | Ở đâu | Thưởng | Giới hạn |
|---|---|---|---|
| `loot_x3_gears` | màn Thắng | Bánh Răng ×3 | 1 lần/trận |
| `chest_speedup_2h` | rương đang đếm | trừ 2 giờ | theo rương |
| `trial_skin` | Skin → sân khấu xem trước | mặc thử skin 1 trận | mỗi lần xem 1 trận; chủ No Ads / Thẻ Tháng có 1 lượt miễn phí/ngày |
| `trial_champion` | Đấu Trường | Chuồn Chuồn / Rùa cấp ≥10, 1 trận | mỗi lần xem 1 trận |
| `revive_knockback` | thua sát nút (địch còn ≤40%) | đẩy lùi toàn bộ địch | 1 lần/trận |
| `afk_quick_2h` | Xưởng Gỗ | 2 giờ Bánh Răng treo máy | 2 lần/ngày |
| `shop_free_chest` | Cửa Hàng → Rương | 1 Rương Gỗ | 1 lần/ngày |
| `market_reroll` | Cửa Hàng → Chợ | làm mới Chợ Ngày lần 2 | 1 lần/ngày |

## 4. Ký và xuất `app-release.aab`
Tạo keystore **ngoài thư mục repo**, sao lưu cẩn thận (mất là không cập nhật được app nếu không dùng Play App Signing):

```bash
mkdir -p ~/keys && keytool -genkeypair -v -keystore ~/keys/timber-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Tạo `android/key.properties` (đã nằm trong `.gitignore`):

```properties
storeFile=/home/<user>/keys/timber-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

Trong `android/app/build.gradle`:

```gradle
def keys = new Properties()
keys.load(new FileInputStream(rootProject.file("key.properties")))
android {
    signingConfigs { release {
        storeFile file(keys['storeFile']); storePassword keys['storePassword']
        keyAlias keys['keyAlias']; keyPassword keys['keyPassword']
    } }
    buildTypes { release { signingConfig signingConfigs.release } }
}
```

```bash
npm run qa:release && npx cap sync android
cd android && ./gradlew bundleRelease
# → android/app/build/outputs/bundle/release/app-release.aab
```
Mỗi lần tải bản mới, tăng `versionCode` trong `android/app/build.gradle`.

## 5. iOS (cần macOS + Xcode)
```bash
npm install @capacitor/ios@^8
npm run build && npx cap add ios && npx cap sync ios && npx cap open ios
```
Trong Xcode: Signing & Capabilities → chọn Team, thêm **In-App Purchase**; General → Device Orientation chỉ để **Portrait**; thêm `GADApplicationIdentifier` và `NSUserTrackingUsageDescription` (nếu dùng quảng cáo cá nhân hóa) vào `Info.plist`; Product → Archive → Distribute.

## 6. Khai báo trên store
- URL quyền riêng tư: `https://<tên-miền>/privacy.html`.
- Data safety / App Privacy: khai theo SDK thật đã gắn (AdMob: mã quảng cáo, thông tin thiết bị; Billing: lịch sử mua).
- Đánh dấu “Có quảng cáo” và “Mua trong ứng dụng”. Cập nhật `privacy.html` trước khi phát hành.

## 7. Bản web (Vercel) và ngôn ngữ theo vị trí
`api/geo.ts` là Edge Function trả `{"country":"VN","lang":"vi"}` từ header `x-vercel-ip-country` (dự phòng `cf-ipcountry`), `Cache-Control: no-store`. Ở máy local, Vite trả giả lập HTTP 200 (mặc định `VN`; `?country=JP` hoặc `GEO_COUNTRY=US npm run preview` để thử vùng khác).

Bản `.aab`/iOS không có máy chủ riêng: build với `VITE_GEO_API_URL=https://<domain-vercel>/api/geo npm run build`. Không đặt biến này thì app đoán theo múi giờ rồi đến ngôn ngữ của máy. `<domain-vercel>` phải là domain công khai (Production): link deploy đang bật Vercel Authentication sẽ chặn app.
