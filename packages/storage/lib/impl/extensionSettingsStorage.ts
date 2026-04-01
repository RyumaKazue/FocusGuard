import { createStorage, StorageEnum } from '../base/index.js';

export type ExtensionSettings = {
  enabled: boolean;
  showWarningDialog: boolean;
};

export const extensionSettingsStorage = createStorage<ExtensionSettings>(
  'focus-guard-extension-settings',
  {
    enabled: true,
    showWarningDialog: true,
  },
  {
    storageEnum: StorageEnum.Local,
    liveUpdate: true,
  },
);
