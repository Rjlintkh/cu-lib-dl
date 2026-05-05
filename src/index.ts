import chalk from "chalk";
import * as dotenv from "dotenv";
import { chromium } from "playwright";
import { getDuoDevice, handleDuoAdfs } from "./helpers/duo-auth";
import { gotoJULAC, handleCUHKRedirect, loginJULAC } from "./helpers/julac-auth";
import { injectDownloader } from "./helpers/julac-downloader";

dotenv.config();

const CUHK_USERNAME = process.env.CUHK_USERNAME!;
const CUHK_ONEPASS = process.env.CUHK_ONEPASS!;

(async () => {
    const device = await getDuoDevice("duo-device.json");

    const browser = await chromium.launch({
        headless: false,
        channel: "msedge"
    });

    const context = await browser.newContext({ viewport: null });
    const page = await context.newPage();

    const filter = ["script", "stylesheet", "image", "font"]; 

    // page.on('request', req => {
    //     if (!filter.includes(req.resourceType())) {
    //         console.log(chalk.yellow('REQ:'), req.resourceType(), req.url());
    //     }
    // });
    // page.on('response', res => {
    //     if (!filter.includes(res.request().resourceType())) {
    //         console.log(chalk.magenta('RES:'), res.status(), res.url());
    //     }
    // });
    page.on('console', msg => {
        if (msg.type() === 'info') {
            console.info(chalk.cyan(`[${msg.type()}]`), msg.text());
        }
    });
    // const cdp = await page.context().newCDPSession(page);
    // await cdp.send('Page.enable');

    //     cdp.on('Page.frameRequestedNavigation', e => {
    //     console.log('frameRequestedNavigation:', e);
    //     });

    //     cdp.on('Page.frameScheduledNavigation', e => {
    //     console.log('frameScheduledNavigation:', e);
    // });

    // const cdp = await context.newCDPSession(page);

    // await cdp.send('Network.enable');
    // await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

    // cdp.on('Network.requestWillBeSent', async (e) => {
    //   const { requestId, request } = e;

    //   console.log('>>', request.method, request.url);

    //   // Try to dump POST body (not always available on the event itself)
    //   if (request.hasPostData) {
    //     try {
    //       const { postData } = await cdp.send('Network.getRequestPostData', { requestId });
    //       if (postData) console.log('postData:', postData);
    //     } catch (err) {
    //       console.log('postData: <unavailable>', String(err));
    //     }
    //   }
    // });

    // await page.addInitScript(() => {
    //     const orig = HTMLFormElement.prototype.submit;

    //     HTMLFormElement.prototype.submit = function () {
    //         const data = new FormData(this);

    //         const entries: Record<string, string> = {};
    //         for (const [k, v] of data.entries()) {
    //         entries[k] = String(v);
    //         }

    //         console.info('[blocked] form.submit to', this.action);
    //         console.info('[blocked] form data', JSON.stringify(entries));

    //         // orig.call(this); // <-- uncomment if you want it to continue
    //     };
    // });

    // let blockSts = true;
    // await page.route('https:\/\/**.duosecurity.com\/**', route => {
    //     if (blockSts) {
    //         console.log('Blocked:', route.request().url());
    //         route.abort();
    //         blockSts = false;
    //     } else {
    //         console.log('Allowed:', route.request().url());
    //         route.continue();
    //     }
    // });

    await gotoJULAC(page);

    const { duoEndpoint, duoParams } = await loginJULAC(page, { username: CUHK_USERNAME, password: CUHK_ONEPASS });

    const { url, html } =await handleDuoAdfs(page, {
        adfsEndpoint: duoEndpoint!, 
        adfsParams: duoParams,
        secret: device.hotp_secret
    })
    
    await injectDownloader(page);

    await handleCUHKRedirect(page, url, html);
})(); 

