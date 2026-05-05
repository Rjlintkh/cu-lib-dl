export declare class AppConfig {
    'primo-view': {
        institution: {
            'institution-code': string;
        };
        "available-tabs": string[];
        scopes: Scope[];
        authentication: AuthenticationMethod[];
    };
    vid: string;
}

export interface AuthenticationMethod {
    authenticationSystem: string;
    index: number;
    profileName: string;
    institution?: string;
}

export interface Scope {
    'scope-id': string;
    locations: string;
    types: string;
    tab: string;
    'tab-id-for-scope-matching': string;
    'contains-central-index-scope': boolean;
}

export type ScopeId = "All" | "Books" | "Articles" | "Audio_Visual" | "Periodicals" | "Exam" | "Reference" | "Theses" | "Special_Coll" | "USC" | "LOCAL_TV" | "HK_GOV" | "OPAC" | "DiscoveryNetwork" | "HKALL_plus"

// export function getInstitutionCode() {
//     return window.appConfig['primo-view'].institution['institution-code'];
// }

// export function getVid() {
//     return window.appConfig.vid;
// }

// export function getTabs() {
//     return window.appConfig['primo-view']['available-tabs'];
// }

// export function getTab(scope: any) {
//     let defaultTab = 'default_tab';
//     defaultTab = window.appConfig['primo-view'].scopes[0]['tab-id-for-scope-matching'];
//     let cur = window.appConfig['primo-view'].scopes.filter(function (obj) {
//         return obj['scope-id'] === scope;
//     });
//     if (cur && cur.length > 0) {
//         return cur[0]['tab-id-for-scope-matching'] || defaultTab;
//     }
//     return defaultTab;
// }