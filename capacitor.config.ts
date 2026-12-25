import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.kalnahi',
  appName: 'Kal Nahi',
  webDir: 'out-app',
  backgroundColor: '#ffffff',
  plugins: {
    SystemBars: { style: 'LIGHT', insetsHandling: 'css' },
    LocalNotifications: { smallIcon: 'ic_letter', iconColor: '#6a45f2' },
  },
};
export default config;
