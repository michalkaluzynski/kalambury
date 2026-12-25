# Kalambury

Gra w kalambury po polsku: razem w domu na jednym telefonie albo przez Zoom, ze wspólnym wynikiem i zegarem na każdym telefonie. Bez kont i instalowania.

- `index.html`: gra
- `words.js`: hasła
- `sync.js`: łączenie telefonów przez publiczne serwery MQTT; stan gry jest szyfrowany kluczem z linku do gry
- `lib/`: mqtt.js 5.10.1 i qrcode-generator 1.4.4 (obie na licencji MIT)
