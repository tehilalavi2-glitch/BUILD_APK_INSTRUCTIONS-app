# LIFE WORLD — התקנת APK נייטיב אופליין ללא WebView לנגן OILSKY M303-PRO

## מה תוקן?
קודם האפליקציה השתמשה ב-Capacitor/WebView ולכן הנגן הכשר הציג **"This app requires a WebView to work"** (בנגנים כשרים רכיב WebView הוסר או הושבת).

עכשיו הקובץ שנבנה ב-GitHub (`native-android/`) הוא **משחק אנדרואיד נייטיב מלא ב-Java + OpenGL ES 2.0**:
- **אפס WebView** — לא דורש Chrome ולא דורש Android System WebView!
- **אפס הרשאת אינטרנט (`INTERNET`)** — 100% אופליין כשר.
- **ללא ספריות חיצוניות (ללא AndroidX / Play Services)** — קובץ APK קל ומהיר מאוד.
- **תואם Android 5.0 עד Android 14+ (`minSdk 21`, `targetSdk 34`)** עם חתימת **v1 + v2**.
- **שמירה מקומית מלאה** ב-`SharedPreferences` (שמירה אוטומטית + 3 תאים ידניים).

## שלבי ההורדה וההתקנה:
1. לחץ על כפתור **GitHub** בצ'אט ודחוף את העדכון ל-Repository שלך.
2. ב-GitHub, פתח את **Actions → Build Native Offline Android APK (No WebView - LIFE WORLD)**.
3. בתחתית הריצה, הורד את **`LIFE-WORLD-Android9-APK`** וחלץ את `LIFE-WORLD-Native-NoWebView.apk`.
4. אם הייתה מותקנת גרסה קודמת של LIFE WORLD בנגן — **הסר אותה קודם**.
5. העתק את ה-APK לנגן **OILSKY M303-PRO** בכבל USB והתקן דרך סייר הקבצים.
