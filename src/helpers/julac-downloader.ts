import fs from "fs";
import path from "path";
import { Page } from "playwright";
import { Readable, Transform } from "stream";
import { pipeline } from "stream/promises";
import { PrimoResponse } from "../primo/response";
import { verbose } from "./debug";

export async function injectDownloader(page: Page) {
    await page.exposeFunction("downloadFile", downloadFile);

    await page.addInitScript(() => {
        if (location.hostname !== "julac-cuhk.primo.exlibrisgroup.com") return;

        async function downloadItem(item: PrimoResponse.IDoc) {
            const url = await Prm.getDownloadUrl(item);
            console.log("Download URL:", url);

            const data = item.pnx.addata!;

            const title = item.pnx.display.title[0];
            const date = data.date[0];
            const edition = data.edition[0];

            const filename = `${title} (${edition} ${date}).pdf`;

            window.downloadFile(url, filename);
        }

        function modifyUI() {
            Prm.addAvailabilityLineButton("download-btn","Download", async function (this: HTMLElement, ev, item) {
                await downloadItem(item);
            });
            
            Prm.addToolbarButton("download-selected-btn", "primo-ui:download", async function (this: HTMLElement, ev, toolbar) {
                const selectedItems = toolbar.selectedItems();
                for (const item of selectedItems) {
                    await downloadItem(item);
                }
            });
        }

        function installObserver() {
            modifyUI();

            const target = document.querySelector("prm-search-result-list") || document.body;
            const observer = new MutationObserver(() => modifyUI());
            observer.observe(target, { childList: true, subtree: true });
        }

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", installObserver);
        } else {
            installObserver();
        }
    })
}


function sanitize(name: string) {
  return name.replace(/[\/\\:*?"<>|]/g, "_").trim();
}

export async function downloadFile(url: string, filename: string) {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error(`Download failed: ${res.status}`);

    const totalBytes = Number(res.headers.get("content-length") || 0);
    const totalKB = totalBytes ? (totalBytes / 1024).toFixed(2) : "?";

    const dir = path.resolve("./downloads");
    fs.mkdirSync(dir, { recursive: true });

    const safeName = sanitize(path.basename(filename));

    let downloaded = 0;

    const spinner = verbose(`Downloading: ${safeName} (${totalKB} KB)`).start();

    const progress = new Transform({
        transform(chunk, _enc, cb) {
        downloaded += chunk.length;
        const downloadedKB = (downloaded / 1024).toFixed(2);
        spinner.text = `Downloading: ${safeName} (${downloadedKB} / ${totalKB} KB)`;
        cb(null, chunk);
        },
    });

    await pipeline(Readable.fromWeb(res.body as any), progress, fs.createWriteStream(path.join(dir, safeName)));

    spinner.succeed(`Downloaded: ${safeName} (${totalKB} KB)`);
}

declare global {
    interface Window {
        downloadFile: typeof downloadFile;
    }
}