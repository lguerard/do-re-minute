import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.doreminute.app',
  appName: 'Do Ré Minute',
  webDir: 'dist',
  plugins: {
    // Android 15+ : appli bord à bord. Les marges des barres système sont injectées en CSS
    // (--safe-area-inset-*, utilisées par --sat/--sab dans style.css) ; icônes sombres sur fond clair.
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'LIGHT',
    },
    // rappels quotidiens : petite icône blanche (res/drawable/ic_stat_note.xml), teinte verte
    LocalNotifications: {
      smallIcon: 'ic_stat_note',
      iconColor: '#58CC02',
    },
  },
};

export default config;
