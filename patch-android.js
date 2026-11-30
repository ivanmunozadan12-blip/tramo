// Ajusta el proyecto Android que genera Capacitor: icono y color de la notificación
const fs = require('fs'), path = require('path');
const res = 'android/app/src/main/res';
for (const d of fs.readdirSync(res)) {
  if (d.startsWith('mipmap-anydpi')) fs.rmSync(path.join(res, d), { recursive: true, force: true });
  else if (d.startsWith('mipmap-')) for (const f of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'])
    if (fs.existsSync(path.join(res, d, f))) fs.copyFileSync('icon-192.png', path.join(res, d, f));
}
const sx = path.join(res, 'values/strings.xml');
let s = fs.readFileSync(sx, 'utf8');
if (!s.includes('capacitor_background_geolocation_notification_color'))
  s = s.replace('</resources>', '    <string name="capacitor_background_geolocation_notification_color">#FFB000</string>\n</resources>');
fs.writeFileSync(sx, s);
// Mantener la pantalla encendida mientras la app está delante
const ma = 'android/app/src/main/java/es/tramo/notas/MainActivity.java';
if (fs.existsSync(ma)) {
  let m = fs.readFileSync(ma, 'utf8');
  if (!m.includes('FLAG_KEEP_SCREEN_ON')) {
    m = m.replace('public class MainActivity extends BridgeActivity {}',
      'public class MainActivity extends BridgeActivity {\n  @Override\n  public void onCreate(android.os.Bundle b) {\n    super.onCreate(b);\n    getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);\n  }\n}');
    fs.writeFileSync(ma, m);
  }
}
// Firma fija con debug.keystore del repositorio y número de versión creciente
const bg = 'android/app/build.gradle';
let g = fs.readFileSync(bg, 'utf8');
if (!g.includes('signingConfigs')) {
  g = g.replace(/^android \{/m, `android {
    signingConfigs {
        fija {
            storeFile file('../../debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }`);
  g = g.replace(/buildTypes \{/, `buildTypes {
        debug {
            signingConfig signingConfigs.fija
        }`);
}
const run = parseInt(process.env.GITHUB_RUN_NUMBER || '1', 10);
g = g.replace(/versionCode \d+/, 'versionCode ' + run).replace(/versionName "[^"]*"/, 'versionName "3.' + run + '"');
fs.writeFileSync(bg, g);
console.log('Proyecto Android ajustado (versión ' + run + ')');
