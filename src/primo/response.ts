export namespace PrimoResponse {
    export interface IDoc {
        context: string;
        adaptor: string;
        '@id': string;
        pnx: Pnx;
        link: string[];
        delivery?: Delivery;
        enrichment?: Enrichment;
        cameFrom?: string;
    }

    export interface Pnx {
        display: Display;
        control: Control;
        addata?: AddData;
        sort?: Sort;
        facets?: Facets;
    }

    export interface Display {
        source: string[];
        type: string[];
        language: string[];
        title: string[];
        format?: string[];
        creationdate: string[];
        mms: string[];
        contributor: string[];
        addtitle: string[];
        edition: string[];
        version: string[];
        heading: string[];
        [key: string]: any; // tags
    }

    export interface Control {
        sourcerecordid: string[];
        recordid: string[];
        sourceid: string;
        originalsourceid: string[];
        sourceformat: string[];
        score: string[];
        isDedup: boolean;
        colldiscovery: string[];
    }

    export interface AddData {
        originatingSystemIDContributor: string[];
        addau: string[]; // additional author
        addtitle: string[]; // additional title
        date: string[];
        edition: string[];
        oclcid: string[]; // like /2024/2/math3070 means math3070 course for 2024 semester 2
        ristype: string[];
        btitle: string[]; // title
        genre?: string[];
    }

    export interface Sort {
        title: string[];
        author: string[];
        creationdate: string[];
    }

    export interface Facets {
        frbrgroupid: string[];
        frbrtype: string[];
    }

    export interface Delivery {
        bestlocation: any;
        holding: any;
        electronicServices: ElectronicService[];
        additionalElectronicServices?: any;
        filteredByGroupServices?: any;
        quickAccessService?: any;
        deliveryCategory: string[];
        serviceMode?: string[];
        availability?: string[];
        availabilityLinks?: any;
        availabilityLinksUrl?: any;
        displayLocation?: any;
        additionalLocations?: any;
        titleRequestableAtItemLevel?: any;
        physicalItemTextCodes?: any;
        feDisplayOtherLocations?: any;
        almaInstitutionsList?: any[];
        recordInstitutionCode?: string;
        recordOwner?: string;
        hasFilteredServices?: any;
        digitalAuxiliaryMode?: boolean;
        digitalAuxiliaryThumbnail?: boolean;
        hideResourceSharing?: boolean;
        sharedDigitalCandidates?: any;
        electronicContextObjectId?: string;
        almaOpenurl?: any;
        GetIt1: GetIt[];
        physicalServiceId?: any;
        link: any[];
        hasD?: boolean;
        cdUpdate?: { colldiscovery?: string[] };
    }

    export interface EDelivery {
        beaecon022: string;
        GetIt1: GetIt[];
        additionalLocations: boolean;
        availability: string[];
        availabilityLinks: string[];
        digitalAuxiliaryMode: boolean;
        digitalAuxiliaryThumbnail: boolean;
        electronicContextObjectId: string;
        electronicServices: ElectronicService[];
        hideResourceSharing: boolean;
        serviceMode: string[];
    }

    export interface DeliveryResponse {
        config: {
            headers: any;
            jsonpCallbackParam: string;
            method: string;
            paramSerializer: any;
            params: { googleScholar: boolean; lang: string };
            transformRequest: any;
            transformResponse: any;
            url: string;
        };
        data: PrimoResponse.EDelivery;

        headers: any;
        status: number;
        statusText: string;
        xhrStatus: string;
    }

    export interface ElectronicService {
        adaptorid: string;
        ilsApiId: string;

        hasAccess: boolean;
        registrationRequired: boolean;
        deniedNote?: string; // "CUHK students and staff can access this after logging into LibrarySearch. Please log in and then click the link to proceed."

        cdlItemAvailable: boolean;
        cdl: boolean;

        fromNetwork: boolean;
        isFromEDelivery?: boolean;
        
        fileType: string;
        numberOfFiles: number;
        firstFileSize?: string;

        representationViewerServiceCode: string;
        serviceType?: string;
        serviceUrl?: string;
        serviceDescription?: string;
    }

    export interface GetIt {
        category: string;
        links: GetItLink[];
    }

    export interface GetItLink {
        isLinktoOnline: boolean;
        getItTabText: string;
        adaptorid: string;
        ilsApiId: string;
        link: string;
        inst4opac: string;
        '@id': string;
    }

    export interface Enrichment {
        virtualBrowseObject?: VirtualBrowseObject;
        bibVirtualBrowseObject?: VirtualBrowseObject;
    }

    export interface VirtualBrowseObject {
        isVirtualBrowseEnabled?: boolean;
        callNumber?: string;
        callNumberBrowseField?: string;
        [key: string]: any;
    }
}