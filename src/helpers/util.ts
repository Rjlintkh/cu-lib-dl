import { load } from "cheerio";

export function readHtmlForm(html: string, formSelector: string, struct: Record<string, string> = {}) {
    const $ = load(html);
    const form = $(formSelector);

    if (form.length === 0) {
        throw new Error(`Form not found: ${formSelector}`);
    }

    const greedy = Object.keys(struct).length === 0;

    const action = form.attr("action");

    form.find("input[name]").each((_, el) => {
        const type = ($(el).attr("type") || "").toLowerCase();
        if (type === "submit") return;

        const name = $(el).attr("name")!;
        if (!greedy && !Object.prototype.hasOwnProperty.call(struct, name)) return;

        if (struct[name]) return;
        struct[name] = $(el).attr("value") || "";
    });

    return action || null;
}