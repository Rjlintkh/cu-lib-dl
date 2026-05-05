import { AuthenticationMethod } from "./appConfig";

export declare class LoginService {
    handleLoginClick: () => void;
    redirectLogin(authenticationMethod: AuthenticationMethod, targetUrl?: string, isSilent?: boolean): void;
    loginUrl(authenticationMethodProfileName: string, authenticationMethodSystem: string, targetUrl?: string, isSilent?: boolean): string;
}