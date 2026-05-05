import { Page } from "playwright-core";
import { FullViewService } from "./fullView";
import { PrmIcon } from "./icon";
import { PrimoResponse } from "./response";
import { CheetachSearchObject, Cheetah, PrmSearch, PrmSearchResultAvailabilityLine, PrmSearchResultToolBar } from "./search";
import { AlmaViewerService } from "./viewer";

export async function waitForNg(page: Page, rootSelector = "primo-explore", timeout = 10000) {
    await page.waitForFunction((selector) => {
        const root = document.querySelector(selector);
        if (!root) return false;

        const ng = window.angular;
        if (!ng) return false;

        const injector = ng.element(root).injector?.();
        return !!injector;
    }, rootSelector, { timeout });
}

export namespace Prm {
    export function _getNgServiceByPrototype(methods: string[]) {
        const root = document.querySelector("primo-explore");

        if (!root) console.error("ng-tricks: Primo root element not found");
        
        const injector = window.angular.element(root).injector();
        const modules = injector.modules;

        let found: string | null = null;

        for (const [modName, mod] of Object.entries(modules) as [string, any][]) {
            for (const [provider, method, args] of (mod._invokeQueue || [])) {
                if (method === "service" && args[1]?.prototype) {
                    const proto = args[1].prototype;
                    if (methods.every(m => m in proto)) {
                        found = args[0];
                        break;
                    }
                }
            }
            if (found) break;
        }

        if (!found) return null;

        return injector.get(found);
    }

    export function _getNgComponentBySelector(selector: string, controller: string) {
        let ctrl = null;
        for (const el of document.querySelectorAll(selector)) {
            ctrl = window.angular.element(el).controller(controller);
            if (ctrl) break;
        }
        return ctrl;
    }

    export function _getNgComponentByElement(el: Element, controller: string) {
        if (!el) return null
        const ctrl = window.angular.element(el).controller(controller) || null;
        return ctrl;
    }
    
    export async function search(mainSearchField: string) {
        const query = `any,contains,${mainSearchField}`;
        const searchObject = <CheetachSearchObject>{
            citationTrailFilterByAvailability: true,
            facets: [],
            getMore: 0,
            metalibMoreStatus: {},
            offset: 0,
            query,
            rapido: true,
            scope: "All",
            searchInFulltextUserSelection: "false",
            tab: "default_tab",
            blendFacetsSeparately: false,
            bulkSize: 50,
            newSearch: true,
            skipDelivery: "Y",
            sortby: "rank",
            to: 50,
        };
        
        const search = <PrmSearch>Prm._getNgComponentBySelector("prm-search","prmSearch");
        const cheetah = <Cheetah>search.searchService.cheetah;

        return await cheetah.performSearch(searchObject, null, true, false);
    }

    export async function listVersions(item: PrimoResponse.IDoc) {
        const facets = item.pnx.facets;
        if (!facets) {
            console.warn("No facets found for item", item);
            return null;
        }
        const frbrgroupid = facets.frbrgroupid[0];
        const facetsObject = {
            name: "frbrgroupid",
            type: "include",
            value: frbrgroupid,
            displayValue: frbrgroupid,
            displayedType: "exact",
            label: "",
            isMultiFacet: false,
            tooltip: "",
            useTranslation: false,
            translationsPromise: {
                "$$state": {
                    "status": 0
                }
            },
            isLocked: false
        }
        const searchObject = {
            bulkSize: 50,
            query: `any,contains,${item.pnx.display.title[0]}`, // not important, it will be overridden by the facet
            facets: [ facetsObject ],
            pcAvailability: false,
            searchInFulltextUserSelection: false,
            scope: "All",
            tab: "default_tab",
            sortby: "date_d",
            otbRanking: false,
            rapido: true,
            offset: 0,
            to: 50,
            newSearch: true,
            searchInProgress: true,
            getMore: 0,
            citationTrailFilterByAvailability: true,
            metalibMoreStatus: {},
            skipDelivery: "N",
            blendFacetsSeparately: false
        }

        const search = <PrmSearch>Prm._getNgComponentBySelector("prm-search","prmSearch");
        const cheetah = <Cheetah>search.searchService.cheetah;

        return await cheetah.performSearch(searchObject, null, true, false);
    }

    export async function getDelivery(item: PrimoResponse.IDoc) {
        if (!item.delivery) {
            console.warn("No delivery info found for item", item);
            return null;
        }
        const fullViewService = Prm._getNgServiceByPrototype(["getEdeliveryPayload"]);

        let url = fullViewService.$location.url();
        let recordId = item.pnx.control.recordid[0];
        let vid = fullViewService.vid;
        let pnxGenre = item.pnx.addata?.genre?.[0];
        let genreStr = "";
        if (pnxGenre !== undefined && pnxGenre != "" && fullViewService.genresForViewItrelatedServices.indexOf(pnxGenre) > -1) genreStr = `&genre=${pnxGenre}`;
        let institutionCode = item.delivery.recordInstitutionCode;
        if (institutionCode && !fullViewService.hasECategory(item.delivery.deliveryCategory)) vid = `${institutionCode}:SD`;
        const payload = fullViewService.getEdeliveryPayload(item);

        const httpConfig = {
            method: "POST",
            url: `${fullViewService.restBaseURLs.prepareElectorincRTA}/${recordId}?vid=${vid}&lang=${fullViewService.$translate.use()}${genreStr}`,
            params: { googleScholar: url.includes("tags=scholar") },
            data: payload
        };

        return <PrimoResponse.DeliveryResponse>await fullViewService.$http(httpConfig);
    }

    export async function enrichItem(item: PrimoResponse.IDoc) {
        const response = await Prm.getDelivery(item);
        if (!response) {
            console.warn("Failed to get delivery info for item", item);
            return item;
        }
        const eDelivery = response.data;

        const fullViewService = <FullViewService>Prm._getNgServiceByPrototype(["mergeDeliveryWithEDelivery"]);
        fullViewService.mergeDeliveryWithEDelivery(item, eDelivery, false);
        return item;
    }

    export async function getDownloadUrl(item: PrimoResponse.IDoc) {
        await Prm.enrichItem(item);
        const delivery = item.delivery!;
        const params = {
            mmsId: "",
            pid: delivery.GetIt1[0].links[0].ilsApiId,
            inst: delivery.recordInstitutionCode || delivery.recordOwner!,
        };
        
        const almaViewerService = <AlmaViewerService>Prm._getNgServiceByPrototype(["makeIlsRequest"]);
        const response = await almaViewerService.makeIlsRequest("representationInfo", params);

        const file = response.data.files[0];

        return file.url;
    }

    export async function setIcon(el: HTMLElement, iconId: string) {
        const [iconSet, iconDefinition] = iconId.split(":");

        const ctrl = <PrmIcon>Prm._getNgComponentBySelector("prm-icon", "prmIcon"); // the given icon might be a custom icon without controller
        const svg = await ctrl.$mdIcon(iconId);

        el.setAttribute("icon-type", "svg");
        el.setAttribute("svg-icon-set", iconSet);
        el.setAttribute("icon-definition", iconDefinition);

        let mdIcon = el.querySelector("md-icon");
        if (!mdIcon) {
            mdIcon = document.createElement("md-icon");
            mdIcon.classList.add("md-primoExplore-theme");
            el.appendChild(mdIcon);
        }
        mdIcon.setAttribute("md-svg-icon", iconId);
        mdIcon.replaceChildren(svg);
    }

    export async function addAvailabilityLineButton(classname: string, label: string, listener: (this: HTMLElement, ev: MouseEvent, item: PrimoResponse.IDoc) => any) {
        const results = document.querySelectorAll("prm-search-result-availability-line");

        for (const result of results) {
            if (result.querySelector(`.${classname}`)) continue;

            const lastButton = <HTMLElement>result.querySelector(`div[layout="flex"] button:last-of-type`);

            const newButton = <HTMLElement>lastButton.cloneNode(true);
            newButton.classList.add(classname);
            newButton.style.marginLeft = "22px";

            newButton.querySelector(".button-content span")!.textContent = label;
            
            newButton.addEventListener("click", (ev) => {
                const ctrl = <PrmSearchResultAvailabilityLine>Prm._getNgComponentByElement(result, "prmSearchResultAvailabilityLine");
                return listener.call(newButton, ev, ctrl.result);
            });

            lastButton.insertAdjacentElement("afterend", newButton);
        }
    }

    export async function addToolbarButton(classname: string, svg: string, listener: (this: HTMLElement, ev: MouseEvent, toolbar: PrmSearchResultToolBar) => any) {
        const toolbar = document.querySelector("prm-search-result-tool-bar");
        if (!toolbar) return;

        if (toolbar.querySelector(`.${classname}`)) return;

        const injector = window.angular.element(toolbar).injector();
        const $rootScope = injector.get("$rootScope");
        const $compile = injector.get("$compile");

        const scope = $rootScope.$new();
        scope.$ctrl = <PrmSearchResultToolBar>Prm._getNgComponentByElement(toolbar,"prmSearchResultToolBar");

        const lastButton = <HTMLElement>toolbar.querySelector(`div[layout="row"] div.toolbar-item:last-of-type`); // the three dots menu

        const newButton = <HTMLElement>lastButton.cloneNode(true);
        newButton.classList.add(classname);

        const attrsToRemove = [
            'ng-if', 'ng-click', 'ng-repeat', 'ng-transclude', 'data-ng-if', 'data-ng-repeat'
        ];

        // remove from root
        attrsToRemove.forEach(a => newButton.removeAttribute(a));

        // build selector: "[ng-if],[ng-click],..."
        const selector = attrsToRemove.map(a => `[${a}]`).join(',');

        // remove from children
        newButton.querySelectorAll(selector).forEach(node => {
            attrsToRemove.forEach(a => node.removeAttribute(a));
        });
        
        Prm.setIcon(newButton.querySelector("prm-icon")!, svg);

        newButton.addEventListener("click", (ev) => {
            const ctrl = Prm._getNgComponentByElement(toolbar,"prmSearchResultToolBar");
            return listener.call(newButton, ev, ctrl);
        });

        const compiled = $compile(newButton)(scope);
        lastButton.insertAdjacentElement("beforebegin", compiled[0]);
        scope.$applyAsync();
    }
}

export async function inject(page: Page) {
    const fnEntries = Object.entries(Prm)
        .filter(([, v]) => typeof v === "function")
        .map(([name, fn]) => `window.Prm.${name} = ${fn.toString()};`)
        .join("\n");

    const script = `
        window.Prm = {};
        ${fnEntries}
    `;

    await page.addInitScript({ content: script });
}

if (false) {
    const root = document.querySelector("primo-explore");
        
    const injector = window.angular.element(root).injector();
    const $compile = injector.get('$compile');
    const $rootScope = injector.get('$rootScope');

    const scope = $rootScope.$new();

    const toolbar = Prm._getNgComponentBySelector("prm-search-result-tool-bar","prmSearchResultToolBar");
}