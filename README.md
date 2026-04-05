# Noi That Store - MVC + API + React + MySQL

## 1) Kien truc du an
- `backend/NoiThatStore.Api`: ASP.NET Core Web API theo luong MVC mo rong (Controller -> Service -> Repository -> MySQL).
- `frontend`: React + Vite (Storefront + Admin co ban), lay du lieu tu backend API.

## 2) Lo trinh thuc hien
1. Chuan hoa schema DB va mapping bang/cot cho `products`, `categories`, `orders`, `order_items`, `users`.
2. Hoan thien backend API:
   - Auth (JWT, role Admin/Staff/Customer).
   - CRUD Product/Category.
   - Don hang, chi tiet don, cap nhat trang thai.
   - Thong ke doanh thu, ton kho.
3. Hoan thien frontend:
   - Trang ban hang (danh muc, tim kiem, gio hang, checkout).
   - Trang quan tri (CRUD, dashboard, don hang, ton kho).
4. Test va trien khai:
   - Unit test service/repository.
   - API integration test.
   - Deploy backend/frontend, cau hinh bien moi truong.

## 3) Nhung gi da lam trong buoc khoi tao
- Tao solution `NoiThatStore.sln`.
- Tao backend API voi cac module:
  - `Controllers`: `ProductsController`, `CategoriesController`, `HealthController`.
  - `Services`: `IProductService`, `ProductService`, `ICategoryService`, `CategoryService`.
  - `Repositories`: truy van MySQL qua Dapper.
  - `Data`: `MySqlConnectionFactory`.
- Tao frontend React Vite thu cong voi:
  - Routing: `/` (Cua hang), `/admin` (Quan ly co ban).
  - API service layer (`apiClient`, `productsApi`).

## 4) Cau hinh can cap nhat ngay
### Backend
- Sua chuoi ket noi trong `backend/NoiThatStore.Api/appsettings.json`:
  - `ConnectionStrings:DefaultConnection`.
- Neu DB cua ban khong dung ten bang/cot mac dinh:
  - Sua SQL trong:
    - `backend/NoiThatStore.Api/Repositories/ProductRepository.cs`
    - `backend/NoiThatStore.Api/Repositories/CategoryRepository.cs`

### Frontend
- Tao file `frontend/.env`:
```env
VITE_API_BASE_URL=https://localhost:7065/api
```

## 5) Cach chay
### Backend
```bash
cd backend/NoiThatStore.Api
dotnet restore
dotnet run
```

### Frontend
Node.js chua duoc cai tren may hien tai, can cai Node 20 LTS truoc.

Sau khi cai Node:
```bash
cd frontend
npm install
npm run dev
```

## 6) API hien co
- `GET /api/health`
- `GET /api/products`
- `GET /api/products/{id}`
- `GET /api/categories`

Swagger (development):
- `https://localhost:7065/swagger`
