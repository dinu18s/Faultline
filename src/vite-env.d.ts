/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AZURE_FOUNDRY_ENDPOINT?: string;
  readonly VITE_MODEL_DEPLOYMENT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
