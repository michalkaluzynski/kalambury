# Kalambury

Gra w kalambury po polsku: razem w domu na jednym telefonie albo przez Zoom, gdzie każdy telefon to jeden gracz: dołącza po imieniu, widzi swoją kolej, zegar i wynik. Prowadzący też jest graczem i gra na swoim ekranie. Bez kont i instalowania.

- `index.html`: gra
- `words.js`: hasła (po zmianie podbij `VER` i `?v=` w `index.html`)
- `sounds/`: nagrania zwierząt, CC0
- `sync.js`: łączenie telefonów przez publiczne serwery MQTT; stan gry jest szyfrowany kluczem z linku do gry
- `lib/`: mqtt.js 5.10.1 i qrcode-generator 1.4.4 (obie na licencji MIT)
