export declare class PrmIcon {
    class: string;
    iconType: string;
    iconDefinition: string;
    svgIconSet: string;
    primAriaLabel: string;
    displayMode: string;
    fallBackDefinition: string;
    isCustom: boolean;
    useFallback: boolean;

    $element: NodeListOf<Element>;
    $mdIcon: (iconId: string) => Promise<SVGElement>;
}