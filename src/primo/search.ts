import { Scope } from "./appConfig";
import { FullViewService } from "./fullView";
import { LoginService } from "./login";
import { PrimoResponse } from "./response";
import { BriefResultService } from "./result";

export declare class PrmSearch {
    searchResults: any;
    searchService: SearchService;
    briefResultService: BriefResultService;
    searchStateService: any;
}

export declare class ResultObject {
    data: any[];
    featuredResult?: any;
    didUMean: string | undefined;
    details: any;
    facets: any;
    beaconO22: any; // server response time
}

export interface SearchObject {
    browseParams?: any;
    citationTrailFilterByAvailability: boolean;
    databases?: any;
    explain?: any;
    facets: any[];
    featuredNewspapersIssnList?: any;
    fromDate?: any;
    getMore: number;
    isCDSearch?: boolean;
    isRAsearch?: boolean;
    isRelatedItems?: boolean;
    journals?: any;
    metalibMoreStatus: any;
    oSSKey?: any;
    offset: number;
    to: number;
    organization?: any;
    originatingSystem?: any;
    originatingSystemId?: any;
    otbRanking?: any;
    noConVoc?: boolean;
    overrideViewInstitution?: boolean;
    pcAvailability?: any;
    query: string;
    rapido: boolean;
    savedSearchId?: any;
    scope: string;
    searchCDI?: any;
    searchInFulltextUserSelection?: any;
    sortby?: string;
    tab: string;
}

export interface CheetachSearchObject extends SearchObject {
    blendFacetsSeparately: boolean;
    bulkSize: number;
    mode?: string;
    newSearch: boolean;
    skipDelivery: "Y" | "N";
    sortby: string;
}

export declare class SearchService {
    searchDone: boolean;
    cheetah: Cheetah;
    fullViewService: FullViewService;

    getSearchObject(): SearchObject;
    search(args: SearchObject, isNewSearch: boolean): void;
    getResultObject(): ResultObject;
}

export declare class Cheetah {
    $translate: any;
    NEWSPAPERS_SEARCH_ENABLED: boolean;
    refEntryActive: boolean;
    searchInProgress: boolean;
    preFiltersService: any;
    sharedSessionStorage: any;
    personalizeResultsButtonService: any;
    configurationUtil: any;
    dataToBeSent: any;
    searchRestUrl: string;
    pageSize: number;
    getFacetsRestUrl: any;
    authorityRelatedRestUrl: any;
    firstAuthRequest: any;
    searchCancelDeferredObject: any;
    $http: any;
    public performSearch(args: SearchObject, additionalData: AdditionalData | null, fromRegularSearch: boolean, facetsOnly?: boolean) : Promise<SearchResponse>;

    facetToString(facet: any): string;
}

export interface AdditionalData {
    totalResultsLocal: number;
    totalResultsPC: number;
    total: number;
    first: number;
    last: number;
}

export interface SearchResponse {
    config: {
        headers: any;
        jsonpCallbackParam: string;
        method: string;
        paramSerializer: any;
        params: SearchObject;
        transformRequest: any;
        transformResponse: any;
        url: string;
    };
    data: {
        beconO22: string;
        docs: PrimoResponse.IDoc[];
    };
    highlights: {
        termsUnion: string[];
        title: string[];
    }
    info: AdditionalData;

    headers: any;
    status: number;
    statusText: string;
    xhrStatus: string;
}

export declare class PrmSearchResultAvailabilityLine {
    result: PrimoResponse.IDoc;
}

export declare class SearchResultToolBarService {

}

export declare class PrmSearchResultToolBar {
    scopes: Scope[];
    briefResultService: BriefResultService;
    searchService: SearchService;
    loginService: LoginService;
    searchResultToolBarService: SearchResultToolBarService;

    get currPageNum(): number;
    get totalResultsNum(): number;
    get numOfTopMax(): number;
    get numOfVisibleResultsIsTheTopMax(): number;
    get numOfVisibleResultsIsLessThanBulkSize(): number;
    get totalResultsSelected(): number;

    selectOrUnselectAll(): void;
    selectedItems(): PrimoResponse.IDoc[];
}