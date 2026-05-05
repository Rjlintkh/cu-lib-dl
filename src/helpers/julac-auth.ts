import { Page, Route } from "playwright";
import { inject as injectPrm, waitForNg } from "../primo";
import { LoginService } from "../primo/login";
import { verbose } from "./debug";
import { readHtmlForm } from "./util";

const JULAC_CUHK = "https://julac-cuhk.primo.exlibrisgroup.com/";
const DISCOVERY = "discovery/search?vid=852JULAC_CUHK:CUHK";

export async function gotoJULAC(page: Page) {
    await injectPrm(page);

    const spinner = verbose("Loading JULAC Home Page...").start();

    await page.goto(JULAC_CUHK + DISCOVERY,{ waitUntil: "domcontentloaded" });

    spinner.succeed("Loaded JULAC Home Page.");

    return page;
}

export async function loginJULAC(page: Page, creds: { username: string, password: string }) {
    await waitForNg(page);
    const loginUrl = await page.evaluate(() => {
        const maintenance = document.querySelector(`body > div.container > img[src="/maintenance.jpg"]`);
        if (maintenance) throw new Error("JULAC is currently under maintenance. Please try again later.");

        const loginService = <LoginService>Prm._getNgServiceByPrototype(["redirectLogin", "loginUrl"]);
        // loginService.handleLoginClick();

        const authenticationMethod = {
            authenticationSystem: "SAML",
            index: 0,
            profileName: "SAML"
        }

        const loginUrl = loginService.loginUrl(authenticationMethod.profileName, authenticationMethod.authenticationSystem, "", false);
        
        return new URL(loginUrl, window.location.origin).toString();
    });

    const loginParams = await sendSuprimaExtLogin(page, { loginUrl });

    const loginSuccessUrl = await sendCUHKAdfsLogin(page, { adfsParams: loginParams, ...creds });

    return await sendRedirectDuoRequest(page, { loginSuccessUrl });
}

async function sendSuprimaExtLogin(page: Page, params: { loginUrl: string }) {
    const spinner = verbose("Initiating Suprima external login request...").start();
    
    const response = await page.context().request.get(params.loginUrl);
    
    const data = {
        SAMLRequest: "",
        RelayState:  ""
    } as CUHKAdfsParams;

    readHtmlForm(await response.text(), "form", data);

    spinner.succeed("Received Suprima external login response.");

    return data;
}

interface CUHKAdfsParams extends Record<string, string> {
    SAMLRequest: string;
    RelayState: string;
}
export async function sendCUHKAdfsLogin(page: Page, params: { adfsParams: CUHKAdfsParams, username: string, password: string }) {
    const spinner = verbose("Submitting credentials to CUHK adfs...").start();

    const body = new URLSearchParams({
        AuthMethod: "FormsAuthentication",
        UserName: params.username,
        Password: params.password
    });

    const response = await page.context().request.post(`https://sts.cuhk.edu.hk/adfs/ls/?${new URLSearchParams(params.adfsParams).toString()}`, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        data: body.toString(),
    });

    spinner.succeed("Submitted credentials to CUHK adfs.");

    return response.url();
}

async function sendRedirectDuoRequest(page: Page, params: { loginSuccessUrl: string }) {
    const spinner = verbose("Initiating Duo adfs request...").start();

    const response = await page.context().request.get(params.loginSuccessUrl);

    const duoParams = {
        adfs_context: "",
        adfs_auth_method: "DuoAdfsAdapter"
    }

    const duoEndpoint = readHtmlForm(await response.text(), "form#adfs_form", duoParams);

    spinner.succeed("Received Duo adfs request.");
    
    return { duoEndpoint, duoParams };
}

export async function handleCUHKRedirect(page: Page, url: string, html: string) {
    const spinner = verbose("Redirecting to CUHK...").start();

    const handler = async (route: Route) => {
        if (route.request().isNavigationRequest()) {
            await route.fulfill({ status: 200, body: html });
            await page.unroute(url, handler); // stop further interceptions
        } else {
            route.continue();
        }
    };

    await page.route(url, handler);
    await page.goto(url);

    spinner.succeed("Ready.");
}