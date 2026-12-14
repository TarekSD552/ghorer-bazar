@echo off
start "Ghorer Bazar Backend" /D "e:\Ghorer Bazar\backend" cmd /k C:\Users\DFIT\.config\herd-lite\bin\php.exe artisan serve --host=127.0.0.1 --port=8000
start "Ghorer Bazar Frontend" /D "e:\Ghorer Bazar\frontend" cmd /k npm.cmd run dev
