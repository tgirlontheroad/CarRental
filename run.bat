@echo off
echo ================================
echo Yenz Car Rentals Web Server
echo ================================
echo.
echo Installing dependencies...
pip install -r requirements.txt
echo.
echo Starting Flask server...
echo.
python app.py
pause
