import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.lightningblade.bloxdblueprint',
  appName: 'Bloxd Blueprint',
  webDir: '.',
  bundledWebRuntime: false,
  server: { androidScheme: 'https' }
};

export default config;
