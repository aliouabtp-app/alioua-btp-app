import os, re
# 1) permissions: microphone + camera, and Android automatic backup
mf = 'android/app/src/main/AndroidManifest.xml'
s = open(mf, encoding='utf-8').read()
for perm in ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS', 'android.permission.CAMERA']:
    if perm not in s:
        s = s.replace('</manifest>', '    <uses-permission android:name="%s" />\n</manifest>' % perm)
s = s.replace('android:allowBackup="false"', 'android:allowBackup="true"')
open(mf, 'w', encoding='utf-8').write(s)
# 2) signing (from GitHub secrets) + versionCode that grows with every build (so updates install over the old app, keeping data)
g = 'android/app/build.gradle'
t = open(g, encoding='utf-8').read()
if 'signingConfigs' not in t:
    block = ('signingConfigs {\n        release {\n            storeFile file(System.getenv("KS_FILE"))\n'
             '            storePassword System.getenv("KS_PASS")\n            keyAlias System.getenv("KS_ALIAS")\n'
             '            keyPassword System.getenv("KS_PASS")\n        }\n    }\n    buildTypes {')
    t = t.replace('buildTypes {', block, 1)
    t = re.sub(r'(buildTypes \{\s*release \{)', r'\1\n            signingConfig signingConfigs.release', t, count=1)
run = os.environ.get('GITHUB_RUN_NUMBER', '1')
t = re.sub(r'versionCode \d+', 'versionCode ' + run, t, count=1)
t = re.sub(r'versionName "[^"]*"', 'versionName "1.' + run + '"', t, count=1)
open(g, 'w', encoding='utf-8').write(t)
print('android patched: permissions + signing + versionCode', run)
