import fs from "fs/promises";
import { Page, Route } from "playwright";
import speakeasy from "speakeasy";
import { verbose } from "./debug";
import { readHtmlForm } from "./util";

export async function getDuoDevice(filePath: string) {
    try {
        return JSON.parse(await fs.readFile(filePath, "utf8"));
    } catch (err: any) {
        if (err.code === "ENOENT") {
            console.error(`❌ ${filePath} not found. Please run the activation script first.`);
            process.exit(1);
        } else {
            console.error("Error occurred while authenticating with Duo:", err);
        }
    }
}

function generateDuoOTP(secret: string) {
    const spinner = verbose("Generating Duo OTP...").start();

    const OTP = speakeasy.totp({
        secret,
        encoding: "ascii",
        step: 30,
        digits: 6,
        algorithm: "sha1"
    });

    spinner.succeed(`Generated Duo OTP: ${OTP}.`);

    return OTP;
}

interface V1AuthParams extends Record<string, string> {
    adfs_context: string;
    adfs_auth_method: string;
}

async function sendV1Auth(page: Page, params: { v1auth: string, v1authParams: V1AuthParams }) {
    const spinner = verbose("Initiating Duo v1auth request...").start();

    const response = await page.request.post(params.v1auth, {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
        },
        data: new URLSearchParams(params.v1authParams).toString(),
    });

    const data = {} as any;
    readHtmlForm(await response.text(), "form#plugin_form", data);

    spinner.succeed("Received Duo v1auth response.");

    return {
        v4auth: response.url(), v4authParams: <V4AuthParams>data
    }
}

interface V4AuthParams extends Record<string, string> {
    tx: string;
    parent: string;
    _xsrf: string;
    version: string;
    akey: string;
    has_session_trust_analysis_feature: string;
    session_trust_extension_id: string;
    java_version: string;
    flash_version: string;
    screen_resolution_width: string;
    screen_resolution_height: string;
    extension_instance_key: string;
    color_depth: string;
    has_touch_capability: string;
    ch_ua_error: string;
    client_hints: string;
    is_cef_browser: string;
    is_ipad_os: string;
    is_ie_compatibility_mode: string;
    is_user_verifying_platform_authenticator_available: string;
    user_verifying_platform_authenticator_available_error: string;
    acting_ie_version: string;
    react_support: string;
    react_support_error_message: string;
}

async function sendV4Auth(page: Page, params: { v4auth: string, v4authParams: V4AuthParams }) {
    const spinner = verbose("Initiating Duo v4auth request...").start();
    const response = await page.request.post(params.v4auth, {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
        },
        data: new URLSearchParams(params.v4authParams).toString(),
    });

    const data = {} as any;
    readHtmlForm(await response.text(), "form#endpoint-health-form", data);

    spinner.succeed("Received Duo v4auth response.");
    
    return {
        v4health: response.url(), v4healthParams: <V4HealthParams>data
    }
}

async function sendV4AuthHeadful(page: Page, params: { v4auth: string, v4authParams: V4AuthParams }) {
    const response = await page.request.post(params.v4auth, {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
        },
        data: new URLSearchParams(params.v4authParams).toString(),
    });

    const targetUrl = response.url();
    const html = await response.text();

    const handler = async (route: Route) => {
        if (route.request().isNavigationRequest()) {
            await route.fulfill({ status: response.status(), body: html });
            await page.unroute(targetUrl, handler); // stop further interceptions
        } else {
            route.continue();
        }
    };

    await page.route(targetUrl, handler);
    await page.goto(targetUrl);

    const url = new URL(targetUrl);

    url.pathname = "/frame/prompt";

    await page.waitForURL(url.toString(), { timeout: 10000 }); // cant prompt before this page is loaded, otherwise 403
}

interface V4HealthParams extends Record<string, string> {
    sid: string;
    akey: string;
    txid: string;
    reesponse_timeout: string;
    parent: string;
    duo_app_url: string;
    eh_service_url: string;
    eh_download_link: string;
    _xsrf: string;
    is_silent_collection: string;
    has_chromium_http_feature: string;
}

// intermediate between V4Auth and LegacyPrompt, connect to Duo Device Health even if not enabled by the organization. If this is not called, the prompt will fail with 403, even if the OTP is correct
async function sendV4Health(page: Page, params: { v4health: string, v4healthParams: V4HealthParams }) {
    const spinner = verbose("Initiating Duo v4health request...").start();

    const response = await page.request.post(params.v4health, {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
            "upgrade-insecure-requests": "1",
        },
        data: new URLSearchParams(params.v4healthParams).toString(),
    });

    spinner.succeed("Received Duo v4health response.");
}

async function sendLegacyPrompt(page: Page, params: { origin: string, xsrfToken: string, sid: string, OTP: string }) {
    const spinner = verbose("Initiating Duo legacy prompt request...").start();

    const body = new URLSearchParams({
        sid: params.sid,
        device: "phone1",
        factor: "Passcode",
        passcode: params.OTP,
        out_of_date: "False",
        days_out_of_date: "0",
        days_to_block: "None",
    }); 

    const response = await page.request.post(params.origin + "/frame/prompt", {
        headers: {
            "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
            "x-xsrftoken": params.xsrfToken,
        },
        data: body.toString()
    });

    spinner.succeed("Received Duo legacy prompt response.");

    const result = JSON.parse(await response.text());

    return result.response as {
        txid: string;
    };
}

async function sendLegacyStatus(page: Page, params: { origin: string, sid: string, txid: string, xsrfToken: string }) {
    const spinner = verbose("Initiating Duo legacy status request...").start();

    const body = new URLSearchParams({
        sid: params.sid,
        txid: params.txid
    });

    const response = await page.request.post(params.origin + "/frame/status", {
        headers: {
            "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
            "x-xsrftoken": params.xsrfToken
        },
        data: body.toString()
    });

    const result = JSON.parse(await response.text());

    spinner.succeed(`Received Duo legacy status response: ${result.response.status}`);

    return result.response as {
        status: string; // "Success. Logging you in..."
        status_code: string; // "allow"
        result: string; // "SUCCESS",
        reason: string; // "Valid passcode"
        post_auth_action: string; // "oidc_exit"
    }
}

async function sendLegacyExit(page: Page, params: { origin: string, sid: string, txid: string, xsrfToken: string }) {
    const spinner = verbose("Initiating Duo legacy exit request...").start();

    const body = new URLSearchParams({
        txid: params.txid,
        sid: params.sid,
        _xsrf: params.xsrfToken,
    });

    const response = await page.request.post(params.origin + "/frame/prompt/oidc/exit", {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
        },
        data: body.toString()
    });

    const data = {
        duo_code: "",
        state: "",
        context: ""
    }

    const endpoint = readHtmlForm(await response.text(), "form.adfs_form", data)!;

    spinner.succeed("Received Duo legacy exit response.");

    return { endpoint, duoCode: data.duo_code, state: data.state, context: data.context };
}

async function sendCUHKRedirect(page: Page, params: { endpoint: string, duoCode: string, state: string, context: string }) {

    const spinner = verbose("Requesting CUHK redirect with Duo parameters...").start();

    const body = new URLSearchParams({
        duo_code: params.duoCode,
        state: params.state,
        context: params.context,
        authMethod: "DuoAdfsAdapter",
    });

    const response = await page.request.post(params.endpoint, {
        headers: {
            "content-type": "application/x-www-form-urlencoded",
        },
        data: body.toString()
    });

    spinner.succeed("Received CUHK redirect response.");

    return {
        url: response.url(),
        html: await response.text()
    }
}

export async function handleDuoAdfs(page: Page, params: { adfsEndpoint: string, adfsParams: V1AuthParams, secret: string }) {
    const { v4auth, v4authParams } = await sendV1Auth(page, { v1auth: params.adfsEndpoint, v1authParams: params.adfsParams });

    const origin = new URL(v4auth).origin;

    const xsrfToken = v4authParams._xsrf;

    const { v4health, v4healthParams } = await sendV4Auth(page, { v4auth: v4auth, v4authParams });

    const sid = v4healthParams.sid

    await sendV4Health(page, { v4health, v4healthParams });

    const OTP = generateDuoOTP(params.secret);

    const { txid } = await sendLegacyPrompt(page, { origin, xsrfToken, sid, OTP });

    await sendLegacyStatus(page, { origin, sid, txid, xsrfToken });

    const { endpoint, duoCode, state, context } = await sendLegacyExit(page, { origin, sid, txid, xsrfToken });

    return await sendCUHKRedirect(page, { endpoint, duoCode, state, context });
}







async function sendV4Prompt(page: Page, params: { origin: string, xsrfToken: string, sid: string, OTP: string }) {
    const browserFeatures = {
        touch_supported: false,
        platform_authenticator_status: "unavailable",
        webauthn_supported: true,
        screen_resolution_height: 1067,
        screen_resolution_width: 1707,
        screen_color_depth: 32,
        is_uvpa_available: false,
        client_capabilities_uvpa: false
    };
    
    const body = new URLSearchParams({
        device: "null",
        factor: "Passcode",
        passcode: params.OTP,
        postAuthDestination: "OIDC_EXIT",
        browser_features: JSON.stringify(browserFeatures),
        sid: params.sid
    });

    const response = await page.request.post(params.origin + "/frame/v4/prompt", {
        headers: {
            "content-type": "application/x-www-form-urlencoded;charset=UTF-8",
            "x-xsrftoken": params.xsrfToken
        },
        data: body.toString()
    });

    const data = JSON.parse(await response.text());

    return data.response as {
        txid: string;
        redirect_to_inline_auth: boolean;
    };
}

export async function authentiateDuoHeadful(page: Page, secret: string) {
    await page.waitForURL(/duosecurity\.com\/frame\/.*\/auth\/prompt|duosecurity\.com\/frame\/prompt/, {
        timeout: 10000
    });

    let url = new URL(page.url());
    url.pathname = "/frame/v4/auth/all_methods";
    
    await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
    await page.click('li[data-testid="test-id-mobile-otp"] a');

    const OTP = generateDuoOTP(secret);

    console.log("Duo OTP:", OTP);

    await page.fill(`input[name="passcode-input"]`, OTP);

}