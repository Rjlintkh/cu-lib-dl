import { AppConfig } from "./appConfig";

export { };

declare global {
    interface Window {
        appConfig: AppConfig;
        angular: any;
    }
    const Prm: typeof import("../primo").Prm;
}