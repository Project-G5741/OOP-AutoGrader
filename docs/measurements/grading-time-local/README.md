# Đo thời gian chấm Local (Bảng 4.6)

Đo **upload-to-result**: từ lúc gửi `POST /api/submissions/{labId}/{attempt}/upload` đến khi nhận JSON điểm (cùng cảm giác với student dashboard sau khi thả folder).

## Định nghĩa cỡ lab (luận văn)

| Cỡ | Định nghĩa luận văn | Lab trên Neon (quarter hiện tại) | Folder nộp |
| --- | --- | --- | --- |
| **Small** | 1 challenge, 2 class (luận văn) | **Lab 3** — **nộp đủ 5 challenge** để chấm end-to-end: `challenge_1` golden (CashRegister, RetailItem); `challenge_2`…`5` stub `.java` + `diagram.mmd` theo tên class rubric | `fixtures/small/2331200002_Benchmark_small_lab3_full/` hoặc zip `_full` |
| **Medium** | 5 challenge, 31 class | **Lab 7** (`63527985-e0b1-4842-b0af-7c7eb46fad1b`) — rubric **5 / 27 class** (không có bộ perfect Lab 4 trong repo; Lab 4 cũng 5 / 27) | `fixtures/medium/2331200003_Benchmark_medium_lab7/` hoặc zip |
| **Large** | 8 challenge, 50 class | **Lab 6** (`0714590d-bc83-49e7-96f4-6aa81393ae90`) — **8 / 50 class** khớp large | `fixtures/large/2431220001_Benchmark_large_lab6/` hoặc zip |

**Render:** bỏ qua trong bộ đo này; đo riêng khi service đã warm (không tính cold start Free tier).

## Chuẩn bị Local

1. `npm start` (frontend `:5173`, backend `:8002`).
2. Worker JAR: lần đầu sau đổi code worker, `cd backend && mvn package -DskipTests` (hoặc để `npm run backend` build giúp).
3. `backend/.env` trỏ Neon pooler (như dev bình thường).
4. `app.grading.timing-log=true` trên local (mặc định trong `application.properties`) — xem `[timing] Upload` / `total` trên terminal backend để đối chiếu.

## Tạo lại gói Small đủ 5 challenge

```powershell
.\scripts\build-full-lab3-benchmark-fixture.ps1
```

## Đo tự động (5 lần / cỡ → bảng đầy đủ)

```powershell
cd D:\EIU\OOP-AutoGrader
.\scripts\measure-grading-time-local.ps1
```

- Mỗi cỡ: **2 warmup** (không ghi) + **5 lần** đo, ghi `raw/{small|medium|large}-local-YYYY-MM-DD.csv`.
- Bảng `TABLE-4.6-local-*.md` đủ cột **Mean, Median, P95, Min, Max** — tính từ **5 lần đo** (sau 2 warmup).
- JWT student trong `manifest.json` (có **persist** như sinh viên).

### Vì sao lần đo cũ Small có **Max** cao nhất?

Bộ cũ chỉ nộp `challenge_1` (lab vẫn load rubric 5 challenge) và dùng **1 warmup + 10 run**. **Run 1** (~1180 ms) thường là lần đầu sau warmup vẫn còn lạnh (worker OT, rubric TTL, JIT javac) trong khi Medium/Large chạy **sau** nên đã ấm — Max của Small = outlier run 1, không phải Small “nặng hơn” Large. Với **2 warmup**, gói **đủ 5 challenge**, và báo **median của 5 run**, thứ tự cỡ lab phản ánh workload hợp lý hơn.

## Đo trên Web (thủ công)

1. Đăng nhập student (quarter hiện tại, lab **đang mở**).
2. Giải nén đúng zip trong `fixtures/` (giữ cấu trúc `IRN_Ten/challenge_N/...`).
3. Đổi tên thư mục gốc thành `{IRN}_{HọTên}` của bạn nếu cần (hậu tố `_lab_3` là tùy chọn).
4. Mở DevTools → **Network** → filter `upload` → **2 lần nộp bỏ qua** (warmup) rồi **5 lần** ghi Duration.
5. Tính **Mean, Median, P95, Min, Max** từ 5 giá trị Duration (ms) — cùng format Bảng 4.6.

| Zip | Lab trên dashboard |
| --- | --- |
| `fixtures/small-2331200002_Benchmark_small_lab3_full.zip` | Lab 3 |
| `fixtures/medium-2331200003_Benchmark_medium_lab7.zip` | Lab 7 |
| `fixtures/large-2431220001_Benchmark_large_lab6.zip` | Lab 6 |

## Đoạn mô tả (copy luận văn, chỉnh Render sau)

> … For each combination of lab size and environment, **five** submissions were graded (after warm-up attempts) and upload-to-result times were recorded; **Mean, Median, P95, Min, and Max** are computed from those five samples. …

Ghi chú dataset: Small trên web = **Lab 3 full 5 challenge** (luận văn gọi 1/2 class cho challenge_1); Medium **Lab 7** (27 class); Large **Lab 6** (50 class).

## File

| File | Mục đích |
| --- | --- |
| `manifest.json` | Lab UUID, student benchmark, đường fixture |
| `raw/*.csv` | 10 mẫu ms / cỡ |
| `TABLE-4.6-local-*.md` | Bảng 4.6 chỉ cột Local |
| `fixtures/*.zip` | Nộp trên web |