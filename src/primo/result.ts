import { PrimoResponse } from "./response";
import { Cheetah, SearchObject, SearchService } from "./search";

export declare class PrmBriefResult {
    item: PrimoResponse.IDoc;
    rtaInProgress: boolean;
    resourceTypeForDisplay: string;
    deepLink: string;
    isFullView: boolean;
    isCollectionDiscoveryCollection: boolean;
    displayMode: string;

    briefResultService: BriefResultService;
    searchService: SearchService;
}

export declare class BriefResultService {
    searchService: SearchService;
    searchStateService: any;
    cheetah: Cheetah;
    $stateParams: any;

    getSearchObject(): SearchObject;
    addUserFavorite(item: PrimoResponse.IDoc): Promise<void>;
    removeUserFavorite(item: PrimoResponse.IDoc): Promise<void>;
    checkIfAllSelected(): boolean;

    chosenItems: PrimoResponse.IDoc[];
    searchChosenItems: PrimoResponse.IDoc[];
}