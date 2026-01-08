@echo off
echo Updating seed script inside container...
docker cp "%~dp0..\ecommerce-platform-feature-product-service\backend\seedProducts.js" product-backend:/app/seedProducts.js
echo Seeding products database...
docker exec product-backend node seedProducts.js
echo.
echo If you see "All products inserted successfully", checks are good.
pause
