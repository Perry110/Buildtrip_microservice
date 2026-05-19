# BuildTrip — Backend2 API Reference

Tài liệu mô tả **toàn bộ HTTP API** của service **`backend2`** (NestJS + TypeORM + PostgreSQL/PostGIS, Redis, Bull). Đường dẫn dưới đây đều có tiền tố global **`/api`** (khai báo trong `src/main.ts`).

**Base URL mặc định (dev):** `http://localhost:{PORT}/api` — `PORT` lấy từ biến môi trường, mặc định **5002**.

---

## 1. Kiến trúc tổng quan (backend2)

| Thành phần | Vai trò |
|------------|---------|
| **Modules** | `Auth`, `Users`, `Place` (catalog + review + management), `Trip`, `Notification`, `Tracking` |
| **Global** | `ValidationPipe` (transform, whitelist), `AppErrorExceptionFilter`, `LoggingInterceptor`, `TimeoutInterceptor` (15s), `ThrottlerGuard` (mặc định 100 req/phút — có thể bị `@Throttle` ghi đè trên từng route) |
| **Auth** | JWT Bearer (`Authorization: Bearer <access_token>`). Route đánh dấu `@Public()` không cần JWT. Một số route cần role `admin` (`@Roles('admin')`). |
| **Place / Trip** | Module phức tạp áp dụng **DDD + CQRS** (command handlers / query handlers, aggregate, ports, TypeORM repositories). |
| **Response** | Nhiều endpoint trả object trực tiếp; module **Auth** và **Users** thường bọc **`ResponseCommon`** (`success`, `message`, `data`, …). |

---

## 2. Auth (`/api/auth`)

Controller: `AuthController` — toàn controller gắn `JwtAuthGuard`; các route có `@Public()` bỏ qua JWT.

| Method | Path | Auth | Mô tả |
|--------|------|------|--------|
| POST | `/auth/register` | Public | Đăng ký (throttle 5/phút). Gửi email xác minh. |
| POST | `/auth/login` | Public | Đăng nhập (throttle 10/phút). Yêu cầu email đã verify. Trả `accessToken`, `refreshToken`, `user`. |
| POST | `/auth/logout` | JWT | Thu hồi token (blacklist Redis): header Bearer + body `refreshToken`. |
| POST | `/auth/refresh` | Public | Làm mới cặp token; rotate refresh (token cũ blacklist). |
| POST | `/auth/forgot-password` | Public | Gửi email reset (throttle 5/phút). |
| GET | `/auth/forgot-password?token=` | Public | Redirect frontend kèm token reset. |
| POST | `/auth/verify-email` | Public | Xác minh email (body token). |
| GET | `/auth/verify-email?token=` | Public | Xác minh email qua link. |
| POST | `/auth/resend-verification` | Public | Gửi lại email xác minh. |
| POST | `/auth/reset-password` | Public | Đặt mật khẩu mới bằng token. |
| GET | `/auth/me` | JWT | Payload user từ JWT. |

---

## 3. Users & Account (`/api/account/*`, `/api/users/*`)

Controller: `UsersController` — mặc định `JwtAuthGuard` + `RolesGuard`. Route `@Public()` không cần JWT.

### 3.1 Tài khoản (self-service)

Cần **JWT** (không yêu cầu admin).

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/account/profile` | Hồ sơ đầy đủ (id, username, email, role, phone, city, country, bio, avatar, isActive, tagPreferences, …). |
| PUT | `/account/update` | Cập nhật phone, city, country, bio, avatarUrl, tagPreferences. |
| POST | `/account/password` | Đổi mật khẩu (`oldPassword`, `newPassword`). |

### 3.2 Public profile

| Method | Path | Auth |
|--------|------|------|
| GET | `/users/public/:id` | Public — card theo UUID. |
| GET | `/users/public/by-username/:username` | Public — card theo username. |

### 3.3 Quản trị user (admin)

Cần **JWT + role `admin`**.

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/users` | Danh sách phân trang: `page`, `pageSize` (max 100), `keyword`, `role`, `isActive`. |
| GET | `/users/by-username/:username` | Chi tiết user (admin). |
| GET | `/users/:id` | Chi tiết user theo id. |
| POST | `/users` | Tạo user (201). |
| PATCH | `/users/:id` | Cập nhật user. |
| POST | `/users/:id/password` | Admin đặt mật khẩu mới. |
| DELETE | `/users/:id` | Xóa user; không cho admin tự xóa chính mình. |

---

## 4. Place — Catalog (`/api/places`)

Controller: `CatalogController` — **không** yêu cầu JWT. Chỉ địa điểm **đã duyệt (approved)** phục vụ người dùng cuối.

| Method | Path | Query / ghi chú |
|--------|------|------------------|
| GET | `/places` | Tìm kiếm: `q`, `categoryId`, `destinationId`, `minRating`, `sort` (`newest` \| `rating_desc` \| `name_asc`), `page`, `limit`. |
| GET | `/places/nearby` | `lat`, `lng`, bán kính, `limit` — có **rate limit guard** riêng. |
| GET | `/places/categories` | Danh mục category. |
| GET | `/places/destinations` | Danh sách destination (vùng). |
| GET | `/places/:id` | Chi tiết place (UUID). **Đặt sau** các route tĩnh (`categories`, `destinations`, `nearby`). |

---

## 5. Place — Reviews

Controller: `PlaceReviewController` — đường dẫn rải theo resource.

### 5.1 Review theo địa điểm

| Method | Path | Auth |
|--------|------|------|
| GET | `/places/:placeId/reviews` | Public — `page`, `limit`. |
| POST | `/places/:placeId/reviews` | JWT — upsert review của user hiện tại (idempotent). |

### 5.2 Review theo id

| Method | Path | Auth |
|--------|------|------|
| PATCH | `/reviews/:reviewId` | JWT — sửa review của chính mình. |
| DELETE | `/reviews/:reviewId` | JWT — soft-delete review của mình (204). |

### 5.3 Admin moderation review

Cần **JWT + role `admin`** (kiểm tra trong controller).

| Method | Path | Query / body |
|--------|------|----------------|
| GET | `/admin/reviews` | `page`, `limit`, `q`, `rating`, `status` (`active` \| `deleted` \| `all`). |
| DELETE | `/admin/reviews/:reviewId` | Soft-delete (204). |
| PATCH | `/admin/reviews/:reviewId/restore` | Khôi phục (204). |

---

## 6. Place — Management (Partner & Admin)

### 6.1 Partner (`/api/partner/places`)

`PartnerPlaceController` — **JWT**; **không** cho phép `role === 'admin'` (`place_requester_only`).

| Method | Path | Mô tả |
|--------|------|--------|
| POST | `/partner/places` | Tạo place (draft / workflow domain). |
| GET | `/partner/places` | Danh sách place của tôi. |
| GET | `/partner/places/:id` | Chi tiết place của tôi. |
| PATCH | `/partner/places/:id` | Cập nhật. |
| POST | `/partner/places/:id/submit` | Gửi duyệt. |
| DELETE | `/partner/places/:id` | Xóa (theo use case / domain). |
| PATCH | `/partner/places/:id/restore` | Khôi phục. |

### 6.2 Admin (`/api/admin/places`)

`AdminPlaceController` — **JWT + admin**.

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/admin/places` | Danh sách theo `?status=`. |
| GET | `/admin/places/requests/pending` | Hàng chờ duyệt. |
| GET | `/admin/places/:id` | Chi tiết (đặt sau route `requests/pending`). |
| PATCH | `/admin/places/:id/approve` | Duyệt place. |
| PATCH | `/admin/places/:id/reject` | Từ chối (kèm `reason`). |
| PATCH | `/admin/places/:id` | Cập nhật toàn quyền. |
| DELETE | `/admin/places/:id` | Xóa (body lý do theo DTO). |
| PATCH | `/admin/places/:id/restore` | Khôi phục. |

---

## 7. Trip (`/api/trips`)

`TripController` — toàn bộ **JWT**.

| Method | Path | Mô tả |
|--------|------|--------|
| POST | `/trips` | Tạo trip draft: `title`, `destinationId`, `startDate`, `endDate`, `days` (+ items). Trả chi tiết trip. |
| GET | `/trips` | Danh sách của user: `page`, `limit` (xem `PaginationDto`). Trip **cancelled** thường không hiện trong list. |
| GET | `/trips/:tripId` | Chi tiết: days, items, `destinationId`, `status`, `version`, `routeOverview` (nếu có). |
| DELETE | `/trips/:tripId` | Hủy trip (soft cancel, ẩn khỏi My Trips). |
| GET | `/trips/:tripId/itinerary-view` | Trip + mảng `events` phẳng cho calendar/grid. |
| POST | `/trips/:tripId/route-overview/rebuild` | Tính lại snapshot tuyến/waypoint cho bản đồ. |
| POST | `/trips/:tripId/days` | Thêm ngày (`dayIndex`, `date`). |
| PATCH | `/trips/:tripId/days/:dayId` | Sửa metadata ngày. |
| DELETE | `/trips/:tripId/days/:dayId` | Xóa ngày (thường yêu cầu ngày trống — domain). |
| POST | `/trips/:tripId/days/:dayId/items` | Thêm item: `placeId`, `type`, `startTime`, `endTime`, optional `note`, `sortOrder`. |
| PATCH | `/trips/:tripId/days/:dayId/items/:itemId` | Sửa metadata item. |
| PATCH | `/trips/:tripId/days/:dayId/items/:itemId/time` | Đổi khung giờ (tránh overlap — lỗi `trip_item_time_overlap`). |
| DELETE | `/trips/:tripId/days/:dayId/items/:itemId` | Xóa item. |

---

## 8. Notifications (`/api/notifications`)

`NotificationsController` — **JWT**.

| Method | Path | Mô tả |
|--------|------|--------|
| GET | `/notifications` | In-app: `page`, `limit`, optional `isRead`. |
| PATCH | `/notifications/:id/read` | Đánh dấu đã đọc. |
| GET | `/notifications/preferences` | Preference theo loại (`place_approved`, `place_rejected`, …). |
| PUT | `/notifications/preferences/:type` | Bật/tắt email / in-app. |

*Gửi email / tạo notification từ Auth hoặc Place được điều phối bởi `NotificationService` + queue Bull — không expose thành REST riêng.*

---

## 9. Tracking (`/api/tracking`)

`TrackingController` — **không** gắn JWT (public). Dùng ghi nhận impression / action (ML hoặc analytics).

| Method | Path | Body |
|--------|------|------|
| POST | `/tracking` | `TrackingPostDto`: `jobType` (`LOG_IMPRESSIONS` \| `LOG_ACTION`), `trace_id`, `user_id`; tùy job: mảng `places` hoặc `place_id` + `action_type`. Trả `{ accepted: true }`. |

---

## 10. Lỗi & mã nghiệp vụ (tham khảo)

- **Trip domain:** có thể trả lỗi chuẩn hóa qua filter (ví dụ overlap thời gian item, item ngoài khoảng ngày trip, chuyển trạng thái không hợp lệ).
- **Place:** workflow duyệt/từ chối; catalog chỉ đọc bản ghi approved.
- **Auth:** login khóa sau nhiều lần sai (Redis); refresh token đã revoke trả 401.

Chi tiết mã lỗi xem implementation trong `src/core/filters`, domain `errors` của từng module.

---

## 11. Bảng tóm tắt theo module NestJS

| Module | Controller(s) | Prefix chính |
|--------|----------------|--------------|
| Auth | `AuthController` | `/auth` |
| Users | `UsersController` | `/account/*`, `/users/*` |
| Place | `CatalogController` | `/places` |
| Place | `PlaceReviewController` | `/places/:placeId/reviews`, `/reviews/*`, `/admin/reviews` |
| Place | `PartnerPlaceController`, `AdminPlaceController` | `/partner/places`, `/admin/places` |
| Trip | `TripController` | `/trips` |
| Notification | `NotificationsController` | `/notifications` |
| Tracking | `TrackingController` | `/tracking` |

---

*Tài liệu được sinh từ mã nguồn `backend2/src`. Khi thêm route mới, nên cập nhật file này hoặc đồng bộ Swagger (`@nestjs/swagger`) nếu được bật trong dự án.*
