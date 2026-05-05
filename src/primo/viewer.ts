import { PrimoResponse } from "./response";

export declare class AlmaViewerService {
    makeIlsRequest(serviceName: string, params: { mmsId: string; pid: string; inst: string; }): Promise<IlsResposne>;
}

export interface IlsResposne {
    beaconO22: string;
    status: string;
    "reply-code": string;
    "reply-text": string;
    
    res: {
        pnx: PrimoResponse.Pnx;
    };
    data: AlmaViewerData;

    newUI: boolean;
    pdfDefaultZoom: string;
    expandContentPane: boolean;
    expandDescriptionPane: boolean;
    social: Social[];
    
    sourceType?: any;
    iiifJwtToken: string;
    serverlessIiif: boolean;
    requestId: string;
    usePdfjs: boolean;
    allowDownload: boolean;
    restrictDigitalImageDownload: boolean;
    collectionPath: string;
}

export interface Social {
    key: string;
    value: string;
}
export interface Metadata {
    label: string;
    value: string;
}

export interface AlmaViewerData {
    files: PrmFile[];
    id: string;
    iiifJwtToken: string;
    label: string;
    metadata: Metadata[];
    mms_id: string;
    serverlessIiif: boolean;
    thumbnail_url: string;
    usePdfjs: boolean;
}

export declare class AlmaViewer {
    almaViewerService: AlmaViewerService;
    data: AlmaViewerData;
    res: {
        pnx: PrimoResponse.Pnx;
    }
    fileType: string;
}

export declare class PrmRepresentationViewer {
    allowDownload: boolean;
    data: any
    res: {
        pnx: PrimoResponse.Pnx;
    }
    files: PrmFile[];
    _files: PrmFile[];

    public clearFulltext(): void;
    public nextFile(): void;
    public prevFile(): void;
    public showMetadata(): void;
    public showMainFile(): void;
    public showThumbnails(): void;
    public downloadAnalitics(): void;
    public viewAnalitics(): void;
    public showCopyrights(): void;
}

export declare class PrmSource {
    src: string;
    type: string;
}

export declare class PrmFile {
    contentType: string;
    downloadUrl: string;
    thumbnail_url: string;
    url: string;
    extension: string;

    fileId: string;
    fileLabel: string;
    fileMidLabel: string;
    fileOrigSize: string;
    fileShortLabel: string;
    fileSize: string;
    fileType: string;
    format: string;

    fulltext: any;
    hasThumbnail: boolean;
    height: number;
    width: number;

    idUrl: string;
    iiifJwtToken: string;
    serverlessIiif: boolean;
    index: number;
    inst: string;
    isAccessRightsOk: boolean;

    media: PrmSource[];
    requiresPDFCoverPage: boolean;

    public setRepresentationData(data: any, res: any): void;
}