# LIFE WORLD — התקנת APK אופליין לנגן OILSKY M303-PRO (אנדרואיד 9)

המשחק בנוי כך שהוא **עובד 100% אופליין** ללא צורך באינטרנט, WiFi, התחברות, שרת חיצוני או פרסומות.
קובץ ההרכבה האוטומטי ל-GitHub (`/.github/workflows/build-android-apk.yml`) מסיר במפורש את הרשאת ה-`INTERNET` מתוך `AndroidManifest.xml` ומגדיר תאימות ל-**Android 9 (API 28)** ומסך אופקי (Landscape).

## שלבי ההורדה וההתקנה:
1. לחץ על כפתור **GitHub** בצ'אט וחבר את הפרויקט ל-Repository שלך ב-GitHub.
2. מיד לאחר הדחיפה (Push), היכנס ב-GitHub ללשונית **Actions**.
3. פתח את הריצה האחרונה של **Build Offline Android 9 APK (LIFE WORLD)**.
4. בתחתית הדף, תחת **Artifacts**, הורד את הקובץ **`LIFE-WORLD-Android9-APK`** וחלץ ממנו את `app-debug.apk`.
5. העתק את קובץ ה-APK לנגן **OILSKY M303-PRO** באמצעות כבל USB.
6. בנגן, פתח את סייר הקבצים, לחץ על `app-debug.apk` והתקן (אפשר התקנה ממקורות לא ידועים במידת הצורך).

## טיפ לביצועים חלקים ב-OILSKY M303-PRO:
- בתוך המשחק, לחץ על **Settings → Graphics → Battery Saver (Low)** להפחתת עומס גרפי וחיסכון בסוללה.
- כל השמירות (שמירה אוטומטית + 3 תאי שמירה ידניים) נשמרות מקומית בתוך הנגן.
