/** הצהרות ל-`public/vendor/short.js`. הקובץ עצמו לא נבדק. חתימה לפי מה שהאפליקציה קוראת לו היום. */

declare function $<T extends HTMLElement = HTMLElement>(id: string): T;

declare function $$(selector: string): NodeListOf<Element>;

declare function $1(selector: string): Element | null;

declare function createElement<T extends HTMLElement = HTMLElement>(
    tagName: string,
    properties?: { [key: string]: string | number | boolean },
): T;

interface EventTarget {
    whenClick(callback: (ev: MouseEvent) => void): this;
}

interface HTMLElement {
    $(id: string): HTMLElement | null;
    $$(selector: string): NodeListOf<Element>;
    $1(selector: string): Element | null;
    addClass(className: string): this;
    removeClass(className: string): this;
    toggleClass(className: string): this;
    attr(name: string, value: string): this;
    attr(name: string): string | null;
    when<K extends keyof HTMLElementEventMap>(
        type: K,
        callback: (ev: HTMLElementEventMap[K]) => void,
    ): this;
}

interface Document {
    when<K extends keyof DocumentEventMap>(
        type: K,
        callback: (ev: DocumentEventMap[K]) => void,
    ): this;
}

interface Window {
    when<K extends keyof WindowEventMap>(
        type: K,
        callback: (ev: WindowEventMap[K]) => void,
    ): this;
    when(type: 'beforeinstallprompt', callback: (ev: BeforeInstallPromptEvent) => void): this;
}

interface NodeList {
    whenClick(callback: (ev: MouseEvent) => void): this;
    when(type: string, callback: (ev: Event) => void): this;
    addClass(className: string): this;
    removeClass(className: string): this;
    toggleClass(className: string): this;
    attr(name: string, value?: string): this;
    into(parent: Node | string): this;
}

interface Element {
    into(parent: Node | string): this;
}

interface String {
    into(parent: Node | string): this;
}

interface Event {
    upTo(selector: string): Element | null;
}

interface HTMLInputElement {
    sendInput(value: string): void;
}
