import axios from "axios";
import * as crypto from "crypto";
import fs from "fs/promises";
import jsQR from "jsqr";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { verbose } from "./helpers/debug";

const args = process.argv.slice(2);

const usage = `Usage:
npm run activate-duo <activation-code>
npm run activate-duo -- --link <activation-link> 
npm run activate-duo -- --qr [path-to-qr-code-image]
        
To get the activation code, follow these steps:
1. Go to https://duo.itsc.cuhk.edu.hk/
2. Follow the guide and click GO TO ENTROLL/MANAGE DEVICES
3. Click "Add a device" > "Duo Mobile" > "I have a tablet" > "Next"
4. Save the QR code or get the Activation link via Email`;

(async () => {
    let activationLink: string;
    let code: string;
    
    switch (args[0]) {
        case "--qr":
            const qrPath = args[1] || "qr.png";
            activationLink = await decodeQR(qrPath);
            // fall through to link case
        case "--link":
            activationLink ??= args[1];
            if (!activationLink) {
                console.error(usage);
                process.exit(1);
            }
            code = await getActivationCode(activationLink);
            // fall through to code case
        default:
            code ??= args[0];
            if (!code) {
                console.error(usage);
                process.exit(1);
            }

            const response = await activateDevice(code);
            await fs.writeFile("duo-device.json", JSON.stringify(response, null, 2), "utf8");
    }
})(); 

class DuoActivationInfo {
    public customer_protocol = "1";
    public pubkey: string;
    public pkpush = "rsa-sha512";

    public app_id = "com.duosecurity.duomobile";
    public app_version = "4.110.0"; // Update periodically
    public app_build_number = "4110000";
    public app_install_id = "999f5587-65fb-4663-bd9f-f3bb62648da2";
    public security_patch_level = "2022-11-05";

    public platform: "iOS" | "Android";
    public version = "13";
    public model: string;
    public manufacturer = "unknown";
    public architecture = "arm64";
    public language = "en";
    public region = "US";
    public passcode_status = "true";
    public jailbroken = "false";
    public full_disk_encryption = "true";

    constructor(pubkey: string, platform: "iOS" | "Android", model: string) {
        this.pubkey = pubkey;
        this.platform = platform;
        this.model = model;
    }

    update(app_version: string, app_build_number: string) {
        this.app_version = app_version;
        this.app_build_number = app_build_number;
        const uuid = "999f5587-65fb-4663-bd9f-f3bb62648da2";
        this.app_install_id = uuid;
    }

    serialize(): Record<string, string> {
        return { ...this } as any;
    }
}

enum DuoActivationError {
    UnsupportedPlatform = 40002,
    UnknownActivationCode = 40403,
}

async function activateDevice(code: string) {
    const spinner = verbose("Activating device with Duo...").start();

    const { id, host } = digestActivationCode(code);

    const key = generateRSAKeypair();

    const activationInfo = new DuoActivationInfo(key.pemFormat, "Android", "CUHK Auto");
    activationInfo.update("4.110.0", "4110000"); // Update periodically

    const response = await axios.post(`https://${host}/push/v2/activation/${id}`, new URLSearchParams(activationInfo.serialize()), {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (response.data.stat !== "OK") {
        if (response.data.code === DuoActivationError.UnknownActivationCode) {
            spinner.fail("Activation failed: The activation code is invalid or has already been used.");
            process.exit(1);
        }
        throw new Error("Activation failed: " + JSON.stringify(response.data));
    }

    const newDevice = response.data.response;
    newDevice.host = host;
    newDevice.publicRaw = key.publicRaw;
    newDevice.privateRaw = key.privateRaw;
    newDevice.name = `CUHK AUTO`;

    spinner.succeed("Device activated successfully!");

    return newDevice;
}

function digestActivationCode(code: string) {
    const [id, hostbase64] = code.split("-");
    const host = Buffer.from(hostbase64, "base64").toString("utf8");

    if (id.length !== 20 || host.length !== 28) {
        throw new Error("Invalid activation code format");
    }

    return { id, host }
}

function generateRSAKeypair() {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
        publicKeyEncoding: { type: "spki", format: "der" },
        privateKeyEncoding: { type: "pkcs8", format: "der" },
    });

    const publicRaw = publicKey.toString("base64");
    const privateRaw = privateKey.toString("base64");

    // PEM for sending to DUO
    let pemFormat = publicRaw.match(/.{1,64}/g)?.join("\n") || "";
    pemFormat = `-----BEGIN PUBLIC KEY-----\n${pemFormat}\n-----END PUBLIC KEY-----`;

    return { publicRaw, privateRaw, pemFormat };
}

async function decodeQR(filePath: string) {
    const spinner = verbose("Extracting activation link from QR code...").start();

    const png = PNG.sync.read(await fs.readFile(filePath));
    const code = jsQR(
        new Uint8ClampedArray(png.data),
        png.width,
        png.height
    );

    if (!code) {
        spinner.fail("Failed to decode QR code. Please check the file and try again.");
        process.exit(1);
    }

    spinner.succeed("Extracted activation link from QR code.");

    return code.data; // usually an activation URL or duo:// link
}

async function getActivationCode(link: string) {
    const spinner = verbose("Extracting activation code from link...").start();

    const browser = await chromium.launch({
        headless: true,
        channel: "msedge"
    });
    const page = await browser.newPage();

    await page.goto(link, { waitUntil: "domcontentloaded" });

    const handle = await page.locator('a[href^="duo://"]').first().getAttribute("href");

    await browser.close();

    if (!handle) {
        spinner.fail("Failed to extract activation code from the provided link.");
        process.exit(1);
    }

    const code = handle.replace("duo://", "");

    spinner.succeed(`Extracted activation code: ${code}`);

    return code;
}