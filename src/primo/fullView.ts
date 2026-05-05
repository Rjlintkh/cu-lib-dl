import { PrimoResponse } from "./response";
import { BriefResultService } from "./result";
import { SearchService } from "./search";

export declare class FullViewService {
    $location: any;
    $translate: any;
    $http(httpConfig: { method: string; url: string; params: { googleScholar: any; }; data: any; }) : Promise<any>;
    vid: any;

    genresForViewItrelatedServices: any;
    restBaseURLs: any;
    enrichDeliveryWithERTA(item: PrimoResponse.IDoc): Promise<any>;
    mergeDeliveryWithEDelivery(item: PrimoResponse.IDoc, eDelivery: PrimoResponse.EDelivery, isAlreadyCalculated: boolean): void;
    getEdeliveryPayload(item: PrimoResponse.IDoc): any;
    updateAvailability(item: PrimoResponse.IDoc): Promise<void>;
    hasECategory(deliveryCategoryArray: string[]): boolean;
}

export declare class PrmFullView {
    item: PrimoResponse.IDoc;
    institution: string;
    recordId: string;
    fullViewService: FullViewService;
    searchService: SearchService;
    briefResultService: BriefResultService;
}