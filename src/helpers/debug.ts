import chalk from "chalk";
import ora, { Ora } from 'ora';
import { Page } from "playwright-core";

let networkLoggerInstalled = new WeakSet<Page>();
let networkLoggerAttached = new WeakSet<Page>();

export function attachNetworkLogger(page: Page) {
    if (!networkLoggerInstalled.has(page)) {
        networkLoggerInstalled.add(page);
        page.on("request", req => {
            if (!networkLoggerAttached.has(page)) return;
            if (req.method() === "POST") {
                console.log("\n... Intercepted Request ...");
                console.log(chalk.blue("[URL]"), req.url());
                console.log(chalk.magenta("[Method]"), req.method());
                console.log(chalk.yellow("[Headers]"), req.headers());
                console.log(chalk.green("[Body]"), req.postData());
                console.log("...........................\n");
            }
        });
        page.on("response", async res => {
            if (!networkLoggerAttached.has(page)) return;
            if (res.request().method() === "POST") {
                console.log("\n=== Intercepted Response ===");
                console.log(chalk.blue("[URL]"), res.url());
                console.log(chalk.magenta("[Method]"), res.request().method());
                try {
                    const data = JSON.parse(await res.text());
                    console.log(chalk.yellow("[Response]"), JSON.stringify(data));
                } catch (error) {
                    console.log(chalk.yellow("[Response]"), res.status(), "<non-JSON response>");
                }
                console.log("===========================\n");
            }
        });
    }
    networkLoggerAttached.add(page);
    console.log(chalk.green("< Network logger attached"));
}

export function detachNetworkLogger(page: Page) {
    networkLoggerAttached.delete(page);
    console.log(chalk.red("< Network logger detached"));
}

// verbose.ts

const VERBOSE_LOG = true; // toggle this
const VERBOSE_TIMING = false; // toggle this

const noopSpinner: Ora = {
    start: () => noopSpinner,
    stop: () => noopSpinner,
    stopAndPersist: () => noopSpinner,
    clear: () => noopSpinner,
    render: () => noopSpinner,
    frame: () => '',
    text: '',
    prefixText: '',
    suffixText: '',
    isSpinning: false,
    succeed: () => noopSpinner,
    fail: () => noopSpinner,
    warn: () => noopSpinner,
    info: () => noopSpinner,
    color: false,
    indent: 0,
    spinner: {
        interval: undefined,
        frames: []
    },
    interval: 0
};

export function verbose(text: string): Ora & { timer?: number } {
    const options = {
        text,
        spinner: {
        interval: 120,
        frames: ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏']
        }
    };

    if (!VERBOSE_LOG) return noopSpinner;

    const start = Date.now();
    const spinner = ora(options).start();

    // wrap succeed/fail to include timing
    const wrap = (fn: (msg: string) => Ora) => (msg = "Done") => {
        const ms = Date.now() - start;
        return fn.call(spinner, msg + (VERBOSE_TIMING ? ` (${ms}ms)` : ""));
    };

    spinner.succeed = wrap(spinner.succeed.bind(spinner));
    spinner.fail = wrap(spinner.fail.bind(spinner));

    return spinner;
}